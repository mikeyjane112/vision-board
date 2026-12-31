"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, Sparkles, Copy, Trash2, Pencil, Target, Settings, Wand2, LayoutGrid } from "lucide-react";
import { useBoardStore, itemsFor } from "@/store/useBoardStore";
import { TEMPLATES, AFFIRMATIONS, boardFromTemplate } from "@/lib/data";
import { ItemView, boardBgStyle } from "@/components/ItemView";
import { BottomSheet, btnPrimary, btnSoft, inputCls } from "@/components/BottomSheet";
import { useToast } from "@/components/AppShell";
import { milestoneMessage } from "@/lib/canvas-math";

export default function Home() {
  const router = useRouter(); const toast = useToast();
  const { boards, items, loaded, createBoard, addBoardWithItems, duplicateBoard, deleteBoard, undoDelete, renameBoard } = useBoardStore();
  const [q, setQ] = useState(""); const [menuId, setMenuId] = useState<string | null>(null);
  const [rename, setRename] = useState(""); const [showTemplates, setShowTemplates] = useState(false);
  const affirmation = AFFIRMATIONS[new Date().getDate() % AFFIRMATIONS.length];
  const filtered = useMemo(() => boards.filter(b => b.title.toLowerCase().includes(q.toLowerCase())), [boards, q]);
  const menuBoard = boards.find(b => b.id === menuId);
  const startTemplate = (t: typeof TEMPLATES[number]) => { const { board, items: its } = boardFromTemplate(t); addBoardWithItems(board, its); toast(`${t.emoji} ${t.title} pinned — make it yours`); router.push(`/board?id=${board.id}`); };

  return (<main className="mx-auto w-full max-w-5xl px-4 pb-36 safe-t">
    <header className="flex items-center justify-between py-4">
      <div><p className="font-type text-[11px] uppercase tracking-[.25em] text-[#8a5a32] dark:text-[#e8c9a0]">est. today · your year</p>
      <h1 className="font-display text-3xl font-black italic">Vision Board</h1></div>
      <div className="flex gap-2">
        <Link href="/goals" aria-label="Goals dashboard" className="grid h-11 w-11 place-items-center rounded-full bg-[var(--surface)] border border-[var(--line)]"><Target size={20}/></Link>
        <Link href="/settings" aria-label="Settings" className="grid h-11 w-11 place-items-center rounded-full bg-[var(--surface)] border border-[var(--line)]"><Settings size={20}/></Link>
      </div>
    </header>

    <section className="relative overflow-hidden rounded-[28px] bg-[#3d2c1e] p-6 text-[#fff8ea] card-shadow">
      <span className="washi" aria-hidden />
      <p className="font-type text-[11px] uppercase tracking-[.25em] text-[#e8c9a0]">today&apos;s affirmation</p>
      <h2 className="font-display mt-2 text-[32px] font-black italic leading-[1.05]">Pin the life<br/>you&apos;re becoming.</h2>
      <p className="mt-3 max-w-sm text-[15px] text-[#f0dfc2]">{affirmation} Start from a template, generate one with AI, or pin your first wish — it takes 30 seconds.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button className={btnPrimary} onClick={() => setShowTemplates(true)}><LayoutGrid className="mr-1 inline" size={18}/> Start from a template</button>
        <Link href="/generate" className="inline-flex min-h-12 items-center rounded-full bg-[#fff8ea] px-5 font-extrabold text-[#3d2c1e]"><Wand2 className="mr-1" size={18}/> Generate my board</Link>
      </div>
      <div aria-hidden className="pointer-events-none absolute -right-4 top-6 rotate-12 text-6xl">🌅</div>
      <div aria-hidden className="pointer-events-none absolute bottom-4 right-16 -rotate-12 text-4xl">✨</div>
    </section>

    <section aria-label="Templates" className="mt-7">
      <div className="flex items-end justify-between"><h2 className="font-display text-2xl font-bold italic">Start in 30 seconds</h2>
      <span className="font-hand text-xl text-[#b5522f] dark:text-[#e8a07a]">pick a vibe ↓</span></div>
      <div className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-2">
        {TEMPLATES.map(t => (<button key={t.id} onClick={() => startTemplate(t)} className="w-36 shrink-0 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4 text-left card-shadow active:scale-[.98]">
          <span className="text-4xl" aria-hidden>{t.emoji}</span>
          <span className="font-display mt-2 block text-lg font-bold italic leading-tight">{t.title}</span>
          <span className="mt-1 block text-[13px] text-[var(--muted)]">{t.subtitle}</span></button>))}
      </div>
    </section>

    <section aria-label="Your boards" className="mt-7">
      <h2 className="font-display text-2xl font-bold italic">Your boards</h2>
      <label className="mt-3 flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4">
        <Search size={18} aria-hidden /><span className="sr-only">Search boards</span>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search boards…" className="min-h-12 w-full bg-transparent outline-none" /></label>
      {!loaded ? <div className="mt-4 grid grid-cols-2 gap-3" aria-label="Loading boards">{[1,2,3,4].map(i => <div key={i} className="aspect-[3/4] animate-pulse rounded-3xl bg-[var(--surface)]" />)}</div>
      : filtered.length === 0 ? (<div className="mt-4 rounded-3xl border-2 border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center">
          <p className="text-5xl" aria-hidden>📌</p><h3 className="font-display mt-2 text-xl font-bold italic">{q ? "No boards match that" : "Your first board awaits"}</h3>
          <p className="mt-1 text-sm text-[var(--muted)]">A blank page, but make it a scrapbook.</p>
          <button className={`${btnPrimary} mt-4`} onClick={() => setShowTemplates(true)}>Choose a template</button></div>)
      : (<div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map(b => { const its = itemsFor(items, b.id); const bg = boardBgStyle(b.background);
            return (<article key={b.id} className="overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)] card-shadow">
              <Link href={`/board?id=${b.id}`} className="block" aria-label={`Open board ${b.title}`}>
                <div className={`relative aspect-[3/4] overflow-hidden ${bg.className}`} style={bg.style}>
                  {its.slice(0, 5).map(i => (<div key={i.id} className="absolute" style={{ left: `${(i.x / 390) * 100}%`, top: `${(i.y / 700) * 100}%`, width: `${(i.w / 390) * 100}%`, height: `${(i.h / 700) * 100}%`, transform: `rotate(${i.rotation}deg)` }}>
                    <ItemView item={i} /></div>))}
                  {its.length === 0 && <div className="grid h-full place-items-center text-4xl" aria-hidden>🌱</div>}
                </div></Link>
              <div className="p-3">
                <h3 className="font-display truncate text-lg font-bold italic">{b.title}</h3>
                <p className="text-xs font-semibold text-[var(--muted)]">{its.length}/20 wishes · {milestoneMessage(its.length)}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--bg)]"><div className="h-full bg-[#b5522f]" style={{ width: Math.min(100, its.length * 5) + "%" }} /></div>
                <button className="mt-2 min-h-11 w-full rounded-full bg-[var(--bg)] text-sm font-bold" onClick={() => { setMenuId(b.id); setRename(b.title); }}>Rename · duplicate · delete</button>
              </div></article>); })}
        </div>)}
    </section>


    <BottomSheet open={showTemplates} onClose={() => setShowTemplates(false)} title="Pick your starting vibe">
      <div className="grid grid-cols-2 gap-3">{TEMPLATES.map(t => (
        <button key={t.id} onClick={() => startTemplate(t)} className="rounded-3xl border border-[var(--line)] bg-[var(--bg)] p-4 text-left active:scale-[.98]">
          <span className="text-4xl">{t.emoji}</span><span className="font-display mt-1 block text-lg font-bold italic">{t.title}</span>
          <span className="text-[13px] text-[var(--muted)]">{t.subtitle}</span></button>))}
      </div>
      <button className={`${btnSoft} mt-4 w-full`} onClick={() => { const b = createBoard("Blank board"); router.push(`/board?id=${b.id}`); }}>Start blank instead</button>
    </BottomSheet>

    <BottomSheet open={!!menuBoard} onClose={() => setMenuId(null)} title={menuBoard?.title ?? "Board"}>
      {menuBoard && <div className="space-y-3">
        <label className="block text-sm font-bold">Board name<input className={`${inputCls} mt-1`} value={rename} onChange={e => setRename(e.target.value)} /></label>
        <button className={`${btnPrimary} w-full`} onClick={() => { renameBoard(menuBoard.id, rename); setMenuId(null); toast("Renamed ✏️"); }}><Pencil className="mr-1 inline" size={17}/> Save name</button>
        <button className={`${btnSoft} w-full`} onClick={() => { duplicateBoard(menuBoard.id); setMenuId(null); toast("Duplicated 📋"); }}><Copy className="mr-1 inline" size={17}/> Duplicate board</button>
        <button className="min-h-12 w-full rounded-full bg-red-50 font-bold text-red-700 dark:border dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-200" onClick={() => { deleteBoard(menuBoard.id); setMenuId(null); toast("Board deleted", "Undo", undoDelete); }}><Trash2 className="mr-1 inline" size={17}/> Delete board</button>
        <p className="flex items-center gap-1 text-center text-xs text-[var(--muted)]"><Sparkles size={14}/> Your dreams stay on your phone — no account, no cloud.</p>
      </div>}
    </BottomSheet>
  </main>);
}
