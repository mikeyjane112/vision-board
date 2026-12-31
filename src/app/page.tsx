"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Copy, Trash2, Pencil, Wand2, MoreHorizontal } from "lucide-react";
import { useBoardStore, itemsFor } from "@/store/useBoardStore";
import { TEMPLATES, AFFIRMATIONS, SCENES, boardFromTemplate } from "@/lib/data";
import { BoardPreview, SceneArt } from "@/components/ItemView";
import { BottomSheet, btnPrimary, btnSoft, inputCls } from "@/components/BottomSheet";
import { useToast } from "@/components/AppShell";
import { milestoneMessage } from "@/lib/canvas-math";

const TEMPLATE_PAPER = ["#f3d9d2", "#f7e3ae", "#dde5d0", "#f3d9d2", "#d3dde8", "#f6ead2"];

export default function Home() {
  const router = useRouter(); const toast = useToast();
  const { boards, items, loaded, createBoard, addBoardWithItems, duplicateBoard, deleteBoard, undoDelete, renameBoard } = useBoardStore();
  const [q, setQ] = useState(""); const [menuId, setMenuId] = useState<string | null>(null);
  const [rename, setRename] = useState(""); const [showTemplates, setShowTemplates] = useState(false);
  const affirmation = AFFIRMATIONS[new Date().getDate() % AFFIRMATIONS.length];
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const filtered = useMemo(() => boards.filter(b => b.title.toLowerCase().includes(q.toLowerCase())), [boards, q]);
  const menuBoard = boards.find(b => b.id === menuId);
  const startTemplate = (t: typeof TEMPLATES[number]) => { const { board, items: its } = boardFromTemplate(t); addBoardWithItems(board, its); toast(`Ho gaya — “${t.title}” tumhara hai, ab apna banao`); router.push(`/board?id=${board.id}`); };

  return (<main className="mx-auto w-full max-w-5xl px-4 pb-36 safe-t">
    <header className="py-5">
      <p className="font-type text-[11px] uppercase tracking-[.22em] text-[#8a5a32] dark:text-[#e8c9a0]">ek scrapbook, poore saal ke liye</p>
      <h1 className="font-display text-[40px] font-black leading-none">Vision Board</h1>
    </header>

    {/* today's page from the journal, not a marketing hero */}
    <section className="index-card relative rounded-[14px] py-5 pl-12 pr-5" aria-label="Today's note">
      <span className="tape-corner -top-2.5 left-10 -rotate-3" aria-hidden />
      <p className="font-type text-[11px] uppercase tracking-[.18em] text-[#8a5a32]">{today}</p>
      <p className="font-hand mt-1 max-w-[15ch] text-[34px] leading-[1.05] text-[var(--ink)]">{affirmation}</p>
      <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-[var(--muted)]">
        Jo chahiye, yahan chipka do — photo, wish, chhota sa goal. Ye sab sirf tumhare phone mein rehta hai, koi account nahi.
      </p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button className={btnPrimary} onClick={() => setShowTemplates(true)}>Naya board banao</button>
        <Link href="/generate" className={`${btnSoft} inline-flex items-center`}><Wand2 className="mr-1.5" size={17}/> Mere liye draft banao</Link>
      </div>
      <div aria-hidden className="absolute -right-2 top-6 hidden w-24 rotate-6 bg-[#fffdf6] p-1.5 pb-4 card-shadow min-[420px]:block" style={{ borderRadius: "3px 5px 4px 6px" }}>
        <span className="washi washi-b" style={{ width: 44, height: 14, top: -7 }} />
        <div className="aspect-[5/4] overflow-hidden"><SceneArt scene={SCENES[0].scene} caption={SCENES[0].caption} /></div>
        <p className="font-hand pt-0.5 text-center text-[14px] leading-4 text-[#5a4632]">{SCENES[0].caption}</p>
      </div>
    </section>

    <section aria-label="Templates" className="mt-8">
      <div className="flex items-end justify-between gap-3">
        <h2 className="font-display text-[26px] font-bold leading-tight">Shuruaat ke liye</h2>
        <span className="font-hand rotate-[-2deg] text-[21px] text-[#a94e2c]">ek uthao, apna banao</span>
      </div>
      <div className="no-scrollbar -mx-4 mt-3 flex gap-3.5 overflow-x-auto px-4 pb-3 pt-2">
        {TEMPLATES.map((t, i) => (<button key={t.id} onClick={() => startTemplate(t)}
          className={`w-[148px] shrink-0 p-3.5 text-left card-shadow active:translate-y-px ${i % 3 === 0 ? "-rotate-1" : i % 3 === 1 ? "rotate-[.7deg] translate-y-1" : "-rotate-[.4deg]"}`}
          style={{ background: TEMPLATE_PAPER[i % TEMPLATE_PAPER.length], borderRadius: "3px 12px 4px 14px", color: "#3a2a1c" }}>
          <span className="stamp text-[#8a4b2f]">{t.id === "reset" ? "naya saal" : t.id === "travel" ? "plan pakka" : "ready hai"}</span>
          <span className="font-display mt-2.5 block text-[19px] font-bold leading-tight">{t.title}</span>
          <span className="mt-1 block text-[13px] leading-snug text-[#6d563e]">{t.subtitle}</span>
        </button>))}
      </div>
    </section>

    <section aria-label="Your boards" className="mt-6">
      <div className="flex items-end justify-between gap-3">
        <h2 className="font-display text-[26px] font-bold leading-tight">Tumhare boards</h2>
        {boards.length > 0 && <span className="font-hand text-[20px] text-[var(--muted)]">{boards.length} {boards.length === 1 ? "board" : "boards"}, sambhal ke rakhe hain</span>}
      </div>
      {boards.length > 2 && (
        <label className="mt-3 flex items-center gap-2 rounded-[12px] border-[1.5px] border-[var(--line)] bg-[var(--surface)] px-3.5">
          <Search size={18} aria-hidden /><span className="sr-only">Search boards</span>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Board dhoondho…" className="min-h-12 w-full bg-transparent outline-none" /></label>)}
      {!loaded ? <div className="mt-4 grid grid-cols-2 gap-3" aria-label="Loading boards">{[1,2,3,4].map(i => <div key={i} className="aspect-[3/4] animate-pulse rounded-[14px] bg-[var(--surface)]" />)}</div>
      : filtered.length === 0 ? (<div className="paper-card relative mt-4 rounded-[14px] p-7 text-center">
          <span className="tape-corner -top-2.5 left-1/2 -translate-x-1/2 rotate-2" aria-hidden />
          <h3 className="font-display text-[22px] font-bold">{q ? "Is naam ka koi board nahi mila" : "Abhi ek bhi board nahi hai"}</h3>
          <p className="font-hand mx-auto mt-1 max-w-[26ch] text-[22px] leading-tight text-[#a94e2c]">{q ? "spelling check karke phir try karo" : "pehla pin hamesha sabse mushkil hota hai — chhota sa lagao"}</p>
          <button className={`${btnPrimary} mt-4`} onClick={() => setShowTemplates(true)}>Pehla board banao</button></div>)
      : (<div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((b, idx) => { const its = itemsFor(items, b.id);
            return (<article key={b.id} className={`paper-card overflow-hidden rounded-[14px] ${idx % 2 ? "rotate-[.5deg]" : "-rotate-[.5deg]"}`}>
              <Link href={`/board?id=${b.id}`} className="block" aria-label={`Open board ${b.title}`}>
                <BoardPreview board={b} items={its} tilt={idx % 3 - 1} />
              </Link>
              <div className="p-3">
                <div className="flex items-start justify-between gap-1">
                  <h3 className="font-display min-w-0 truncate text-[18px] font-bold leading-tight">{b.title}</h3>
                  <button aria-label={`Options for ${b.title}`} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-[8px] text-[var(--muted)]"
                    onClick={() => { setMenuId(b.id); setRename(b.title); }}><MoreHorizontal size={19} /></button>
                </div>
                <p className="mt-0.5 text-[13px] font-semibold leading-snug text-[var(--muted)]">{its.length} pins · {milestoneMessage(its.length)}</p>
              </div></article>); })}
        </div>)}
    </section>

    <BottomSheet open={showTemplates} onClose={() => setShowTemplates(false)} title="Kaunsa wala pehle?">
      <div className="grid grid-cols-2 gap-3">{TEMPLATES.map((t, i) => (
        <button key={t.id} onClick={() => startTemplate(t)} className={`p-3.5 text-left card-shadow active:translate-y-px ${i % 2 ? "rotate-[.6deg]" : "-rotate-[.6deg]"}`}
          style={{ background: TEMPLATE_PAPER[i % TEMPLATE_PAPER.length], borderRadius: "3px 12px 4px 14px", color: "#3a2a1c" }}>
          <span className="font-display block text-[18px] font-bold leading-tight">{t.title}</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-[#6d563e]">{t.subtitle}</span></button>))}
      </div>
      <button className={`${btnSoft} mt-4 w-full`} onClick={() => { const b = createBoard("Mera naya board"); router.push(`/board?id=${b.id}`); }}>Nahi, khali page do</button>
    </BottomSheet>

    <BottomSheet open={!!menuBoard} onClose={() => setMenuId(null)} title={menuBoard?.title ?? "Board"}>
      {menuBoard && <div className="space-y-3">
        <label className="block text-sm font-bold">Board ka naam<input className={`${inputCls} mt-1`} value={rename} onChange={e => setRename(e.target.value)} /></label>
        <button className={`${btnPrimary} w-full`} onClick={() => { renameBoard(menuBoard.id, rename); setMenuId(null); toast("Naam badal gaya"); }}><Pencil className="mr-1 inline" size={17}/> Naam save karo</button>
        <button className={`${btnSoft} w-full`} onClick={() => { duplicateBoard(menuBoard.id); setMenuId(null); toast("Ek copy bana di hai"); }}><Copy className="mr-1 inline" size={17}/> Copy banao</button>
        <button className="min-h-12 w-full rounded-[12px] border-[1.5px] border-red-200 bg-red-50 font-bold text-red-700" onClick={() => { deleteBoard(menuBoard.id); setMenuId(null); toast("Board hata diya", "Wapas lao", undoDelete); }}><Trash2 className="mr-1 inline" size={17}/> Ye board hata do</button>
        <p className="font-hand text-center text-[19px] text-[var(--muted)]">sab kuch isi phone mein hai — kahin upload nahi hota</p>
      </div>}
    </BottomSheet>
  </main>);
}
