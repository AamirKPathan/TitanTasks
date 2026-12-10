import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const roleOrder = ["admin", "mentor", "senior", "member"] as const;

const roleDescriptions = {
  admin: "Oversee the entire team, manage accounts and monitor engineering progress.",
  mentor: "Guide the team, create tasks and monitor delegated work.",
  senior: "Manage your assigned work and delegate subtasks to team members.",
  member: "Stay on top of your assignments, deadlines and engineering journals.",
};

const roleActions = {
  admin: [
    {
      title: "Task Management",
      description: "View all active tasks, deadlines and journal submissions.",
      href: "/admin/tasks",
    },
    {
      title: "Manage Members",
      description: "Approve accounts and manage roles and departments.",
      href: "/admin/users",
    },
    {
      title: "Team Directory",
      description: "Explore the entire active team.",
      href: "/team",
    },
    {
      title: "Journal Archive",
      description: "Review submitted engineering journals.",
      href: "/journal/archive",
    },
  ],
  mentor: [
    {
      title: "My Tasks",
      description: "Create and monitor your team's assignments.",
      href: "/tasks",
    },
    {
      title: "Team Directory",
      description: "Find team members and their departments.",
      href: "/team",
    },
    {
      title: "Journal Archive",
      description: "Review engineering journal submissions.",
      href: "/journal/archive",
    },
  ],
  senior: [
    {
      title: "My Tasks",
      description: "Manage your assignments and delegated subtasks.",
      href: "/tasks",
    },
    {
      title: "Engineering Journal",
      description: "Document your progress and upload photographs.",
      href: "/journal",
    },
    {
      title: "Team Directory",
      description: "Find teammates across departments.",
      href: "/team",
    },
  ],
  member: [
    {
      title: "My Tasks",
      description: "View your assigned tasks and deadlines.",
      href: "/tasks",
    },
    {
      title: "Engineering Journal",
      description: "Record your work and submit engineering journals.",
      href: "/journal",
    },
    {
      title: "Journal Archive",
      description: "Browse submitted engineering journals.",
      href: "/journal/archive",
    },
  ],
};

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, status")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || profile.status !== "active") {
    redirect("/pending");
  }

  const [{ data: roleRecords }, { data: departments }] =
    await Promise.all([
      supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id),
      supabase
        .from("user_departments")
        .select("department")
        .eq("user_id", user.id),
    ]);

  const roles = roleRecords?.map((record) => record.role) ?? [];

  const effectiveRole =
    roleOrder.find((role) => roles.includes(role)) ?? "member";

  const { data: visibleTasks } = await supabase
    .from("tasks")
    .select("id, title, status, due_date, created_by")
    .is("deleted_at", null);

  const { data: assignments } = await supabase
    .from("task_assignments")
    .select("task_id")
    .eq("user_id", user.id);

  const tasks = visibleTasks ?? [];
  const assignedIds = new Set(
    assignments?.map((assignment) => assignment.task_id) ?? []
  );

  const myTasks = tasks.filter((task) => assignedIds.has(task.id));
  const completedTasks = myTasks.filter(
    (task) => task.status === "completed"
  );
  const inProgressTasks = myTasks.filter(
    (task) => task.status === "in_progress"
  );

  const overdueTasks = myTasks.filter(
    (task) =>
      task.due_date &&
      task.status !== "completed" &&
      new Date(task.due_date + "T23:59:59") < new Date()
  );

  const departmentNames = departments?.map((item) =>
    item.department.charAt(0).toUpperCase() +
    item.department.slice(1)
  ) ?? [];

  const actions = roleActions[effectiveRole];
  const description = roleDescriptions[effectiveRole];

  return (
    <main className="min-h-screen bg-[#101014] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-7">
          <Link href="/" className="text-xl font-bold tracking-wide">
            Titan<span className="text-pink-500">Tasks</span>
            <p className="text-xs font-normal text-zinc-500">
              FRC Team 5719 · Pink Titans
            </p>
          </Link>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/"
              className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:border-pink-500"
            >
              Home
            </Link>
            <Link
              href="/tasks"
              className="rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold hover:bg-pink-500"
            >
              My Tasks
            </Link>
          </div>
        </header>

        <section className="mt-10 rounded-2xl border border-pink-500/20 bg-gradient-to-br from-pink-500/10 to-transparent p-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-pink-400">
            {effectiveRole} workspace
          </p>

          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            Welcome, {profile.full_name || "Team Member"}.
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
            {description}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {roles.map((role) => (
              <span
                key={role}
                className="rounded-full border border-pink-500/20 bg-pink-500/10 px-3 py-1 text-xs text-pink-300"
              >
                {role.charAt(0).toUpperCase() + role.slice(1)}
              </span>
            ))}

            {departmentNames.map((department) => (
              <span
                key={department}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-300"
              >
                {department}
              </span>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-4">
            <h2 className="text-xl font-bold">Your activity</h2>
            <p className="mt-1 text-sm text-zinc-500">
              A snapshot of your assigned work.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Assigned tasks",
                value: myTasks.length,
                color: "text-white",
              },
              {
                label: "In progress",
                value: inProgressTasks.length,
                color: "text-blue-400",
              },
              {
                label: "Completed",
                value: completedTasks.length,
                color: "text-green-400",
              },
              {
                label: "Overdue",
                value: overdueTasks.length,
                color: "text-red-400",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-white/10 bg-[#19191f] p-5"
              >
                <p className="text-sm text-zinc-400">{stat.label}</p>
                <p className={`mt-2 text-3xl font-bold ${stat.color}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="mb-5 text-xl font-bold">
            Your workspace
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {actions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="group rounded-2xl border border-white/10 bg-[#19191f] p-6 transition hover:-translate-y-1 hover:border-pink-500/50"
              >
                <h3 className="text-lg font-semibold group-hover:text-pink-400">
                  {action.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  {action.description}
                </p>

                <p className="mt-5 text-sm font-semibold text-pink-400">
                  Open section →
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-white/10 bg-[#19191f] p-6">
          <h2 className="font-semibold">Quick access</h2>

          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/journal"
              className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:border-pink-500"
            >
              Submit Journal
            </Link>

            <Link
              href="/team"
              className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:border-pink-500"
            >
              Team Directory
            </Link>

            <Link
              href="/journal/archive"
              className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:border-pink-500"
            >
              Journal Archive
            </Link>
          </div>
        </section>

        <footer className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-zinc-600">
          TitanTasks · FRC Team 5719 · Pink Titans
        </footer>
      </div>
    </main>
  );
}
