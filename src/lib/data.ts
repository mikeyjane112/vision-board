import type { Board, BoardItem, ItemType } from "./types";
import { uid, defaultTargetDate } from "./types";
export { defaultTargetDate };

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
  "Move to a new city", "Run a 5K without stopping", "Build an emergency fund",
  "Call home every Sunday", "Learn to cook one great dish", "Finish the project I keep putting off",
  "Read 12 books this year", "Watch the sunrise by the water", "Ask for a raise",
  "Make a new friend", "Get to bed before midnight", "Take a weekend train trip",
  "Start before everything is perfect", "Keep a few houseplants alive", "Cook dinner for friends more often",
];
export const AFFIRMATIONS = [
  "Steady progress adds up.",
  "Focus on the next step, not the whole year.",
  "Keep showing up, even on quiet days.",
  "Simple plans are easier to stick with.",
  "Do one small thing today that helps tomorrow.",
  "Your own pace is fine.",
  "Write it down so you remember it.",
];
export const SCENES = [
  { scene: "🌅", caption: "early mornings", gradient: "linear-gradient(160deg,#f6c177,#e88ca0 60%,#9ccfd8)" },
  { scene: "🏔️", caption: "weekend hike", gradient: "linear-gradient(160deg,#a8c3a0,#5f7f6a 60%,#33523f)" },
  { scene: "🌊", caption: "by the water", gradient: "linear-gradient(160deg,#9ccfd8,#4a7fa5 60%,#2c4a6b)" },
  { scene: "🌸", caption: "spring days", gradient: "linear-gradient(160deg,#f7d6e0,#e88ca0 60%,#b5654d)" },
  { scene: "🏙️", caption: "city lights", gradient: "linear-gradient(160deg,#f2d492,#d98e5f 60%,#7a4a3a)" },
  { scene: "🌙", caption: "quiet nights", gradient: "linear-gradient(160deg,#4a4468,#2e2a4a 60%,#17142b)" },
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
  ({ heading, category, targetDate: defaultTargetDate(), steps: steps.map((label, i) => ({ id: "s" + i + label.length, label, done: i === 0 })) });

export const TEMPLATES: Template[] = [
  { id: "reset", title: "2027 Reset", subtitle: "Fresh start for the year", emoji: "🌅", seeds: [
    ["text", { text: "2027 plans", font: "serif", size: 34, color: "#3d2c1e", align: "center" }, 70, 60, 240, 60, -2],
    ["image", { ...SCENES[0] }, 24, 140, 160, 190, -4],
    ["sticky", { heading: "This year", text: "Better mornings, fewer distractions, more time with good people.", paper: "rose" }, 205, 150, 150, 150, 3],
    ["goal", goal("Move every day", "Health", ["Walk after dinner", "2 workouts a week", "Sleep by 11"]), 30, 370, 190, 170, 2],
    ["sticker", { emoji: "✨" }, 300, 340, 64, 64, 8],
    ["text", { text: "One step at a time.", font: "hand", size: 22, color: "#8a4b2f", align: "center" }, 90, 570, 220, 50, -1],
  ]},
  { id: "career", title: "Career Leap", subtitle: "Work and growth goals", emoji: "🚀", seeds: [
    ["text", { text: "Next Chapter", font: "serif", size: 32, color: "#3d2c1e", align: "center" }, 70, 60, 240, 60, -1],
    ["goal", goal("Land the next role", "Career", ["Update portfolio", "Send 10 applications", "Practice interviews"]), 24, 150, 200, 180, -2],
    ["image", { ...SCENES[4] }, 235, 145, 140, 170, 4],
    ["sticky", { heading: "Reminder", text: "Finished beats perfect. Keep shipping.", paper: "honey" }, 40, 370, 160, 140, 2],
    ["sticker", { emoji: "🎯" }, 280, 360, 64, 64, -6],
  ]},
  { id: "money", title: "Savings Plan", subtitle: "Steady money habits", emoji: "🌱", seeds: [
    ["text", { text: "Savings Plan", font: "serif", size: 32, color: "#33402a", align: "center" }, 70, 60, 240, 60, 1],
    ["goal", goal("Emergency fund", "Money", ["Open separate account", "Auto-save on payday", "Cover 3 months"]), 30, 150, 200, 180, -2],
    ["sticky", { heading: "Rule", text: "Save on payday first, then spend comfortably.", paper: "sage" }, 235, 160, 145, 150, 3],
    ["image", { ...SCENES[1] }, 60, 380, 170, 190, -3],
    ["sticker", { emoji: "🍀" }, 300, 420, 64, 64, 6],
  ]},
  { id: "health", title: "Health & Energy", subtitle: "Daily fitness habits", emoji: "💪", seeds: [
    ["text", { text: "Feel better", font: "serif", size: 32, color: "#5a2e2a", align: "center" }, 70, 60, 240, 60, -2],
    ["image", { ...SCENES[2] }, 24, 145, 165, 195, -4],
    ["goal", goal("Run a 5K", "Health", ["Week 1: walk and jog", "Week 4: reach 3K", "Run the full 5K"]), 210, 155, 175, 170, 2],
    ["sticky", { heading: "Basics", text: "Good sleep, morning sunlight, steady meals.", paper: "rose" }, 60, 390, 180, 140, 1],
    ["sticker", { emoji: "🧘" }, 300, 400, 64, 64, -5],
  ]},
  { id: "travel", title: "Travel List", subtitle: "Places to visit next", emoji: "✈️", seeds: [
    ["text", { text: "Places to go", font: "serif", size: 34, color: "#2c3e55", align: "center" }, 80, 60, 220, 60, -1],
    ["image", { ...SCENES[2] }, 24, 140, 170, 200, -4],
    ["image", { ...SCENES[1] }, 210, 150, 160, 190, 3],
    ["sticky", { heading: "First trip", text: "Pick the dates, book the train, pack light.", paper: "denim" }, 70, 390, 190, 140, -2],
    ["sticker", { emoji: "🧭" }, 310, 380, 64, 64, 7],
  ]},
  { id: "love", title: "Home & Friends", subtitle: "Time with people you care about", emoji: "🏠", seeds: [
    ["text", { text: "Home & friends", font: "serif", size: 30, color: "#5a2e2a", align: "center" }, 55, 60, 270, 60, 1],
    ["image", { ...SCENES[3] }, 30, 150, 165, 195, -3],
    ["sticky", { heading: "More of", text: "Long dinners, easy Sundays, checking in often.", paper: "rose" }, 215, 160, 155, 155, 3],
    ["goal", goal("Host dinner monthly", "Love", ["Pick a date", "Keep the menu simple", "Put phones away"]), 55, 395, 195, 165, -1],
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
  board.title = "My 2027"; board.subtitle = "Plans for the year ahead";
  return { board, items };
}
