"use client";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { TEMPLATES } from "@/lib/data";
import { visionLibrary, localGenerate, langToBoard } from "@/lib/openui";
import { useBoardStore } from "@/store/useBoardStore";
import { btnPrimary } from "@/components/BottomSheet";
import { useToast } from "@/components/AppShell";
import { haptic } from "@/lib/native";

const Renderer = dynamic(
  () => import("@openuidev/react-lang").then(m => m.Renderer),
  { ssr: false, loading: () => <div className="h-52 animate-pulse rounded-[20px] bg-[var(--bg)]" /> }
);

const TEMPLATE_FOCUS: Record<string, string[]> = {
  reset: ["Health", "Home", "Creativity"],
  career: ["Career", "Learning"],
  money: ["Money", "Home"],
  health: ["Health", "Creativity"],
  travel: ["Travel", "Learning"],
  love: ["Love", "Home"],
};

export default function TemplatesPage() {
  const router = useRouter();
  const toast = useToast();
  const addBoardWithItems = useBoardStore(s => s.addBoardWithItems);

  const generated = useMemo(
    () =>
      TEMPLATES.map(t => {
        const focus = TEMPLATE_FOCUS[t.id] ?? ["Career", "Health"];
        const { lang } = localGenerate({ theme: t.title, focus, vibe: t.subtitle.toLowerCase() });
        return { template: t, lang };
      }),
    []
  );

  const start = (title: string, lang: string) => {
    const { board, items } = langToBoard(lang, title);
    addBoardWithItems(board, items);
    haptic();
    toast(`${title} added`);
    router.push(`/board?id=${board.id}`);
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-36 safe-t">
      <header className="py-5">
        <p className="font-type text-[11px] uppercase tracking-[.25em] text-[#8a5a32] dark:text-[#e8c9a0]">
          ready-made layouts
        </p>
        <h1 className="font-display text-4xl font-black italic">Templates</h1>
        <p className="mt-1 text-[var(--muted)]">
          Pick a layout to start with, then edit every card however you like.
        </p>
      </header>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {generated.map(({ template: t, lang }) => (
          <article
            key={t.id}
            className="flex flex-col overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--surface)] p-4 card-shadow"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-2xl" aria-hidden>{t.emoji}</span>
                <div>
                  <h2 className="font-display text-xl font-bold italic leading-tight">{t.title}</h2>
                  <p className="text-xs text-[var(--muted)]">{t.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => start(t.title, lang)}
                className={`${btnPrimary} shrink-0 text-sm`}
                aria-label={`Use ${t.title} template`}
              >
                Use template
              </button>
            </div>
            <div className="pointer-events-none max-h-[380px] overflow-hidden rounded-[22px]">
              <div className="origin-top scale-[0.82] -mb-16">
                <Renderer response={lang} library={visionLibrary} />
              </div>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
