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
import { uid, slugify } from "./types";
import { BACKGROUNDS, SCENES } from "./data";
import { smartPlacement } from "./canvas-math";
import { SceneArt } from "@/components/ItemView";

const AffirmationCard = defineComponent({
  name: "AffirmationCard", description: "A warm affirmation the user reads daily",
  props: z.object({ text: z.string().describe("Short affirmation, under 12 words"), tone: z.enum(["gentle","bold","playful"]).optional() }),
  component: ({ props }) => (<article className="relative -rotate-1 bg-[#f3d9d2] p-4 text-[#5a2e2a] card-shadow" style={{borderRadius:"2px 10px 3px 12px"}}><span className="washi" aria-hidden/>
    <p className="font-type text-[10px] uppercase tracking-[.2em]">subah wala note</p>
    <p className="font-hand mt-1 text-[24px] leading-[1.1]">{props.text}</p></article>),
});
const GoalCard = defineComponent({
  name: "GoalCard", description: "A goal with 3 small checkbox steps",
  props: z.object({ title: z.string(), category: z.string(), steps: z.array(z.string()).describe("Exactly 3 tiny first steps") }),
  component: ({ props }) => (<article className="relative rotate-[.6deg] bg-[#fffdf6] p-4 text-[#3a2a1c] card-shadow stitch" style={{borderRadius:"4px 10px 5px 8px"}}><span className="washi washi-c" aria-hidden/>
    <p className="font-type text-[10px] uppercase tracking-[.18em] text-[#8a5a32]">{props.category}</p>
    <h3 className="font-display text-lg font-bold leading-tight">{props.title}</h3>
    <ul className="mt-2 space-y-1.5 text-sm font-semibold">{(props.steps ?? []).map((s: string, i: number) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-0.5 grid h-[17px] w-[17px] shrink-0 place-items-center rounded-[4px] border-2 border-[#b98a5a] bg-white text-[10px]">{i === 0 ? "✓" : ""}</span><span className={i === 0 ? "line-through opacity-55" : ""}>{s}</span></li>)}</ul></article>),
});
const Polaroid = defineComponent({
  name: "Polaroid", description: "A photo idea / image prompt shown as a polaroid",
  props: z.object({ scene: z.string().describe("One emoji for the scene"), caption: z.string().describe("2-4 word handwritten caption"), prompt: z.string().describe("Image-generation prompt for this photo") }),
  component: ({ props }) => (<figure className="relative -rotate-2 bg-[#fffdf6] p-2 pb-8 card-shadow" style={{borderRadius:"3px 5px 4px 6px"}}><span className="washi washi-b" aria-hidden/>
    <div className="aspect-[5/4] overflow-hidden"><SceneArt scene={props.scene} caption={props.caption} /></div>
    <figcaption className="font-hand absolute inset-x-1 bottom-1 truncate text-center text-xl leading-6 text-[#5a4632]">{props.caption}</figcaption></figure>),
});
const Sticker = defineComponent({
  name: "Sticker", description: "A single emoji sticker",
  props: z.object({ emoji: z.string(), label: z.string().optional() }),
  component: ({ props }) => <div className="grid place-items-center py-3 text-5xl" style={{filter:"drop-shadow(1px 2px 0 rgba(58,42,28,.25))"}} role="img" aria-label={props.label ?? "sticker"}>{props.emoji}</div>,
});
const QuoteCard = defineComponent({
  name: "QuoteCard", description: "A short original quote (never attribute invented quotes to real people)",
  props: z.object({ text: z.string(), author: z.string().optional() }),
  component: ({ props }) => (<blockquote className="rotate-[.8deg] bg-[#dde5d0] p-4 text-[#33402a] card-shadow" style={{borderRadius:"3px 11px 4px 9px"}}>
    <p className="font-display text-lg leading-snug">“{props.text}”</p>
    {props.author && <cite className="font-hand text-lg not-italic">— {props.author}</cite>}</blockquote>),
});
const ChecklistCard = defineComponent({
  name: "ChecklistCard", description: "A tiny checklist for the week",
  props: z.object({ title: z.string(), items: z.array(z.string()) }),
  component: ({ props }) => (<article className="-rotate-[.7deg] bg-[#f7e3ae] p-4 text-[#5a4310] card-shadow" style={{borderRadius:"2px 9px 3px 11px"}}>
    <h3 className="font-display text-lg font-bold leading-tight">{props.title}</h3>
    <ul className="mt-1.5 space-y-1.5 text-sm font-semibold">{(props.items ?? []).map((s: string, i: number) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-0.5 h-[17px] w-[17px] shrink-0 rounded-[4px] border-2 border-[#b98a5a] bg-white/70" />{s}</li>)}</ul></article>),
});
const WishNote = defineComponent({
  name: "WishNote", description: "A handwritten wish on coloured paper",
  props: z.object({ heading: z.string(), text: z.string(), paper: z.enum(["parchment","rose","sage","denim","honey"]).optional() }),
  component: ({ props }) => (<article className="relative rotate-1 bg-[#f6ead2] p-4 text-[#3a2a1c] card-shadow" style={{borderRadius:"2px 9px 3px 12px"}}><span className="washi washi-d" aria-hidden/>
    <h3 className="font-display font-bold">{props.heading}</h3><p className="font-hand text-[22px] leading-[1.12]">{props.text}</p></article>),
});
function VisionBoardView({ title, subtitle, items }: { title: string; subtitle: string; items?: unknown[] }) {
  const render = useRenderNode();
  return (<section className="board-paper stitch relative rounded-[16px] p-4 pt-5">
    <span className="tape-corner -top-2.5 left-10 -rotate-3" aria-hidden />
    <span className="tape-corner -top-2.5 right-10 rotate-3" aria-hidden />
    <h2 className="font-display text-center text-[30px] font-black leading-tight text-[#3a2a1c]">{title}</h2>
    <p className="font-hand text-center text-[23px] leading-tight text-[#a94e2c]">{subtitle}</p>
    <div className="mt-4 grid grid-cols-2 items-start gap-3.5">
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
  preamble: "You design warm, hand-made scrapbook vision boards for an Indian user. Reply ONLY with OpenUI Lang for one VisionBoard root. Write like a person, in warm Indian English with light Hinglish where natural: specific wishes (exams, first salary, Goa trip, calling Amma), no marketing filler, no invented quotes attributed to real people, every text short enough for a phone card.",
  additionalRules: ["Include 6-8 items mixing AffirmationCard, GoalCard, Polaroid, WishNote, QuoteCard, ChecklistCard and one Sticker.", "GoalCard steps must be tiny and doable this week."],
  examples: [`root = VisionBoard("Mera 2027", "aaram se, par pakka", [AffirmationCard("Slow bhi chalega. Bas ruko mat.", "gentle"), Sticker("🪔", "diya")])`],
});

/* ---------- deterministic local generator (offline / no LLM key) ---------- */
export interface GenerateInput { theme: string; focus: string[]; vibe: string }
const FOCUS_MAP: Record<string, {goal:string;steps:string[];scene:number;wish:string;label:string}> = {
  Career: { label: "Kaam", goal: "Meeting mein apni baat rakhna", steps: ["Ek point pehle likh ke rakho", "Pehle 10 minute mein bolo", "Kaam dikhao, sharmao mat"], scene: 4, wish: "Kaam aisa jo mera lage, aur paisa bhi izzat wala mile." },
  Money: { label: "Paise", goal: "Pehla emergency fund", steps: ["Alag account kholo", "Salary aate hi thoda side mein", "Ek weekend bina faltu kharch"], scene: 1, wish: "Bank balance dekh ke neend na ude, bas itna sa sukoon." },
  Health: { label: "Sehat", goal: "Roz thoda chalna, bina drama", steps: ["Dinner ke baad 15 min walk", "Hafta mein do baar exercise", "11 baje phone side mein"], scene: 2, wish: "Shareer ka khayal, pyaar se — sazaa ki tarah nahi." },
  Travel: { label: "Ghoomna", goal: "Ek trip pakki karni hai", steps: ["Jagah aur date fix karo", "Ticket pehle book karo", "Bag halka, plan dheela"], scene: 2, wish: "Kisi nayi jagah ki subah, chai haath mein, koi jaldi nahi." },
  Love: { label: "Log", goal: "Apno ko time dena hai", steps: ["Ek purane dost ko call karo", "Ghar par simple sa khana rakho", "Achhi baat bol do, mann mein mat rakho"], scene: 3, wish: "Table par log, plate mein khana, aur baatein lambi wali." },
  Home: { label: "Ghar", goal: "Ek kona apna sa banana hai", steps: ["Ek kursi, ek lamp, bas", "Khidi ke paas ek paudha", "Sunday ko 20 min safai"], scene: 0, wish: "Ghar aana matlab saans chhodna. Bas waisa wala feel." },
  Learning: { label: "Seekhna", goal: "Is baar seekh ke dikhana hai", steps: ["Roz 20 minute, phone door", "Ek chhoti si cheez bana ke dikhao", "Kisi aur ko sikha do"], scene: 5, wish: "Exam ho ya skill — is baar beech mein nahi chhodna." },
  Creativity: { label: "Banana", goal: "Phir se kuch banana shuru", steps: ["Roz ek page ya ek sketch", "Adhoora kaam bhi dikha do", "Ek cheez poori karke rakho"], scene: 3, wish: "Haathon se bani cheez, bina dare share ki hui." },
};
const q = (s: string) => JSON.stringify(s);
export function localGenerate(input: GenerateInput): { lang: string; title: string } {
  const focus = (input.focus.length ? input.focus : ["Career", "Health"]).slice(0, 3);
  const theme = input.theme.trim() || "My next chapter";
  const title = theme.length > 28 ? theme.slice(0, 28) : theme;
  const items: string[] = [
    `AffirmationCard(${q(`Main aisa insaan banna chahta/chahti hoon jo ${input.vibe || "roz thoda sa aage badhta hai"}.`)}, "gentle")`,
  ];
  focus.forEach((f, i) => { const m = FOCUS_MAP[f] ?? FOCUS_MAP.Career; const sc = SCENES[m.scene];
    items.push(`GoalCard(${q(m.goal)}, ${q(m.label)}, [${m.steps.map(q).join(", ")}])`);
    if (i === 0) items.push(`Polaroid(${q(sc.scene)}, ${q(sc.caption)}, ${q(`Warm film photo: ${m.wish} Golden hour, scrapbook polaroid, no text.`)})`);
    if (i === 1) items.push(`WishNote(${q("Is saal bas ye")}, ${q(m.wish)}, "rose")`);
  });
  items.push(`QuoteCard(${q("Jo roz dikhta hai, wahi dheere dheere ho bhi jata hai.")})`);
  items.push(`ChecklistCard(${q("Is hafte, chhota sa")}, [${q("Ek photo chipkao")}, ${q("10 minute wala ek kadam")}, ${q("Kisi ek ko bata do")}])`);
  items.push(`Sticker("🪔", "diya")`);
  const lang = `root = VisionBoard(${q(title)}, ${q("jo chahiye, yahan chipka diya")}, [\n  ${items.join(",\n  ")}\n])`;
  return { lang, title };
}

/* ---------- convert generated OpenUI Lang into editable board items ---------- */
function stringArgs(call: string): string[] {
  const out: string[] = []; const re = /"((?:[^"\\]|\\.)*)"/g; let m: RegExpExecArray | null;
  while ((m = re.exec(call))) { try { out.push(JSON.parse(`"${m[1]}"`)); } catch { out.push(m[1]); } }
  return out;
}
export function langToBoard(lang: string, fallbackTitle: string): { board: Board; items: BoardItem[] } {
  const now = Date.now(); const id = uid();
  const titleMatch = lang.match(/VisionBoard\(\s*"((?:[^"\\]|\\.)*)"/);
  const title = titleMatch ? stringArgs(titleMatch[0])[0] : fallbackTitle;
  const board: Board = { id, title: title || fallbackTitle, subtitle: "jo chahiye, yahan chipka diya", background: BACKGROUNDS[0],
    layout: "freeform", createdAt: now, updatedAt: now };
  const items: BoardItem[] = [];
  const push = (type: BoardItem["type"], content: BoardItem["content"], w: number, h: number) => {
    const pos = smartPlacement(items.length, 390, 700, w, h);
    items.push({ id: uid() + items.length, boardId: id, type, content, x: pos.x, y: pos.y, w, h,
      rotation: items.length % 2 ? 2 : -2, z: items.length + 1, createdAt: now, updatedAt: now });
  };
  push("text", { text: board.title, font: "serif", size: 31, color: "#3a2a1c", align: "center" }, 256, 62);
  const callRe = /(AffirmationCard|GoalCard|Polaroid|Sticker|QuoteCard|ChecklistCard|WishNote)\(([\s\S]*?)\)(?=\s*[,)\]])/g;
  let m: RegExpExecArray | null;
  while ((m = callRe.exec(lang))) {
    const [, name, inner] = m; const a = stringArgs(inner);
    if (!a.length) continue;
    if (name === "AffirmationCard") push("sticky", { heading: "Subah wala note", text: a[0], paper: "rose" }, 172, 164);
    else if (name === "GoalCard") push("goal", { heading: a[0], category: a[1] ?? "Goal", targetDate: "2027-12-31",
      steps: a.slice(2, 5).map((label, i) => ({ id: "g" + i + label.length, label, done: false })) }, 202, 198);
    else if (name === "Polaroid") { const sc = SCENES.find(s => s.scene === a[0]) ?? SCENES[0];
      push("image", { scene: a[0], caption: a[1] ?? sc.caption, gradient: sc.gradient, alt: a[2] }, 160, 190); }
    else if (name === "Sticker") push("sticker", { emoji: a[0] }, 64, 64);
    else if (name === "QuoteCard") push("text", { text: `“${a[0]}”`, font: "serif", size: 21, color: "#33402a", align: "center" }, 210, 90);
    else if (name === "ChecklistCard") push("goal", { heading: a[0], category: "Is hafte",
      steps: a.slice(1, 5).map((label, i) => ({ id: "c" + i + label.length, label, done: false })) }, 195, 175);
    else if (name === "WishNote") push("sticky", { heading: a[0], text: a[1] ?? "", paper: a[2] ?? "parchment" }, 165, 155);
  }
  if (items.length < 2) push("sticky", { heading: "Meri wish", text: fallbackTitle, paper: "honey" }, 172, 158);
  void slugify; return { board, items };
}
