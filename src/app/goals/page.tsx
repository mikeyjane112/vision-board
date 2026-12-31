"use client";
import Link from "next/link";
import { ArrowLeft, Target } from "lucide-react";
import { useBoardStore } from "@/store/useBoardStore";
import { goalProgress } from "@/lib/canvas-math";
export default function GoalsPage() {
  const { boards, items, loaded, upsertItem } = useBoardStore();
  const goals = items.filter(i => i.type === "goal");
  const overall = goals.length ? Math.round(goals.reduce((a, g) => a + goalProgress(g.content.steps), 0) / goals.length) : 0;
  return (<main className="mx-auto w-full max-w-xl px-4 pb-36 safe-t">
    <header className="flex items-center gap-3 py-4">
      <Link href="/" aria-label="Back" className="grid h-11 w-11 place-items-center rounded-full bg-[var(--surface)] border border-[var(--line)]"><ArrowLeft size={20}/></Link>
      <div><h1 className="font-display text-3xl font-black italic">Goals dashboard</h1>
      <p className="text-sm text-[var(--muted)]">Every goal card, across every board.</p></div></header>
    <section className="rounded-[28px] bg-[#3d2c1e] p-6 text-center text-[#fff8ea] card-shadow">
      <Target className="mx-auto" size={28}/><p className="font-display mt-1 text-5xl font-black italic">{overall}%</p>
      <p className="text-sm text-[#f0dfc2]">of the way there, across {goals.length} goal{goals.length === 1 ? "" : "s"}. Small steps count double.</p></section>
    {!loaded ? <div className="mt-4 h-40 animate-pulse rounded-3xl bg-[var(--surface)]" />
    : goals.length === 0 ? <div className="mt-4 rounded-3xl border-2 border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center">
        <p className="text-5xl">🎯</p><h2 className="font-display mt-2 text-xl font-bold italic">No goal cards yet</h2>
        <p className="text-sm text-[var(--muted)]">Open a board, tap Add, and pin a goal with tiny steps.</p></div>
    : <ul className="mt-4 space-y-3">{goals.map(g => { const pct = goalProgress(g.content.steps);
        const board = boards.find(b => b.id === g.boardId);
        return (<li key={g.id} className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4 card-shadow">
          <div className="flex items-start justify-between gap-2"><div>
            <p className="font-type text-[10px] uppercase tracking-[.2em] text-[#8a5a32] dark:text-[#e8c9a0]">{g.content.category ?? "Goal"}{g.content.targetDate ? ` · by ${g.content.targetDate}` : ""}</p>
            <h2 className="font-display text-xl font-bold italic">{g.content.heading}</h2>
            {board && <Link href={`/board?id=${board.id}`} className="text-sm font-bold text-[#b5522f] underline dark:text-[#e8a07a]">on “{board.title}” →</Link>}</div>
            <span className="rounded-full bg-[#dde5d0] px-3 py-1 text-sm font-extrabold text-[#33402a]">{pct}%</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--bg)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-[#7d8f69]" style={{ width: pct + "%" }} /></div>
          <ul className="mt-2">{(g.content.steps ?? []).map(s => (
            <li key={s.id}><button aria-pressed={s.done} className="flex min-h-11 items-center gap-2 font-semibold text-left"
              onClick={() => upsertItem({ ...g, content: { ...g.content, steps: g.content.steps?.map(x => x.id === s.id ? { ...x, done: !x.done } : x) } })}>
              <span className={`grid h-6 w-6 place-items-center rounded-md border-2 ${s.done ? "border-[#7d8f69] bg-[#7d8f69] text-white" : "border-[#c49a6c]"}`}>{s.done ? "✓" : ""}</span>
              <span className={s.done ? "line-through opacity-60" : ""}>{s.label}</span></button></li>))}</ul>
        </li>); })}</ul>}
  </main>);
}
