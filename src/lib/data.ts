import type { Board, BoardItem, ItemType } from "./types";
import { uid } from "./types";

export const PAPERS = [
  { id: "parchment", label: "Aged parchment", bg: "#f6ead2", ink: "#3d2c1e" },
  { id: "rose", label: "Dried rose", bg: "#f3d9d2", ink: "#5a2e2a" },
  { id: "sage", label: "Pressed sage", bg: "#dde5d0", ink: "#33402a" },
  { id: "denim", label: "Faded denim", bg: "#d3dde8", ink: "#2c3e55" },
  { id: "honey", label: "Warm honey", bg: "#f7e3ae", ink: "#5a4310" },
  { id: "cream", label: "Cream", bg: "#fffaf0", ink: "#3d2c1e" },
];
export const BACKGROUNDS = [
  { kind: "paper" as const, value: "parchment", label: "Parchment dots" },
  { kind: "paper" as const, value: "cream", label: "Cream dots" },
  { kind: "gradient" as const, value: "linear-gradient(160deg,#fde8d7,#f6d9e0 55%,#e3e0f5)", label: "Dawn blush" },
  { kind: "gradient" as const, value: "linear-gradient(160deg,#e8f0dc,#fdf3d8 60%,#fde8d7)", label: "Meadow morning" },
  { kind: "gradient" as const, value: "linear-gradient(160deg,#2e2a4a,#5b4a7a 60%,#b5654d)", label: "Midnight wish" },
  { kind: "color" as const, value: "#f3ead8", label: "Warm sand" },
  { kind: "color" as const, value: "#e7ecdf", label: "Sage wash" },
  { kind: "texture" as const, value: "grid", label: "Notebook grid" },
];
export const STICKER_CATEGORIES: Record<string, string[]> = {
  "Life goals": ["🏠","💼","💰","🎓","💪","❤️","✈️","🚗","📚","🌱"],
  "New year": ["🎉","🥂","🎆","🕛","📅","✨","🔥","⭐","🌙","☀️"],
  "Vibes": ["🌸","🦋","🌈","🕊️","🧘","☕","🎧","🌊","🍀","🕯️"],
  "Quotes": ["💭","✍️","📌","💌","🔖","🪶","💡","🎯","🧭","🗝️"],
  "Funny": ["😎","🤞","🍕","🐸","👑","🚀","🦄","🍩","🎈","🪩"],
};
export const IDEAS = [
  "Wake up in a city I've never lived in", "Run 5K without stopping", "Save my first emergency fund",
  "Call home every Sunday", "Learn to cook one dish perfectly", "Ship the project I keep postponing",
  "Read 12 books, slowly", "See the sea at sunrise", "Ask for the raise, calmly",
  "Make one new friend as an adult", "Sleep before midnight, most nights", "Take the train somewhere beautiful",
  "Start the thing before I feel ready", "Grow something green and keep it alive", "Dance in my own kitchen weekly",
];
export const AFFIRMATIONS = [
  "Small pins, big year. One wish at a time.",
  "You don't need the whole map — just the next pin.",
  "Future you is already grateful you started.",
  "Make it visible, then make it real.",
  "Today: one tiny step toward the board.",
  "Your pace is still progress.",
  "Pin it like you mean it.",
];
export const SCENES = [
  { scene: "🌅", caption: "slow mornings", gradient: "linear-gradient(160deg,#f6c177,#e88ca0 60%,#9ccfd8)" },
  { scene: "🏔️", caption: "higher ground", gradient: "linear-gradient(160deg,#a8c3a0,#5f7f6a 60%,#33523f)" },
  { scene: "🌊", caption: "salt & light", gradient: "linear-gradient(160deg,#9ccfd8,#4a7fa5 60%,#2c4a6b)" },
  { scene: "🌸", caption: "in full bloom", gradient: "linear-gradient(160deg,#f7d6e0,#e88ca0 60%,#b5654d)" },
  { scene: "🏙️", caption: "the big move", gradient: "linear-gradient(160deg,#f2d492,#d98e5f 60%,#7a4a3a)" },
  { scene: "🌙", caption: "quiet ambition", gradient: "linear-gradient(160deg,#4a4468,#2e2a4a 60%,#17142b)" },
];

type Seed = [ItemType, Partial<BoardItem["content"]>, number, number, number, number, number];
function makeItems(boardId: string, seeds: Seed[]): BoardItem[] {
  const now = Date.now();
  return seeds.map(([type, content, x, y, w, h, rotation], i) => ({
    id: uid() + i, boardId, type, content, x, y, w, h, rotation, z: i + 1, createdAt: now, updatedAt: now,
  }));
}
export interface Template { id: string; title: string; subtitle: string; emoji: string; seeds: Seed[] }
const goal = (heading: string, category: string, steps: string[]): Partial<BoardItem["content"]> =>
  ({ heading, category, targetDate: "2027-12-31", steps: steps.map((label, i) => ({ id: "s" + i + label.length, label, done: i === 0 })) });

export const TEMPLATES: Template[] = [
  { id: "reset", title: "2027 Reset", subtitle: "A gentle fresh start", emoji: "🌅", seeds: [
    ["text", { text: "2027, softly.", font: "serif", size: 34, color: "#3d2c1e", align: "center" }, 70, 60, 240, 60, -2],
    ["image", { ...SCENES[0] }, 24, 140, 160, 190, -4],
    ["sticky", { heading: "This year I…", text: "choose slow mornings, brave emails, and people who feel like home.", paper: "rose" }, 205, 150, 150, 150, 3],
    ["goal", goal("Move my body daily", "Health", ["Walk after dinner", "2 workouts a week", "Sleep by 11"]), 30, 370, 190, 170, 2],
    ["sticker", { emoji: "✨" }, 300, 340, 64, 64, 8],
    ["text", { text: "“begin again, kindly.”", font: "hand", size: 22, color: "#8a4b2f", align: "center" }, 90, 570, 220, 50, -1],
  ]},
  { id: "career", title: "Career Leap", subtitle: "Ship, shine, get paid", emoji: "🚀", seeds: [
    ["text", { text: "The Leap Year", font: "serif", size: 32, color: "#3d2c1e", align: "center" }, 70, 60, 240, 60, -1],
    ["goal", goal("Land the role / launch it", "Career", ["Portfolio refresh", "10 applications", "Mock interviews"]), 24, 150, 200, 180, -2],
    ["image", { ...SCENES[4] }, 235, 145, 140, 170, 4],
    ["sticky", { heading: "Remember", text: "Done beats perfect. Ship on Fridays.", paper: "honey" }, 40, 370, 160, 140, 2],
    ["sticker", { emoji: "🎯" }, 280, 360, 64, 64, -6],
  ]},
  { id: "money", title: "Money, Calmly", subtitle: "Save without shrinking", emoji: "🌱", seeds: [
    ["text", { text: "Rich in calm", font: "serif", size: 32, color: "#33402a", align: "center" }, 70, 60, 240, 60, 1],
    ["goal", goal("Emergency fund", "Money", ["Open separate account", "Auto-save on payday", "3 months covered"]), 30, 150, 200, 180, -2],
    ["sticky", { heading: "Rule", text: "Pay future-me first. Then enjoy the rest, guilt-free.", paper: "sage" }, 235, 160, 145, 150, 3],
    ["image", { ...SCENES[1] }, 60, 380, 170, 190, -3],
    ["sticker", { emoji: "🍀" }, 300, 420, 64, 64, 6],
  ]},
  { id: "health", title: "Strong & Soft", subtitle: "Health that feels kind", emoji: "💪", seeds: [
    ["text", { text: "Strong & soft", font: "serif", size: 32, color: "#5a2e2a", align: "center" }, 70, 60, 240, 60, -2],
    ["image", { ...SCENES[2] }, 24, 145, 165, 195, -4],
    ["goal", goal("5K without stopping", "Health", ["Week 1: walk-run", "Week 4: 3K", "Race day"]), 210, 155, 175, 170, 2],
    ["sticky", { heading: "Non-negotiables", text: "Sleep. Sunlight. Protein. Kind self-talk.", paper: "rose" }, 60, 390, 180, 140, 1],
    ["sticker", { emoji: "🧘" }, 300, 400, 64, 64, -5],
  ]},
  { id: "travel", title: "Wander List", subtitle: "Places that call you", emoji: "✈️", seeds: [
    ["text", { text: "Go see it", font: "serif", size: 34, color: "#2c3e55", align: "center" }, 80, 60, 220, 60, -1],
    ["image", { ...SCENES[2] }, 24, 140, 170, 200, -4],
    ["image", { ...SCENES[1] }, 210, 150, 160, 190, 3],
    ["sticky", { heading: "First trip", text: "Book the train. Pack light. Sunrise somewhere new.", paper: "denim" }, 70, 390, 190, 140, -2],
    ["sticker", { emoji: "🧭" }, 310, 380, 64, 64, 7],
  ]},
  { id: "love", title: "Love & Home", subtitle: "People, place, peace", emoji: "🏠", seeds: [
    ["text", { text: "Home is a feeling", font: "serif", size: 30, color: "#5a2e2a", align: "center" }, 55, 60, 270, 60, 1],
    ["image", { ...SCENES[3] }, 30, 150, 165, 195, -3],
    ["sticky", { heading: "More of", text: "Long dinners, slow Sundays, saying the kind thing out loud.", paper: "rose" }, 215, 160, 155, 155, 3],
    ["goal", goal("Host people monthly", "Love", ["Pick a date", "Simple menu", "Phones away"]), 55, 395, 195, 165, -1],
    ["sticker", { emoji: "🕯️" }, 305, 420, 64, 64, -6],
  ]},
];

export function boardFromTemplate(t: Template): { board: Board; items: BoardItem[] } {
  const now = Date.now(); const id = uid();
  const board: Board = { id, title: t.title, subtitle: t.subtitle, background: BACKGROUNDS[0], layout: "freeform", createdAt: now, updatedAt: now };
  return { board, items: makeItems(id, t.seeds) };
}
export function seedDemo(): { board: Board; items: BoardItem[] } {
  const { board, items } = boardFromTemplate(TEMPLATES[0]);
  board.title = "My 2027"; board.subtitle = "Pin the life you're becoming";
  return { board, items };
}
