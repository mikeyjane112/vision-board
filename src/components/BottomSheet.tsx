"use client";
import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);
  return (<AnimatePresence>{open && (<>
    <motion.button aria-label="Close panel" className="fixed inset-0 z-[60] bg-black/40" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose} />
    <motion.section role="dialog" aria-modal="true" aria-label={title} initial={{y:"100%"}} animate={{y:0}} exit={{y:"100%"}}
      transition={{type:"spring",damping:30,stiffness:320}}
      className="fixed inset-x-0 bottom-0 z-[61] mx-auto max-h-[86dvh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-[var(--surface)] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl">
      <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[var(--line)]" aria-hidden />
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-2xl italic">{title}</h2>
        <button aria-label="Close" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full bg-[var(--bg)]"><X size={20}/></button>
      </div>{children}</motion.section></>)}</AnimatePresence>);
}
export const btnPrimary = "min-h-12 rounded-full bg-[#b5522f] px-5 font-extrabold text-white shadow active:scale-[.98] disabled:opacity-50";
export const btnSoft = "min-h-12 rounded-full bg-[var(--bg)] border border-[var(--line)] px-4 font-bold active:scale-[.98]";
export const inputCls = "min-h-12 w-full rounded-2xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-base outline-none";
