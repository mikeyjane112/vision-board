"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Target, Plus } from "lucide-react";
import { useBoardStore } from "@/store/useBoardStore";
import { uid } from "@/lib/types";
import { goalProgress, smartPlacement } from "@/lib/canvas-math";
import { btnPrimary, inputCls } from "@/components/BottomSheet";
import { useToast } from "@/components/AppShell";

type StatusFilter = "all" | "active" | "done";

export default function GoalsPage() {
  const toast = useToast();
  const { boards, items, loaded, upsertItem } = useBoardStore();
  const [status, setStatus] = useState<StatusFilter>("all");
  const [boardFilter, setBoardFilter] = useState<string>("all");
  const [newTitle, setNewTitle] = useState("");
  const [targetBoardId, setTargetBoardId] = useState<string>("");

  const goals = useMemo(() => items.filter(i => i.type === "goal"), [items]);
  const overall = goals.length ? Math.round(goals.reduce((a, g) => a + goalProgress(g.content.steps), 0) / goals.length) : 0;

  const visibleGoals = useMemo(() => {
    return goals.filter(g => {
      if (boardFilter !== "all" && g.boardId !== boardFilter) return false;
      const pct = goalProgress(g.content.steps);
      if (status === "active" && pct === 100) return false;
      if (status === "done" && pct < 100) return false;
      return true;
    });
  }, [goals, boardFilter, status]);

  const effectiveBoardId = targetBoardId && boards.some(b => b.id === targetBoardId) ? targetBoardId : boards[0]?.id ?? "";

  const addGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const heading = newTitle.trim();
    if (!heading || !effectiveBoardId) return;
    const boardItems = items.filter(i => i.boardId === effectiveBoardId);
    const pos = smartPlacement(boardItems.length, 390, 700, 205, 195);
    const now = Date.now();
    upsertItem({
      id: uid(),
      boardId: effectiveBoardId,
      type: "goal",
      content: {
        heading,
        category: "Goal",
        targetDate: `${new Date().getFullYear()}-12-31`,
        steps: [{ id: uid(), label: "First small step", done: false }],
      },
      x: pos.x,
      y: pos.y,
      w: 205,
      h: 195,
      rotation: 0,
      z: Math.max(0, ...boardItems.map(i => i.z)) + 1,
      createdAt: now,
      updatedAt: now,
    });
    setNewTitle("");
    toast("Goal added");
  };

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-36 safe-t">
      <header className="flex items-center gap-3 py-4">
        <Link href="/" aria-label="Back" className="grid h-11 w-11 place-items-center rounded-full border border-[var(--line)] bg-[var(--surface)]"><ArrowLeft size={20} /></Link>
        <div>
          <h1 className="font-display text-3xl font-black italic">Goals dashboard</h1>
          <p className="text-sm text-[var(--muted)]">Every goal card across your boards.</p>
        </div>
      </header>

      <section className="rounded-[28px] bg-[#3d2c1e] p-6 text-center text-[#fff8ea] card-shadow">
        <Target className="mx-auto" size={28} />
        <p className="font-display mt-1 text-5xl font-black italic">{overall}%</p>
        <p className="text-sm text-[#f0dfc2]">complete across {goals.length} goal{goals.length === 1 ? "" : "s"}.</p>
      </section>

      {boards.length > 0 && (
        <form onSubmit={addGoal} className="mt-4 space-y-2 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4 card-shadow" aria-label="Add goal">
          <div className="flex gap-2">
            <input
              aria-label="New goal title"
              className={`${inputCls} flex-1`}
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              placeholder="Add a goal…"
              maxLength={120}
            />
            <button type="submit" disabled={!newTitle.trim()} className={`${btnPrimary} shrink-0 px-4`}>
              <Plus className="mr-1 inline" size={16} /> Add
            </button>
          </div>
          {boards.length > 1 && (
            <select
              aria-label="Target board"
              className={`${inputCls} py-2 text-sm`}
              value={effectiveBoardId}
              onChange={e => setTargetBoardId(e.target.value)}
            >
              {boards.map(b => <option key={b.id} value={b.id}>On: {b.title}</option>)}
            </select>
          )}
        </form>
      )}

      {goals.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] p-1" role="group" aria-label="Filter goals by status">
            {([["all", "All"], ["active", "Active"], ["done", "Done"]] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={status === key}
                onClick={() => setStatus(key)}
                className={`min-h-11 rounded-full px-3 text-xs font-bold ${status === key ? "bg-[#b5522f] text-white" : "text-[var(--muted)]"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {boards.length > 1 && (
            <select
              aria-label="Filter by board"
              value={boardFilter}
              onChange={e => setBoardFilter(e.target.value)}
              className="min-h-11 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-bold"
            >
              <option value="all">All boards</option>
              {boards.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
            </select>
          )}
        </div>
      )}

      {!loaded ? (
        <div className="mt-4 h-40 animate-pulse rounded-3xl bg-[var(--surface)]" />
      ) : visibleGoals.length === 0 ? (
        <div className="mt-4 rounded-3xl border-2 border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center">
          <p className="text-5xl">🎯</p>
          <h2 className="font-display mt-2 text-xl font-bold italic">{goals.length === 0 ? "No goals yet" : "No matching goals"}</h2>
          <p className="text-sm text-[var(--muted)]">{goals.length === 0 ? "Add a goal above or open a board to create one." : "Try changing your filters."}</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {visibleGoals.map(g => {
            const pct = goalProgress(g.content.steps);
            const board = boards.find(b => b.id === g.boardId);
            return (
              <li key={g.id} className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4 card-shadow">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-type text-[10px] uppercase tracking-[.2em] text-[#8a5a32] dark:text-[#e8c9a0]">{g.content.category ?? "Goal"}{g.content.targetDate ? ` · by ${g.content.targetDate}` : ""}</p>
                    <h2 className="font-display text-xl font-bold italic">{g.content.heading}</h2>
                    {board && <Link href={`/board?id=${board.id}`} className="text-sm font-bold text-[#b5522f] underline dark:text-[#e8a07a]">on “{board.title}” →</Link>}
                  </div>
                  <span className="rounded-full bg-[#dde5d0] px-3 py-1 text-sm font-extrabold text-[#33402a]">{pct}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--bg)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full bg-[#7d8f69]" style={{ width: pct + "%" }} />
                </div>
                <ul className="mt-2">
                  {(g.content.steps ?? []).map(s => (
                    <li key={s.id}>
                      <button
                        aria-pressed={s.done}
                        className="flex min-h-11 items-center gap-2 text-left font-semibold"
                        onClick={() => upsertItem({ ...g, content: { ...g.content, steps: g.content.steps?.map(x => x.id === s.id ? { ...x, done: !x.done } : x) } })}
                      >
                        <span className={`grid h-6 w-6 place-items-center rounded-md border-2 ${s.done ? "border-[#7d8f69] bg-[#7d8f69] text-white" : "border-[#c49a6c]"}`}>{s.done ? "✓" : ""}</span>
                        <span className={s.done ? "line-through opacity-60" : ""}>{s.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
