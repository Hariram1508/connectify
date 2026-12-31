import { MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="ping-bg flex min-h-screen flex-col items-center justify-center p-6 text-center text-white">
      <div className="max-w-md rounded-2xl border border-white/10 bg-white/[0.06] p-8 shadow-2xl backdrop-blur-xl">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-purple-400 to-violet-600 shadow-lg">
          <MessageCircle size={30} />
        </div>
        <h1 className="text-5xl font-bold tracking-tight">404</h1>
        <p className="mt-2 text-sm text-slate-300">
          This page doesn't exist or may have been moved.
        </p>
        <Link
          to="/chat"
          className="mt-6 inline-block rounded-xl bg-gradient-to-r from-purple-400 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          Back to Connectify
        </Link>
      </div>
    </div>
  );
}
