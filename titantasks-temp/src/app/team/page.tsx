"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type TeamMember = {
  user_id: string;
  full_name: string;
  roles: string[];
  departments: string[];
};

const departmentNames: Record<string, string> = {
  mechanical: "Mechanical",
  business: "Business",
  electrical: "Electrical",
  programming: "Programming",
};

const roleNames: Record<string, string> = {
  admin: "Admin",
  mentor: "Mentor",
  senior: "Senior",
  member: "Member",
};

export default function TeamDirectoryPage() {
  const supabase = useMemo(() => createClient(), []);

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error } = await supabase.rpc("list_team_directory");

    if (error) {
      setError(error.message);
      setMembers([]);
    } else {
      setMembers((data ?? []) as TeamMember[]);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadMembers();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadMembers]);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return members.filter((member) => {
      const matchesSearch =
        !query ||
        member.full_name.toLowerCase().includes(query) ||
        member.roles.some((role) => role.includes(query)) ||
        member.departments.some((dept) => dept.includes(query));

      const matchesDepartment =
        department === "all" ||
        member.departments.includes(department);

      return matchesSearch && matchesDepartment;
    });
  }, [members, search, department]);

  const departmentCounts = useMemo(() => {
    return Object.fromEntries(
      Object.keys(departmentNames).map((key) => [
        key,
        members.filter((member) =>
          member.departments.includes(key)
        ).length,
      ])
    );
  }, [members]);

  return (
    <main className="min-h-screen bg-[#101014] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="text-sm text-pink-400 hover:text-pink-300"
            >
              ← Back to Home
            </Link>
            <p className="mt-5 text-sm font-semibold uppercase tracking-widest text-pink-500">
              FRC Team 5719
            </p>
            <h1 className="mt-2 text-3xl font-bold">
              Team Directory
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Meet the people behind the Pink Titans.
            </p>
          </div>

          <button
            onClick={loadMembers}
            disabled={loading}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:border-pink-500 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-white/10 bg-[#19191f] p-5">
            <p className="text-sm text-zinc-400">Total members</p>
            <p className="mt-2 text-3xl font-bold">{members.length}</p>
          </div>

          {Object.entries(departmentNames).map(([key, name]) => (
            <div
              key={key}
              className="rounded-xl border border-white/10 bg-[#19191f] p-5"
            >
              <p className="text-sm text-zinc-400">{name}</p>
              <p className="mt-2 text-3xl font-bold text-pink-400">
                {departmentCounts[key] ?? 0}
              </p>
            </div>
          ))}
        </div>

        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search members..."
            className="rounded-lg border border-zinc-700 bg-[#19191f] px-4 py-3 text-sm outline-none focus:border-pink-500"
          />

          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-[#19191f] px-4 py-3 text-sm"
          >
            <option value="all">All departments</option>
            {Object.entries(departmentNames).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-white/10 bg-[#19191f] p-10 text-center text-zinc-400">
            Loading team members...
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#19191f] p-10 text-center">
            <p className="font-semibold">No members found.</p>
            <p className="mt-2 text-sm text-zinc-400">
              Try changing your search or department filter.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMembers.map((member) => (
              <div
                key={member.user_id}
                className="rounded-2xl border border-white/10 bg-[#19191f] p-6 transition hover:border-pink-500/40"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pink-500/15 text-xl font-bold text-pink-400">
                    {member.full_name.trim()
                      ? member.full_name.trim().charAt(0).toUpperCase()
                      : "?"}
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">
                      {member.full_name || "Unnamed member"}
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      {member.roles.length > 0
                        ? member.roles
                            .map((role) => roleNames[role] ?? role)
                            .join(" · ")
                        : "Team member"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-white/10 pt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Departments
                  </p>

                  {member.departments.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {member.departments.map((dept) => (
                        <span
                          key={dept}
                          className="rounded-full border border-pink-500/20 bg-pink-500/10 px-3 py-1 text-xs text-pink-300"
                        >
                          {departmentNames[dept] ?? dept}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-zinc-500">
                      No department assigned
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="mt-8 text-center text-xs text-zinc-600">
          Showing {filteredMembers.length} of {members.length} active team members
        </p>
      </div>
    </main>
  );
}
