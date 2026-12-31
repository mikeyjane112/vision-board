"use client";
import type { Board, BoardItem } from "@/lib/types";
import { PAPERS } from "@/lib/data";
import { goalProgress } from "@/lib/canvas-math";
import { Heart } from "lucide-react";

/**
 * Hand-drawn scene art for polaroids, instead of a big emoji on a gradient
 * (the single most "generated" looking thing in the app). Flat ink shapes,
 * muted paper colours, a few grain dots. Keyed by the stored scene emoji so
 * old boards keep working.
 */
export function SceneArt({ scene, caption }: { scene?: string; caption?: string }) {
  const kind = scene === "🏔️" ? "hills" : scene === "🌊" ? "sea" : scene === "🌸" ? "bloom"
    : scene === "🏙️" ? "city" : scene === "🌙" ? "moon" : "sunrise";
  const sky = { sunrise: "#f6d9a8", hills: "#dfe4cf", sea: "#cfdde0", bloom: "#f3d9d2", city: "#e8d9b8", moon: "#3a2c1f" }[kind];
  return (
    <svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice" className="h-full w-full" role="img" aria-label={caption ?? "Scene"}>
      <rect width="200" height="160" fill={sky} />
      {kind === "sunrise" && (<>
        <circle cx="100" cy="86" r="30" fill="#d98a3d" />
        <path d="M0 108 Q55 82 105 104 T200 100 V160 H0 Z" fill="#71855c" />
        <path d="M0 128 Q70 108 130 126 T200 122 V160 H0 Z" fill="#55663f" />
        <path d="M28 44 q6-7 13 0 M48 34 q6-7 13 0" stroke="#3a2a1c" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </>)}
      {kind === "hills" && (<>
        <circle cx="158" cy="36" r="17" fill="#d9a441" />
        <path d="M-10 160 L62 52 L118 160 Z" fill="#7d8f69" />
        <path d="M62 52 L82 84 L70 90 L58 78 L46 88 Z" fill="#fff6e3" />
        <path d="M70 160 L140 74 L212 160 Z" fill="#55663f" />
        <path d="M140 74 L156 98 L144 103 L133 94 L124 101 Z" fill="#fff6e3" />
      </>)}
      {kind === "sea" && (<>
        <circle cx="42" cy="38" r="18" fill="#d98a3d" />
        <path d="M0 92 Q28 78 55 92 T110 92 T165 92 T220 92 V160 H0 Z" fill="#5f8291" />
        <path d="M0 116 Q28 103 55 116 T110 116 T165 116 T220 116 V160 H0 Z" fill="#456878" />
        <path d="M18 70 q22-9 44 0 M120 58 q22-9 44 0" stroke="#fff6e3" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
      </>)}
      {kind === "bloom" && (<>
        <path d="M100 160 C96 118 104 96 100 66" stroke="#55663f" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M100 118 q-30-4-38-28 q28 0 38 28 M100 102 q30-6 36-30 q-27 2-36 30" fill="#71855c" />
        {[0, 60, 120, 180, 240, 300].map(a => (
          <ellipse key={a} cx={100 + 26 * Math.cos(a * Math.PI / 180)} cy={48 + 26 * Math.sin(a * Math.PI / 180)} rx="17" ry="12"
            fill="#c97b72" transform={`rotate(${a} ${100 + 26 * Math.cos(a * Math.PI / 180)} ${48 + 26 * Math.sin(a * Math.PI / 180)})`} />))}
        <circle cx="100" cy="48" r="13" fill="#d9a441" />
      </>)}
      {kind === "city" && (<>
        <circle cx="166" cy="34" r="16" fill="#d98a3d" />
        <g fill="#5a4632">
          <rect x="14" y="70" width="34" height="90" /><rect x="54" y="46" width="40" height="114" />
          <rect x="100" y="82" width="30" height="78" /><rect x="136" y="58" width="38" height="102" />
        </g>
        <g fill="#f6d9a8">
          {[62, 78, 94, 110, 126].map(y => <rect key={y} x="64" y={y} width="8" height="9" />)}
          {[74, 92, 110, 128].map(y => <rect key={y} x="146" y={y} width="8" height="9" />)}
          {[88, 106, 124].map(y => <rect key={y} x="24" y={y} width="8" height="9" />)}
        </g>
        <rect y="156" width="200" height="4" fill="#3a2a1c" />
      </>)}
      {kind === "moon" && (<>
        <path d="M128 26 a42 42 0 1 0 30 66 a34 34 0 1 1-30-66Z" fill="#f1e3c8" />
        {[[36, 34], [66, 62], [28, 88], [168, 108], [92, 24]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2} Z`} fill="#d9a441" />))}
        <path d="M0 138 Q60 118 120 134 T200 130 V160 H0 Z" fill="#241a12" />
      </>)}
      <g fill="rgba(58,42,28,.16)">{[[18, 20], [182, 140], [150, 18], [30, 146], [96, 140]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" />)}</g>
    </svg>);
}

const TAPE = ["washi", "washi washi-b", "washi washi-c", "washi washi-d"];
const tapeFor = (id: string) => TAPE[[...id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TAPE.length];

export function ItemView({ item, onToggleStep }: { item: BoardItem; onToggleStep?: (stepId: string) => void }) {
  const c = item.content;
  if (item.type === "sticker") return <div className="grid h-full w-full place-items-center text-[48px] leading-none" style={{ filter: "drop-shadow(1px 2px 0 rgba(58,42,28,.25))" }} aria-label={`Sticker ${c.emoji}`}>{c.emoji ?? "✨"}</div>;
  if (item.type === "image") return (
    <figure className="relative h-full w-full bg-[#fffdf6] p-2 pb-7 card-shadow" style={{ borderRadius: "3px 5px 4px 6px" }}>
      <span className={tapeFor(item.id)} aria-hidden />
      {c.src ? // eslint-disable-next-line @next/next/no-img-element
        <img src={c.src} alt={c.alt ?? c.caption ?? "Vision photo"} className="h-full w-full object-cover" draggable={false} />
      : <div className="h-full w-full overflow-hidden"><SceneArt scene={c.scene} caption={c.caption} /></div>}
      <figcaption className="font-hand absolute inset-x-1 bottom-0 truncate text-center text-[19px] leading-6 text-[#5a4632]">{c.caption ?? ""}</figcaption>
      {c.loved && <Heart className="absolute right-2 top-2 fill-[#a94e2c] text-[#a94e2c]" size={19} aria-label="Loved" />}
    </figure>);
  if (item.type === "sticky") {
    const paper = PAPERS.find(p => p.id === c.paper) ?? PAPERS[0];
    return (<article className="relative h-full w-full overflow-hidden p-3 pt-4 card-shadow"
      style={{ background: paper.bg, color: paper.ink, borderRadius: "2px 9px 3px 12px" }}>
      <span className={tapeFor(item.id)} aria-hidden />
      {c.heading && <h3 className="font-display text-[17px] font-bold leading-tight">{c.heading}</h3>}
      <p className="font-hand mt-0.5 text-[20px] leading-[1.12]">{c.text}</p>
      {c.loved && <Heart className="absolute bottom-2 right-2 fill-[#a94e2c] text-[#a94e2c]" size={17} />}
    </article>);
  }
  if (item.type === "goal") {
    const pct = goalProgress(c.steps);
    const date = c.targetDate ? new Date(c.targetDate + "T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "";
    return (<article className="relative h-full w-full overflow-hidden bg-[#fffdf6] p-3 pt-4 text-[#3a2a1c] card-shadow stitch"
      style={{ borderRadius: "4px 10px 5px 8px" }}>
      <span className={tapeFor(item.id)} aria-hidden />
      <p className="font-type text-[10px] uppercase tracking-[.16em] text-[#8a5a32]">{c.category ?? "Goal"}{date ? ` · by ${date}` : ""}</p>
      <h3 className="font-display text-[17px] font-bold leading-tight">{c.heading ?? c.text}</h3>
      <div className="mt-2 flex items-center gap-2">
        <div className="h-[7px] flex-1 overflow-hidden rounded-full bg-[#eadfc6]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Goal progress">
          <div className="h-full bg-[#71855c] transition-all" style={{ width: pct + "%" }} /></div>
        <span className="font-hand text-[17px] leading-none text-[#55663f]">{pct}%</span>
      </div>
      <ul className="mt-1.5 space-y-0.5">
        {(c.steps ?? []).slice(0, 4).map(s => (
          <li key={s.id}><button disabled={!onToggleStep} onClick={e => { e.stopPropagation(); onToggleStep?.(s.id); }}
            aria-pressed={s.done} className="flex min-h-7 items-center gap-2 text-left text-[13px] font-semibold leading-tight">
            <span className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[4px] border-2 text-[11px] ${s.done ? "border-[#71855c] bg-[#71855c] text-white" : "border-[#b98a5a] bg-white"}`}>{s.done ? "✓" : ""}</span>
            <span className={s.done ? "line-through opacity-55" : ""}>{s.label}</span></button></li>))}
      </ul></article>);
  }
  const fontCls = c.font === "hand" ? "font-hand" : c.font === "type" ? "font-type uppercase tracking-wide" : c.font === "sans" ? "" : "font-display";
  return <div className={`grid h-full w-full place-items-center px-2 text-center font-bold leading-tight ${fontCls}`}
    style={{ fontSize: c.size ?? 26, color: c.color ?? "#3a2a1c", textAlign: c.align ?? "center" }}>{c.text}</div>;
}

export function boardBgStyle(bg: {kind:string;value:string}): { className: string; style?: React.CSSProperties } {
  if (bg.kind === "image") return { className: "", style: { background: `center/cover url(${bg.value})` } };
  if (bg.kind === "gradient" || bg.kind === "color") return { className: "", style: { background: bg.value } };
  if (bg.value === "grid") return { className: "board-grid" };
  if (bg.value === "cream") return { className: "board-cream" };
  return { className: "board-paper" };
}

/**
 * Mini collage preview for board/template cards. Deliberately NOT the real
 * items shrunk down (that clipped text into mush) — a few paper scraps that
 * hint at what's inside, like glimpsing a journal page.
 */
export function BoardPreview({ board, items, tilt = 0 }: { board: Board; items: BoardItem[]; tilt?: number }) {
  const bg = boardBgStyle(board.background);
  const sticky = items.find(i => i.type === "sticky");
  const photo = items.find(i => i.type === "image");
  const goal = items.find(i => i.type === "goal");
  const paper = PAPERS.find(p => p.id === sticky?.content.paper) ?? PAPERS[1];
  return (
    <div className={`relative aspect-[3/4] overflow-hidden ${bg.className}`} style={bg.style} aria-hidden>
      <p className="font-hand absolute inset-x-3 top-2 line-clamp-2 text-center text-[14px] leading-[1.05] text-[#8a5a32]">{board.subtitle ?? ""}</p>
      <div className="absolute left-[7%] top-[19%] w-[62%] bg-[#fffdf6] px-2 pb-1.5 pt-2 card-shadow"
        style={{ transform: `rotate(${-3 + tilt}deg)`, borderRadius: "3px 5px 4px 6px" }}>
        <span className="washi washi-c" style={{ width: 44, height: 14, top: -7 }} />
        <div className="aspect-[5/4] overflow-hidden">
          {photo?.content.src
            ? // eslint-disable-next-line @next/next/no-img-element
              <img src={photo.content.src} alt="" className="h-full w-full object-cover" />
            : <SceneArt scene={photo?.content.scene} caption={photo?.content.caption} />}
        </div>
        <p className="font-hand truncate pt-0.5 text-center text-[14px] leading-4 text-[#5a4632]">{photo?.content.caption ?? "ek din pakka"}</p>
      </div>
      {sticky && (
        <div className="absolute right-[5%] top-[38%] w-[52%] p-2 card-shadow"
          style={{ background: paper.bg, color: paper.ink, transform: `rotate(${2.5 - tilt}deg)`, borderRadius: "2px 8px 3px 10px" }}>
          <span className="washi" style={{ width: 40, height: 13, top: -6 }} />
          <p className="font-hand line-clamp-3 text-[15px] leading-[1.1]">{sticky.content.text}</p>
        </div>)}
      {goal && (
        <div className="absolute bottom-[6%] left-[8%] max-w-[76%] -rotate-1 bg-[#fffdf6] px-2.5 py-1.5 text-[#3a2a1c] card-shadow stitch"
          style={{ borderRadius: "4px 8px 5px 7px" }}>
          <p className="font-type text-[8px] uppercase tracking-[.16em] text-[#8a5a32]">{goal.content.category ?? "Goal"}</p>
          <p className="font-display line-clamp-2 text-[13px] font-bold leading-tight">{goal.content.heading}</p>
        </div>)}
      {items.length === 0 && <p className="font-hand absolute inset-0 grid place-items-center p-4 text-center text-xl text-[#8a5a32]">khali page,<br/>plan full hain</p>}
    </div>);
}
