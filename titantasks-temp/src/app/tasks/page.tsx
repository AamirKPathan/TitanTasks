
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
};

export default function TasksPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("medium");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data, error } = await supabase
      .from("tasks")
      .select(
        "id, title, description, status, priority, due_date, parent_task_id, created_at"
      )
      .order("created_at", { ascending: false });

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

  const counts = {
    total: tasks.length,
    active: tasks.filter((t) => t.status === "in_progress").length,
    blocked: tasks.filter((t) => t.status === "blocked").length,
    completed: tasks.filter((t) => t.status === "completed").length,
  };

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

                      {task.parent_task_id && (
                        <span className="text-xs rounded-full bg-gray-800 text-gray-300 px-3 py-1">
                          Subtask
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-lg">{task.title}</h3>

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
                  </div>

                  <div className="sm:min-w-44">
                    <label className="block text-xs text-gray-400 mb-2">
                      Task status
                    </label>
                    <select
                      value={task.status}
                      onChange={(e) =>
                        updateStatus(task.id, e.target.value)
                      }
                      className="w-full bg-[#090909] border border-gray-700 rounded-lg p-2 text-sm outline-none focus:border-pink-500"
                    >
                      <option value="not_started">Not started</option>
                      <option value="in_progress">In progress</option>
                      <option value="blocked">Blocked</option>
                      <option value="completed">Completed</option>
                    </select>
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
