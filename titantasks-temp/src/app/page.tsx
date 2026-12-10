import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("status")
      .eq("id", user.id)
      .maybeSingle();

    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);

    isAdmin =
      profile?.status === "active" &&
      (roles ?? []).some((role) => role.role === "admin");
  }

  const cards = [
    {
      title: "My Tasks",
      description: "View assignments, deadlines, and delegated work.",
      icon: "✓",
      href: "/tasks",
    },
    {
      title: "Engineering Journal",
      description: "Document your work and submit progress reports.",
      icon: "✎",
      href: "/journal",
    },
    {
      title: "Journal Archive",
      description: "Browse submitted engineering journals.",
      icon: "▤",
      href: "/journal/archive",
    },
    {
      title: "Team Members",
      description: "Explore the Team 5719 organizational structure.",
      icon: "♙",
      href: "/team",
    },
  ];

  const adminCards = [
    {
      title: "Manage Tasks",
      description: "Monitor assignments, deadlines and journal submissions.",
      icon: "☷",
      href: "/admin/tasks",
    },
    {
      title: "Manage Team Members",
      description: "Approve accounts and manage roles and departments.",
      icon: "♙",
      href: "/admin/users",
    },
  ];

  return (
    <main className="min-h-screen bg-[#101014] text-white">
      <nav className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-8 py-5">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-600 font-bold">
            T
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wide">
              Titan<span className="text-pink-500">Tasks</span>
            </h1>
            <p className="text-xs text-gray-400">FRC Team 5719</p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          {user ? (
            <Link
              href="/dashboard"
              className="rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold transition hover:bg-pink-500"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-white/15 px-4 py-2 text-sm hover:border-pink-500"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold hover:bg-pink-500"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-8 py-12">
        <div className="mb-10">
          <p className="mb-2 text-sm font-medium text-pink-500">
            FRC TEAM 5719
          </p>
          <h2 className="text-4xl font-bold">
            Welcome to TitanTasks.
          </h2>
          <p className="mt-3 text-gray-400">
            Your team&apos;s central hub for tasks, collaboration and
            engineering journals.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="group rounded-2xl border border-white/10 bg-[#19191f] p-6 transition hover:-translate-y-1 hover:border-pink-500/50 hover:bg-[#202027]"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-pink-500/10 text-2xl text-pink-500 transition group-hover:bg-pink-500/20">
                {item.icon}
              </div>
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-400">
                {item.description}
              </p>
              <p className="mt-5 text-sm font-semibold text-pink-500">
                Open section →
              </p>
            </Link>
          ))}
        </div>

        {isAdmin && (
          <section className="mt-12">
            <div className="mb-5">
              <p className="text-sm font-medium uppercase tracking-widest text-pink-500">
                Administration
              </p>
              <h3 className="mt-2 text-2xl font-bold">
                Team Management
              </h3>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {adminCards.map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group rounded-2xl border border-pink-500/20 bg-pink-500/5 p-6 transition hover:border-pink-500/60 hover:bg-pink-500/10"
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-pink-500/10 text-2xl text-pink-400">
                    {item.icon}
                  </div>
                  <h4 className="text-lg font-semibold">{item.title}</h4>
                  <p className="mt-2 text-sm leading-6 text-gray-400">
                    {item.description}
                  </p>
                  <p className="mt-5 text-sm font-semibold text-pink-400">
                    Open administration →
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-12 rounded-2xl border border-pink-500/20 bg-pink-500/5 p-8">
          <h3 className="text-xl font-semibold">
            Built for the Pink Titans.
          </h3>
          <p className="mt-2 text-sm text-gray-400">
            Assign responsibilities, track progress and preserve the
            engineering journey of FRC Team 5719.
          </p>
        </div>

        <footer className="mt-16 border-t border-white/10 pt-6 text-center text-xs text-gray-500">
          TitanTasks · FRC Team 5719 · Pink Titans
        </footer>
      </div>
    </main>
  );
}
