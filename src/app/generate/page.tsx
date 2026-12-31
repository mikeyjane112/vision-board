"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { ArrowLeft, Wand2, Pin, RefreshCw } from "lucide-react";
import { visionLibrary, localGenerate, langToBoard } from "@/lib/openui";
import { useBoardStore } from "@/store/useBoardStore";
import { btnPrimary, btnSoft, inputCls } from "@/components/BottomSheet";
import { useToast } from "@/components/AppShell";
const Renderer = dynamic(() => import("@openuidev/react-lang").then(m => m.Renderer), { ssr: false, loading: () => <p className="p-6 text-center font-hand text-2xl">pinning your wishes…</p> });
const FOCUS = ["Career","Money","Health","Travel","Love","Home","Learning","Creativity"];
export default function GeneratePage() {
  const router = useRouter(); const toast = useToast();
  const addBoardWithItems = useBoardStore(s => s.addBoardWithItems);
  const [theme, setTheme] = useState("My 2027, softly");
  const [focus, setFocus] = useState<string[]>(["Career","Health","Travel"]);
  const [vibe, setVibe] = useState("shows up gently and often");
  const [lang, setLang] = useState(""); const [streamed, setStreamed] = useState("");
  const [busy, setBusy] = useState(false); const [source, setSource] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  const streamIn = (full: string) => { // render OpenUI Lang progressively, like an LLM stream
    setStreamed(""); let i = 0;
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => { i += 90; setStreamed(full.slice(0, i));
      if (i >= full.length && timer.current) clearInterval(timer.current); }, 40);
  };
  const generate = () => {
    setBusy(true);
    const { lang: l } = localGenerate({ theme, focus, vibe });
    setLang(l); setSource("Generated on-device with OpenUI — no account, no network, works offline");
    streamIn(l); setBusy(false);
  };
  const pinIt = () => { const { board, items } = langToBoard(lang, theme); addBoardWithItems(board, items);
    toast("Board pinned 📌 — now make it yours"); router.push(`/board?id=${board.id}`); };
  return (<main className="mx-auto w-full max-w-xl px-4 pb-36 safe-t">
    <header className="flex items-center gap-3 py-4">
      <Link href="/" aria-label="Back to boards" className="grid h-11 w-11 place-items-center rounded-full bg-[var(--surface)] border border-[var(--line)]"><ArrowLeft size={20}/></Link>
      <div><h1 className="font-display text-3xl font-black italic">Generate my board</h1>
      <p className="text-sm text-[var(--muted)]">Powered by <strong>OpenUI</strong> generative UI — answer 3 taps, get a board.</p></div>
    </header>
    <section className="rounded-[28px] border border-[var(--line)] bg-[var(--surface)] p-5 card-shadow">
      <label className="block text-sm font-extrabold">Name your chapter
        <input className={`${inputCls} mt-1`} value={theme} onChange={e => setTheme(e.target.value)} maxLength={60} placeholder="e.g. My 2027, softly" /></label>
      <fieldset className="mt-5"><legend className="text-sm font-extrabold">Pick up to 3 focuses</legend>
        <div className="mt-2 flex flex-wrap gap-2">{FOCUS.map(f => { const on = focus.includes(f);
          return <button key={f} aria-pressed={on} onClick={() => setFocus(on ? focus.filter(x => x !== f) : [...focus.slice(-2), f])}
            className={`min-h-11 rounded-full px-4 font-bold ${on ? "bg-[#b5522f] text-white" : "bg-[var(--bg)] border border-[var(--line)]"}`}>{f}</button>; })}</div></fieldset>
      <label className="mt-5 block text-sm font-extrabold">I am becoming someone who…
        <input className={`${inputCls} mt-1`} value={vibe} onChange={e => setVibe(e.target.value)} maxLength={70} /></label>
      <button className={`${btnPrimary} mt-5 w-full text-lg`} disabled={busy} onClick={generate}>
        <Wand2 className="mr-1 inline" size={19}/> {busy ? "Pinning wishes…" : lang ? "Generate again" : "Generate my board ✨"}</button>
    </section>
    {streamed && (<section className="mt-6" aria-label="Generated board preview">
      <Renderer response={streamed} library={visionLibrary} isStreaming={streamed.length < lang.length} />
      <p className="mt-3 text-center text-xs font-semibold text-[var(--muted)]">{source}</p>
      <div className="mt-4 flex gap-2">
        <button className={`${btnPrimary} flex-1 text-lg`} onClick={pinIt}><Pin className="mr-1 inline" size={18}/> Pin it as my board</button>
        <button className={btnSoft} onClick={generate} aria-label="Regenerate"><RefreshCw size={18}/></button>
      </div>
      <details className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
        <summary className="min-h-11 cursor-pointer font-bold">Peek at the OpenUI Lang</summary>
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs">{lang}</pre></details>
    </section>)}
  </main>);
}
