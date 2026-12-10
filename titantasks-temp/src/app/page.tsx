
export default function Home() {
  return (
    <main className="min-h-screen bg-[#101014] text-white">
      <nav className="flex items-center justify-between border-b border-white/10 px-8 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-600 font-bold">
            T
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wide">
              Titan<span className="text-pink-500">Tasks</span>
            </h1>
            <p className="text-xs text-gray-400">FRC Team 5719</p>
          </div>
        </div>

        <span className="rounded-full border border-pink-500/30 px-4 py-2 text-sm text-pink-400">
          Development Preview
        </span>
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
            Your team&apos;s central hub for tasks, collaboration and engineering journals.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              title: "My Tasks",
              description: "View and manage your assigned tasks.",
              icon: "✓",
            },
            {
              title: "Engineering Journal",
              description: "Document your work and upload photographs.",
              icon: "▤",
            },
            {
              title: "Team Members",
              description: "Explore the Team 5719 organizational structure.",
              icon: "♙",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-[#19191f] p-6 transition hover:border-pink-500/50"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-pink-500/10 text-2xl text-pink-500">
                {item.icon}
              </div>
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-400">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-pink-500/20 bg-pink-500/5 p-8">
          <h3 className="text-xl font-semibold">Built for the Pink Titans.</h3>
          <p className="mt-2 text-sm text-gray-400">
            Assign responsibilities, track progress and preserve the engineering
            journey of FRC Team 5719.
          </p>
        </div>

        <footer className="mt-16 border-t border-white/10 pt-6 text-center text-xs text-gray-500">
          TitanTasks · FRC Team 5719 · Pink Titans
        </footer>
      </div>
    </main>
  );
}
