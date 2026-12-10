
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type TeamUser = {
  user_id: string;
  full_name: string;
  email: string;
  status: "pending" | "active" | "suspended";
  created_at: string;
  roles: string[];
  departments: string[];
};

type AdminUsersResult = {
  data: TeamUser[] | null;
  error: { message: string } | null;
};

const roles = ["admin", "mentor", "senior", "member"];
const departments = ["mechanical", "business", "electrical", "programming"];

export default function AdminUsersPage() {
  const supabase = useMemo(() => createClient(), []);

  const [users, setUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const fetchUsers = useCallback(
    () => supabase.rpc("admin_list_users"),
    [supabase]
  );

  const applyUsersResult = useCallback(
    ({ data, error }: AdminUsersResult) => {
      if (error) {
        setError(error.message);
      } else {
        setUsers(data ?? []);
        setError("");
      }

      setLoading(false);
    },
    []
  );

  const loadUsers = useCallback(async () => {
    applyUsersResult(await fetchUsers());
  }, [applyUsersResult, fetchUsers]);

  useEffect(() => {
    let isMounted = true;

    void fetchUsers().then((result) => {
      if (isMounted) {
        applyUsersResult(result);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [applyUsersResult, fetchUsers]);

  async function updateAccount(userId: string, status: string) {
    setError("");

    const { error } = await supabase.rpc("admin_set_account_status", {
      target_user_id: userId,
      new_status: status,
    });

    if (error) {
      setError(error.message);
      return;
    }

    await loadUsers();
  }

  async function updateRole(
    userId: string,
    role: string,
    enabled: boolean
  ) {
    setError("");

    const { error } = await supabase.rpc("admin_set_user_role", {
      target_user_id: userId,
      target_role: role,
      enabled,
    });

    if (error) {
      setError(error.message);
      return;
    }

    await loadUsers();
  }

  async function updateDepartment(
    userId: string,
    department: string,
    enabled: boolean
  ) {
    setError("");

    const { error } = await supabase.rpc("admin_set_user_department", {
      target_user_id: userId,
      target_department: department,
      enabled,
    });

    if (error) {
      setError(error.message);
      return;
    }

    await loadUsers();
  }

  const filteredUsers = users.filter((user) =>
    `${user.full_name} ${user.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const pendingCount = users.filter(
    (user) => user.status === "pending"
  ).length;

  const activeCount = users.filter(
    (user) => user.status === "active"
  ).length;

  return (
    <main className="min-h-screen bg-[#090909] text-white p-6 md:p-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-800 pb-6">
        <div>
          <Link href="/dashboard" className="text-pink-500 font-bold text-xl">
            TITANTASKS
          </Link>
          <h1 className="text-3xl font-bold mt-5">Team management</h1>
          <p className="text-gray-400 mt-2">
            Manage Pink Titans accounts, permissions and departments.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="rounded-lg border border-gray-700 px-4 py-2 hover:border-pink-500"
        >
          Back to dashboard
        </Link>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
        <div className="bg-[#171717] border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Total accounts</p>
          <p className="text-3xl font-bold mt-2">{users.length}</p>
        </div>

        <div className="bg-[#171717] border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Pending approval</p>
          <p className="text-3xl font-bold text-yellow-400 mt-2">
            {pendingCount}
          </p>
        </div>

        <div className="bg-[#171717] border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Active members</p>
          <p className="text-3xl font-bold text-green-400 mt-2">
            {activeCount}
          </p>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
          <h2 className="text-xl font-bold">Registered members</h2>

          <button
            onClick={loadUsers}
            className="rounded-lg border border-gray-700 px-4 py-2 hover:border-pink-500"
          >
            Refresh
          </button>
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="w-full bg-[#171717] border border-gray-700 rounded-lg p-3 mb-6 outline-none focus:border-pink-500"
        />

        {error && (
          <div className="bg-red-950 border border-red-800 rounded-lg p-4 mb-5 text-red-200">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-gray-400">Loading team members...</p>
        ) : filteredUsers.length === 0 ? (
          <p className="text-gray-400">No matching accounts found.</p>
        ) : (
          <div className="space-y-5">
            {filteredUsers.map((user) => (
              <article
                key={user.user_id}
                className="bg-[#171717] border border-gray-800 rounded-xl p-5"
              >
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold">
                      {user.full_name || "Unnamed member"}
                    </h3>
                    <p className="text-gray-400 text-sm">{user.email}</p>
                    <p className="text-gray-500 text-xs mt-2">
                      Joined: {new Date(user.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        user.status === "active"
                          ? "bg-green-950 text-green-300"
                          : user.status === "pending"
                          ? "bg-yellow-950 text-yellow-300"
                          : "bg-red-950 text-red-300"
                      }`}
                    >
                      {user.status.toUpperCase()}
                    </span>

                    {user.status === "pending" && (
                      <button
                        onClick={() => updateAccount(user.user_id, "active")}
                        className="bg-pink-600 hover:bg-pink-500 rounded-lg px-4 py-2 text-sm font-semibold"
                      >
                        Approve account
                      </button>
                    )}

                    {user.status === "active" && (
                      <button
                        onClick={() =>
                          updateAccount(user.user_id, "suspended")
                        }
                        className="border border-red-800 text-red-300 hover:bg-red-950 rounded-lg px-4 py-2 text-sm"
                      >
                        Suspend account
                      </button>
                    )}

                    {user.status === "suspended" && (
                      <button
                        onClick={() => updateAccount(user.user_id, "active")}
                        className="border border-green-800 text-green-300 hover:bg-green-950 rounded-lg px-4 py-2 text-sm"
                      >
                        Reactivate account
                      </button>
                    )}
                  </div>
                </div>

                <div className="border-t border-gray-800 mt-5 pt-5">
                  <h4 className="font-semibold text-sm mb-3">
                    Permission roles
                  </h4>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {roles.map((role) => (
                      <label
                        key={role}
                        className="flex items-center gap-2 text-sm text-gray-300 capitalize"
                      >
                        <input
                          type="checkbox"
                          checked={user.roles?.includes(role) ?? false}
                          onChange={(e) =>
                            updateRole(user.user_id, role, e.target.checked)
                          }
                          className="accent-pink-500"
                        />
                        {role}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="border-t border-gray-800 mt-5 pt-5">
                  <h4 className="font-semibold text-sm mb-3">
                    Departments
                  </h4>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {departments.map((department) => (
                      <label
                        key={department}
                        className="flex items-center gap-2 text-sm text-gray-300 capitalize"
                      >
                        <input
                          type="checkbox"
                          checked={
                            user.departments?.includes(department) ?? false
                          }
                          onChange={(e) =>
                            updateDepartment(
                              user.user_id,
                              department,
                              e.target.checked
                            )
                          }
                          className="accent-pink-500"
                        />
                        {department}
                      </label>
                    ))}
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
