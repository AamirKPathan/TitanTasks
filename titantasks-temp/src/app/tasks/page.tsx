
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Task = {
  id: string;
  title: string;
  description: string;
  status: "not_started" | "in_progress" | "blocked" | "completed";
  priority: "low" | "medium" | "high" | "urgent";
  due_date: string | null;
  parent_task_id: string | null;
  created_at: string;
  deleted_at: string | null;
};

type AssignableUser = {
  target_user_id: string;
  target_full_name: string;
  target_role: string;
};

type TaskAssignment = {
  assigned_task_id: string;
  assigned_user_id: string;
  assigned_full_name: string;
  assigned_role: string;
};

type TaskHistory = {
  history_id: string;
  action: string;
  details: Record<string, unknown>;
  changed_by_name: string;
  created_at: string;
};

export default function TasksPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [assignableUsers, setAssignableUsers] = useState<AssignableUser[]>([]);
  const [taskAssignments, setTaskAssignments] = useState<TaskAssignment[]>([]);
  const [selectedAssignees, setSelectedAssignees] = useState<Record<string, string>>({});
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [subtaskDescription, setSubtaskDescription] = useState("");
  const [parentTaskId, setParentTaskId] = useState("");
  const [subtaskDueDate, setSubtaskDueDate] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("medium");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editPriority, setEditPriority] = useState("medium");
  const [historyTaskId, setHistoryTaskId] = useState<string | null>(null);
  const [taskHistory, setTaskHistory] = useState<TaskHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");
    setCurrentTime(Date.now());

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data, error } = await supabase
      .from("tasks")
      .select(
        "id, title, description, status, priority, due_date, parent_task_id, created_at, deleted_at"
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    const { data: users, error: usersError } = await supabase.rpc(
      "task_assignable_users"
    );

    if (!usersError) {
      setAssignableUsers(users ?? []);
    }

    const { data: assignments, error: assignmentsError } = await supabase.rpc(
      "list_visible_task_assignments"
    );

    if (!assignmentsError) {
      setTaskAssignments(assignments ?? []);
    }

    if (error) {
      setError(error.message);
    } else {
      setTasks(data ?? []);
    }

    setLoading(false);
  }, [supabase, router]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadTasks();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadTasks]);

  async function createTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreating(true);
    setError("");
    setSuccess("");

    const { error } = await supabase.rpc("create_team_task", {
      task_title: title.trim(),
      task_description: description.trim(),
      task_due_date: dueDate
        ? new Date(`${dueDate}T23:59:00`).toISOString()
        : null,
      task_priority: priority,
      parent_id: null,
    });

    setCreating(false);

    if (error) {
      setError(error.message);
      return;
    }

    setTitle("");
    setDescription("");
    setDueDate("");
    setPriority("medium");
    setSuccess("Task created successfully!");

    await loadTasks();
  }

  async function createSubtask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!parentTaskId) {
      setError("Choose a parent task.");
      return;
    }

    setCreating(true);
    setError("");
    setSuccess("");

    const { error } = await supabase.rpc("create_team_task", {
      task_title: subtaskTitle.trim(),
      task_description: subtaskDescription.trim(),
      task_due_date: subtaskDueDate
        ? new Date(`${subtaskDueDate}T23:59:00`).toISOString()
        : null,
      task_priority: "medium",
      parent_id: parentTaskId,
    });

    setCreating(false);

    if (error) {
      setError(error.message);
      return;
    }

    setSubtaskTitle("");
    setSubtaskDescription("");
    setParentTaskId("");
    setSubtaskDueDate("");
    setSuccess("Subtask created successfully!");

    await loadTasks();
  }

  async function updateStatus(taskId: string, status: string) {
    setError("");
    setSuccess("");

    const { error } = await supabase.rpc("update_team_task_status", {
      target_task_id: taskId,
      new_status: status,
    });

    if (error) {
      setError(error.message);
      await loadTasks();
      return;
    }

    setSuccess("Task status updated.");
    await loadTasks();
  }

  function startEditing(task: Task) {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditDueDate(
      task.due_date ? new Date(task.due_date).toISOString().slice(0, 10) : ""
    );
    setEditPriority(task.priority);
    setError("");
    setSuccess("");
  }

  async function saveTaskEdits(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!editingTaskId) return;

    setError("");
    setSuccess("");

    const { error } = await supabase.rpc("update_team_task_details", {
      target_task_id: editingTaskId,
      task_title: editTitle.trim(),
      task_description: editDescription.trim(),
      task_due_date: editDueDate
        ? new Date(`${editDueDate}T23:59:00`).toISOString()
        : null,
      task_priority: editPriority,
    });

    if (error) {
      setError(error.message);
      return;
    }

    setEditingTaskId(null);
    setSuccess("Task updated successfully!");
    await loadTasks();
  }

  async function deleteTask(taskId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this task? This action will hide it from the active task list."
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    const { error } = await supabase.rpc("delete_team_task", {
      target_task_id: taskId,
    });

    if (error) {
      setError(error.message);
      return;
    }

    setSuccess("Task deleted successfully.");
    await loadTasks();
  }

  async function assignTask(taskId: string) {
    const userId = selectedAssignees[taskId];

    if (!userId) {
      setError("Select a teammate first.");
      return;
    }

    setError("");
    setSuccess("");

    const { error } = await supabase.rpc("assign_team_task", {
      target_task_id: taskId,
      target_user_id: userId,
    });

    if (error) {
      setError(error.message);
      return;
    }

    setSuccess("Task assigned successfully!");

    setSelectedAssignees((current) => ({
      ...current,
      [taskId]: "",
    }));

    await loadTasks();
  }

  const counts = {
    total: tasks.length,
    active: tasks.filter((t) => t.status === "in_progress").length,
    blocked: tasks.filter((t) => t.status === "blocked").length,
    completed: tasks.filter((t) => t.status === "completed").length,
  };

  const priorityOrder: Record<string, number> = {
    urgent: 0,
    high: 1,
    medium: 2,
    low: 3,
  };

  const sortedTasks = [...tasks].sort((a, b) => {
    const aOverdue =
      a.status !== "completed" &&
      a.due_date !== null &&
      new Date(a.due_date).getTime() < currentTime;

    const bOverdue =
      b.status !== "completed" &&
      b.due_date !== null &&
      new Date(b.due_date).getTime() < currentTime;

    if (aOverdue !== bOverdue) {
      return aOverdue ? -1 : 1;
    }

    const priorityDifference =
      priorityOrder[a.priority] - priorityOrder[b.priority];

    if (priorityDifference !== 0) {
      return priorityDifference;
    }

    if (a.due_date && b.due_date) {
      return new Date(a.due_date).getTime() -
        new Date(b.due_date).getTime();
    }

    if (a.due_date) return -1;
    if (b.due_date) return 1;

    return 0;
  });

  async function toggleTaskHistory(taskId: string) {
    if (historyTaskId === taskId) {
      setHistoryTaskId(null);
      setTaskHistory([]);
      return;
    }

    setHistoryTaskId(taskId);
    setHistoryLoading(true);
    setError("");

    const { data, error } = await supabase.rpc("get_team_task_history", {
      target_task_id: taskId,
    });

    if (error) {
      setError(error.message);
      setTaskHistory([]);
    } else {
      setTaskHistory(data ?? []);
    }

    setHistoryLoading(false);
  }

  return (
    <main className="min-h-screen bg-[#090909] text-white p-6 md:p-10">
      <header className="flex flex-wrap justify-between items-center gap-4 border-b border-gray-800 pb-6">
        <div>
          <Link href="/dashboard" className="text-pink-500 font-bold text-xl">
            TITANTASKS
          </Link>
          <h1 className="text-3xl font-bold mt-5">Task management</h1>
          <p className="text-gray-400 mt-2">
            Plan, organize and track Pink Titans engineering work.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="border border-gray-700 rounded-lg px-4 py-2 hover:border-pink-500"
        >
          Back to dashboard
        </Link>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
        {[
          ["Total tasks", counts.total],
          ["In progress", counts.active],
          ["Blocked", counts.blocked],
          ["Completed", counts.completed],
        ].map(([label, value]) => (
          <div
            key={label}
            className="bg-[#171717] border border-gray-800 rounded-xl p-5"
          >
            <p className="text-gray-400 text-sm">{label}</p>
            <p className="text-3xl font-bold mt-2">{value}</p>
          </div>
        ))}
      </section>

      <section className="mt-10 bg-[#171717] border border-gray-800 rounded-xl p-6">
        <h2 className="text-xl font-bold mb-5">Create a task</h2>

        <form onSubmit={createTask} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Task title
            </label>
            <input
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Design drivetrain gearbox"
              className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3 outline-none focus:border-pink-500"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the work, requirements and expected result..."
              rows={4}
              className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3 outline-none focus:border-pink-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-300 mb-2">
                Due date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3 outline-none focus:border-pink-500"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3 outline-none focus:border-pink-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="bg-pink-600 hover:bg-pink-500 disabled:opacity-50 rounded-lg px-6 py-3 font-semibold"
          >
            {creating ? "Creating..." : "Create task"}
          </button>
        </form>
      </section>

      <section className="mt-6 bg-[#171717] border border-gray-800 rounded-xl p-6">
        <h2 className="text-xl font-bold mb-2">Create a subtask</h2>
        <p className="text-gray-400 text-sm mb-5">
          Break an existing task into smaller pieces of work.
        </p>

        <form onSubmit={createSubtask} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Parent task
            </label>

            <select
              required
              value={parentTaskId}
              onChange={(e) => setParentTaskId(e.target.value)}
              className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3 outline-none focus:border-pink-500"
            >
              <option value="">Choose a parent task</option>
              {sortedTasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Subtask title
            </label>
            <input
              required
              maxLength={200}
              value={subtaskTitle}
              onChange={(e) => setSubtaskTitle(e.target.value)}
              placeholder="e.g. Model gearbox plates"
              className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3 outline-none focus:border-pink-500"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Description
            </label>
            <textarea
              value={subtaskDescription}
              onChange={(e) => setSubtaskDescription(e.target.value)}
              placeholder="Describe the smaller task..."
              rows={3}
              className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3 outline-none focus:border-pink-500"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Subtask due date
            </label>
            <input
              type="date"
              value={subtaskDueDate}
              onChange={(e) => setSubtaskDueDate(e.target.value)}
              className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3 outline-none focus:border-pink-500"
            />
          </div>

          <button
            type="submit"
            disabled={creating || tasks.length === 0}
            className="bg-pink-600 hover:bg-pink-500 disabled:opacity-50 rounded-lg px-6 py-3 font-semibold"
          >
            {creating ? "Creating..." : "Create subtask"}
          </button>
        </form>
      </section>

      {error && (
        <div className="mt-6 bg-red-950 border border-red-800 rounded-lg p-4 text-red-200">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-6 bg-green-950 border border-green-800 rounded-lg p-4 text-green-200">
          {success}
        </div>
      )}

      <section className="mt-10">
        <div className="flex justify-between items-center gap-4 mb-5">
          <h2 className="text-xl font-bold">Team tasks</h2>
          <button
            onClick={loadTasks}
            className="border border-gray-700 rounded-lg px-4 py-2 hover:border-pink-500"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-gray-400">Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <div className="border border-dashed border-gray-700 rounded-xl p-10 text-center">
            <p className="text-gray-300">No tasks yet.</p>
            <p className="text-gray-500 text-sm mt-2">
              Create your first task using the form above.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {tasks.map((task) => (
              <article
                key={task.id}
                className="bg-[#171717] border border-gray-800 rounded-xl p-5"
              >
                <div className="flex flex-wrap justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap gap-2 mb-3">
                      <span className="text-xs rounded-full bg-pink-950 text-pink-300 px-3 py-1 capitalize">
                        {task.priority}
                      </span>

                      {task.status !== "completed" &&
                        task.due_date &&
                        new Date(task.due_date).getTime() < currentTime && (
                          <span className="text-xs rounded-full bg-red-950 text-red-300 border border-red-800 px-3 py-1 font-bold">
                            OVERDUE
                          </span>
                        )}

                      {task.parent_task_id && (
                        <span className="text-xs rounded-full bg-gray-800 text-gray-300 px-3 py-1">
                          Subtask
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-lg">{task.title}</h3>

                    <div className="mt-3">
                      <p className="text-xs text-gray-500 mb-2">Assigned to</p>

                      <div className="flex flex-wrap gap-2">
                        {taskAssignments
                          .filter((person) => person.assigned_task_id === task.id)
                          .map((person) => (
                            <span
                              key={person.assigned_user_id}
                              className="text-xs bg-pink-950 text-pink-300 border border-pink-900 rounded-full px-3 py-1"
                            >
                              {person.assigned_full_name} · {person.assigned_role}
                            </span>
                          ))}

                        {!taskAssignments.some(
                          (person) => person.assigned_task_id === task.id
                        ) && (
                          <span className="text-xs text-gray-500">Unassigned</span>
                        )}
                      </div>
                    </div>

                    {task.description && (
                      <p className="text-gray-400 text-sm mt-2 whitespace-pre-wrap">
                        {task.description}
                      </p>
                    )}

                    <p className="text-gray-500 text-xs mt-3">
                      Due:{" "}
                      {task.due_date
                        ? new Date(task.due_date).toLocaleDateString()
                        : "No deadline"}
                    </p>

                    <div className="flex flex-wrap gap-2 mt-4">
                      <button
                        type="button"
                        onClick={() => startEditing(task)}
                        className="border border-gray-600 hover:border-pink-500 rounded-lg px-4 py-2 text-sm"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        className="border border-red-800 text-red-400 hover:bg-red-950 rounded-lg px-4 py-2 text-sm"
                      >
                        Delete
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleTaskHistory(task.id)}
                        className="border border-gray-600 hover:border-pink-500 rounded-lg px-4 py-2 text-sm"
                      >
                        {historyTaskId === task.id ? "Hide history" : "View history"}
                      </button>
                    </div>

                    {historyTaskId === task.id && (
                      <div className="mt-5 border-t border-gray-700 pt-5">
                        <h4 className="font-semibold mb-3">Activity history</h4>

                        {historyLoading ? (
                          <p className="text-sm text-gray-400">Loading history...</p>
                        ) : taskHistory.length === 0 ? (
                          <p className="text-sm text-gray-500">No history available.</p>
                        ) : (
                          <div className="space-y-3">
                            {taskHistory.map((entry) => (
                              <div
                                key={entry.history_id}
                                className="bg-[#090909] rounded-lg p-3"
                              >
                                <p className="text-sm font-semibold capitalize">
                                  {entry.action.replaceAll("_", " ")}
                                </p>

                                <p className="text-xs text-gray-400 mt-1">
                                  By {entry.changed_by_name}
                                </p>

                                <p className="text-xs text-gray-500 mt-1">
                                  {new Date(entry.created_at).toLocaleString()}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {editingTaskId === task.id && (
                      <form
                        onSubmit={saveTaskEdits}
                        className="mt-5 space-y-4 border-t border-gray-700 pt-5"
                      >
                        <h4 className="font-semibold">Edit task</h4>

                        <input
                          required
                          maxLength={200}
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="Task title"
                          className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3"
                        />

                        <textarea
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          placeholder="Description"
                          rows={3}
                          className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs text-gray-400 mb-2">Due date</label>
                            <input
                              type="date"
                              value={editDueDate}
                              onChange={(e) => setEditDueDate(e.target.value)}
                              className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3"
                            />
                          </div>

                          <div>
                            <label className="block text-xs text-gray-400 mb-2">Priority</label>
                            <select
                              value={editPriority}
                              onChange={(e) => setEditPriority(e.target.value)}
                              className="w-full bg-[#090909] border border-gray-700 rounded-lg p-3"
                            >
                              <option value="low">Low</option>
                              <option value="medium">Medium</option>
                              <option value="high">High</option>
                              <option value="urgent">Urgent</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="submit"
                            className="bg-pink-600 hover:bg-pink-500 rounded-lg px-5 py-2 font-semibold"
                          >
                            Save changes
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingTaskId(null)}
                            className="border border-gray-600 rounded-lg px-5 py-2"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>

                  <div className="sm:min-w-56 space-y-4">
                    <div>
                      <label className="block text-xs text-gray-400 mb-2">
                        Task status
                      </label>
                      <select
                        value={task.status}
                        onChange={(e) => updateStatus(task.id, e.target.value)}
                        className="w-full bg-[#090909] border border-gray-700 rounded-lg p-2 text-sm outline-none focus:border-pink-500"
                      >
                        <option value="not_started">Not started</option>
                        <option value="in_progress">In progress</option>
                        <option value="blocked">Blocked</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-400 mb-2">
                        Assign to teammate
                      </label>

                      <select
                        value={selectedAssignees[task.id] ?? ""}
                        onChange={(e) =>
                          setSelectedAssignees((current) => ({
                            ...current,
                            [task.id]: e.target.value,
                          }))
                        }
                        className="w-full bg-[#090909] border border-gray-700 rounded-lg p-2 text-sm outline-none focus:border-pink-500"
                      >
                        <option value="">Select teammate</option>
                        {assignableUsers.map((person) => (
                          <option key={person.target_user_id} value={person.target_user_id}>
                            {person.target_full_name} ({person.target_role})
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => assignTask(task.id)}
                        className="w-full mt-2 bg-pink-600 hover:bg-pink-500 rounded-lg px-3 py-2 text-sm font-semibold"
                      >
                        Assign task
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
