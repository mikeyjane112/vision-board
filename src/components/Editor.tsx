"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Layers, Palette, Image as ImageIcon, Share2, Undo2, Redo2, Heart, Trash2, Copy,
  RotateCw, Minus, LayoutGrid, Shuffle, Lightbulb, Check, Download, Eraser, Wand2, Pencil } from "lucide-react";
import type { BoardItem, ItemType } from "@/lib/types";
import { uid } from "@/lib/types";
import { useBoardStore, itemsFor } from "@/store/useBoardStore";
import { BACKGROUNDS, IDEAS, PAPERS, SCENES, STICKER_CATEGORIES } from "@/lib/data";
import { clamp, pinchTransform, snapToGuides, smartPlacement, milestoneMessage, distance, angleDeg } from "@/lib/canvas-math";
import { ItemView, boardBgStyle } from "./ItemView";
import { BottomSheet, btnPrimary, btnSoft, inputCls } from "./BottomSheet";
import { useToast } from "./AppShell";
import { compressImage, isSafeImageUrl } from "@/lib/image";
import { haptic, sharePngNative } from "@/lib/native";
import { downloadOrShare } from "@/lib/backup";

const BW = 390, BH = 700;
type Sheet = "add" | "layers" | "style" | "bg" | "share" | "edit" | "stickers" | null;

export function Editor({ boardId }: { boardId: string }) {
  const toast = useToast();
  const store = useBoardStore();
  const board = store.boards.find(b => b.id === boardId);
  const [items, setItems] = useState<BoardItem[]>([]);
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [guides, setGuides] = useState({ x: false, y: false });
  const [confetti, setConfetti] = useState(0);
  const [scale, setScale] = useState(1);
  const canvasRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const history = useRef<BoardItem[][]>([]); const future = useRef<BoardItem[][]>([]);
  const gesture = useRef<{ id: string; pointers: Map<number, {x:number;y:number}>; start: BoardItem; startDist: number; startAngle: number; moved: boolean; longTimer?: ReturnType<typeof setTimeout> } | null>(null);
  const lastTap = useRef(0);

  // One-time hydration of local editor state from the persisted store.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (store.loaded && !ready) { setItems(itemsFor(store.items, boardId)); setReady(true); } }, [store.loaded, store.items, boardId, ready]);
  useEffect(() => { const el = wrapRef.current; if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / BW)); ro.observe(el); return () => ro.disconnect(); }, []);

  const commit = useCallback((next: BoardItem[], record = true) => {
    if (record) { history.current.push(items); if (history.current.length > 60) history.current.shift(); future.current = []; }
    setItems(next); store.setItems(boardId, next);
  }, [items, boardId, store]);
  const undo = () => { const prev = history.current.pop(); if (!prev) return; future.current.push(items); setItems(prev); store.setItems(boardId, prev); };
  const redo = () => { const nxt = future.current.pop(); if (!nxt) return; history.current.push(items); setItems(nxt); store.setItems(boardId, nxt); };
  const sel = items.find(i => i.id === selected);
  const patchSel = (patch: Partial<BoardItem>, record = true) => { if (!sel) return; commit(items.map(i => i.id === sel.id ? { ...i, ...patch } : i), record); };
  const patchContent = (patch: Partial<BoardItem["content"]>) => { if (!sel) return; patchSel({ content: { ...sel.content, ...patch } }); };

  const addItem = (type: ItemType, content: BoardItem["content"], w = 170, h = 160) => {
    const pos = smartPlacement(items.length, BW, BH, w, h);
    const item: BoardItem = { id: uid(), boardId, type, content, x: pos.x, y: pos.y, w, h,
      rotation: items.length % 2 ? 2.5 : -2.5, z: Math.max(0, ...items.map(i => i.z)) + 1, createdAt: Date.now(), updatedAt: Date.now() };
    commit([...items, item]); setSelected(item.id); setConfetti(c => c + 1); setSheet(null); haptic();
    toast(`Chipka diya — ${items.length + 1} pins ho gaye. ${milestoneMessage(items.length + 1)}`);
  };

  /* ---- gestures: drag / pinch-scale / two-finger rotate / long-press / double-tap ---- */
  const onDown = (e: React.PointerEvent, item: BoardItem) => {
    e.stopPropagation(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setSelected(item.id);
    // eslint-disable-next-line react-hooks/purity -- event handler, not render
    const now = Date.now();
    if (now - lastTap.current < 320) { setSheet("edit"); }
    lastTap.current = now;
    const g = gesture.current;
    if (g && g.id === item.id) { g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const pts = [...g.pointers.values()];
      if (pts.length === 2) { g.startDist = distance(pts[0], pts[1]); g.startAngle = angleDeg(pts[0], pts[1]); g.start = item; }
      return; }
    history.current.push(items); future.current = [];
    const timer = setTimeout(() => { if (!gesture.current?.moved) setSheet("style"); }, 600);
    gesture.current = { id: item.id, pointers: new Map([[e.pointerId, { x: e.clientX, y: e.clientY }]]),
      start: item, startDist: 0, startAngle: 0, moved: false, longTimer: timer };
  };
  const onMove = (e: React.PointerEvent) => {
    const g = gesture.current; if (!g || !g.pointers.has(e.pointerId)) return;
    const prev = g.pointers.get(e.pointerId)!;
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...g.pointers.values()];
    if (Math.abs(e.clientX - prev.x) + Math.abs(e.clientY - prev.y) > 2) g.moved = true;
    setItems(cur => cur.map(i => { if (i.id !== g.id) return i;
      if (pts.length >= 2 && g.startDist > 0) {
        const t = pinchTransform(g.startDist, distance(pts[0], pts[1]), g.startAngle, angleDeg(pts[0], pts[1]), g.start.w, g.start.h, g.start.rotation);
        return { ...i, w: t.w, h: t.h, rotation: t.rotation };
      }
      const dx = (e.clientX - prev.x) / scale, dy = (e.clientY - prev.y) / scale;
      const snapped = snapToGuides(i.x + dx, i.y + dy, i.w, i.h, BW, BH);
      setGuides({ x: snapped.guideX, y: snapped.guideY });
      return { ...i, x: clamp(snapped.x, -i.w + 60, BW - 40), y: clamp(snapped.y, -i.h + 60, BH - 40) };
    }));
  };
  const onUp = (e: React.PointerEvent) => {
    const g = gesture.current; if (!g) return;
    g.pointers.delete(e.pointerId);
    if (g.pointers.size === 0) { if (g.longTimer) clearTimeout(g.longTimer); gesture.current = null; setGuides({ x: false, y: false });
      setItems(cur => { store.setItems(boardId, cur); return cur; }); }
  };
  const onKey = (e: React.KeyboardEvent, item: BoardItem) => {
    const step = e.shiftKey ? 10 : 2; let patch: Partial<BoardItem> | null = null;
    if (e.key === "ArrowLeft") patch = { x: item.x - step }; else if (e.key === "ArrowRight") patch = { x: item.x + step };
    else if (e.key === "ArrowUp") patch = { y: item.y - step }; else if (e.key === "ArrowDown") patch = { y: item.y + step };
    else if (e.key === "[") patch = { rotation: item.rotation - 3 }; else if (e.key === "]") patch = { rotation: item.rotation + 3 };
    else if (e.key === "+" || e.key === "=") patch = { w: item.w * 1.08, h: item.h * 1.08 };
    else if (e.key === "-") patch = { w: item.w * .92, h: item.h * .92 };
    else if (e.key === "Delete" || e.key === "Backspace") { commit(items.filter(i => i.id !== item.id)); setSelected(null); }
    if (patch) { e.preventDefault(); setSelected(item.id); commit(items.map(i => i.id === item.id ? { ...i, ...patch } : i), false); }
  };

  const tidy = () => { const sorted = [...items].sort((a, b) => a.z - b.z);
    commit(sorted.map((i, idx) => { const col = idx % 2, row = Math.floor(idx / 2);
      return { ...i, x: 18 + col * 188, y: 70 + row * 205, w: Math.min(i.w, 172), rotation: idx % 2 ? 1.5 : -1.5 }; }));
    toast("Thoda saaf-suthra kar diya"); };
  const exportPng = async (share = false) => {
    if (!canvasRef.current || !board) return; toast("Photo bana raha hoon, ek second…");
    try { const { toPng } = await import("html-to-image");
      const url = await toPng(canvasRef.current, { pixelRatio: 2, cacheBust: true });
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], `${board.title.replace(/\s+/g, "-").toLowerCase()}-vision-board.png`, { type: "image/png" });
      if (share && await sharePngNative(blob, file.name, board.title)) return;
      if (share && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: board.title, text: "Mera vision board — tum bhi banao, maza aayega" }); return; }
      const a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); toast("Photo save ho gayi — jahan chaaho lagao");
    } catch { toast("Photo nahi ban payi — net se li hui photo hata ke phir try karo"); }
  };

  const exportStory = async () => {
    if (!canvasRef.current || !board) return; toast("Story wali photo bana raha hoon…");
    try { const { toPng } = await import("html-to-image");
      const url = await toPng(canvasRef.current, { pixelRatio: 2, cacheBust: true });
      const img = new Image(); await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
      const c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
      const ctx = c.getContext("2d")!; ctx.fillStyle = "#fbf3e2"; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = "#3a2a1c"; ctx.font = "700 64px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText(board.title.slice(0, 26), 540, 150);
      const w = 960, h = Math.min(1500, (img.height / img.width) * w);
      ctx.drawImage(img, 60, 220, w, h);
      ctx.font = "44px Georgia, serif"; ctx.fillStyle = "#a94e2c";
      ctx.fillText("jo chahiye, yahan chipka diya", 540, 220 + h + 110);
      const blob = await new Promise<Blob | null>(res => c.toBlob(res, "image/png"));
      if (!blob) throw new Error("no blob");
      if (await sharePngNative(blob, "vision-board-story.png", board.title)) return;
      const file = new File([blob], "vision-board-story.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: board.title }); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      toast("Story photo save ho gayi (1080×1920)");
    } catch { toast("Story photo nahi bani — aam wali photo try karo"); }
  };
  const exportBoardJson = async () => { if (!board) return;
    const json = JSON.stringify({ app: "vision-board", version: 1, exportedAt: new Date().toISOString(), board, items }, null, 2);
    await downloadOrShare(`${board.title.replace(/\s+/g, "-").toLowerCase()}-board.json`, json);
    toast("Board ki copy nikaal di — Settings se wapas la sakte ho"); };
  const bg = useMemo(() => board ? boardBgStyle(board.background) : { className: "board-paper" }, [board]);
  if (!store.loaded || !ready) return <main className="mx-auto max-w-xl p-4"><div className="aspect-[9/16] animate-pulse rounded-[28px] bg-[var(--surface)]" aria-label="Loading board" /></main>;
  if (!board) return <main className="mx-auto max-w-xl p-8 text-center"><h1 className="font-display mt-2 text-2xl font-bold">Ye board kahin kho gaya</h1>
    <p className="font-hand mt-1 text-[22px] text-[var(--muted)]">shayad hata diya tha, ya link purana hai</p>
    <Link href="/" className={`${btnPrimary} mt-4 inline-flex`}>Apne boards par wapas</Link></main>;

  return (<main className="mx-auto w-full max-w-3xl px-3 pb-40 safe-t">
    <header className="flex items-center gap-2 py-3">
      <Link href="/" aria-label="Back to boards" className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border-[1.5px] border-[var(--line)] bg-[var(--surface)]"><ArrowLeft size={20}/></Link>
      <input aria-label="Board title" value={board.title} onChange={e => store.renameBoard(board.id, e.target.value)}
        className="font-display min-w-0 flex-1 bg-transparent text-[26px] font-black leading-tight outline-none" />
      <button aria-label="Undo" onClick={undo} className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border-[1.5px] border-[var(--line)] bg-[var(--surface)]"><Undo2 size={18}/></button>
      <button aria-label="Redo" onClick={redo} className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border-[1.5px] border-[var(--line)] bg-[var(--surface)]"><Redo2 size={18}/></button>
    </header>
    <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
      <p className="min-w-0 text-sm font-bold leading-snug">
        {items.length} pins <span className="font-hand text-[19px] font-normal text-[#a94e2c]">· {milestoneMessage(items.length)}</span>
      </p>
      <span className="flex shrink-0 items-center gap-1 text-[13px] font-extrabold text-[#55663f]" aria-live="polite">
        <Check size={14}/> {store.saving ? "Save ho raha hai…" : "Save ho gaya"}</span>
    </div>
    <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
      <p className="font-hand text-[19px] leading-none text-[var(--muted)]">ghaseeto, chipkao, ghumao — galti ho toh undo hai</p>
      <div className="flex shrink-0 rounded-[10px] border-[1.5px] border-[var(--line)] bg-[var(--surface)] p-1" role="group" aria-label="Layout mode">
        {([["freeform", "Apni marzi"], ["grid", "Line se"]] as const).map(([m, label]) => <button key={m} aria-pressed={board.layout === m}
          onClick={() => store.updateBoard(board.id, { layout: m })}
          className={`min-h-9 whitespace-nowrap rounded-[7px] px-2.5 text-[13px] font-bold ${board.layout === m ? "bg-[#a94e2c] text-[#fff6e8]" : ""}`}>{label}</button>)}
      </div>
    </div>

    <div ref={wrapRef} className="relative mx-auto w-full max-w-[560px]">
      <div ref={canvasRef} role="application" aria-label={`${board.title} canvas. Tap an item to select, drag to move, pinch to resize and rotate.`}
        className={`relative overflow-hidden rounded-[10px] border-2 border-[#fffaf0] shadow-[3px_5px_0_rgba(58,42,28,.18),0_18px_36px_rgba(58,42,28,.20)] ${bg.className}`}
        style={{ ...bg.style, height: BH * scale, touchAction: "none", overscrollBehavior: "none" }}
        onPointerDown={() => setSelected(null)}
        onDragOver={e => e.preventDefault()}
        onDrop={async e => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) { try { addItem("image", { src: await compressImage(f), caption: "ye wala" }, 170, 200); } catch (err) { toast(String((err as Error).message)); } } }}>
        {confetti > 0 && <div key={confetti} aria-hidden className="pointer-events-none absolute inset-x-0 top-16 z-50 flex justify-center"><span className="font-hand pop -rotate-3 bg-[#f7e3ae] px-4 py-1 text-[26px] text-[#5a4310] card-shadow" style={{borderRadius:"2px 9px 3px 11px"}}>chipak gaya!</span></div>}
        {guides.x && <div aria-hidden className="absolute inset-y-0 left-1/2 z-40 w-0.5 bg-[#b5522f]/70" />}
        {guides.y && <div aria-hidden className="absolute inset-x-0 top-1/2 z-40 h-0.5 bg-[#b5522f]/70" />}
        {board.layout === "grid" ? (
          <div className="grid h-full grid-cols-2 content-start gap-3 overflow-y-auto p-4">
            {[...items].sort((a,b)=>a.z-b.z).map(i => (
              <button key={i.id} onClick={() => { setSelected(i.id); setSheet("style"); }} className="relative aspect-[4/5] text-left" aria-label={`Edit ${i.type} item`}>
                <ItemView item={i} onToggleStep={sid => commit(items.map(x => x.id === i.id ? { ...x, content: { ...x.content, steps: x.content.steps?.map(s => s.id === sid ? { ...s, done: !s.done } : s) } } : x))} />
              </button>))}
            {items.length === 0 && <p className="col-span-2 p-8 text-center font-hand text-3xl">pehli wish chipkao, neeche se</p>}
          </div>
        ) : (
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: BW, height: BH, transform: `scale(${scale})` }}>
            <p className="font-hand pointer-events-none absolute inset-x-4 top-2.5 truncate text-center text-[23px] text-[#8a5a32]">{board.subtitle ?? "jo chahiye, yahan chipka do"}</p>
            {[...items].sort((a,b)=>a.z-b.z).map(i => (
              <div key={i.id} role="button" tabIndex={0} aria-label={`${i.type} item${i.content.text ? ": " + i.content.text.slice(0, 40) : ""}. Arrow keys move, brackets rotate, plus/minus resize.`}
                className={`absolute cursor-grab active:cursor-grabbing ${selected === i.id ? "outline-[3px] outline-dashed outline-[#b5522f] outline-offset-4 rounded-lg" : ""}`}
                style={{ left: i.x, top: i.y, width: i.w, height: i.h, zIndex: i.z, transform: `rotate(${i.rotation}deg)`, touchAction: "none" }}
                onPointerDown={e => onDown(e, i)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
                onKeyDown={e => onKey(e, i)} onFocus={() => setSelected(i.id)}>
                <ItemView item={i} onToggleStep={sid => commit(items.map(x => x.id === i.id ? { ...x, content: { ...x.content, steps: x.content.steps?.map(s => s.id === sid ? { ...s, done: !s.done } : s) } } : x))} />
              </div>))}
            {items.length === 0 && <div className="absolute inset-0 grid place-items-center p-10 text-center">
              <div><p className="font-display text-[26px] font-bold">Bilkul khali page</p>
              <p className="font-hand mt-1 text-[24px] leading-tight text-[#a94e2c]">neeche Add dabao aur pehli wish chipka do — chhoti si hi sahi</p></div></div>}
          </div>)}
      </div>
      <p className="mt-2 text-center text-[13px] font-semibold text-[var(--muted)]">Ungli se ghaseeto · do ungliyon se bada-chhota aur ghumao · do baar tap = badlo</p>
    </div>

    {sel && (<div className="fixed inset-x-0 bottom-[104px] z-40 mx-auto flex w-fit max-w-[96vw] -rotate-[.5deg] items-center gap-1 overflow-x-auto rounded-[14px] border-2 border-[#241a12] bg-[#3a2a1c] p-1.5 text-[#fff6e8] shadow-[3px_4px_0_rgba(58,42,28,.35)]" role="toolbar" aria-label="Selected item actions">
      <span className="px-2 text-xs font-extrabold">{Math.round((sel.w / 170) * 100)}%</span>
      <button aria-label="Make smaller" className="grid h-11 w-11 place-items-center rounded-[9px] hover:bg-white/10" onClick={() => patchSel({ w: clamp(sel.w * .88, 56, 560), h: clamp(sel.h * .88, 44, 560) })}><Minus size={18}/></button>
      <button aria-label="Make bigger" className="grid h-11 w-11 place-items-center rounded-[9px] hover:bg-white/10" onClick={() => patchSel({ w: clamp(sel.w * 1.14, 56, 560), h: clamp(sel.h * 1.14, 44, 560) })}><Plus size={18}/></button>
      <button aria-label="Rotate" className="grid h-11 w-11 place-items-center rounded-[9px] hover:bg-white/10" onClick={() => patchSel({ rotation: sel.rotation + 6 })}><RotateCw size={18}/></button>
      <button aria-label={sel.content.loved ? "Unlove" : "Love this pin"} aria-pressed={!!sel.content.loved} className="grid h-11 w-11 place-items-center rounded-[9px] hover:bg-white/10" onClick={() => patchContent({ loved: !sel.content.loved })}><Heart size={18} className={sel.content.loved ? "fill-[#e88ca0] text-[#e88ca0]" : ""}/></button>
      <button aria-label="Edit" className="grid h-11 w-11 place-items-center rounded-[9px] hover:bg-white/10" onClick={() => setSheet("edit")}><Pencil size={18}/></button>
      <button aria-label="Duplicate" className="grid h-11 w-11 place-items-center rounded-[9px] hover:bg-white/10" onClick={() => { const c = { ...sel, id: uid(), x: sel.x + 24, y: sel.y + 24, z: Math.max(...items.map(i=>i.z)) + 1 }; commit([...items, c]); setSelected(c.id); }}><Copy size={18}/></button>
      <button aria-label="Delete item" className="grid h-11 w-11 place-items-center rounded-[9px] hover:bg-white/10" onClick={() => { commit(items.filter(i => i.id !== sel.id)); setSelected(null); toast("Pin hata diya", "Wapas lao", undo); }}><Trash2 size={18}/></button>
    </div>)}

    <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(.75rem,env(safe-area-inset-bottom))]" aria-label="Editor tools">
      <div className="ticket grid w-full max-w-md grid-cols-5 rounded-[16px] px-1.5 pb-1.5 pt-3">
        {([["add", Plus, "Add"], ["layers", Layers, "Layers"], ["style", Palette, "Style"], ["bg", ImageIcon, "Paper"], ["share", Share2, "Share"]] as const).map(([key, Icon, label], i) => (
          <button key={key} onClick={() => setSheet(key)} className={`flex min-h-[62px] flex-col items-center justify-center gap-0.5 text-[12px] font-extrabold active:translate-y-px ${i % 2 ? "rotate-[.4deg]" : "-rotate-[.4deg]"}`}>
            <span className={`grid h-10 w-11 place-items-center rounded-[10px] ${key === "add" ? "-rotate-3 border-2 border-dashed border-[#f1e3c8]/80 bg-[#a94e2c] text-[#fff6e8] shadow-[2px_3px_0_rgba(58,42,28,.3)]" : "text-[var(--muted)]"}`}><Icon size={21}/></span>{label}</button>))}
      </div>
    </nav>

    <AddSheet open={sheet === "add"} onClose={() => setSheet(null)} addItem={addItem} openStickers={() => setSheet("stickers")} toast={toast} />
    <StickerSheet open={sheet === "stickers"} onClose={() => setSheet(null)} addItem={addItem} />
    <BottomSheet open={sheet === "layers"} onClose={() => setSheet(null)} title="Upar-neeche, saaf-suthra">
      <div className="mb-3 flex gap-2">
        <button className={`${btnSoft} flex-1`} onClick={tidy}><LayoutGrid className="mr-1 inline" size={17}/> Line se laga do</button>
        <button className="min-h-12 flex-1 rounded-[12px] border-[1.5px] border-red-200 bg-red-50 font-bold text-red-700" onClick={() => { if (confirm("Saare pins hata dun? Undo se wapas aa jayenge.")) { commit([]); setSelected(null); toast("Board khali kar diya", "Wapas lao", undo); } }}><Eraser className="mr-1 inline" size={17}/> Sab hata do</button>
      </div>
      <ul className="space-y-2">{[...items].sort((a,b)=>b.z-a.z).map(i => (
        <li key={i.id} className="flex items-center gap-2 rounded-[10px] border-[1.5px] border-[var(--line)] bg-[var(--bg)] p-2 pl-4">
          <span className="min-w-0 flex-1 truncate font-bold capitalize">{i.type} · {i.content.heading ?? i.content.text ?? i.content.caption ?? i.content.emoji ?? ""}</span>
          <button aria-label="Bring forward" className="min-h-11 rounded-[9px] border border-[var(--line)] bg-[var(--surface)] px-3 font-bold" onClick={() => commit(items.map(x => x.id === i.id ? { ...x, z: x.z + 1.5 } : x))}>↑ Upar</button>
          <button aria-label="Send backward" className="min-h-11 rounded-[9px] border border-[var(--line)] bg-[var(--surface)] px-3 font-bold" onClick={() => commit(items.map(x => x.id === i.id ? { ...x, z: x.z - 1.5 } : x))}>↓ Neeche</button>
        </li>))}</ul>
      {items.length === 0 && <p className="font-hand text-center text-[21px] text-[var(--muted)]">abhi kuch chipka hi nahi hai</p>}
    </BottomSheet>
    <BottomSheet open={sheet === "style"} onClose={() => setSheet(null)} title="Is pin ko sajao">
      {!sel ? <p className="font-hand text-center text-[22px] text-[var(--muted)]">pehle board par ek pin chhuo, phir yahan sajana</p> : (
        <div className="space-y-4">
          <div><p className="mb-2 text-sm font-extrabold">Kitna bada — {Math.round((sel.w / 170) * 100)}%</p>
            <input aria-label="Item size percent" type="range" min={40} max={260} value={Math.round((sel.w / 170) * 100)} className="w-full accent-[#a94e2c]"
              onChange={e => { const pct = Number(e.target.value) / 100; const ratio = sel.h / sel.w; patchSel({ w: 170 * pct, h: 170 * pct * ratio }, false); }} /></div>
          <div><p className="mb-2 text-sm font-extrabold">Kitna tedha — {Math.round(sel.rotation)}°</p>
            <input aria-label="Item rotation" type="range" min={-30} max={30} value={sel.rotation} className="w-full accent-[#b5522f]"
              onChange={e => patchSel({ rotation: Number(e.target.value) }, false)} /></div>
          {(sel.type === "text" || sel.type === "sticky") && <>
            <div><p className="mb-2 text-sm font-extrabold">Likhaai kaisi ho</p><div className="flex flex-wrap gap-2">
              {(["serif","hand","sans","type"] as const).map(f => <button key={f} aria-pressed={sel.content.font === f} onClick={() => patchContent({ font: f })}
                className={`min-h-11 rounded-[10px] px-4 font-bold capitalize ${sel.content.font === f ? "border-2 border-[#7c3a20] bg-[#a94e2c] text-[#fff6e8]" : "border-[1.5px] border-[var(--line)] bg-[var(--bg)]"}`}>{f === "serif" ? "Kitabi" : f === "hand" ? "Haath ki" : f === "type" ? "Typewriter" : "Saaf"}</button>)}</div></div>
            <div><p className="mb-2 text-sm font-extrabold">Syaahi ka rang</p><div className="flex gap-2">
              {["#3a2a1c","#a94e2c","#33402a","#2c3e55","#7a3a5a","#fff6e8"].map(c => <button key={c} aria-label={`Colour ${c}`} onClick={() => patchContent({ color: c })}
                className="h-11 w-11 -rotate-3 rounded-[10px] border-2 border-white shadow" style={{ background: c }} />)}</div></div>
            <div><p className="mb-2 text-sm font-extrabold">Kis taraf rakhein</p><div className="flex gap-2">
              {(["left","center","right"] as const).map(a => <button key={a} aria-pressed={sel.content.align === a} onClick={() => patchContent({ align: a })}
                className={`min-h-11 rounded-[10px] px-4 font-bold ${sel.content.align === a ? "border-2 border-[#7c3a20] bg-[#a94e2c] text-[#fff6e8]" : "border-[1.5px] border-[var(--line)] bg-[var(--bg)]"}`}>{a === "left" ? "Baayein" : a === "right" ? "Daayein" : "Beech mein"}</button>)}</div></div>
          </>}
          {sel.type === "sticky" && <div><p className="mb-2 text-sm font-extrabold">Kaunsa kagaz</p><div className="flex flex-wrap gap-2">
            {PAPERS.map(p => <button key={p.id} aria-label={p.label} aria-pressed={sel.content.paper === p.id} onClick={() => patchContent({ paper: p.id })}
              className={`h-12 w-12 -rotate-2 rounded-[8px] border-2 shadow ${sel.content.paper === p.id ? "border-[#a94e2c]" : "border-white"}`} style={{ background: p.bg }} />)}</div></div>}
          <button className={`${btnPrimary} w-full`} onClick={() => setSheet("edit")}><Pencil className="mr-1 inline" size={17}/> Shabd badlo</button>
        </div>)}
    </BottomSheet>
    <BottomSheet open={sheet === "bg"} onClose={() => setSheet(null)} title="Board ka kagaz">
      <div className="grid grid-cols-2 gap-3">{BACKGROUNDS.map(b => { const s = boardBgStyle(b);
        return <button key={b.label} aria-pressed={board.background.label === b.label} onClick={() => { store.updateBoard(board.id, { background: b }); toast(`${b.label} wala kagaz laga diya`); }}
          className={`h-24 rounded-[10px] border-2 p-3 text-left font-bold text-[#3a2a1c] card-shadow ${s.className} ${board.background.label === b.label ? "border-[#a94e2c]" : "border-white"}`} style={s.style}>{b.label}</button>; })}
      </div>
      <label className={`${btnSoft} mt-4 flex cursor-pointer items-center justify-center`}>Apni photo peeche lagao
        <input type="file" accept="image/*" className="sr-only" onChange={async e => { const f = e.target.files?.[0]; if (!f) return;
          try { store.updateBoard(board.id, { background: { kind: "image", value: await compressImage(f), label: "Meri photo" } }); } catch (err) { toast(String((err as Error).message)); } }} /></label>
    </BottomSheet>
    <BottomSheet open={sheet === "share"} onClose={() => setSheet(null)} title="Kisi ko dikhao">
      <div className="space-y-3">
        <button className={`${btnPrimary} w-full text-lg`} onClick={() => exportPng(true)}><Share2 className="mr-1 inline" size={18}/> Photo bhej do</button>
        <button className={`${btnSoft} w-full`} onClick={() => exportPng(false)}><Download className="mr-1 inline" size={17}/> Photo save karo</button>
        <button className={`${btnSoft} w-full`} onClick={exportStory}>Story wali photo (1080×1920)</button>
        <button className={`${btnSoft} w-full`} onClick={exportBoardJson}>Is board ki copy nikaalo</button>
        <p className="rounded-[12px] border border-dashed border-[var(--line)] bg-[var(--bg)] p-4 text-sm leading-relaxed text-[var(--muted)]">Board isi phone mein rehta hai. Photo jahan chaaho lagao — WhatsApp status, Instagram, ya Amma ko bhej do. Poori copy Settings mein milti hai.</p>
      </div>
    </BottomSheet>
    <EditSheet open={sheet === "edit"} onClose={() => setSheet(null)} item={sel} patchContent={patchContent} />
  </main>);
}

function AddSheet({ open, onClose, addItem, openStickers, toast }: { open: boolean; onClose: () => void;
  addItem: (t: ItemType, c: BoardItem["content"], w?: number, h?: number) => void; openStickers: () => void; toast: (m: string) => void }) {
  const [heading, setHeading] = useState("Is saal bas ye"); const [wish, setWish] = useState(""); const [paper, setPaper] = useState("rose");
  const [url, setUrl] = useState(""); const [goalTitle, setGoalTitle] = useState(""); const [goalCat, setGoalCat] = useState("Zindagi");
  const [goalDate, setGoalDate] = useState("2027-12-31"); const [steps, setSteps] = useState("Pehla chhota kadam\nDoosra kadam\nTeesra kadam");
  const idea = () => setWish(IDEAS[Math.floor(Math.random() * IDEAS.length)]);
  return (<BottomSheet open={open} onClose={onClose} title="Kuch naya chipkao">
    <section className="index-card relative rounded-[14px] py-4 pl-12 pr-4">
      <h3 className="font-display text-lg font-bold">Ek wish likho</h3>
      <input aria-label="Wish heading" className={`${inputCls} mt-2`} value={heading} onChange={e => setHeading(e.target.value)} />
      <textarea aria-label="Your wish" className={`${inputCls} mt-2`} rows={2} value={wish} onChange={e => setWish(e.target.value)} placeholder="Aise likho jaise ho hi raha ho…" />
      <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Note paper">
        {PAPERS.map(p => <button key={p.id} aria-label={p.label} aria-pressed={paper === p.id} onClick={() => setPaper(p.id)}
          className={`h-11 w-11 shrink-0 -rotate-2 rounded-[8px] border-2 shadow ${paper === p.id ? "border-[#a94e2c]" : "border-white"}`} style={{ background: p.bg }} />)}
        <button className="min-h-11 flex-1 whitespace-nowrap rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 text-sm font-bold" onClick={idea}><Lightbulb className="mr-1 inline" size={16}/> Kuch sujhao</button>
      </div>
      <button className={`${btnPrimary} mt-3 w-full`} disabled={!wish.trim()} onClick={() => { addItem("sticky", { heading, text: wish, paper }, 178, 172); setWish(""); }}>Ye wish chipka do</button>
    </section>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <label className={`${btnSoft} flex cursor-pointer items-center justify-center text-center`}>Photo lagao (camera / gallery)
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={async e => { const f = e.target.files?.[0]; if (!f) return;
          try { addItem("image", { src: await compressImage(f), caption: "ye wala din" }, 175, 205); } catch (err) { toast(String((err as Error).message)); } }} /></label>
      <button className={btnSoft} onClick={openStickers}>Sticker chuno</button>
      <button className={btnSoft} onClick={() => { const sc = SCENES[Math.floor(Math.random() * SCENES.length)]; addItem("image", { ...sc }, 165, 195); }}>Ek bani-banai tasveer</button>
      <button className={btnSoft} onClick={() => addItem("text", { text: "“dhire dhire, ho jayega.”", font: "hand", size: 27, color: "#8a4b2f", align: "center" }, 224, 80)}>Ek line likho</button>
    </div>
    <div className="mt-3 flex gap-2">
      <input aria-label="Image URL" className={inputCls} value={url} onChange={e => setUrl(e.target.value)} placeholder="Photo ka link chipkao…" inputMode="url" />
      <button className={`${btnPrimary} shrink-0`} onClick={() => { if (!isSafeImageUrl(url)) { toast("Ye photo ka link nahi lag raha"); return; }
        addItem("image", { src: url, caption: "net se mili" }, 175, 205); setUrl(""); }}>Chipkao</button>
    </div>
    <section className="index-card relative mt-4 rounded-[14px] py-4 pl-12 pr-4">
      <h3 className="font-display text-lg font-bold">Ek goal card bhi?</h3>
      <input aria-label="Goal title" className={`${inputCls} mt-2`} value={goalTitle} onChange={e => setGoalTitle(e.target.value)} placeholder="jaise: 5 km bina ruke" />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <input aria-label="Goal category" className={inputCls} value={goalCat} onChange={e => setGoalCat(e.target.value)} />
        <input aria-label="Target date" type="date" className={inputCls} value={goalDate} onChange={e => setGoalDate(e.target.value)} />
      </div>
      <textarea aria-label="Goal steps, one per line" className={`${inputCls} mt-2`} rows={3} value={steps} onChange={e => setSteps(e.target.value)} />
      <button className={`${btnPrimary} mt-3 w-full`} disabled={!goalTitle.trim()} onClick={() => addItem("goal",
        { heading: goalTitle, category: goalCat, targetDate: goalDate, steps: steps.split("\n").filter(Boolean).slice(0, 5).map((label, i) => ({ id: "s" + i + label.length, label, done: false })) }, 206, 200)}>Ye goal chipka do</button>
    </section>
    <Link href="/generate" className="mt-4 flex min-h-12 items-center justify-center rounded-[12px] border-2 border-[#241a12] bg-[#3a2a1c] font-extrabold text-[#fff6e8] shadow-[2px_3px_0_rgba(58,42,28,.35)]">
      <Wand2 className="mr-1" size={18}/> Ya poora board main bana dun?</Link>
  </BottomSheet>);
}
function StickerSheet({ open, onClose, addItem }: { open: boolean; onClose: () => void; addItem: (t: ItemType, c: BoardItem["content"], w?: number, h?: number) => void }) {
  const [cat, setCat] = useState(Object.keys(STICKER_CATEGORIES)[0]);
  const all = Object.values(STICKER_CATEGORIES).flat();
  return (<BottomSheet open={open} onClose={onClose} title="Sticker chuno">
    <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Sticker categories">
      {Object.keys(STICKER_CATEGORIES).map(c => <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
        className={`min-h-11 shrink-0 rounded-[10px] px-4 font-bold ${cat === c ? "border-2 border-[#7c3a20] bg-[#a94e2c] text-[#fff6e8]" : "border-[1.5px] border-[var(--line)] bg-[var(--bg)]"}`}>{c}</button>)}
    </div>
    <div className="mt-3 grid grid-cols-5 gap-2">
      {STICKER_CATEGORIES[cat].map(e => <button key={e} aria-label={`Add sticker ${e}`} onClick={() => addItem("sticker", { emoji: e }, 72, 72)}
        className="grid aspect-square -rotate-2 place-items-center rounded-[10px] border border-[var(--line)] bg-[var(--paper)] text-4xl shadow-[2px_2px_0_rgba(58,42,28,.12)] active:translate-y-px">{e}</button>)}
    </div>
    <button className={`${btnPrimary} mt-4 w-full`} onClick={() => addItem("sticker", { emoji: all[Math.floor(Math.random() * all.length)] }, 72, 72)}>
      <Shuffle className="mr-1 inline" size={17}/> Kuch bhi utha do, surprise</button>
  </BottomSheet>);
}
function EditSheet({ open, onClose, item, patchContent }: { open: boolean; onClose: () => void; item?: BoardItem; patchContent: (p: Partial<BoardItem["content"]>) => void }) {
  return (<BottomSheet open={open} onClose={onClose} title="Is pin ko badlo">
    {!item ? <p className="font-hand text-center text-[22px] text-[var(--muted)]">pehle ek pin chhuo</p> : (
      <div className="space-y-3">
        {(item.type === "sticky" || item.type === "goal") && <label className="block text-sm font-extrabold">Upar wali line
          <input className={`${inputCls} mt-1`} value={item.content.heading ?? ""} onChange={e => patchContent({ heading: e.target.value })} /></label>}
        {(item.type === "sticky" || item.type === "text") && <label className="block text-sm font-extrabold">Baaki baat
          <textarea className={`${inputCls} mt-1`} rows={3} value={item.content.text ?? ""} onChange={e => patchContent({ text: e.target.value })} /></label>}
        {item.type === "image" && <label className="block text-sm font-extrabold">Photo ke neeche kya likhein
          <input className={`${inputCls} mt-1`} value={item.content.caption ?? ""} onChange={e => patchContent({ caption: e.target.value })} /></label>}
        {item.type === "sticker" && <div className="grid grid-cols-5 gap-2">{Object.values(STICKER_CATEGORIES).flat().slice(0, 20).map(e =>
          <button key={e} aria-label={`Change sticker to ${e}`} onClick={() => patchContent({ emoji: e })} className="grid aspect-square -rotate-2 place-items-center rounded-[10px] border border-[var(--line)] bg-[var(--paper)] text-4xl">{e}</button>)}</div>}
        {item.type === "goal" && <label className="block text-sm font-extrabold">Kadam, ek line mein ek
          <textarea className={`${inputCls} mt-1`} rows={4} value={(item.content.steps ?? []).map(s => s.label).join("\n")}
            onChange={e => patchContent({ steps: e.target.value.split("\n").filter(Boolean).map((label, i) => ({ id: item.content.steps?.[i]?.id ?? "s" + i, label, done: item.content.steps?.[i]?.done ?? false })) })} /></label>}
        <button className={`${btnPrimary} w-full`} onClick={onClose}>Ho gaya — save bhi ho gaya</button>
      </div>)}
  </BottomSheet>);
}
