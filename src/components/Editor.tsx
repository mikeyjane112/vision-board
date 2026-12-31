"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Layers, Palette, Image as ImageIcon, Share2, Undo2, Redo2, Heart, Trash2, Copy,
  RotateCw, Minus, LayoutGrid, Shuffle, Lightbulb, Check, Download, Eraser, Wand2, Pencil, AlertTriangle } from "lucide-react";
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

const BW = 390, BH = 700, MAX_HISTORY = 60;
type Sheet = "add" | "layers" | "style" | "bg" | "share" | "edit" | "stickers" | null;

export function Editor({ boardId }: { boardId: string }) {
  const toast = useToast();
  const store = useBoardStore();
  const board = store.boards.find(b => b.id === boardId);
  const [items, setItems] = useState<BoardItem[]>([]);
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [guides, setGuides] = useState({ x: false, y: false });
  const [confetti, setConfetti] = useState(0);
  const [scale, setScale] = useState(1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const history = useRef<BoardItem[][]>([]); const future = useRef<BoardItem[][]>([]);
  const gesture = useRef<{ id: string; pointers: Map<number, {x:number;y:number}>; start: BoardItem; startDist: number; startAngle: number; moved: boolean; longTimer?: ReturnType<typeof setTimeout> } | null>(null);
  const lastTap = useRef<{ id: string; t: number }>({ id: "", t: 0 });

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(history.current.length > 0);
    setCanRedo(future.current.length > 0);
  }, []);

  const pushHistory = useCallback((snapshot: BoardItem[]) => {
    history.current.push(snapshot);
    if (history.current.length > MAX_HISTORY) history.current.shift();
    future.current = [];
    syncHistoryFlags();
  }, [syncHistoryFlags]);

  // One-time hydration of local editor state from the persisted store.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (store.loaded && !ready) { setItems(itemsFor(store.items, boardId)); setReady(true); } }, [store.loaded, store.items, boardId, ready]);
  useEffect(() => { const el = wrapRef.current; if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / BW)); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => () => {
    if (gesture.current?.longTimer) {
      clearTimeout(gesture.current.longTimer);
      gesture.current.longTimer = undefined;
    }
  }, []);

  const commit = useCallback((next: BoardItem[], record = true) => {
    if (record) pushHistory(items);
    setItems(next); store.setItems(boardId, next);
  }, [items, boardId, store, pushHistory]);
  const undo = () => {
    const prev = history.current.pop();
    if (!prev) return;
    future.current.push(items);
    setItems(prev);
    store.setItems(boardId, prev);
    syncHistoryFlags();
  };
  const redo = () => {
    const nxt = future.current.pop();
    if (!nxt) return;
    history.current.push(items);
    if (history.current.length > MAX_HISTORY) history.current.shift();
    setItems(nxt);
    store.setItems(boardId, nxt);
    syncHistoryFlags();
  };
  const sel = items.find(i => i.id === selected);
  const patchSel = (patch: Partial<BoardItem>, record = true) => { if (!sel) return; commit(items.map(i => i.id === sel.id ? { ...i, ...patch } : i), record); };
  const patchContent = (patch: Partial<BoardItem["content"]>) => { if (!sel) return; patchSel({ content: { ...sel.content, ...patch } }); };

  const moveLayer = (id: string, dir: "up" | "down") => {
    const sorted = [...items].sort((a, b) => a.z - b.z);
    const idx = sorted.findIndex(i => i.id === id);
    if (idx === -1) return;
    const target = dir === "up" ? idx + 1 : idx - 1;
    if (target < 0 || target >= sorted.length) return;
    [sorted[idx], sorted[target]] = [sorted[target], sorted[idx]];
    const reindexed = sorted.map((item, i) => ({ ...item, z: i + 1 }));
    commit(reindexed);
  };

  const addItem = (type: ItemType, content: BoardItem["content"], w = 170, h = 160) => {
    const pos = smartPlacement(items.length, BW, BH, w, h);
    const item: BoardItem = { id: uid(), boardId, type, content, x: pos.x, y: pos.y, w, h,
      rotation: items.length % 2 ? 2.5 : -2.5, z: Math.max(0, ...items.map(i => i.z)) + 1, createdAt: Date.now(), updatedAt: Date.now() };
    commit([...items, item]); setSelected(item.id); setConfetti(c => c + 1); setSheet(null); haptic();
    toast(`Added (${items.length + 1}/20). ${milestoneMessage(items.length + 1)}`);
  };

  /* ---- gestures: drag / pinch-scale / two-finger rotate / long-press / double-tap ---- */
  const onDown = (e: React.PointerEvent, item: BoardItem) => {
    e.stopPropagation(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setSelected(item.id);
    // eslint-disable-next-line react-hooks/purity -- event handler, not render
    const now = Date.now();
    if (lastTap.current.id === item.id && now - lastTap.current.t < 320) { setSheet("edit"); }
    lastTap.current = { id: item.id, t: now };
    const g = gesture.current;
    if (g && g.id === item.id) {
      g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const pts = [...g.pointers.values()];
      if (pts.length >= 2) {
        if (g.longTimer) { clearTimeout(g.longTimer); g.longTimer = undefined; }
        g.startDist = distance(pts[0], pts[1]);
        g.startAngle = angleDeg(pts[0], pts[1]);
        g.start = item;
      }
      return;
    }
    if (g?.longTimer) clearTimeout(g.longTimer);
    pushHistory(items);
    const timer = setTimeout(() => { if (gesture.current?.id === item.id && !gesture.current.moved) setSheet("style"); }, 600);
    gesture.current = { id: item.id, pointers: new Map([[e.pointerId, { x: e.clientX, y: e.clientY }]]),
      start: item, startDist: 0, startAngle: 0, moved: false, longTimer: timer };
  };
  const onMove = (e: React.PointerEvent) => {
    const g = gesture.current; if (!g || !g.pointers.has(e.pointerId)) return;
    const prev = g.pointers.get(e.pointerId)!;
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...g.pointers.values()];
    if (Math.abs(e.clientX - prev.x) + Math.abs(e.clientY - prev.y) > 2) {
      g.moved = true;
      if (g.longTimer) { clearTimeout(g.longTimer); g.longTimer = undefined; }
    }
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
    if (e.target !== e.currentTarget) return;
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
      return { ...i, x: 18 + col * 188, y: 70 + row * 205, w: Math.min(i.w, 172), rotation: idx % 2 ? 1.5 : -1.5, z: idx + 1 }; }));
    toast("Tidied into a neat grid"); };

  const captureBoardPng = async () => {
    const el = canvasRef.current;
    if (!el) throw new Error("no canvas");
    const gridEl = board?.layout === "grid" ? el.firstElementChild as HTMLElement | null : null;
    const prevHeight = el.style.height;
    const prevOverflow = el.style.overflow;
    const prevGridOverflow = gridEl?.style.overflow ?? "";
    const prevGridHeight = gridEl?.style.height ?? "";
    if (board?.layout === "grid") {
      el.style.height = "auto";
      el.style.overflow = "visible";
      if (gridEl) { gridEl.style.overflow = "visible"; gridEl.style.height = "auto"; }
    }
    try {
      const { toPng } = await import("html-to-image");
      return await toPng(el, { pixelRatio: 2, cacheBust: true });
    } finally {
      if (board?.layout === "grid") {
        el.style.height = prevHeight;
        el.style.overflow = prevOverflow;
        if (gridEl) { gridEl.style.overflow = prevGridOverflow; gridEl.style.height = prevGridHeight; }
      }
    }
  };

  const exportPng = async (share = false) => {
    if (!canvasRef.current || !board) return; toast("Preparing image…");
    try {
      const url = await captureBoardPng();
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], `${board.title.replace(/\s+/g, "-").toLowerCase()}-vision-board.png`, { type: "image/png" });
      if (share && await sharePngNative(blob, file.name, board.title)) return;
      if (share && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: board.title, text: "My vision board" }); return; }
      const a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); toast("Saved as PNG");
    } catch { toast("Could not export image. Try removing external URL photos and retry."); }
  };

  const exportFramedCard = async (cw: number, ch: number, filename: string, label: string) => {
    if (!canvasRef.current || !board) return; toast(`Creating ${label}…`);
    try {
      const url = await captureBoardPng();
      const img = new Image(); await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
      const c = document.createElement("canvas"); c.width = cw; c.height = ch;
      const ctx = c.getContext("2d")!; ctx.fillStyle = "#fbf3e2"; ctx.fillRect(0, 0, cw, ch);
      const pad = Math.round(Math.min(cw, ch) * 0.06);
      const isLandscape = cw > ch;
      const headerH = isLandscape ? 88 : 130;
      const footerH = isLandscape ? 64 : 110;
      ctx.fillStyle = "#3d2c1e"; ctx.font = `italic 700 ${isLandscape ? 48 : 58}px Georgia, serif`; ctx.textAlign = "center";
      ctx.fillText(board.title.slice(0, 32), cw / 2, pad + (isLandscape ? 46 : 62));
      const availW = cw - pad * 2;
      const availH = ch - headerH - footerH - pad;
      const imgScale = Math.min(availW / img.width, availH / img.height);
      const w = img.width * imgScale;
      const h = img.height * imgScale;
      ctx.drawImage(img, (cw - w) / 2, headerH + (availH - h) / 2, w, h);
      ctx.font = `italic ${isLandscape ? 28 : 38}px Georgia, serif`; ctx.fillStyle = "#b5522f";
      ctx.fillText("keep what matters in sight", cw / 2, ch - pad);
      const blob = await new Promise<Blob | null>(res => c.toBlob(res, "image/png"));
      if (!blob) throw new Error("no blob");
      if (await sharePngNative(blob, filename, board.title)) return;
      const file = new File([blob], filename, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: board.title }); return; }
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = objUrl; a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(objUrl), 4000);
      toast(`Saved ${label} (${cw}×${ch})`);
    } catch { toast("Could not create image. Try the PNG export instead."); }
  };

  const exportBoardJson = async () => { if (!board) return;
    const json = JSON.stringify({ app: "vision-board", version: 1, exportedAt: new Date().toISOString(), board, items }, null, 2);
    await downloadOrShare(`${board.title.replace(/\s+/g, "-").toLowerCase()}-board.json`, json);
    toast("Board JSON exported. Import it from Settings."); };
  const bg = useMemo(() => board ? boardBgStyle(board.background) : { className: "board-paper" }, [board]);
  const isDarkBg = useMemo(() => {
    if (!board) return false;
    const v = board.background.value.toLowerCase();
    return board.background.label === "Midnight wish" || v.includes("#2e2a4a") || v.includes("#17142b") || board.background.kind === "image";
  }, [board]);
  if (!store.loaded || !ready) return <main className="mx-auto max-w-xl p-4"><div className="aspect-[9/16] animate-pulse rounded-[28px] bg-[var(--surface)]" aria-label="Loading board" /></main>;
  if (!board) return <main className="mx-auto max-w-xl p-8 text-center"><p className="text-5xl">🗺️</p><h1 className="font-display mt-2 text-2xl italic">Board not found</h1>
    <Link href="/" className={`${btnPrimary} mt-4 inline-flex`}>Back to your boards</Link></main>;

  return (<main className="mx-auto w-full max-w-3xl px-3 pb-40 safe-t">
    <header className="flex items-center gap-2 py-3">
      <Link href="/" aria-label="Back to boards" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--surface)] border border-[var(--line)]"><ArrowLeft size={20}/></Link>
      <input aria-label="Board title" maxLength={200} value={board.title} onChange={e => store.renameBoard(board.id, e.target.value)}
        className="font-display min-w-0 flex-1 bg-transparent text-2xl font-black italic outline-none" />
      {store.saveError ? (
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-red-100 px-3 py-1.5 text-xs font-extrabold text-red-800 dark:bg-red-950/80 dark:text-red-200" role="alert" aria-live="polite" title={store.saveError}>
          <AlertTriangle size={13}/> Save failed</span>
      ) : (
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#dde5d0] px-3 py-1.5 text-xs font-extrabold text-[#33402a]" aria-live="polite">
          <Check size={13}/> {store.saving ? "Saving…" : "Auto-saved"}</span>
      )}
      <button aria-label="Undo" disabled={!canUndo} onClick={undo} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--surface)] border border-[var(--line)] disabled:opacity-40"><Undo2 size={18}/></button>
      <button aria-label="Redo" disabled={!canRedo} onClick={redo} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--surface)] border border-[var(--line)] disabled:opacity-40"><Redo2 size={18}/></button>
    </header>
    <div className="mb-2 flex items-center justify-between px-1 text-sm font-bold">
      <span>📌 {items.length}/20 wishes · <span className="text-[var(--muted)]">{milestoneMessage(items.length)}</span></span>
      <div className="flex rounded-full border border-[var(--line)] bg-[var(--surface)] p-1" role="group" aria-label="Layout mode">
        {(["freeform", "grid"] as const).map(m => <button key={m} aria-pressed={board.layout === m}
          onClick={() => store.updateBoard(board.id, { layout: m })}
          className={`min-h-11 rounded-full px-3 text-[13px] capitalize ${board.layout === m ? "bg-[#b5522f] text-white" : ""}`}>{m === "grid" ? "Auto-grid" : "Freeform"}</button>)}
      </div>
    </div>

    <div ref={wrapRef} className="relative mx-auto w-full max-w-[560px]">
      <div ref={canvasRef} role="application" aria-label={`${board.title} canvas. Tap an item to select, drag to move, pinch to resize and rotate.`}
        className={`relative overflow-hidden rounded-[26px] border-4 border-[#fffaf0] shadow-2xl ${bg.className}`}
        style={{ ...bg.style, height: BH * scale, touchAction: "none", overscrollBehavior: "none" }}
        onPointerDown={() => setSelected(null)}
        onDragOver={e => e.preventDefault()}
        onDrop={async e => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) { try { addItem("image", { src: await compressImage(f), caption: "new pin" }, 170, 200); } catch (err) { toast(String((err as Error).message)); } } }}>
        {confetti > 0 && <div key={confetti} aria-hidden className="pointer-events-none absolute inset-0 z-50 grid place-items-center text-5xl pop">🎉✨📌</div>}
        {guides.x && <div aria-hidden className="absolute inset-y-0 left-1/2 z-40 w-0.5 bg-[#b5522f]/70" />}
        {guides.y && <div aria-hidden className="absolute inset-x-0 top-1/2 z-40 h-0.5 bg-[#b5522f]/70" />}
        {board.layout === "grid" ? (
          <div className="grid h-full grid-cols-2 content-start gap-3 overflow-y-auto p-4">
            {[...items].sort((a,b)=>a.z-b.z).map(i => (
              <div key={i.id} className={`relative aspect-[4/5] text-left ${selected === i.id ? "outline-[3px] outline-dashed outline-[#b5522f] outline-offset-4 rounded-lg" : ""}`}>
                <ItemView item={i} onToggleStep={sid => commit(items.map(x => x.id === i.id ? { ...x, content: { ...x.content, steps: x.content.steps?.map(s => s.id === sid ? { ...s, done: !s.done } : s) } } : x))} />
                <button type="button" onClick={() => { setSelected(i.id); setSheet("style"); }}
                  aria-label={`Edit ${i.type} item`}
                  className="absolute right-1 top-1 grid h-11 w-11 place-items-center rounded-full bg-[#3d2c1e]/80 text-[#fff8ea] shadow">
                  <Pencil size={16}/>
                </button>
              </div>))}
            {items.length === 0 && <p className="col-span-2 p-8 text-center font-hand text-3xl">pin your first wish ↓</p>}
          </div>
        ) : (
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: BW, height: BH, transform: `scale(${scale})` }}>
            <p className={`font-hand pointer-events-none absolute inset-x-0 top-3 text-center text-[26px] ${isDarkBg ? "text-[#fff8ea] drop-shadow" : "text-[#8a5a32]"}`}>{board.subtitle ?? "drag items anywhere on the board"}</p>
            {[...items].sort((a,b)=>a.z-b.z).map(i => (
              <div key={i.id} role="group" tabIndex={0} aria-label={`${i.type} item${i.content.text ? ": " + i.content.text.slice(0, 40) : ""}. Arrow keys move, brackets rotate, plus/minus resize.`}
                className={`absolute cursor-grab active:cursor-grabbing ${selected === i.id ? "outline-[3px] outline-dashed outline-[#b5522f] outline-offset-4 rounded-lg" : ""}`}
                style={{ left: i.x, top: i.y, width: i.w, height: i.h, zIndex: i.z, transform: `rotate(${i.rotation}deg)`, touchAction: "none" }}
                onPointerDown={e => onDown(e, i)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
                onKeyDown={e => onKey(e, i)} onFocus={() => setSelected(i.id)}>
                <ItemView item={i} onToggleStep={sid => commit(items.map(x => x.id === i.id ? { ...x, content: { ...x.content, steps: x.content.steps?.map(s => s.id === sid ? { ...s, done: !s.done } : s) } } : x))} />
              </div>))}
            {items.length === 0 && <div className="absolute inset-0 grid place-items-center p-10 text-center">
              <div><p className="text-6xl">🌱</p><p className="font-display mt-2 text-2xl font-bold italic">Empty board</p>
              <p className="font-hand text-2xl text-[#b5522f]">tap Add to put something on it</p></div></div>}
          </div>)}
      </div>
      <p className="mt-2 text-center text-xs font-semibold text-[var(--muted)]">Drag to move · pinch to resize & rotate · double-tap to edit · long-press for options · drop a photo anywhere</p>
    </div>

    {sel && (<div className="fixed inset-x-0 bottom-[104px] z-40 mx-auto flex w-fit max-w-[96vw] items-center gap-1 overflow-x-auto rounded-full bg-[#3d2c1e] p-1.5 text-[#fff8ea] shadow-2xl" role="toolbar" aria-label="Selected item actions">
      <span className="px-2 text-xs font-extrabold">{Math.round((sel.w / 170) * 100)}%</span>
      <button aria-label="Make smaller" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/10" onClick={() => patchSel({ w: clamp(sel.w * .88, 56, 560), h: clamp(sel.h * .88, 44, 560) })}><Minus size={18}/></button>
      <button aria-label="Make bigger" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/10" onClick={() => patchSel({ w: clamp(sel.w * 1.14, 56, 560), h: clamp(sel.h * 1.14, 44, 560) })}><Plus size={18}/></button>
      <button aria-label="Rotate" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/10" onClick={() => patchSel({ rotation: sel.rotation + 6 })}><RotateCw size={18}/></button>
      <button aria-label={sel.content.loved ? "Unlove" : "Love this pin"} aria-pressed={!!sel.content.loved} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/10" onClick={() => patchContent({ loved: !sel.content.loved })}><Heart size={18} className={sel.content.loved ? "fill-[#e88ca0] text-[#e88ca0]" : ""}/></button>
      <button aria-label="Edit" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/10" onClick={() => setSheet("edit")}><Pencil size={18}/></button>
      <button aria-label="Duplicate" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/10" onClick={() => { const c = { ...sel, id: uid(), x: sel.x + 24, y: sel.y + 24, z: Math.max(...items.map(i=>i.z)) + 1 }; commit([...items, c]); setSelected(c.id); }}><Copy size={18}/></button>
      <button aria-label="Delete item" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/10" onClick={() => { commit(items.filter(i => i.id !== sel.id)); setSelected(null); toast("Pin removed", "Undo", undo); }}><Trash2 size={18}/></button>
    </div>)}

    <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(.75rem,env(safe-area-inset-bottom))]" aria-label="Editor tools">
      <div className="grid w-full max-w-md grid-cols-5 rounded-full border border-[var(--line)] bg-[var(--surface)]/92 p-1.5 shadow-[0_18px_40px_rgba(61,44,30,.28)] backdrop-blur-xl">
        {([["add", Plus, "Add"], ["layers", Layers, "Layers"], ["style", Palette, "Style"], ["bg", ImageIcon, "Background"], ["share", Share2, "Share"]] as const).map(([key, Icon, label]) => (
          <button key={key} onClick={() => { setConfirmClear(false); setSheet(key); }} className="flex min-h-[68px] flex-col items-center justify-center gap-0.5 text-[12px] font-extrabold active:scale-95">
            <span className={`grid h-10 w-12 place-items-center rounded-full ${key === "add" ? "bg-[#b5522f] text-white" : ""}`}><Icon size={21}/></span>{label}</button>))}
      </div>
    </nav>

    <AddSheet open={sheet === "add"} onClose={() => setSheet(null)} addItem={addItem} openStickers={() => setSheet("stickers")} toast={toast} />
    <StickerSheet open={sheet === "stickers"} onClose={() => setSheet(null)} addItem={addItem} />
    <BottomSheet open={sheet === "layers"} onClose={() => { setConfirmClear(false); setSheet(null); }} title="Layers & tidy">
      <div className="mb-3 flex gap-2">
        <button className={`${btnSoft} flex-1`} onClick={tidy}><LayoutGrid className="mr-1 inline" size={17}/> Tidy grid</button>
        {!confirmClear ? (
          <button className="min-h-12 flex-1 rounded-full bg-red-50 font-bold text-red-700 dark:border dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-200 disabled:opacity-40" disabled={items.length === 0} onClick={() => setConfirmClear(true)}>
            <Eraser className="mr-1 inline" size={17}/> Clear all</button>
        ) : (
          <div className="flex flex-1 gap-2">
            <button className="min-h-12 flex-1 rounded-full bg-red-600 px-3 font-extrabold text-white" onClick={() => { commit([]); setSelected(null); setConfirmClear(false); toast("Board cleared", "Undo", undo); }}>Confirm clear</button>
            <button className={btnSoft} onClick={() => setConfirmClear(false)}>Cancel</button>
          </div>
        )}
      </div>
      <ul className="space-y-2">{[...items].sort((a,b)=>b.z-a.z).map((i, idx, arr) => (
        <li key={i.id} className="flex items-center gap-2 rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-2 pl-4">
          <span className="min-w-0 flex-1 truncate font-bold capitalize">{i.type} · {i.content.heading ?? i.content.text ?? i.content.caption ?? i.content.emoji ?? ""}</span>
          <button aria-label="Bring forward" disabled={idx === 0} className="min-h-11 min-w-11 rounded-full bg-[var(--surface)] px-3 font-bold disabled:opacity-40" onClick={() => moveLayer(i.id, "up")}>↑ Front</button>
          <button aria-label="Send backward" disabled={idx === arr.length - 1} className="min-h-11 min-w-11 rounded-full bg-[var(--surface)] px-3 font-bold disabled:opacity-40" onClick={() => moveLayer(i.id, "down")}>↓ Back</button>
        </li>))}</ul>
      {items.length === 0 && <p className="text-center text-[var(--muted)]">No pins yet.</p>}
    </BottomSheet>
    <BottomSheet open={sheet === "style"} onClose={() => setSheet(null)} title="Style this pin">
      {!sel ? <p className="text-center text-[var(--muted)]">Tap a pin on the board first, then style it here. 🎨</p> : (
        <div className="space-y-4">
          <div><p className="mb-2 text-sm font-extrabold">Size — {Math.round((sel.w / 170) * 100)}%</p>
            <input aria-label="Item size percent" type="range" min={40} max={260} value={Math.round((sel.w / 170) * 100)} className="w-full accent-[#b5522f]"
              onChange={e => { const pct = Number(e.target.value) / 100; const ratio = sel.h / sel.w; patchSel({ w: 170 * pct, h: 170 * pct * ratio }, false); }} /></div>
          <div><p className="mb-2 text-sm font-extrabold">Tilt — {Math.round(sel.rotation)}°</p>
            <input aria-label="Item rotation" type="range" min={-30} max={30} value={sel.rotation} className="w-full accent-[#b5522f]"
              onChange={e => patchSel({ rotation: Number(e.target.value) }, false)} /></div>
          {sel.type === "text" && <div><p className="mb-2 text-sm font-extrabold">Quote font size — {sel.content.size ?? 26}px</p>
            <input aria-label="Quote font size" type="range" min={14} max={56} value={sel.content.size ?? 26} className="w-full accent-[#b5522f]"
              onChange={e => patchContent({ size: Number(e.target.value) })} /></div>}
          {(sel.type === "text" || sel.type === "sticky") && <>
            <div><p className="mb-2 text-sm font-extrabold">Font</p><div className="flex flex-wrap gap-2">
              {(["serif","hand","sans","type"] as const).map(f => <button key={f} aria-pressed={sel.content.font === f} onClick={() => patchContent({ font: f })}
                className={`min-h-11 rounded-full px-4 font-bold capitalize ${sel.content.font === f ? "bg-[#b5522f] text-white" : "bg-[var(--bg)] border border-[var(--line)]"}`}>{f}</button>)}</div></div>
            <div><p className="mb-2 text-sm font-extrabold">Ink colour</p><div className="flex gap-2">
              {["#3d2c1e","#b5522f","#33402a","#2c3e55","#7a3a5a","#fff8ea"].map(c => {
                const active = (sel.content.color ?? "#3d2c1e") === c;
                return <button key={c} aria-label={`Colour ${c}`} aria-pressed={active} onClick={() => patchContent({ color: c })}
                  className={`h-11 w-11 rounded-full border-2 border-white shadow ${active ? "ring-2 ring-[#b5522f] ring-offset-2 ring-offset-[var(--surface)]" : ""}`} style={{ background: c }} />;
              })}</div></div>
            <div><p className="mb-2 text-sm font-extrabold">Align</p><div className="flex gap-2">
              {(["left","center","right"] as const).map(a => <button key={a} aria-pressed={sel.content.align === a} onClick={() => patchContent({ align: a })}
                className={`min-h-11 rounded-full px-4 font-bold capitalize ${sel.content.align === a ? "bg-[#b5522f] text-white" : "bg-[var(--bg)] border border-[var(--line)]"}`}>{a}</button>)}</div></div>
          </>}
          {sel.type === "sticky" && <div><p className="mb-2 text-sm font-extrabold">Note paper</p><div className="flex flex-wrap gap-2">
            {PAPERS.map(p => <button key={p.id} aria-label={p.label} aria-pressed={sel.content.paper === p.id} onClick={() => patchContent({ paper: p.id })}
              className={`h-12 w-12 rounded-xl border-2 shadow ${sel.content.paper === p.id ? "border-[#b5522f] ring-2 ring-[#b5522f]/40" : "border-white"}`} style={{ background: p.bg }} />)}</div></div>}
          <button className={`${btnPrimary} w-full`} onClick={() => setSheet("edit")}><Pencil className="mr-1 inline" size={17}/> Edit words</button>
        </div>)}
    </BottomSheet>
    <BottomSheet open={sheet === "bg"} onClose={() => setSheet(null)} title="Board background">
      <div className="grid grid-cols-2 gap-3">{BACKGROUNDS.map(b => { const s = boardBgStyle(b);
        return <button key={b.label} aria-pressed={board.background.label === b.label} onClick={() => { store.updateBoard(board.id, { background: b }); toast(`Background: ${b.label}`); }}
          className={`h-24 rounded-3xl border-2 p-3 text-left font-bold card-shadow ${b.label === "Midnight wish" ? "text-[#fff8ea]" : "text-[#3d2c1e]"} ${s.className} ${board.background.label === b.label ? "border-[#b5522f]" : "border-white"}`} style={s.style}>{b.label}</button>; })}
      </div>
      <label className={`${btnSoft} mt-4 flex cursor-pointer items-center justify-center`}>Use my own photo as background
        <input type="file" accept="image/*" className="sr-only" onChange={async e => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try {
            const value = await compressImage(f);
            store.updateBoard(board.id, { background: { kind: "image", value, label: "My photo" } });
            toast("Background updated");
          } catch (err) {
            toast(String((err as Error).message));
          }
        }} /></label>
    </BottomSheet>
    <BottomSheet open={sheet === "share"} onClose={() => setSheet(null)} title="Share board">
      <div className="space-y-3">
        <button className={`${btnPrimary} w-full text-lg`} onClick={() => exportPng(true)}><Share2 className="mr-1 inline" size={18}/> Share story card</button>
        <button className={`${btnSoft} w-full`} onClick={() => exportPng(false)}><Download className="mr-1 inline" size={17}/> Download PNG</button>
        <button className={`${btnSoft} w-full`} onClick={() => exportFramedCard(1080, 1920, "vision-board-story.png", "story image")}>Story image (1080×1920)</button>
        <button className={`${btnSoft} w-full`} onClick={() => exportFramedCard(1080, 1080, "vision-board-square.png", "square image")}>Square (1:1 · 1080×1080)</button>
        <button className={`${btnSoft} w-full`} onClick={() => exportFramedCard(1920, 1080, "vision-board-wallpaper.png", "wallpaper")}>Wallpaper (16:9 · 1920×1080)</button>
        <button className={`${btnSoft} w-full`} onClick={exportBoardJson}>Export board backup (JSON)</button>
        <p className="rounded-3xl bg-[var(--bg)] p-4 text-sm text-[var(--muted)]">Your board is saved locally on this device. Export an image to share it, or save a JSON copy to back it up.</p>
      </div>
    </BottomSheet>
    <EditSheet open={sheet === "edit"} onClose={() => setSheet(null)} item={sel} patchContent={patchContent} />
  </main>);
}

function AddSheet({ open, onClose, addItem, openStickers, toast }: { open: boolean; onClose: () => void;
  addItem: (t: ItemType, c: BoardItem["content"], w?: number, h?: number) => void; openStickers: () => void; toast: (m: string) => void }) {
  const [heading, setHeading] = useState("This year I…"); const [wish, setWish] = useState(""); const [paper, setPaper] = useState("rose");
  const [url, setUrl] = useState(""); const [goalTitle, setGoalTitle] = useState(""); const [goalCat, setGoalCat] = useState("Life");
  const [goalDate, setGoalDate] = useState(() => `${new Date().getFullYear()}-12-31`); const [steps, setSteps] = useState("First tiny step\nSecond step\nThird step");
  const idea = () => setWish(IDEAS[Math.floor(Math.random() * IDEAS.length)]);
  return (<BottomSheet open={open} onClose={onClose} title="Add to board">
    <section className="rounded-3xl border border-[var(--line)] bg-[var(--bg)] p-4">
      <h3 className="font-display text-lg font-bold italic">Note</h3>
      <input aria-label="Wish heading" className={`${inputCls} mt-2`} value={heading} onChange={e => setHeading(e.target.value)} />
      <textarea aria-label="Your wish" className={`${inputCls} mt-2`} rows={2} value={wish} onChange={e => setWish(e.target.value)} placeholder="Write a note or wish…" />
      <div className="mt-2 flex items-center gap-2" role="group" aria-label="Note paper">
        {PAPERS.map(p => <button key={p.id} aria-label={p.label} aria-pressed={paper === p.id} onClick={() => setPaper(p.id)}
          className={`h-11 w-11 rounded-xl border-2 shadow ${paper === p.id ? "border-[#b5522f]" : "border-white"}`} style={{ background: p.bg }} />)}
        <button className="ml-auto min-h-11 rounded-full bg-[var(--surface)] px-3 text-sm font-bold" onClick={idea}><Lightbulb className="mr-1 inline" size={16}/> Idea</button>
      </div>
      <button className={`${btnPrimary} mt-3 w-full`} disabled={!wish.trim()} onClick={() => { addItem("sticky", { heading, text: wish, paper }, 175, 165); setWish(""); }}>Add note</button>
    </section>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <label className={`${btnSoft} flex cursor-pointer items-center justify-center text-center`}>📷 Photo (camera / gallery)
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={async e => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try { addItem("image", { src: await compressImage(f), caption: "my pin" }, 175, 205); } catch (err) { toast(String((err as Error).message)); }
        }} /></label>
      <button className={btnSoft} onClick={openStickers}>✨ Sticker tray</button>
      <button className={btnSoft} onClick={() => { const sc = SCENES[Math.floor(Math.random() * SCENES.length)]; addItem("image", { ...sc }, 165, 195); }}>🌅 Scene polaroid</button>
      <button className={btnSoft} onClick={() => addItem("text", { text: "“begin again, kindly.”", font: "serif", size: 24, color: "#3d2c1e", align: "center" }, 220, 80)}>✍️ Quote text</button>
    </div>
    <div className="mt-3 flex gap-2">
      <input aria-label="Image URL" className={inputCls} value={url} onChange={e => setUrl(e.target.value)} placeholder="Paste an image URL…" inputMode="url" />
      <button className={`${btnPrimary} shrink-0`} onClick={() => { if (!isSafeImageUrl(url)) { toast("That doesn't look like an image link"); return; }
        addItem("image", { src: url, caption: "from the web" }, 175, 205); setUrl(""); }}>Pin</button>
    </div>
    <section className="mt-4 rounded-3xl border border-[var(--line)] bg-[var(--bg)] p-4">
      <h3 className="font-display text-lg font-bold italic">Goal card 🎯</h3>
      <input aria-label="Goal title" className={`${inputCls} mt-2`} value={goalTitle} onChange={e => setGoalTitle(e.target.value)} placeholder="e.g. Run 5K without stopping" />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <input aria-label="Goal category" className={inputCls} value={goalCat} onChange={e => setGoalCat(e.target.value)} />
        <input aria-label="Target date" type="date" className={inputCls} value={goalDate} onChange={e => setGoalDate(e.target.value)} />
      </div>
      <textarea aria-label="Goal steps, one per line" className={`${inputCls} mt-2`} rows={3} value={steps} onChange={e => setSteps(e.target.value)} />
      <button className={`${btnPrimary} mt-3 w-full`} disabled={!goalTitle.trim()} onClick={() => addItem("goal",
        { heading: goalTitle, category: goalCat, targetDate: goalDate, steps: steps.split("\n").filter(Boolean).slice(0, 5).map(label => ({ id: uid(), label, done: false })) }, 205, 195)}>Pin this goal</button>
    </section>
    <Link href="/generate" className="mt-4 flex min-h-12 items-center justify-center rounded-full bg-[#3d2c1e] font-extrabold text-[#fff8ea]">
      <Wand2 className="mr-1" size={18}/> Or use the board builder</Link>
  </BottomSheet>);
}
function StickerSheet({ open, onClose, addItem }: { open: boolean; onClose: () => void; addItem: (t: ItemType, c: BoardItem["content"], w?: number, h?: number) => void }) {
  const [cat, setCat] = useState(Object.keys(STICKER_CATEGORIES)[0]);
  const all = Object.values(STICKER_CATEGORIES).flat();
  return (<BottomSheet open={open} onClose={onClose} title="Sticker tray ✨">
    <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Sticker categories">
      {Object.keys(STICKER_CATEGORIES).map(c => <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
        className={`min-h-11 shrink-0 rounded-full px-4 font-bold ${cat === c ? "bg-[#b5522f] text-white" : "bg-[var(--bg)] border border-[var(--line)]"}`}>{c}</button>)}
    </div>
    <div className="mt-3 grid grid-cols-5 gap-2">
      {STICKER_CATEGORIES[cat].map(e => <button key={e} aria-label={`Add sticker ${e}`} onClick={() => addItem("sticker", { emoji: e }, 72, 72)}
        className="grid aspect-square place-items-center rounded-2xl bg-[var(--bg)] text-4xl active:scale-90">{e}</button>)}
    </div>
    <button className={`${btnPrimary} mt-4 w-full`} onClick={() => addItem("sticker", { emoji: all[Math.floor(Math.random() * all.length)] }, 72, 72)}>
      <Shuffle className="mr-1 inline" size={17}/> Random sticker</button>
  </BottomSheet>);
}
function EditSheet({ open, onClose, item, patchContent }: { open: boolean; onClose: () => void; item?: BoardItem; patchContent: (p: Partial<BoardItem["content"]>) => void }) {
  const allStickers = Object.values(STICKER_CATEGORIES).flat();
  const updateGoalSteps = (raw: string) => {
    const existing = item?.content.steps ?? [];
    const used = new Set<string>();
    const nextSteps = raw
      .split("\n")
      .filter(Boolean)
      .map(label => {
        const trimmed = label.trim();
        const match = existing.find(s => !used.has(s.id) && s.label.trim() === trimmed);
        if (match) {
          used.add(match.id);
          return { ...match, label };
        }
        return { id: uid(), label, done: false };
      });
    patchContent({ steps: nextSteps });
  };
  return (<BottomSheet open={open} onClose={onClose} title="Edit this pin">
    {!item ? <p className="text-center text-[var(--muted)]">Tap a pin first.</p> : (
      <div className="space-y-3">
        {(item.type === "sticky" || item.type === "goal") && <label className="block text-sm font-extrabold">Heading
          <input className={`${inputCls} mt-1`} value={item.content.heading ?? ""} onChange={e => patchContent({ heading: e.target.value })} /></label>}
        {(item.type === "sticky" || item.type === "text") && <label className="block text-sm font-extrabold">Words
          <textarea className={`${inputCls} mt-1`} rows={3} value={item.content.text ?? ""} onChange={e => patchContent({ text: e.target.value })} /></label>}
        {item.type === "image" && <label className="block text-sm font-extrabold">Polaroid caption
          <input className={`${inputCls} mt-1`} value={item.content.caption ?? ""} onChange={e => patchContent({ caption: e.target.value })} /></label>}
        {item.type === "sticker" && <div className="grid grid-cols-5 gap-2">{allStickers.map((e, idx) =>
          <button key={`${e}-${idx}`} aria-label={`Change sticker to ${e}`} onClick={() => patchContent({ emoji: e })} className="grid aspect-square min-h-11 min-w-11 place-items-center rounded-2xl bg-[var(--bg)] text-4xl">{e}</button>)}</div>}
        {item.type === "goal" && <label className="block text-sm font-extrabold">Steps (one per line)
          <textarea className={`${inputCls} mt-1`} rows={4} value={(item.content.steps ?? []).map(s => s.label).join("\n")}
            onChange={e => updateGoalSteps(e.target.value)} /></label>}
        <button className={`${btnPrimary} w-full`} onClick={onClose}>Done</button>
      </div>)}
  </BottomSheet>);
}
