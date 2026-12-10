
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const supabase = createClient();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (fullName.trim().length < 2) {
      setMessage("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setMessage("Your password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage(
      "Registration successful! Your account is awaiting administrator approval. Check your email if confirmation is required."
    );
  }

  return (
    <main className="min-h-screen bg-[#090909] flex items-center justify-center px-6 py-12 text-white">
      <div className="w-full max-w-md">
        <Link href="/" className="text-pink-500 font-bold text-2xl">
          TITANTASKS
        </Link>

        <h1 className="text-3xl font-bold mt-10 mb-2">
          Join the team.
        </h1>

        <p className="text-gray-400 mb-8">
          Create your Pink Titans account.
        </p>

        <form onSubmit={handleSignup} className="space-y-5">
          <div>
            <label className="block text-sm mb-2">Full name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg bg-[#181818] border border-gray-700 p-3 outline-none focus:border-pink-500"
              placeholder="Your full name"
            />
          </div>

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
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg bg-[#181818] border border-gray-700 p-3 outline-none focus:border-pink-500"
              placeholder="At least 8 characters"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-pink-600 hover:bg-pink-500 disabled:opacity-50 p-3 font-semibold transition"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        {message && (
          <p className="mt-5 rounded-lg bg-[#181818] border border-gray-700 p-4 text-sm text-gray-200">
            {message}
          </p>
        )}

        <p className="text-sm text-gray-400 mt-8 text-center">
          Already registered?{" "}
          <Link href="/login" className="text-pink-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
