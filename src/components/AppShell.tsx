"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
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
  useEffect(() => {
    load();
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    Promise.resolve(initNative()).then(fn => {
      if (typeof fn === "function") {
        if (cancelled) fn();
        else cleanup = fn;
      }
    }).catch(() => {});
    return () => { cancelled = true; cleanup?.(); };
  }, [load]);
  useEffect(() => {
    const saved = localStorage.getItem("vb-theme");
    if (saved === "dark" || ((!saved || saved === "system") && matchMedia("(prefers-color-scheme: dark)").matches)) document.documentElement.classList.add("dark");
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return (<ToastCtx.Provider value={toast}>{children}<Dock/>
    <div aria-live="polite" className="fixed inset-x-0 bottom-32 z-[90] flex flex-col items-center gap-2 px-4 pointer-events-none">
      {toasts.map(t => (<div key={t.id} className="pop pointer-events-auto flex items-center gap-2 rounded-full bg-[#3d2c1e] text-[#fff8ea] pl-4 pr-1 py-1 text-sm shadow-xl">
        <span>{t.msg}</span>
        {t.actionLabel && <button className="min-h-11 rounded-full bg-[#b5522f] px-3 font-bold" onClick={() => { t.action?.(); setToasts(x => x.filter(y => y.id !== t.id)); }}>{t.actionLabel}</button>}
        <button aria-label="Dismiss notification" className="grid h-11 w-11 min-h-11 min-w-11 shrink-0 place-items-center rounded-full hover:bg-white/10" onClick={() => setToasts(x => x.filter(y => y.id !== t.id))}><X size={16}/></button>
      </div>))}
    </div></ToastCtx.Provider>);
}
