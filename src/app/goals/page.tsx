"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useBoardStore } from "@/store/useBoardStore";
import { goalProgress } from "@/lib/canvas-math";
export default function GoalsPage() {
  const { boards, items, loaded, upsertItem } = useBoardStore();
  const goals = items.filter(i => i.type === "goal");
  const doneSteps = goals.reduce((a, g) => a + (g.content.steps ?? []).filter(s => s.done).length, 0);
  const totalSteps = goals.reduce((a, g) => a + (g.content.steps ?? []).length, 0);
  return (<main className="mx-auto w-full max-w-xl px-4 pb-36 safe-t">
    <header className="flex items-center gap-3 py-5">
      <Link href="/" aria-label="Back" className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border-[1.5px] border-[var(--line)] bg-[var(--surface)]"><ArrowLeft size={20}/></Link>
      <div><h1 className="font-display text-[32px] font-black leading-none">Chhote kadam</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">Saare boards ke goal cards, ek jagah.</p></div></header>

    {loaded && goals.length > 0 && (
      <section className="index-card relative rounded-[14px] py-4 pl-12 pr-5" aria-label="Progress so far">
        <span className="tape-corner -top-2.5 right-8 rotate-3" aria-hidden />
        <p className="font-hand text-[27px] leading-tight">
          {doneSteps === 0 ? "Abhi shuruaat hai — pehla tick sabse meetha hota hai."
            : doneSteps === totalSteps ? "Sab tick ho gaya. Party banti hai."
            : `${totalSteps} mein se ${doneSteps} kadam ho gaye. Dhire dhire, par ho raha hai.`}
        </p>
        <div className="mt-2 flex gap-1" aria-hidden>
          {Array.from({ length: Math.min(totalSteps, 24) }).map((_, i) => (
            <span key={i} className={`h-2.5 flex-1 rounded-[2px] ${i < doneSteps ? "bg-[#71855c]" : "bg-[var(--line)]"}`}
              style={{ transform: `rotate(${i % 2 ? 1.2 : -1.2}deg)` }} />))}
        </div>
      </section>)}

    {!loaded ? <div className="mt-4 h-40 animate-pulse rounded-[14px] bg-[var(--surface)]" />
    : goals.length === 0 ? <div className="paper-card relative mt-4 rounded-[14px] p-7 text-center">
        <span className="tape-corner -top-2.5 left-1/2 -translate-x-1/2 -rotate-2" aria-hidden />
        <h2 className="font-display text-[22px] font-bold">Abhi koi goal card nahi hai</h2>
        <p className="font-hand mx-auto mt-1 max-w-[28ch] text-[22px] leading-tight text-[#a94e2c]">board kholo, Add dabao, aur ek chhota sa goal chipka do — bada wala baad mein</p></div>
    : <ul className="mt-5 space-y-4">{goals.map((g, idx) => { const pct = goalProgress(g.content.steps);
        const board = boards.find(b => b.id === g.boardId);
        const date = g.content.targetDate ? new Date(g.content.targetDate + "T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "";
        return (<li key={g.id} className={`index-card relative rounded-[14px] py-4 pl-12 pr-4 ${idx % 2 ? "rotate-[.4deg]" : "-rotate-[.4deg]"}`}>
          <span className={`washi ${idx % 3 === 1 ? "washi-b" : idx % 3 === 2 ? "washi-c" : ""}`} style={{ width: 52, height: 16, top: -8 }} aria-hidden />
          <p className="font-type text-[10px] uppercase tracking-[.18em] text-[#8a5a32]">{g.content.category ?? "Goal"}{date ? ` · ${date} tak` : ""}</p>
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-[21px] font-bold leading-tight">{g.content.heading}</h2>
            <span className="font-hand shrink-0 -rotate-3 text-[22px] leading-none text-[#55663f]">{pct}%</span>
          </div>
          {board && <Link href={`/board?id=${board.id}`} className="text-sm font-bold text-[#a94e2c] underline decoration-dotted underline-offset-4">“{board.title}” board par hai</Link>}
          <ul className="mt-1">{(g.content.steps ?? []).map(s => (
            <li key={s.id}><button aria-pressed={s.done} className="flex min-h-11 items-center gap-2.5 text-left font-semibold leading-snug"
              onClick={() => upsertItem({ ...g, content: { ...g.content, steps: g.content.steps?.map(x => x.id === s.id ? { ...x, done: !x.done } : x) } })}>
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-[5px] border-2 text-[13px] ${s.done ? "border-[#71855c] bg-[#71855c] text-white" : "border-[#b98a5a] bg-[var(--paper)]"}`}>{s.done ? "✓" : ""}</span>
              <span className={s.done ? "line-through opacity-55" : ""}>{s.label}</span></button></li>))}</ul>
        </li>); })}</ul>}
  </main>);
}
