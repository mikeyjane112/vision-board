"use client";
import { useRouter } from "next/navigation";
import { TEMPLATES, boardFromTemplate } from "@/lib/data";
import { useBoardStore, itemsFor } from "@/store/useBoardStore";
import { BoardPreview } from "@/components/ItemView";
import { useToast } from "@/components/AppShell";
import { haptic } from "@/lib/native";
export default function TemplatesPage() {
  const router = useRouter(); const toast = useToast();
  const addBoardWithItems = useBoardStore(s => s.addBoardWithItems);
  const start = (t: typeof TEMPLATES[number]) => { const { board, items } = boardFromTemplate(t);
    addBoardWithItems(board, items); haptic(); toast(`Ho gaya — “${t.title}” tumhara hai, ab apna banao`);
    router.push(`/board?id=${board.id}`); };
  return (<main className="mx-auto w-full max-w-5xl px-4 pb-36 safe-t">
    <header className="py-5">
      <p className="font-type text-[11px] uppercase tracking-[.22em] text-[#8a5a32]">ready-made, par dil se</p>
      <h1 className="font-display text-[38px] font-black leading-tight">Templates</h1>
      <p className="mt-1 max-w-md text-[15px] leading-relaxed text-[var(--muted)]">
        Ye boards thode sajaye hue hain taaki khali page dekh ke darr na lage. Ek uthao, naam badlo, apni photo lagao — bas, tumhara ho gaya.
      </p></header>
    <div className="columns-2 gap-3.5 sm:columns-3 [&>*]:mb-3.5">
      {TEMPLATES.map((t, idx) => { const preview = boardFromTemplate(t);
        return (<button key={t.id} onClick={() => start(t)}
          className={`paper-card block w-full break-inside-avoid overflow-hidden rounded-[14px] text-left active:translate-y-px ${idx % 2 ? "rotate-[.6deg]" : "-rotate-[.6deg]"}`}
          aria-label={`Start ${t.title} template`}>
          <BoardPreview board={preview.board} items={itemsFor(preview.items, preview.board.id)} tilt={idx % 3 - 1} />
          <span className="block p-3">
            <span className="font-display block text-[19px] font-bold leading-tight">{t.title}</span>
            <span className="mt-0.5 block text-[13px] leading-snug text-[var(--muted)]">{t.subtitle}</span>
            <span className="font-hand mt-1 block text-[18px] leading-none text-[#a94e2c]">ye wala le loon?</span>
          </span></button>); })}
    </div>
    <p className="font-hand mt-2 text-center text-[21px] text-[var(--muted)]">pasand nahi aaya? Khali page bhi hai, neeche wale + mein.</p>
  </main>);
}
