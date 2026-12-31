"use client";
import { useState } from "react";
import type { BoardItem } from "@/lib/types";
import { PAPERS } from "@/lib/data";
import { goalProgress } from "@/lib/canvas-math";
import { isSafeImageUrl } from "@/lib/image";
import { Heart, ImageOff } from "lucide-react";

function PolaroidImage({ src, alt }: { src: string; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src) {
    return (
      <div className="grid h-full w-full place-items-center rounded-sm bg-[#ede3d0] p-2 text-center text-[#6f5b45]">
        <div>
          <ImageOff className="mx-auto mb-1" size={24} aria-hidden />
          <span className="text-[11px] font-bold">Image unavailable</span>
        </div>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
      className="h-full w-full rounded-sm object-cover"
      draggable={false}
    />
  );
}

export function ItemView({ item, onToggleStep }: { item: BoardItem; onToggleStep?: (stepId: string) => void }) {
  const c = item.content;
  if (item.type === "sticker") return <div className="grid h-full w-full place-items-center text-[52px] leading-none drop-shadow" aria-label={`Sticker ${c.emoji}`}>{c.emoji ?? "✨"}</div>;
  if (item.type === "image") {
    const safeSrc = c.src && isSafeImageUrl(c.src) ? c.src : null;
    return (
      <figure className="relative h-full w-full rounded-md bg-[#fffdf6] p-2 pb-7 card-shadow">
        <span className="washi" aria-hidden />
        {safeSrc ? (
          <PolaroidImage src={safeSrc} alt={c.alt ?? c.caption ?? "Vision photo"} />
        ) : (
          <div className="grid h-full w-full place-items-center rounded-sm text-6xl" style={{ background: c.gradient ?? "linear-gradient(160deg,#f6c177,#e88ca0)" }} aria-label={c.caption}>{c.scene ?? "🌅"}</div>
        )}
        <figcaption className="font-hand absolute inset-x-0 bottom-0.5 text-center text-lg leading-6 text-[#5a4632]">{c.caption ?? ""}</figcaption>
        {c.loved && <Heart className="absolute right-2 top-2 fill-[#b5522f] text-[#b5522f]" size={20} aria-label="Loved" />}
      </figure>
    );
  }
  if (item.type === "sticky") {
    const paper = PAPERS.find(p => p.id === c.paper) ?? PAPERS[0];
    return (<article className="relative h-full w-full overflow-hidden rounded-lg p-3 pt-4 card-shadow" style={{ background: paper.bg, color: paper.ink }}>
      <span className="washi" aria-hidden />
      {c.heading && <h3 className="font-display text-lg font-bold italic leading-tight">{c.heading}</h3>}
      <p className="font-hand mt-1 text-[21px] leading-[1.15]">{c.text}</p>
      {c.loved && <Heart className="absolute bottom-2 right-2 fill-[#b5522f] text-[#b5522f]" size={18} />}
    </article>);
  }
  if (item.type === "goal") {
    const pct = goalProgress(c.steps);
    return (<article className="relative h-full w-full overflow-hidden rounded-2xl bg-[#fffdf6] p-3 pt-4 text-[#3d2c1e] card-shadow stitch">
      <span className="washi" aria-hidden />
      <p className="font-type text-[10px] uppercase tracking-[.18em] text-[#8a5a32]">{c.category ?? "Goal"}{c.targetDate ? ` · by ${c.targetDate}` : ""}</p>
      <h3 className="font-display text-lg font-bold italic leading-tight">{c.heading ?? c.text}</h3>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#eadfc6]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Goal progress">
        <div className="h-full rounded-full bg-[#7d8f69] transition-all" style={{ width: pct + "%" }} /></div>
      <p className="mt-1 text-xs font-bold text-[#6f5b45]">{pct}% there</p>
      <ul className="mt-1 space-y-1">
        {(c.steps ?? []).map(s => (
          <li key={s.id}><button disabled={!onToggleStep} onClick={e => { e.stopPropagation(); onToggleStep?.(s.id); }}
            aria-pressed={s.done} className="flex min-h-11 w-full items-center gap-2 text-left text-[13px] font-semibold">
            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 ${s.done ? "border-[#7d8f69] bg-[#7d8f69] text-white" : "border-[#c49a6c] bg-white"}`}>{s.done ? "✓" : ""}</span>
            <span className={s.done ? "line-through opacity-60" : ""}>{s.label}</span></button></li>))}
      </ul></article>);
  }
  const fontCls = c.font === "hand" ? "font-hand" : c.font === "type" ? "font-type uppercase tracking-wide" : c.font === "sans" ? "" : "font-display italic";
  return <div className={`grid h-full w-full place-items-center px-2 text-center font-bold leading-tight ${fontCls}`}
    style={{ fontSize: c.size ?? 26, color: c.color ?? "#3d2c1e", textAlign: c.align ?? "center" }}>{c.text}</div>;
}
export function boardBgStyle(bg: {kind:string;value:string}): { className: string; style?: React.CSSProperties } {
  if (bg.kind === "image") {
    if (!isSafeImageUrl(bg.value)) return { className: "board-paper" };
    const escaped = bg.value.replace(/(["\\])/g, "\\$1");
    return { className: "", style: { background: `center/cover url("${escaped}")` } };
  }
  if (bg.kind === "gradient") return { className: "", style: { background: bg.value } };
  if (bg.kind === "color") return { className: "", style: { background: bg.value } };
  if (bg.value === "grid") return { className: "board-grid" };
  if (bg.value === "cream") return { className: "board-cream" };
  return { className: "board-paper" };
}
