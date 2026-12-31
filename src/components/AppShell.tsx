"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useBoardStore } from "@/store/useBoardStore";
import { initNative } from "@/lib/native";
import { Dock } from "./Dock";
interface Toast { id: number; msg: string; actionLabel?: string; action?: () => void }
const ToastCtx = createContext<(msg: string, actionLabel?: string, action?: () => void) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function AppShell({ children }: { children: React.ReactNode }) {
  const load = useBoardStore(s => s.load);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);
  const toast = useCallback((msg: string, actionLabel?: string, action?: () => void) => {
    const id = ++idRef.current;
    setToasts(t => [...t.slice(-2), { id, msg, actionLabel, action }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), actionLabel ? 7000 : 3200);
  }, []);
  useEffect(() => { load(); initNative(); }, [load]);
  useEffect(() => {
    const saved = localStorage.getItem("vb-theme");
    if (saved === "dark" || ((!saved || saved === "system") && matchMedia("(prefers-color-scheme: dark)").matches)) document.documentElement.classList.add("dark");
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return (<ToastCtx.Provider value={toast}>{children}<Dock/>
    <div aria-live="polite" className="fixed inset-x-0 bottom-32 z-[90] flex flex-col items-center gap-2 px-4 pointer-events-none">
      {toasts.map(t => (<div key={t.id} className="pop pointer-events-auto flex max-w-full -rotate-[.6deg] items-center gap-3 border-[1.5px] border-[#d8c49a] bg-[#fff6dc] py-2 pl-4 pr-2 text-sm font-semibold text-[#3a2a1c] shadow-[3px_4px_0_rgba(58,42,28,.22)]" style={{borderRadius:"3px 12px 4px 14px"}}>
        <span>{t.msg}</span>
        {t.actionLabel && <button className="min-h-11 shrink-0 rounded-[9px] border-2 border-[#7c3a20] bg-[#a94e2c] px-3 font-bold text-[#fff6e8]" onClick={() => { t.action?.(); setToasts(x => x.filter(y => y.id !== t.id)); }}>{t.actionLabel}</button>}
      </div>))}
    </div></ToastCtx.Provider>);
}
