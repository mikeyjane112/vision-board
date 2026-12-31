"use client";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (<AnimatePresence>{open && (<>
    <motion.button aria-label="Close panel" className="fixed inset-0 z-[60] bg-[#2b1d11]/45" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose} />
    <motion.section role="dialog" aria-label={title} initial={{y:"100%"}} animate={{y:0}} exit={{y:"100%"}}
      transition={{type:"spring",damping:32,stiffness:300}}
      className="fixed inset-x-0 bottom-0 z-[61] mx-auto max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-[18px] border-t-2 border-[var(--line)] bg-[var(--surface)] p-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-14px_36px_rgba(58,42,28,.30)]">
      <span className="tape-corner left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 -rotate-2" aria-hidden />
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-[26px] font-bold leading-tight">{title}</h2>
        <button aria-label="Close" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border border-[var(--line)] bg-[var(--bg)]"><X size={20}/></button>
      </div>{children}</motion.section></>)}</AnimatePresence>);
}
/* Buttons like inked labels, not app-store pills: slight radius, hard offset shadow. */
export const btnPrimary = "min-h-12 rounded-[12px] border-2 border-[#7c3a20] bg-[#a94e2c] px-5 font-extrabold text-[#fff6e8] shadow-[2px_3px_0_rgba(58,42,28,.35)] active:translate-y-px active:shadow-none disabled:opacity-50";
export const btnSoft = "min-h-12 rounded-[12px] border-[1.5px] border-[var(--line)] bg-[var(--bg)] px-4 font-bold shadow-[2px_2px_0_rgba(58,42,28,.12)] active:translate-y-px active:shadow-none";
export const inputCls = "min-h-12 w-full rounded-[10px] border-[1.5px] border-[var(--line)] bg-[var(--paper)] px-3.5 py-3 text-base outline-none placeholder:text-[var(--muted)]/70";
