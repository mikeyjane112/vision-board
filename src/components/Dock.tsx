"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LayoutGrid, Target, Plus, Layers, Settings, Sparkles, Wand2, Upload, FilePlus2 } from "lucide-react";
import { useBoardStore } from "@/store/useBoardStore";
import { TEMPLATES, boardFromTemplate } from "@/lib/data";
import { BottomSheet, btnSoft } from "./BottomSheet";
import { useToast } from "./AppShell";
import { haptic } from "@/lib/native";
import { parseBackup } from "@/lib/backup";

const TABS = [
  { href: "/", label: "Boards", icon: LayoutGrid },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/templates", label: "Templates", icon: Layers },
  { href: "/settings", label: "Settings", icon: Settings },
];
export function Dock() {
  const pathname = usePathname(); const router = useRouter(); const toast = useToast();
  const { createBoard, addBoardWithItems, importBackup } = useBoardStore();
  const [createOpen, setCreateOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  if (pathname.startsWith("/board")) return null; // editor has its own dock
  const go = (id: string) => { setCreateOpen(false); router.push(`/board?id=${id}`); };
  const importFile = async (f: File) => {
    try { const parsed = parseBackup(await f.text());
      importBackup(parsed.boards, parsed.items, "merge"); setCreateOpen(false);
      toast(`Imported ${parsed.boards.length} board(s), ${parsed.items.length} pins 📦`); router.push("/");
    } catch (e) { toast(String((e as Error).message)); }
  };
  const tab = (t: typeof TABS[number]) => {
    const active = pathname === t.href; const Icon = t.icon;
    return (<Link key={t.href} href={t.href} aria-current={active ? "page" : undefined} onClick={() => haptic()}
      className="relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-extrabold">
      {active && <motion.span layoutId="dock-pill" className="absolute inset-0 rounded-full bg-[#b5522f]" transition={{ type: "spring", damping: 26, stiffness: 380 }} />}
      <Icon size={21} className={`relative ${active ? "text-white" : ""}`} />
      <span className={`relative ${active ? "text-white" : "text-[var(--muted)]"}`}>{t.label}</span></Link>);
  };
  return (<>
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] pointer-events-none">
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)]/92 p-1.5 shadow-[0_18px_40px_rgba(61,44,30,.28)] backdrop-blur-xl">
        {tab(TABS[0])}{tab(TABS[1])}
        <button aria-label="Create a board" onClick={() => { haptic(); setCreateOpen(true); }}
          className="relative -mt-7 grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#b5522f] text-white shadow-[0_12px_28px_rgba(181,82,47,.5)] ring-4 ring-[var(--bg)] active:scale-95">
          <Plus size={30} /><span className="sr-only">Create</span></button>
        {tab(TABS[2])}{tab(TABS[3])}
      </div>
    </nav>
    <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title="Create ✨">
      <div className="space-y-2">
        <button className={`${btnSoft} flex w-full items-center gap-3 text-left`} onClick={() => go(createBoard("My new board").id)}>
          <FilePlus2 size={22}/> <span>Blank board<small className="block font-semibold text-[var(--muted)]">A fresh parchment page</small></span></button>
        <button className={`${btnSoft} flex w-full items-center gap-3 text-left`} onClick={() => { setCreateOpen(false); router.push("/templates"); }}>
          <Sparkles size={22}/> <span>From a template<small className="block font-semibold text-[var(--muted)]">Pre-decorated, ready in 30 seconds</small></span></button>
        <button className="flex min-h-12 w-full items-center gap-3 rounded-full bg-[#3d2c1e] px-4 text-left font-bold text-[#fff8ea]"
          onClick={() => { setCreateOpen(false); router.push("/generate"); }}>
          <Wand2 size={22}/> <span>AI generate with OpenUI<small className="block font-semibold text-[#e8c9a0]">On-device, works offline</small></span></button>
        <button className={`${btnSoft} flex w-full items-center gap-3 text-left`} onClick={() => fileRef.current?.click()}>
          <Upload size={22}/> <span>Import backup<small className="block font-semibold text-[var(--muted)]">Restore a vision-board-backup JSON</small></span></button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Import backup file"
          onChange={e => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ""; }} />
        <div className="flex flex-wrap gap-2 pt-2">{TEMPLATES.slice(0, 3).map(t => (
          <button key={t.id} className="min-h-11 rounded-full bg-[var(--bg)] border border-[var(--line)] px-4 font-bold"
            onClick={() => { const { board, items } = boardFromTemplate(t); addBoardWithItems(board, items); go(board.id); }}>{t.emoji} {t.title}</button>))}
        </div>
      </div>
    </BottomSheet>
  </>);
}
