
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("status")
      .eq("id", user!.id)
      .single();

    if (profileError || !profile || profile.status !== "active") {
      await supabase.auth.signOut();
      setMessage(
        profile?.status === "suspended"
          ? "Your account has been suspended. Contact an administrator."
          : "Your account is awaiting administrator approval."
      );
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#090909] flex items-center justify-center px-6 py-12 text-white">
      <div className="w-full max-w-md">
        <Link href="/" className="text-pink-500 font-bold text-2xl">
          TITANTASKS
        </Link>

        <h1 className="text-3xl font-bold mt-10 mb-2">
          Welcome back.
        </h1>

        <p className="text-gray-400 mb-8">
          Sign in to your Pink Titans workspace.
        </p>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm mb-2">Email address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg bg-[#181818] border border-gray-700 p-3 outline-none focus:border-pink-500"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Password</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg bg-[#181818] border border-gray-700 p-3 outline-none focus:border-pink-500"
              placeholder="Your password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-pink-600 hover:bg-pink-500 disabled:opacity-50 p-3 font-semibold transition"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        {message && (
          <p className="mt-5 rounded-lg bg-[#181818] border border-gray-700 p-4 text-sm text-gray-200">
            {message}
          </p>
        )}

        <p className="text-sm text-gray-400 mt-8 text-center">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="text-pink-400 hover:underline">
            Register
          </Link>
        </p>
      </div>
    </main>
  );
}
