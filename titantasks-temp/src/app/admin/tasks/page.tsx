"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type TaskRow = {
  task_id: string;
  parent_task_id: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  created_at: string;
  creator_name: string | null;
  assignee_id: string | null;
  assignee_name: string | null;
  assignee_role: string | null;
  assignee_departments: string[] | null;
  journal_submitted: boolean;
};

type Task = {
  id: string;
  parent_task_id: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  created_at: string;
  creator_name: string | null;
  assignees: {
    id: string;
    name: string;
    role: string | null;
    departments: string[];
    journal_submitted: boolean;
  }[];
};

export default function AdminTasksPage() {
  const supabase = useMemo(() => createClient(), []);

  const [rows, setRows] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [deadlineFilter, setDeadlineFilter] = useState("all");
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(
    new Set()
  );

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error } = await supabase.rpc("admin_list_active_tasks");

    if (error) {
      setError(error.message);
      setRows([]);
    } else {
      setRows((data ?? []) as TaskRow[]);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadTasks();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadTasks]);

  const tasks = useMemo(() => {
    const grouped = new Map<string, Task>();

    for (const row of rows) {
      if (!grouped.has(row.task_id)) {
        grouped.set(row.task_id, {
          id: row.task_id,
          parent_task_id: row.parent_task_id,
          title: row.title,
          description: row.description,
          status: row.status,
          priority: row.priority,
          due_date: row.due_date,
          created_at: row.created_at,
          creator_name: row.creator_name,
          assignees: [],
        });
      }

      if (row.assignee_id) {
        grouped.get(row.task_id)!.assignees.push({
          id: row.assignee_id,
          name: row.assignee_name || "Unknown user",
          role: row.assignee_role,
          departments: row.assignee_departments ?? [],
          journal_submitted: row.journal_submitted,
        });
      }
    }

    return Array.from(grouped.values());
  }, [rows]);

  const filteredTasks = useMemo(() => {
    const query = search.toLowerCase().trim();

    return tasks
      .filter((task) => {
        const matchesSearch =
          !query ||
          task.title.toLowerCase().includes(query) ||
          (task.description || "").toLowerCase().includes(query) ||
          task.assignees.some((person) =>
            person.name.toLowerCase().includes(query)
          );

        const matchesStatus =
          statusFilter === "all" || task.status === statusFilter;

        const matchesPriority =
          priorityFilter === "all" || task.priority === priorityFilter;

        const matchesDeadline =
          deadlineFilter === "all" ||
          (deadlineFilter === "overdue" && Boolean(
            task.due_date &&
            task.status !== "completed" &&
            new Date(task.due_date + "T23:59:59") < new Date()
          )) ||
          (deadlineFilter === "upcoming" && Boolean(
            task.due_date &&
            new Date(task.due_date + "T23:59:59") >= new Date()
          )) ||
          (deadlineFilter === "no_deadline" && !task.due_date);

        return matchesSearch && matchesStatus && matchesPriority && matchesDeadline;
      })
      .sort((a, b) => {
        const aOverdue =
          a.due_date &&
          a.status !== "completed" &&
          new Date(`${a.due_date}T23:59:59`) < new Date();

        const bOverdue =
          b.due_date &&
          b.status !== "completed" &&
          new Date(`${b.due_date}T23:59:59`) < new Date();

        if (aOverdue && !bOverdue) return -1;
        if (!aOverdue && bOverdue) return 1;

        return new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime();
      });
  }, [tasks, search, statusFilter, priorityFilter, deadlineFilter]);

  const visibleTasks = useMemo(() => {
    const visible: Task[] = [];

    const parentTasks = filteredTasks.filter(
      (task) => !task.parent_task_id
    );

    for (const parent of parentTasks) {
      visible.push(parent);

      if (expandedTasks.has(parent.id)) {
        const children = filteredTasks.filter(
          (task) => task.parent_task_id === parent.id
        );

        visible.push(...children);
      }
    }

    return visible;
  }, [filteredTasks, expandedTasks]);

  const overdueCount = tasks.filter(
    (task) =>
      task.due_date &&
      task.status !== "completed" &&
      new Date(`${task.due_date}T23:59:59`) < new Date()
  ).length;

  const journalCount = tasks.reduce(
    (total, task) =>
      total +
      task.assignees.filter((person) => person.journal_submitted).length,
    0
  );

  const priorityColor: Record<string, string> = {
    low: "bg-gray-100 text-gray-700",
    medium: "bg-blue-100 text-blue-700",
    high: "bg-orange-100 text-orange-700",
    urgent: "bg-red-100 text-red-700",
  };

  const statusColor: Record<string, string> = {
    not_started: "bg-gray-100 text-gray-700",
    in_progress: "bg-blue-100 text-blue-700",
    blocked: "bg-red-100 text-red-700",
    completed: "bg-green-100 text-green-700",
  };

  function formatLabel(value: string) {
    return value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function isOverdue(task: Task) {
    return Boolean(
      task.due_date &&
      task.status !== "completed" &&
      new Date(`${task.due_date}T23:59:59`) < new Date()
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-pink-400">
              Pink Titans · Administration
            </p>
            <h1 className="mt-2 text-3xl font-bold">Task Management</h1>
            <p className="mt-2 text-sm text-zinc-400">
              Monitor active tasks, assignments, deadlines, and journals.
            </p>
          </div>

          <button
            onClick={loadTasks}
            disabled={loading}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-800 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-sm text-zinc-400">Active tasks</p>
            <p className="mt-2 text-3xl font-bold">{tasks.length}</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-sm text-zinc-400">Overdue tasks</p>
            <p className="mt-2 text-3xl font-bold text-red-400">
              {overdueCount}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-sm text-zinc-400">Journals submitted</p>
            <p className="mt-2 text-3xl font-bold text-pink-400">
              {journalCount}
            </p>
          </div>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks or assignees..."
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm outline-none focus:border-pink-500"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm"
          >
            <option value="all">All statuses</option>
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="blocked">Blocked</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm"
          >
            <option value="all">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>

          <select
            value={deadlineFilter}
            onChange={(e) => setDeadlineFilter(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm"
          >
            <option value="all">All deadlines</option>
            <option value="overdue">Overdue</option>
            <option value="upcoming">Upcoming</option>
            <option value="no_deadline">No deadline</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
          <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
            <h2 className="font-semibold">All active tasks</h2>
            <span className="text-sm text-zinc-400">
              {filteredTasks.length} results
            </span>
          </div>

          {loading ? (
            <p className="p-8 text-center text-zinc-400">Loading tasks...</p>
          ) : filteredTasks.length === 0 ? (
            <p className="p-8 text-center text-zinc-400">
              No tasks match your filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-zinc-950/70 text-xs uppercase text-zinc-400">
                  <tr>
                    <th className="px-5 py-4">Task</th>
                    <th className="px-5 py-4">Assignees</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Priority</th>
                    <th className="px-5 py-4">Deadline</th>
                    <th className="px-5 py-4">Journals</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-800">
                  {visibleTasks.map((task) => {
                    const children = tasks.filter(
                      (child) => child.parent_task_id === task.id
                    );

                    const isSubtask = Boolean(task.parent_task_id);

                    return (
                    <tr key={task.id} className="align-top hover:bg-zinc-800/40">
                      <td className="max-w-xs px-5 py-4">
                        <div className="flex items-center gap-2">
                          {isSubtask ? (
                            <span className="text-pink-400">↳</span>
                          ) : children.length > 0 ? (
                            <button
                              onClick={() =>
                                setExpandedTasks((previous) => {
                                  const next = new Set(previous);

                                  if (next.has(task.id)) {
                                    next.delete(task.id);
                                  } else {
                                    next.add(task.id);
                                  }

                                  return next;
                                })
                              }
                              className="rounded px-1 text-pink-400 hover:bg-zinc-700"
                            >
                              {expandedTasks.has(task.id) ? "▼" : "▶"}
                            </button>
                          ) : null}

                          <div>
                            <p className="font-semibold">
                              {task.title}
                            </p>
                            {isSubtask && (
                              <p className="text-xs text-pink-400">Subtask</p>
                            )}
                            {!isSubtask && children.length > 0 && (
                              <p className="text-xs text-zinc-500">
                                {children.length} subtask(s)
                              </p>
                            )}
                          </div>
                        </div>
                        {task.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                            {task.description}
                          </p>
                        )}
                        <p className="mt-2 text-xs text-zinc-500">
                          Created by {task.creator_name || "Unknown"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        {task.assignees.length === 0 ? (
                          <span className="text-zinc-500">Unassigned</span>
                        ) : (
                          <div className="space-y-2">
                            {task.assignees.map((person) => (
                              <div key={person.id}>
                                <p>{person.name}</p>
                                <p className="text-xs text-zinc-500">
                                  {person.role ? formatLabel(person.role) : "No role"}
                                </p>

                                <div className="mt-1 flex flex-wrap gap-1">
                                  {person.departments.length > 0 ? (
                                    person.departments.map((department) => (
                                      <span
                                        key={department}
                                        className="rounded bg-pink-500/10 px-2 py-0.5 text-[10px] text-pink-300"
                                      >
                                        {formatLabel(department)}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-xs text-zinc-600">
                                      No department
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs ${statusColor[task.status] || "bg-gray-100 text-gray-700"}`}>
                          {formatLabel(task.status)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs ${priorityColor[task.priority] || "bg-gray-100 text-gray-700"}`}>
                          {formatLabel(task.priority)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {!task.due_date ? (
                          <span className="text-zinc-500">No deadline</span>
                        ) : (
                          <span className={isOverdue(task) ? "font-semibold text-red-400" : "text-zinc-300"}>
                            {new Date(`${task.due_date}T00:00:00`).toLocaleDateString()}
                            {isOverdue(task) && (
                              <span className="mt-1 block text-xs">Overdue</span>
                            )}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {task.assignees.length === 0 ? (
                          <span className="text-zinc-500">—</span>
                        ) : (
                          <div className="space-y-2">
                            {task.assignees.map((person) => (
                              <p key={person.id} className={person.journal_submitted ? "text-green-400" : "text-amber-400"}>
                                {person.journal_submitted ? "Submitted" : "Pending"}
                                <span className="ml-1 text-xs text-zinc-500">
                                  · {person.name}
                                </span>
                              </p>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
