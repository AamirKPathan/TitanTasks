
import Link from "next/link";

export default function PendingPage() {
  return (
    <main className="min-h-screen bg-[#090909] flex items-center justify-center px-6 text-white">
      <div className="max-w-md text-center">
        <p className="text-pink-500 font-bold text-2xl">TITANTASKS</p>

        <div className="mt-10 rounded-2xl border border-gray-800 bg-[#141414] p-8">
          <div className="text-4xl mb-5">⏳</div>

          <h1 className="text-2xl font-bold mb-3">
            Awaiting approval
          </h1>

          <p className="text-gray-400 leading-relaxed">
            Your account has been created, but a Pink Titans
            administrator must approve it before you can access
            the team workspace.
          </p>

          <p className="text-gray-500 text-sm mt-6">
            Please contact a team administrator if you have questions.
          </p>

          <Link
            href="/login"
            className="inline-block mt-8 text-pink-400 hover:underline"
          >
            Return to login
          </Link>
        </div>
      </div>
    </main>
  );
}
