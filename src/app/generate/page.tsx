"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { ArrowLeft, LayoutTemplate, Pin, RefreshCw } from "lucide-react";
import { visionLibrary, localGenerate, langToBoard } from "@/lib/openui";
import { useBoardStore } from "@/store/useBoardStore";
import { btnPrimary, btnSoft, inputCls } from "@/components/BottomSheet";
import { useToast } from "@/components/AppShell";

const Renderer = dynamic(
  () => import("@openuidev/react-lang").then(m => m.Renderer),
  { ssr: false, loading: () => <p className="p-6 text-center font-hand text-2xl">Building layout…</p> }
);

const FOCUS = ["Career", "Money", "Health", "Travel", "Love", "Home", "Learning", "Creativity"];

export default function GeneratePage() {
  const router = useRouter();
  const toast = useToast();
  const addBoardWithItems = useBoardStore(s => s.addBoardWithItems);
  const [theme, setTheme] = useState("Next chapter");
  const [focus, setFocus] = useState<string[]>(["Career", "Health", "Travel"]);
  const [vibe, setVibe] = useState("keeps showing up");
  const [lang, setLang] = useState("");
  const [streamed, setStreamed] = useState("");
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const reveal = (full: string) => {
    setStreamed("");
    let i = 0;
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      i += 120;
      setStreamed(full.slice(0, i));
      if (i >= full.length && timer.current) clearInterval(timer.current);
    }, 30);
  };

  const buildLayout = () => {
    setBusy(true);
    const { lang: l } = localGenerate({ theme, focus, vibe });
    setLang(l);
    reveal(l);
    setBusy(false);
  };

  const useBoard = () => {
    const { board, items } = langToBoard(lang, theme);
    addBoardWithItems(board, items);
    toast("Board added to your collection");
    router.push(`/board?id=${board.id}`);
  };

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-36 safe-t">
      <header className="flex items-center gap-3 py-4">
        <Link
          href="/"
          aria-label="Back to boards"
          className="grid h-11 w-11 place-items-center rounded-full border border-[var(--line)] bg-[var(--surface)]"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="font-display text-3xl font-black italic">Board builder</h1>
          <p className="text-sm text-[var(--muted)]">
            Pick your focus areas and get a ready-to-edit layout.
          </p>
        </div>
      </header>
      <section className="rounded-[28px] border border-[var(--line)] bg-[var(--surface)] p-5 card-shadow">
        <label className="block text-sm font-extrabold">
          Board title
          <input
            className={`${inputCls} mt-1`}
            value={theme}
            onChange={e => setTheme(e.target.value)}
            maxLength={60}
            placeholder="e.g. Next chapter"
          />
        </label>
        <fieldset className="mt-5">
          <legend className="text-sm font-extrabold">Pick up to 3 focus areas</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {FOCUS.map(f => {
              const on = focus.includes(f);
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFocus(on ? focus.filter(x => x !== f) : [...focus.slice(-2), f])}
                  className={`min-h-11 rounded-full px-4 font-bold ${
                    on ? "bg-[#b5522f] text-white" : "border border-[var(--line)] bg-[var(--bg)]"
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>
        </fieldset>
        <label className="mt-5 block text-sm font-extrabold">
          Reminder line (optional)
          <input
            className={`${inputCls} mt-1`}
            value={vibe}
            onChange={e => setVibe(e.target.value)}
            maxLength={70}
          />
        </label>
        <button className={`${btnPrimary} mt-5 w-full text-lg`} disabled={busy} onClick={buildLayout}>
          <LayoutTemplate className="mr-1 inline" size={19} />{" "}
          {busy ? "Building…" : lang ? "Rebuild layout" : "Build layout"}
        </button>
      </section>
      {streamed && (
        <section className="mt-6" aria-label="Board layout preview">
          <Renderer response={streamed} library={visionLibrary} isStreaming={streamed.length < lang.length} />
          <p className="mt-3 text-center text-xs font-semibold text-[var(--muted)]">
            Created locally on your device. Works offline.
          </p>
          <div className="mt-4 flex gap-2">
            <button className={`${btnPrimary} flex-1 text-lg`} onClick={useBoard}>
              <Pin className="mr-1 inline" size={18} /> Use this board
            </button>
            <button className={btnSoft} onClick={buildLayout} aria-label="Rebuild layout">
              <RefreshCw size={18} />
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
