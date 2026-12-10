"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { jsPDF } from "jspdf";
import { createClient } from "@/lib/supabase/client";

type Journal = {
  journal_id: string;
  member_name: string;
  task_title: string;
  submitted_at: string;
  time_spent_minutes: number;
  entry_text: string;
  image_paths: string[];
};

type JournalImage = {
  path: string;
  url: string;
};

export default function JournalArchivePage() {
  const supabase = useMemo(() => createClient(), []);

  const [journals, setJournals] = useState<Journal[]>([]);
  const [imageUrls, setImageUrls] = useState<Record<string, JournalImage[]>>({});
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadJournals = useCallback(async () => {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setError("Please log in to view the journal archive.");
      setLoading(false);
      return;
    }

    const { data: roles, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);

    if (roleError) {
      setError(roleError.message);
      setLoading(false);
      return;
    }

    setIsAdmin((roles ?? []).some((role) => role.role === "admin"));

    const { data, error: journalError } = await supabase.rpc(
      "list_team_journals"
    );

    if (journalError) {
      setError(journalError.message);
      setLoading(false);
      return;
    }

    const entries = (data ?? []) as Journal[];

    setJournals(entries);

    const allPaths = entries.flatMap((entry) => entry.image_paths ?? []);
    const urlsByPath: Record<string, string> = {};

    if (allPaths.length > 0) {
      const { data: signedImages, error: imageError } =
        await supabase.storage
          .from("journal-images")
          .createSignedUrls(allPaths, 3600);

      if (imageError) {
        setError(`Could not load journal images: ${imageError.message}`);
      } else {
        for (const image of signedImages ?? []) {
          if (image.path && image.signedUrl) {
            urlsByPath[image.path] = image.signedUrl;
          }
        }
      }
    }

    const groupedImages: Record<string, JournalImage[]> = {};

    for (const entry of entries) {
      groupedImages[entry.journal_id] = (entry.image_paths ?? [])
        .map((path) => ({
          path,
          url: urlsByPath[path] ?? "",
        }))
        .filter((image) => image.url);
    }

    setImageUrls(groupedImages);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadJournals();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadJournals]);

  async function deleteJournal(journal: Journal) {
    const confirmed = window.confirm(
      `Delete this journal entry by ${journal.member_name} for "${journal.task_title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(journal.journal_id);
    setError("");
    setSuccess("");

    try {
      // Remove the private Storage files first.
      if (journal.image_paths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("journal-images")
          .remove(journal.image_paths);

        if (storageError) {
          throw new Error(
            `Could not delete the journal images: ${storageError.message}`
          );
        }
      }

      // Then remove the journal entry and its image metadata.
      const { error: deleteError } = await supabase.rpc(
        "admin_delete_team_journal",
        {
          target_journal_id: journal.journal_id,
        }
      );

      if (deleteError) {
        throw new Error(deleteError.message);
      }

      setJournals((current) =>
        current.filter((item) => item.journal_id !== journal.journal_id)
      );

      setSuccess("Journal entry deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete the journal."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function imageUrlToJpeg(url: string): Promise<string> {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Could not download a journal image for the PDF.");
    }

    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);

    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Could not process a journal image.");
    }

    context.drawImage(bitmap, 0, 0);
    bitmap.close();

    return canvas.toDataURL("image/jpeg", 0.88);
  }

  async function exportJournalsPDF() {
    if (journals.length === 0) return;

    setExporting(true);
    setError("");
    setSuccess("");

    try {
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "pt",
        format: "a4",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 40;
      const contentWidth = pageWidth - margin * 2;

      let pageNumber = 0;

      const logoData = await imageUrlToJpeg("/pink-titans-logo.png");
      const logoProperties = pdf.getImageProperties(logoData);

      const logoWidth = 105;
      const logoHeight =
        (logoProperties.height / logoProperties.width) * logoWidth;

      function addPage() {
        if (pageNumber > 0) {
          pdf.addPage("a4", "portrait");
        }

        pageNumber++;

        pdf.addImage(
          logoData,
          "JPEG",
          pageWidth - margin - logoWidth,
          18,
          logoWidth,
          logoHeight
        );

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(120, 120, 120);

        pdf.text(
          "FRC TEAM 5719 | PINK TITANS",
          margin,
          pageHeight - 18
        );

        pdf.text(
          `Page ${pageNumber}`,
          pageWidth - margin,
          pageHeight - 18,
          { align: "right" }
        );

        return margin + 5;
      }

      function addEntryHeader(journal: Journal) {
        let y = addPage();

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(18);
        pdf.setTextColor(210, 35, 125);
        pdf.text("ENGINEERING JOURNAL", margin, y + 18);

        y += 35;

        pdf.setDrawColor(220, 40, 130);
        pdf.setLineWidth(2);
        pdf.line(margin, y, pageWidth - margin, y);

        y += 25;

        pdf.setTextColor(30, 30, 30);
        pdf.setFontSize(12);
        pdf.text("Task Completed", margin, y);

        y += 17;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(11);

        const taskLines = pdf.splitTextToSize(
          journal.task_title,
          contentWidth
        );

        pdf.text(taskLines, margin, y);
        y += taskLines.length * 14 + 15;

        pdf.setFont("helvetica", "bold");
        pdf.text("Member:", margin, y);
        pdf.text("Date:", margin + 250, y);

        pdf.setFont("helvetica", "normal");
        pdf.text(journal.member_name || "Unknown", margin + 55, y);

        pdf.text(
          new Date(journal.submitted_at).toLocaleDateString("en-CA"),
          margin + 285,
          y
        );

        y += 20;

        const hours = Math.floor(journal.time_spent_minutes / 60);
        const minutes = journal.time_spent_minutes % 60;

        const timeLabel = hours
          ? `${hours} hr ${minutes} min`
          : `${minutes} min`;

        pdf.setFont("helvetica", "bold");
        pdf.text("Time Spent:", margin, y);

        pdf.setFont("helvetica", "normal");
        pdf.text(timeLabel, margin + 85, y);

        y += 28;

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(12);
        pdf.text("ENTRY", margin, y);

        return y + 18;
      }

      function addContinuationHeader() {
        const y = addPage();

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(13);
        pdf.setTextColor(210, 35, 125);
        pdf.text("ENGINEERING JOURNAL (CONTINUED)", margin, y + 15);

        return y + 38;
      }

      function addTextBlock(text: string) {
        const fontSize = 10;
        const lineHeight = 14;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(fontSize);
        pdf.setTextColor(35, 35, 35);

        const lines = pdf.splitTextToSize(text, contentWidth);

        let y = currentY;

        for (const line of lines) {
          if (y + lineHeight > pageHeight - 45) {
            y = addContinuationHeader();
          }

          pdf.text(line, margin, y);
          y += lineHeight;
        }

        currentY = y + 12;
      }

      let currentY = 0;

      for (const journal of journals) {
        currentY = addEntryHeader(journal);

        addTextBlock(journal.entry_text);

        const photos = imageUrls[journal.journal_id] ?? [];

        if (photos.length > 0) {
          if (currentY + 25 > pageHeight - 45) {
            currentY = addContinuationHeader();
          }

          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(12);
          pdf.setTextColor(210, 35, 125);
          pdf.text("PROGRESS PHOTOS", margin, currentY);

          currentY += 15;

          const gap = 12;
          const cellWidth = (contentWidth - gap) / 2;
          const maxImageHeight = 190;

          for (const photo of photos) {
            const jpeg = await imageUrlToJpeg(photo.url);
            const properties = pdf.getImageProperties(jpeg);

            const scale = Math.min(
              cellWidth / properties.width,
              maxImageHeight / properties.height
            );

            const width = properties.width * scale;
            const height = properties.height * scale;

            if (currentY + height > pageHeight - 45) {
              currentY = addContinuationHeader();
            }

            const photoIndex = photos.indexOf(photo);
            const column = photoIndex % 2;
            const x = margin + column * (cellWidth + gap);

            pdf.addImage(
              jpeg,
              "JPEG",
              x,
              currentY,
              width,
              height
            );

            if (column === 1 || photoIndex === photos.length - 1) {
              currentY += height + gap;
            }
          }
        }
      }

      pdf.save("Pink-Titans-Engineering-Journal-Archive.pdf");
      setSuccess("Your multi-page PDF archive was generated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not generate the PDF archive."
      );
    } finally {
      setExporting(false);
    }
  }

  function formatTime(minutes: number) {
    if (minutes < 60) return `${minutes} minutes`;

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return remainingMinutes
      ? `${hours} hr ${remainingMinutes} min`
      : `${hours} ${hours === 1 ? "hour" : "hours"}`;
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-5 py-10 text-white">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-pink-400">
              FRC Team 5719 · Pink Titans
            </p>
            <h1 className="mt-2 text-3xl font-bold">Journal Archive</h1>
            <p className="mt-2 text-zinc-400">
              A chronological record of the team&apos;s engineering work.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportJournalsPDF}
              disabled={exporting || loading || journals.length === 0}
              className="rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold hover:bg-pink-500 disabled:opacity-50"
            >
              {exporting ? "Generating PDF..." : "Export All Journals"}
            </button>

            <button
              onClick={loadJournals}
              disabled={loading || exporting}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-800 disabled:opacity-50"
            >
              Refresh Archive
            </button>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <p className="text-sm text-zinc-400">Total Entries</p>
            <p className="mt-1 text-2xl font-bold">{journals.length}</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <p className="text-sm text-zinc-400">Total Time Documented</p>
            <p className="mt-1 text-2xl font-bold">
              {Math.round(
                journals.reduce(
                  (total, journal) => total + journal.time_spent_minutes,
                  0
                ) / 60 * 10
              ) / 10}{" "}
              hrs
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-800 bg-red-950 p-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-800 bg-green-950 p-3 text-sm text-green-300">
            {success}
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-zinc-400">
            Loading journal archive...
          </p>
        ) : journals.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-10 text-center">
            <h2 className="text-xl font-semibold">No journal entries yet</h2>
            <p className="mt-2 text-zinc-400">
              Submitted engineering journals will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {journals.map((journal, index) => (
              <article
                key={journal.journal_id}
                className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900"
              >
                <div className="border-b border-zinc-800 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-pink-400">
                        Journal #{index + 1}
                      </p>
                      <h2 className="mt-1 text-xl font-bold">
                        {journal.task_title}
                      </h2>
                      <p className="mt-2 text-sm text-zinc-300">
                        {journal.member_name}
                      </p>
                    </div>

                    {isAdmin && (
                      <button
                        onClick={() => deleteJournal(journal)}
                        disabled={deletingId === journal.journal_id}
                        className="rounded-lg border border-red-800 px-3 py-2 text-sm text-red-300 hover:bg-red-950 disabled:opacity-50"
                      >
                        {deletingId === journal.journal_id
                          ? "Deleting..."
                          : "Delete Entry"}
                      </button>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-400">
                    <span>
                      Date:{" "}
                      {new Date(journal.submitted_at).toLocaleDateString(
                        "en-CA",
                        {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        }
                      )}
                    </span>
                    <span>
                      Time spent: {formatTime(journal.time_spent_minutes)}
                    </span>
                  </div>
                </div>

                <div className="space-y-5 p-5">
                  <div>
                    <h3 className="mb-2 font-semibold text-pink-300">
                      Task Completed
                    </h3>
                    <p className="whitespace-pre-wrap leading-relaxed text-zinc-300">
                      {journal.entry_text}
                    </p>
                  </div>

                  <div>
                    <h3 className="mb-3 font-semibold text-pink-300">
                      Progress Photos
                    </h3>

                    {imageUrls[journal.journal_id]?.length ? (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {imageUrls[journal.journal_id].map((image) => (
                          <a
                            key={image.path}
                            href={image.url}
                            target="_blank"
                            rel="noreferrer"
                            className="overflow-hidden rounded-lg border border-zinc-700"
                          >
                            <Image
                              src={image.url}
                              alt="Journal progress"
                              width={600}
                              height={192}
                              unoptimized
                              className="h-48 w-full object-cover transition hover:scale-105"
                            />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-zinc-500">
                        No images could be loaded.
                      </p>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
