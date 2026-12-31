"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, CheckSquare, Plus, Layers, Settings, Wand2, Upload, FilePlus2 } from "lucide-react";
import { useBoardStore } from "@/store/useBoardStore";
import { TEMPLATES, boardFromTemplate } from "@/lib/data";
import { BottomSheet, btnSoft } from "./BottomSheet";
import { useToast } from "./AppShell";
import { haptic } from "@/lib/native";
import { parseBackup } from "@/lib/backup";

const TABS = [
  { href: "/", label: "Boards", icon: BookOpen },
  { href: "/goals", label: "Goals", icon: CheckSquare },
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
      toast(`Aa gaya — ${parsed.boards.length} board, ${parsed.items.length} pins wapas mil gaye`); router.push("/");
    } catch (e) { toast(String((e as Error).message)); }
  };
  const tab = (t: typeof TABS[number], i: number) => {
    const active = pathname === t.href; const Icon = t.icon;
    return (<Link key={t.href} href={t.href} aria-current={active ? "page" : undefined} onClick={() => haptic()}
      className={`relative flex min-h-[58px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold ${i % 2 ? "rotate-[.4deg]" : "-rotate-[.4deg]"}`}>
      <Icon size={21} strokeWidth={active ? 2.6 : 2} className={active ? "text-[#a94e2c]" : "text-[var(--muted)]"} />
      <span className={active ? "underline-hand text-[var(--ink)]" : "text-[var(--muted)]"}>{t.label}</span>
      {active && <span aria-hidden className="absolute top-1.5 h-[7px] w-[7px] rounded-full bg-[#a94e2c] shadow-[inset_-1px_-1px_2px_rgba(0,0,0,.35)]" />}
    </Link>);
  };
  return (<>
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(.7rem,env(safe-area-inset-bottom))] pointer-events-none">
      <div className="ticket pointer-events-auto flex w-full max-w-md items-end gap-0.5 rounded-[16px] px-2 pb-1.5 pt-3">
        {tab(TABS[0], 0)}{tab(TABS[1], 1)}
        <button aria-label="Create a board" onClick={() => { haptic(); setCreateOpen(true); }}
          className="relative -mt-9 mb-1 grid h-[60px] w-[60px] shrink-0 -rotate-3 place-items-center rounded-full border-2 border-dashed border-[#f1e3c8]/80 bg-[#a94e2c] text-[#fff6e8] shadow-[2px_4px_0_rgba(58,42,28,.35)] active:translate-y-px active:shadow-none">
          <Plus size={28} strokeWidth={2.6} /><span className="sr-only">Create</span></button>
        {tab(TABS[2], 2)}{tab(TABS[3], 3)}
      </div>
    </nav>
    <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title="Naya board shuru karein?">
      <p className="font-hand -mt-2 mb-3 text-[21px] text-[#a94e2c]">jo man kare, waisa banao — baad mein badal sakte ho</p>
      <div className="space-y-2.5">
        <button className={`${btnSoft} flex w-full items-center gap-3 py-2 text-left`} onClick={() => go(createBoard("Mera naya board").id)}>
          <FilePlus2 size={22} className="shrink-0 text-[#a94e2c]"/> <span>Khali page se<small className="block font-semibold text-[var(--muted)]">Bilkul saaf page, pehla pin tumhara</small></span></button>
        <button className={`${btnSoft} flex w-full items-center gap-3 py-2 text-left`} onClick={() => { setCreateOpen(false); router.push("/templates"); }}>
          <Layers size={22} className="shrink-0 text-[#71855c]"/> <span>Ready-made board se<small className="block font-semibold text-[var(--muted)]">Thoda sajaya hua hai, tum apna bana lena</small></span></button>
        <button className="flex min-h-12 w-full items-center gap-3 rounded-[12px] border-2 border-[#241a12] bg-[#3a2a1c] px-4 py-2 text-left font-bold text-[#fff6e8] shadow-[2px_3px_0_rgba(58,42,28,.35)] active:translate-y-px"
          onClick={() => { setCreateOpen(false); router.push("/generate"); }}>
          <Wand2 size={22} className="shrink-0"/> <span>Mere liye ek draft banao<small className="block font-semibold text-[#e8c9a0]">OpenUI se, phone par hi — net ki zaroorat nahi</small></span></button>
        <button className={`${btnSoft} flex w-full items-center gap-3 py-2 text-left`} onClick={() => fileRef.current?.click()}>
          <Upload size={22} className="shrink-0 text-[#8a5a32]"/> <span>Purani copy wapas lao<small className="block font-semibold text-[var(--muted)]">Backup file se boards restore karo</small></span></button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Import backup file"
          onChange={e => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ""; }} />
        <p className="pt-2 text-[13px] font-bold text-[var(--muted)]">Ya seedha inmein se ek uthao:</p>
        <div className="flex flex-wrap gap-2">{TEMPLATES.slice(0, 3).map((t, i) => (
          <button key={t.id} className={`min-h-11 rounded-[10px] border-[1.5px] border-[var(--line)] bg-[var(--bg)] px-3.5 font-bold shadow-[2px_2px_0_rgba(58,42,28,.12)] ${i % 2 ? "rotate-1" : "-rotate-1"}`}
            onClick={() => { const { board, items } = boardFromTemplate(t); addBoardWithItems(board, items); go(board.id); }}>{t.title}</button>))}
        </div>
      </div>
    </BottomSheet>
  </>);
}
