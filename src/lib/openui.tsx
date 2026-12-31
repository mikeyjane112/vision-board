"use client";
/**
 * OpenUI (https://github.com/thesysdev/openui) integration.
 * We define a typed vision-board component library with Zod schemas, generate the
 * LLM system prompt FROM that library (library.prompt), and render streamed
 * OpenUI Lang with <Renderer>. When no LLM key is configured, a deterministic
 * local generator emits the same OpenUI Lang so the feature works offline.
 */
import { defineComponent, createLibrary, useRenderNode } from "@openuidev/react-lang";
import { z } from "zod/v4";
import type { Board, BoardItem } from "./types";
import { uid, defaultTargetDate } from "./types";
import { BACKGROUNDS, PAPERS, SCENES } from "./data";
import { smartPlacement } from "./canvas-math";

const AFFIRMATION_TONES: Record<string, string> = {
  gentle: "bg-[#f3d9d2] text-[#5a2e2a]",
  bold: "bg-[#3d2c1e] text-[#fff6e5]",
  playful: "bg-[#f7e3ae] text-[#5a4310]",
};

const AffirmationCard = defineComponent({
  name: "AffirmationCard", description: "A warm affirmation the user reads daily",
  props: z.object({ text: z.string().describe("Short affirmation, under 12 words"), tone: z.enum(["gentle","bold","playful"]).optional() }),
  component: ({ props }) => {
    const toneClass = AFFIRMATION_TONES[props.tone ?? "gentle"] ?? AFFIRMATION_TONES.gentle;
    return (<article className={`relative rounded-2xl p-4 card-shadow ${toneClass}`}><span className="washi" aria-hidden/>
      <p className="font-type text-[10px] uppercase tracking-[.2em]">daily affirmation</p>
      <p className="font-display mt-1 text-xl font-bold italic leading-tight">{props.text}</p></article>);
  },
});
const GoalCard = defineComponent({
  name: "GoalCard", description: "A goal with 3 small checkbox steps",
  props: z.object({ title: z.string(), category: z.string(), steps: z.array(z.string()).describe("Exactly 3 tiny first steps") }),
  component: ({ props }) => (<article className="relative rounded-2xl bg-[#fffdf6] p-4 text-[#3d2c1e] card-shadow stitch"><span className="washi" aria-hidden/>
    <p className="font-type text-[10px] uppercase tracking-[.2em] text-[#8a5a32]">{props.category}</p>
    <h3 className="font-display text-lg font-bold italic">{props.title}</h3>
    <ul className="mt-2 space-y-1 text-sm font-semibold">{(props.steps ?? []).map((s: string, i: number) => <li key={i}>☐ {s}</li>)}</ul></article>),
});
const Polaroid = defineComponent({
  name: "Polaroid", description: "A photo idea / image prompt shown as a polaroid",
  props: z.object({ scene: z.string().describe("One emoji for the scene"), caption: z.string().describe("2-4 word handwritten caption"), prompt: z.string().describe("Image-generation prompt for this photo") }),
  component: ({ props }) => (<figure className="relative rounded-md bg-[#fffdf6] p-2 pb-8 card-shadow"><span className="washi" aria-hidden/>
    <div className="grid aspect-[4/3] place-items-center rounded-sm bg-gradient-to-br from-[#f6c177] via-[#e88ca0] to-[#9ccfd8] text-6xl">{props.scene}</div>
    <figcaption className="font-hand absolute inset-x-0 bottom-1 text-center text-xl text-[#5a4632]">{props.caption}</figcaption></figure>),
});
const Sticker = defineComponent({
  name: "Sticker", description: "A single emoji sticker",
  props: z.object({ emoji: z.string(), label: z.string().optional() }),
  component: ({ props }) => <div className="grid place-items-center py-2 text-6xl" role="img" aria-label={props.label ?? "sticker"}>{props.emoji}</div>,
});
const QuoteCard = defineComponent({
  name: "QuoteCard", description: "A short original quote (never attribute invented quotes to real people)",
  props: z.object({ text: z.string(), author: z.string().optional() }),
  component: ({ props }) => (<blockquote className="rounded-2xl bg-[#dde5d0] p-4 text-[#33402a] card-shadow">
    <p className="font-display text-lg italic leading-snug">“{props.text}”</p>
    {props.author && <cite className="font-hand text-lg not-italic">— {props.author}</cite>}</blockquote>),
});
const ChecklistCard = defineComponent({
  name: "ChecklistCard", description: "A tiny checklist for the week",
  props: z.object({ title: z.string(), items: z.array(z.string()) }),
  component: ({ props }) => (<article className="rounded-2xl bg-[#f7e3ae] p-4 text-[#5a4310] card-shadow">
    <h3 className="font-display text-lg font-bold italic">{props.title}</h3>
    <ul className="mt-1 space-y-1 text-sm font-semibold">{(props.items ?? []).map((s: string, i: number) => <li key={i}>☐ {s}</li>)}</ul></article>),
});
const WishNote = defineComponent({
  name: "WishNote", description: "A handwritten wish on coloured paper",
  props: z.object({ heading: z.string(), text: z.string(), paper: z.enum(["parchment","rose","sage","denim","honey"]).optional() }),
  component: ({ props }) => {
    const paper = PAPERS.find(p => p.id === props.paper) ?? PAPERS[0];
    return (<article className="relative rounded-lg p-4 card-shadow" style={{ background: paper.bg, color: paper.ink }}><span className="washi" aria-hidden/>
      <h3 className="font-display font-bold italic">{props.heading}</h3><p className="font-hand text-[22px] leading-tight">{props.text}</p></article>);
  },
});
function VisionBoardView({ title, subtitle, items }: { title: string; subtitle: string; items?: unknown[] }) {
  const render = useRenderNode();
  return (<section className="board-paper stitch rounded-[24px] p-4">
    <h2 className="font-display text-center text-3xl font-black italic text-[#3d2c1e]">{title}</h2>
    <p className="font-hand text-center text-2xl text-[#b5522f]">{subtitle}</p>
    <div className="mt-4 grid grid-cols-2 gap-3 [&>*:nth-child(odd)]:-rotate-1 [&>*:nth-child(even)]:rotate-1">
      {(items ?? []).map((node, i) => <div key={i}>{render(node)}</div>)}
    </div></section>);
}
const VisionBoard = defineComponent({
  name: "VisionBoard", description: "Root: a whole generated vision board",
  props: z.object({ title: z.string(), subtitle: z.string(), items: z.array(z.any()).describe("AffirmationCard, GoalCard, Polaroid, Sticker, QuoteCard, ChecklistCard and WishNote components") }),
  component: ({ props }) => <VisionBoardView title={props.title} subtitle={props.subtitle} items={props.items} />,
});

export const visionLibrary = createLibrary({
  components: [VisionBoard, AffirmationCard, GoalCard, Polaroid, Sticker, QuoteCard, ChecklistCard, WishNote],
  root: "VisionBoard",
});
/** Prompt generated from the library — kept for a future optional LLM; generation today is 100% on-device. */
export const visionSystemPrompt = () => visionLibrary.prompt({
  preamble: "You design warm, scrapbook-style vision boards. Reply ONLY with OpenUI Lang for one VisionBoard root. Be specific, kind and practical; never invent quotes attributed to real people; keep every text short enough for a phone card.",
  additionalRules: ["Include 6-8 items mixing AffirmationCard, GoalCard, Polaroid, WishNote, QuoteCard, ChecklistCard and one Sticker.", "GoalCard steps must be tiny and doable this week."],
  examples: [`root = VisionBoard("My 2027", "plans for the year", [AffirmationCard("One step at a time.", "gentle"), Sticker("✨", "sparkle")])`],
});

/* ---------- deterministic local generator (offline / no LLM key) ---------- */
export interface GenerateInput { theme: string; focus: string[]; vibe: string }
const FOCUS_MAP: Record<string, {goal:string;steps:string[];scene:number;wish:string}> = {
  Career: { goal: "Finish the project I care about", steps: ["Update portfolio", "Send 3 outreach emails", "Share a first version"], scene: 4, wish: "Work I enjoy doing, with room to grow." },
  Money: { goal: "Build a steady savings buffer", steps: ["Open a separate account", "Set an auto-transfer", "Skip one impulse buy"], scene: 1, wish: "A cushion in the bank and less money stress." },
  Health: { goal: "Feel stronger and more rested", steps: ["Walk after dinner", "Two workouts this week", "Lights out by 11"], scene: 2, wish: "More energy during the day and better sleep." },
  Travel: { goal: "Plan a trip somewhere new", steps: ["Pick a destination", "Book the flight or train", "Pack light and go"], scene: 2, wish: "A week off somewhere I have never been." },
  Love: { goal: "Spend more time with friends", steps: ["Text an old friend", "Host a casual dinner", "Make plans for the weekend"], scene: 3, wish: "Good company around the table more often." },
  Home: { goal: "Make home feel comfortable", steps: ["Tidy one corner", "Add a plant by the window", "Reset on Sunday evening"], scene: 0, wish: "A quiet, uncluttered place to unwind." },
  Learning: { goal: "Build a new skill steadily", steps: ["Practice 20 minutes a day", "Finish one small project", "Write down what I learned"], scene: 5, wish: "Steady progress without rushing it." },
  Creativity: { goal: "Make more time for hobbies", steps: ["Sketch or write daily", "Share work in progress", "Finish one piece"], scene: 3, wish: "Making things just because I like to." },
};
const q = (s: string) => JSON.stringify(s);
export function localGenerate(input: GenerateInput): { lang: string; title: string } {
  const focus = (input.focus.length ? input.focus : ["Career", "Health"]).slice(0, 3);
  const theme = input.theme.trim() || "My next chapter";
  const title = theme.length > 28 ? theme.slice(0, 28) : theme;
  const items: string[] = [
    `AffirmationCard(${q(`I am building the habit to ${input.vibe || "show up consistently"}.`)}, "gentle")`,
  ];
  focus.forEach((f, i) => { const m = FOCUS_MAP[f] ?? FOCUS_MAP.Career; const sc = SCENES[m.scene];
    items.push(`GoalCard(${q(m.goal)}, ${q(f)}, [${m.steps.map(q).join(", ")}])`);
    if (i === 0) items.push(`Polaroid(${q(sc.scene)}, ${q(sc.caption)}, ${q(`${m.wish}`)})`);
    if (i === 1) items.push(`WishNote(${q("Note for later")}, ${q(m.wish)}, "rose")`);
  });
  items.push(`QuoteCard(${q("Keep the goal where you can see it.")})`);
  items.push(`ChecklistCard(${q("This week")}, [${q("Add a photo")}, ${q("Take one small step")}, ${q("Check back Sunday")}])`);
  items.push(`Sticker("✨", "sparkle")`);
  const lang = `root = VisionBoard(${q(title)}, ${q("plans worth keeping")}, [\n  ${items.join(",\n  ")}\n])`;
  return { lang, title };
}

/* ---------- convert generated OpenUI Lang into editable board items ---------- */
function stringArgs(call: string): string[] {
  const out: string[] = []; const re = /"((?:[^"\\]|\\.)*)"/g; let m: RegExpExecArray | null;
  while ((m = re.exec(call))) { try { out.push(JSON.parse(`"${m[1]}"`)); } catch { out.push(m[1]); } }
  return out;
}
function parseCalls(lang: string): Array<{ name: string; inner: string }> {
  const out: Array<{ name: string; inner: string }> = [];
  const nameRe = /(AffirmationCard|GoalCard|Polaroid|Sticker|QuoteCard|ChecklistCard|WishNote)\s*\(/g;
  let m: RegExpExecArray | null;
  while ((m = nameRe.exec(lang))) {
    const name = m[1];
    const start = nameRe.lastIndex;
    let depth = 1;
    let inStr = false;
    let escape = false;
    let i = start;
    for (; i < lang.length; i++) {
      const ch = lang[i];
      if (inStr) {
        if (escape) escape = false;
        else if (ch === "\\") escape = true;
        else if (ch === '"') inStr = false;
      } else {
        if (ch === '"') inStr = true;
        else if (ch === "(") depth++;
        else if (ch === ")") {
          depth--;
          if (depth === 0) break;
        }
      }
    }
    if (depth === 0) {
      out.push({ name, inner: lang.slice(start, i) });
      nameRe.lastIndex = i + 1;
    }
  }
  return out;
}
export function langToBoard(lang: string, fallbackTitle: string): { board: Board; items: BoardItem[] } {
  const now = Date.now(); const id = uid();
  const titleMatch = lang.match(/VisionBoard\(\s*"((?:[^"\\]|\\.)*)"/);
  const title = titleMatch ? stringArgs(titleMatch[0])[0] : fallbackTitle;
  const board: Board = { id, title: title || fallbackTitle, subtitle: "Custom layout", background: BACKGROUNDS[0],
    layout: "freeform", createdAt: now, updatedAt: now };
  const items: BoardItem[] = [];
  const push = (type: BoardItem["type"], content: BoardItem["content"], w: number, h: number) => {
    const pos = smartPlacement(items.length, 390, 700, w, h);
    items.push({ id: uid() + items.length, boardId: id, type, content, x: pos.x, y: pos.y, w, h,
      rotation: items.length % 2 ? 2 : -2, z: items.length + 1, createdAt: now, updatedAt: now });
  };
  push("text", { text: board.title, font: "serif", size: 32, color: "#3d2c1e", align: "center" }, 250, 64);
  for (const { name, inner } of parseCalls(lang)) {
    const a = stringArgs(inner);
    if (!a.length) continue;
    if (name === "AffirmationCard") push("sticky", { heading: "Daily affirmation", text: a[0], paper: "rose" }, 170, 150);
    else if (name === "GoalCard") push("goal", { heading: a[0], category: a[1] ?? "Goal", targetDate: defaultTargetDate(),
      steps: a.slice(2, 5).map((label, i) => ({ id: "g" + i + label.length, label, done: false })) }, 200, 185);
    else if (name === "Polaroid") { const sc = SCENES.find(s => s.scene === a[0]) ?? SCENES[0];
      push("image", { scene: a[0], caption: a[1] ?? sc.caption, gradient: sc.gradient, alt: a[2] }, 160, 190); }
    else if (name === "Sticker") push("sticker", { emoji: a[0] }, 64, 64);
    else if (name === "QuoteCard") push("text", { text: `“${a[0]}”`, font: "serif", size: 21, color: "#33402a", align: "center" }, 210, 90);
    else if (name === "ChecklistCard") push("goal", { heading: a[0], category: "This week",
      steps: a.slice(1, 5).map((label, i) => ({ id: "c" + i + label.length, label, done: false })) }, 195, 175);
    else if (name === "WishNote") push("sticky", { heading: a[0], text: a[1] ?? "", paper: a[2] ?? "parchment" }, 165, 155);
  }
  if (items.length < 2) push("sticky", { heading: "My wish", text: fallbackTitle, paper: "honey" }, 170, 150);
  return { board, items };
}
