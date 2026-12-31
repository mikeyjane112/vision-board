"use client";
import { useRouter } from "next/navigation";
import { TEMPLATES, boardFromTemplate } from "@/lib/data";
import { useBoardStore, itemsFor } from "@/store/useBoardStore";
import { ItemView, boardBgStyle } from "@/components/ItemView";
import { useToast } from "@/components/AppShell";
import { haptic } from "@/lib/native";
export default function TemplatesPage() {
  const router = useRouter(); const toast = useToast();
  const addBoardWithItems = useBoardStore(s => s.addBoardWithItems);
  const start = (t: typeof TEMPLATES[number]) => { const { board, items } = boardFromTemplate(t);
    addBoardWithItems(board, items); haptic(); toast(`${t.emoji} ${t.title} pinned — make it yours`);
    router.push(`/board?id=${board.id}`); };
  return (<main className="mx-auto w-full max-w-5xl px-4 pb-36 safe-t">
    <header className="py-5"><p className="font-type text-[11px] uppercase tracking-[.25em] text-[#8a5a32] dark:text-[#e8c9a0]">start in 30 seconds</p>
      <h1 className="font-display text-4xl font-black italic">Templates</h1>
      <p className="mt-1 text-[var(--muted)]">Pre-decorated scrapbook boards — tap one and it&apos;s yours to rearrange.</p></header>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {TEMPLATES.map(t => { const preview = boardFromTemplate(t); const bg = boardBgStyle(preview.board.background);
        return (<button key={t.id} onClick={() => start(t)} className="overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)] text-left card-shadow active:scale-[.98]"
          aria-label={`Start ${t.title} template`}>
          <div className={`relative aspect-[3/4] overflow-hidden ${bg.className}`} style={bg.style}>
            {itemsFor(preview.items, preview.board.id).slice(0, 5).map(i => (
              <div key={i.id} className="absolute" style={{ left: `${(i.x/390)*100}%`, top: `${(i.y/700)*100}%`, width: `${(i.w/390)*100}%`, height: `${(i.h/700)*100}%`, transform: `rotate(${i.rotation}deg)` }}>
                <ItemView item={i} /></div>))}
          </div>
          <div className="p-3"><span className="text-2xl" aria-hidden>{t.emoji}</span>
            <span className="font-display block text-lg font-bold italic">{t.title}</span>
            <span className="text-[13px] text-[var(--muted)]">{t.subtitle}</span></div></button>); })}
    </div>
  </main>);
}
