
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Task = {
  id: string;
  title: string;
  parent_task_id: string | null;
  due_date: string | null;
};

export default function JournalPage() {
  const supabase = useMemo(() => createClient(), []);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState("");
  const [entryText, setEntryText] = useState("");
  const [timeSpent, setTimeSpent] = useState("1");
  const [timeUnit, setTimeUnit] = useState<"minutes" | "hours">("hours");
  const [images, setImages] = useState<File[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const wordCount = entryText.trim()
    ? entryText.trim().split(/\s+/).length
    : 0;

  useEffect(() => {
    async function loadTasks() {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setError("Please log in before submitting a journal.");
        setLoading(false);
        return;
      }

      const { data: assignments, error: assignmentError } =
        await supabase
          .from("task_assignments")
          .select("task_id")
          .eq("user_id", user.id);

      if (assignmentError) {
        setError(assignmentError.message);
        setLoading(false);
        return;
      }

      const taskIds = (assignments ?? []).map((item) => item.task_id);

      if (taskIds.length === 0) {
        setTasks([]);
        setLoading(false);
        return;
      }

      const { data: taskData, error: taskError } = await supabase
        .from("tasks")
        .select("id, title, parent_task_id, due_date")
        .in("id", taskIds)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (taskError) {
        setError(taskError.message);
      } else {
        setTasks(taskData ?? []);
      }

      setLoading(false);
    }

    loadTasks();
  }, [supabase]);

  function handleImageChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const selectedFiles = Array.from(event.target.files ?? []);
    setImages(selectedFiles);
    setSuccess("");
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!selectedTask) {
      setError("Please select a task.");
      return;
    }

    if (wordCount < 100) {
      setError("Your journal must contain at least 100 words.");
      return;
    }

    if (images.length < 2) {
      setError("Please upload at least two images.");
      return;
    }

    if (images.some((file) => ![
      "image/jpeg",
      "image/png",
      "image/webp",
    ].includes(file.type))) {
      setError("Images must be JPG, PNG, or WebP files.");
      return;
    }

    if (images.some((file) => file.size > 10 * 1024 * 1024)) {
      setError("Each image must be 10 MB or smaller.");
      return;
    }

    const amount = Number(timeSpent);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid amount of time spent.");
      return;
    }

    const minutes = Math.round(
      timeUnit === "hours" ? amount * 60 : amount
    );

    if (minutes <= 0 || minutes > 10080) {
      setError("Time spent must be between 1 minute and 7 days.");
      return;
    }

    setSubmitting(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const imagePaths: string[] = [];

      for (const file of images) {
        const extension = file.name.split(".").pop()?.toLowerCase();

        if (!extension || !["jpg", "jpeg", "png", "webp"].includes(extension)) {
          throw new Error(`Unsupported image file: ${file.name}`);
        }

        const path = `${user.id}/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("journal-images")
          .upload(path, file, {
            contentType: file.type,
            upsert: false,
          });

        if (uploadError) {
          throw new Error(`Image upload failed: ${uploadError.message}`);
        }

        imagePaths.push(path);
      }

      const { error: submissionError } = await supabase.rpc(
        "submit_team_journal",
        {
          target_task_id: selectedTask,
          entry_text: entryText.trim(),
          time_spent_minutes: minutes,
          image_paths: imagePaths,
        }
      );

      if (submissionError) {
        throw new Error(submissionError.message);
      }

      setSuccess("Your journal was submitted successfully!");
      setEntryText("");
      setTimeSpent("1");
      setTimeUnit("hours");
      setImages([]);
      setSelectedTask("");

      const fileInput = document.getElementById(
        "journal-images"
      ) as HTMLInputElement | null;

      if (fileInput) fileInput.value = "";
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-5 py-10 text-white">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-pink-400">
            FRC Team 5719 · Pink Titans
          </p>
          <h1 className="mt-2 text-3xl font-bold">Engineering Journal</h1>
          <p className="mt-2 text-zinc-400">
            Document the work you completed on your assigned tasks.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
        >
          <div>
            <label className="mb-2 block font-medium">
              Task Completed
            </label>

            {loading ? (
              <p className="text-sm text-zinc-400">Loading your tasks...</p>
            ) : tasks.length === 0 ? (
              <p className="text-sm text-amber-400">
                You do not currently have any assigned active tasks.
              </p>
            ) : (
              <select
                value={selectedTask}
                onChange={(event) => setSelectedTask(event.target.value)}
                required
                className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3"
              >
                <option value="">Choose a task...</option>
                {tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.parent_task_id ? "↳ " : ""}
                    {task.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="font-medium">Journal Entry</label>
              <span
                className={`text-sm ${
                  wordCount >= 100 ? "text-green-400" : "text-zinc-400"
                }`}
              >
                {wordCount} / 100 words
              </span>
            </div>

            <textarea
              value={entryText}
              onChange={(event) => setEntryText(event.target.value)}
              required
              rows={10}
              placeholder="Describe what you worked on, the steps you took, challenges you encountered, and what you learned..."
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 leading-relaxed"
            />

            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-700">
              <div
                className={`h-full rounded-full ${
                  wordCount >= 100 ? "bg-green-500" : "bg-pink-500"
                }`}
                style={{
                  width: `${Math.min(wordCount, 100)}%`,
                }}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block font-medium">Time Spent</label>
            <div className="flex gap-3">
              <input
                type="number"
                min="0.01"
                step="any"
                value={timeSpent}
                onChange={(event) => setTimeSpent(event.target.value)}
                required
                className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-800 p-3"
              />

              <select
                value={timeUnit}
                onChange={(event) =>
                  setTimeUnit(event.target.value as "minutes" | "hours")
                }
                className="rounded-lg border border-zinc-700 bg-zinc-800 p-3"
              >
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
              </select>
            </div>
            <p className="mt-2 text-xs text-zinc-500">
              Time is stored in minutes in the database.
            </p>
          </div>

          <div>
            <label className="mb-2 block font-medium">
              Progress Photos
            </label>
            <input
              id="journal-images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              required
              onChange={handleImageChange}
              className="block w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-pink-600 file:px-4 file:py-2 file:font-semibold file:text-white"
            />
            <p className="mt-2 text-sm text-zinc-400">
              Select at least 2 images. JPG, PNG, and WebP are accepted.
              Maximum 10 MB per image.
            </p>
            <p className="mt-2 text-sm text-zinc-300">
              {images.length} image(s) selected
            </p>
            {images.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-zinc-400">
                {images.map((file, index) => (
                  <li key={`${file.name}-${index}`}>
                    {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                  </li>
                ))}
              </ul>
            )}
          </div>

          {error && (
            <p className="rounded-lg border border-red-800 bg-red-950 p-3 text-sm text-red-300">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-lg border border-green-800 bg-green-950 p-3 text-sm text-green-300">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || loading || tasks.length === 0}
            className="w-full rounded-lg bg-pink-600 px-5 py-3 font-bold transition hover:bg-pink-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Submitting Journal..." : "Submit Journal"}
          </button>

          <p className="text-center text-xs text-zinc-500">
            Journals are submitted automatically once all requirements are met.
          </p>
        </form>
      </div>
    </main>
  );
}
