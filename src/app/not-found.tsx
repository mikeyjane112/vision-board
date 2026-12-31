import Link from "next/link";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[75dvh] w-full max-w-md flex-col items-center justify-center px-4 text-center safe-t">
      <div className="relative w-full rounded-[28px] border border-[var(--line)] bg-[var(--surface)] p-8 card-shadow">
        <span className="washi" aria-hidden />
        <p className="text-5xl" aria-hidden>🗺️</p>
        <p className="font-type mt-3 text-[11px] uppercase tracking-[.25em] text-[#8a5a32] dark:text-[#e8c9a0]">
          404 · page missing
        </p>
        <h1 className="font-display mt-2 text-3xl font-black italic">
          This page wandered off
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          We couldn&apos;t find that scrapbook page. Your boards are waiting back home.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#b5522f] px-5 font-extrabold text-white shadow active:scale-[.98]"
        >
          <Home size={18} /> Back to my boards
        </Link>
      </div>
    </main>
  );
}
