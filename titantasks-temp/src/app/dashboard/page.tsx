
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const roleOrder = ["admin", "mentor", "senior", "member"] as const;

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, status")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    redirect("/pending");
  }

  if (profile.status !== "active") {
    redirect("/pending");
  }

  const { data: roleRecords } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  const roles = roleRecords?.map((record) => record.role) ?? [];

  const effectiveRole =
    roleOrder.find((role) => roles.includes(role)) ?? "member";

  return (
    <main className="min-h-screen bg-[#090909] text-white p-8">
      <header className="border-b border-gray-800 pb-6">
        <p className="text-pink-500 font-bold text-xl">TITANTASKS</p>
        <h1 className="text-3xl font-bold mt-6">
          Welcome, {profile.full_name || "Team Member"}.
        </h1>
        <p className="text-gray-400 mt-2">
          FRC Team 5719 | Pink Titans
        </p>
      </header>

      <section className="mt-10">
        <p className="text-gray-400 text-sm uppercase tracking-wider">
          Your permission level
        </p>

        <p className="text-2xl font-bold text-pink-400 mt-2 capitalize">
          {effectiveRole}
        </p>

        <p className="text-gray-500 mt-6">
          Your team workspace is ready. Task management and
          engineering journals are coming next.
        </p>
      </section>
    </main>
  );
}
