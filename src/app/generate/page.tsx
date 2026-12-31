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
const Renderer = dynamic(() => import("@openuidev/react-lang").then(m => m.Renderer), { ssr: false, loading: () => <p className="p-6 text-center font-hand text-2xl">pins nikaal raha hoon…</p> });
const FOCUS: [string, string][] = [["Career","Kaam"],["Money","Paise"],["Health","Sehat"],["Travel","Ghoomna"],["Love","Log"],["Home","Ghar"],["Learning","Seekhna"],["Creativity","Banana"]];
export default function GeneratePage() {
  const router = useRouter(); const toast = useToast();
  const addBoardWithItems = useBoardStore(s => s.addBoardWithItems);
  const [theme, setTheme] = useState("Mera 2027, aaram se");
  const [focus, setFocus] = useState<string[]>(["Career","Health","Travel"]);
  const [vibe, setVibe] = useState("roz thoda sa aage badhta hai, bina shor ke");
  const [lang, setLang] = useState(""); const [streamed, setStreamed] = useState("");
  const [busy, setBusy] = useState(false);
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
    setLang(l);
    streamIn(l); setBusy(false);
    setTimeout(() => document.getElementById("draft")?.scrollIntoView({ behavior: "smooth", block: "start" }), 350);
  };
  const pinIt = () => { const { board, items } = langToBoard(lang, theme); addBoardWithItems(board, items);
    toast("Board tayyar hai — ab jo man kare badal lo"); router.push(`/board?id=${board.id}`); };
  return (<main className="mx-auto w-full max-w-xl px-4 pb-36 safe-t">
    <header className="flex items-center gap-3 py-5">
      <Link href="/" aria-label="Back to boards" className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border-[1.5px] border-[var(--line)] bg-[var(--surface)]"><ArrowLeft size={20}/></Link>
      <div><h1 className="font-display text-[30px] font-black leading-none">Ek draft bana dun?</h1>
      <p className="mt-1 text-sm leading-snug text-[var(--muted)]">Teen cheezein bata do, main ek board chipka ke deta hoon. <strong>OpenUI</strong> se banta hai, phone par hi — net bhi nahi chahiye.</p></div>
    </header>
    <section className="index-card relative rounded-[14px] py-5 pl-12 pr-5">
      <span className="tape-corner -top-2.5 left-10 -rotate-3" aria-hidden />
      <label className="block text-sm font-extrabold">Is saal ko kya naam dein?
        <input className={`${inputCls} font-display mt-1 text-lg font-bold`} value={theme} onChange={e => setTheme(e.target.value)} maxLength={60} placeholder="jaise: Mera 2027, aaram se" /></label>
      <fieldset className="mt-5"><legend className="text-sm font-extrabold">Sabse zyada dhyaan kis par hai? <span className="font-semibold text-[var(--muted)]">(teen tak chuno)</span></legend>
        <div className="mt-2.5 flex flex-wrap gap-2">{FOCUS.map(([key, label], i) => { const on = focus.includes(key);
          return <button key={key} aria-pressed={on} onClick={() => setFocus(on ? focus.filter(x => x !== key) : [...focus.slice(-2), key])}
            className={`relative min-h-11 rounded-[9px] py-1.5 pl-6 pr-3.5 font-bold ${i % 2 ? "rotate-[.7deg]" : "-rotate-[.7deg]"} ${on ? "border-2 border-[#7c3a20] bg-[#a94e2c] text-[#fff6e8] shadow-[2px_2px_0_rgba(58,42,28,.3)]" : "border-[1.5px] border-[var(--line)] bg-[var(--bg)]"}`}>
            <span aria-hidden className={`absolute left-2 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full ${on ? "bg-[#f1e3c8]" : "bg-[var(--line)]"}`} />{label}</button>; })}</div></fieldset>
      <label className="mt-5 block text-sm font-extrabold">Main aisa insaan banna chahta/chahti hoon jo…
        <input className={`${inputCls} font-hand mt-1 text-[21px]`} value={vibe} onChange={e => setVibe(e.target.value)} maxLength={70} /></label>
      <button className={`${btnPrimary} mt-5 w-full text-lg`} disabled={busy} onClick={generate}>
        <Wand2 className="mr-1 inline" size={19}/> {busy ? "Chipka raha hoon…" : lang ? "Ek aur draft banao" : "Draft banao"}</button>
      <p className="font-hand mt-2.5 text-center text-[19px] text-[var(--muted)]">draft hi hai — pasand na aaye toh phir se, ya khud badal lena</p>
    </section>
    {streamed && (<section id="draft" className="mt-6 scroll-mt-4" aria-label="Generated board preview">
      <Renderer response={streamed} library={visionLibrary} isStreaming={streamed.length < lang.length} />
      <p className="mt-3 text-center text-[13px] font-semibold text-[var(--muted)]">Ye draft isi phone par bana hai. Kuch bhi bahar nahi gaya.</p>
      <div className="mt-4 flex gap-2">
        <button className={`${btnPrimary} flex-1 text-lg`} onClick={pinIt}><Pin className="mr-1 inline" size={18}/> Ye wala board rakho</button>
        <button className={btnSoft} onClick={generate} aria-label="Regenerate"><RefreshCw size={18}/></button>
      </div>
      <details className="paper-card mt-5 rounded-[12px] p-4">
        <summary className="min-h-11 cursor-pointer font-bold">Andar kya hai? (OpenUI Lang dekho)</summary>
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs">{lang}</pre></details>
    </section>)}
  </main>);
}
