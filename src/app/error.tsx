"use client";
import Link from "next/link";
import { RotateCcw, Home } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[75dvh] w-full max-w-md flex-col items-center justify-center px-4 text-center safe-t">
      <div className="relative w-full rounded-[28px] border border-[var(--line)] bg-[var(--surface)] p-8 card-shadow">
        <span className="washi" aria-hidden />
        <p className="text-5xl" aria-hidden>📎</p>
        <p className="font-type mt-3 text-[11px] uppercase tracking-[.25em] text-[#8a5a32] dark:text-[#e8c9a0]">
          oops · paper jam
        </p>
        <h1 className="font-display mt-2 text-3xl font-black italic">
          Something tore a little
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Your boards are safely saved on this device. Try refreshing this page or head back home.
        </p>
        {error?.digest && (
          <p className="font-type mt-3 text-[11px] text-[var(--muted)]">
            ref: {error.digest}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-2">
          <button
            onClick={reset}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#b5522f] px-5 font-extrabold text-white shadow active:scale-[.98]"
          >
            <RotateCcw size={18} /> Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--bg)] px-4 font-bold active:scale-[.98]"
          >
            <Home size={18} /> Back to my boards
          </Link>
        </div>
      </div>
    </main>
  );
}
