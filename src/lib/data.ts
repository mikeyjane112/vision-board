import type { Board, BoardItem, ItemType } from "./types";
import { uid } from "./types";

export const PAPERS = [
  { id: "parchment", label: "Old notebook page", bg: "#f6ead2", ink: "#3a2a1c" },
  { id: "rose", label: "Gulabi", bg: "#f3d9d2", ink: "#5a2e2a" },
  { id: "sage", label: "Pista", bg: "#dde5d0", ink: "#33402a" },
  { id: "denim", label: "Faded jeans", bg: "#d3dde8", ink: "#2c3e55" },
  { id: "honey", label: "Haldi", bg: "#f7e3ae", ink: "#5a4310" },
  { id: "cream", label: "Plain cream", bg: "#fffaf0", ink: "#3a2a1c" },
];
export const BACKGROUNDS = [
  { kind: "paper" as const, value: "parchment", label: "Notebook dots" },
  { kind: "paper" as const, value: "cream", label: "Plain cream" },
  { kind: "texture" as const, value: "grid", label: "Maths notebook" },
  { kind: "color" as const, value: "#f7e3ae", label: "Haldi paper" },
  { kind: "color" as const, value: "#e7ecdf", label: "Pista paper" },
  { kind: "color" as const, value: "#f3d9d2", label: "Gulabi paper" },
  { kind: "color" as const, value: "#d3dde8", label: "Denim paper" },
  { kind: "color" as const, value: "#e8d5bd", label: "Mitti brown" },
];
export const STICKER_CATEGORIES: Record<string, string[]> = {
  "Ghar & dil": ["🏠","❤️","☕","🪔","🌸","📞","🍲","🛋️","🌿","💌"],
  "Kaam": ["💼","🎓","💰","📚","💻","🎯","🗝️","📈","✍️","🤝"],
  "Naya saal": ["🎉","🎆","📅","⭐","🌙","☀️","🔥","🕛","🎈","✨"],
  "Mood": ["🦋","🌈","🧘","🎧","🌊","🍀","🕯️","🌅","🚲","📷"],
  "Masti": ["😎","🤞","🍕","🐸","👑","🚀","🍩","🪩","😴","🍦"],
};
export const IDEAS = [
  "Speak confidently in the Monday meeting, without rehearsing in my head",
  "First salary se Amma ke liye kuch special",
  "Goa trip with the same 4 idiots, finally out of the group chat",
  "Clear the exam this time — notes ready, phone in the other room",
  "Save ₹500 every week, no drama, no checking daily",
  "Call home every Sunday, properly, not just 'haan kha liya'",
  "Morning walk before the city wakes up, chai after",
  "Learn to make one dish so well people ask for it",
  "Finish the project I keep saying 'bas kal se' about",
  "Read 10 pages before sleep instead of scrolling",
  "Take the train somewhere just to watch the fields go by",
  "Ask for the hike with numbers ready, not nervous laughter",
  "Sleep by 11, at least on weekdays. Weekends, we'll see",
  "One plant on the balcony, alive by December",
  "Dance in the kitchen while the dal is on",
  "Buy myself flowers on a random Tuesday",
];
export const AFFIRMATIONS = [
  "Slow bhi chalega. Bas ruko mat.",
  "Aaj ek chhota pin. Aaj ke liye bas itna hi.",
  "Har bura hafta nikal gaya hai. Record ab bhi 100% hai.",
  "Perfect nahi chahiye. Bas sach wala plan chahiye.",
  "Pehle chai. Phir woh wala email.",
  "Tumhari speed late nahi hai. Tumhari hai.",
  "Wahan chipkao jahan bura din bhi dikhe.",
];
export const SCENES = [
  { scene: "🌅", caption: "subah wali chai", gradient: "#f6d9a8" },
  { scene: "🏔️", caption: "pahadon mein", gradient: "#dfe4cf" },
  { scene: "🌊", caption: "samundar kinare", gradient: "#cfdde0" },
  { scene: "🌸", caption: "khilne ka time", gradient: "#f3d9d2" },
  { scene: "🏙️", caption: "naya sheher", gradient: "#e8d9b8" },
  { scene: "🌙", caption: "raat bhar ke sapne", gradient: "#3a2c1f" },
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
  { id: "reset", title: "2027, aaram se", subtitle: "Slow start. No pressure, promise.", emoji: "🌅", seeds: [
    ["text", { text: "2027, aaram se.", font: "serif", size: 31, color: "#3a2a1c", align: "center" }, 48, 52, 280, 54, -1.5],
    ["image", { ...SCENES[0] }, 22, 132, 162, 196, -3.5],
    ["sticky", { heading: "Is saal bas itna sa", text: "subah ki chai bina phone ke, Sunday ko ghar call, aur khud par thoda kam gussa.", paper: "rose" }, 202, 140, 162, 180, 2.5],
    ["goal", goal("Roz thoda chalna hai", "Sehat", ["Dinner ke baad 15 min walk", "Hafta mein 2 baar exercise", "11 baje lights out"]), 28, 352, 202, 216, 1.5],
    ["sticker", { emoji: "🪔" }, 302, 348, 60, 60, 7],
    ["text", { text: "“dhire dhire, ho jayega.”", font: "hand", size: 24, color: "#8a4b2f", align: "center" }, 84, 586, 230, 48, -1],
  ]},
  { id: "career", title: "Kaam wala saal", subtitle: "Interviews, first salary, thoda confidence", emoji: "💼", seeds: [
    ["text", { text: "Kaam wala saal", font: "serif", size: 32, color: "#3a2a1c", align: "center" }, 62, 54, 252, 58, -1],
    ["goal", goal("Meeting mein bolna hai, bina dare", "Kaam", ["Ek point pehle se likh ke rakho", "Pehle 10 minute mein bolo", "Galti ho toh bhi theek hai"]), 22, 136, 210, 222, -2],
    ["image", { ...SCENES[4] }, 240, 138, 138, 176, 3.5],
    ["sticky", { heading: "Yaad rakhna", text: "Perfect ka wait mat karo. Bhejo, phir sudhaaro. Salary day pe pehle bachat, phir treat.", paper: "honey" }, 36, 382, 172, 158, 2],
    ["sticker", { emoji: "🎯" }, 282, 386, 62, 62, -6],
    ["text", { text: "“mera kaam bolega.”", font: "hand", size: 24, color: "#8a4b2f", align: "center" }, 92, 578, 220, 48, 1],
  ]},
  { id: "money", title: "Paise, bina panic", subtitle: "Bachat chhoti, neend achhi", emoji: "🌱", seeds: [
    ["text", { text: "Paise, bina panic", font: "serif", size: 31, color: "#33402a", align: "center" }, 52, 54, 272, 58, 1],
    ["goal", goal("Pehla emergency fund", "Paise", ["Alag account kholo", "Salary aate hi ₹2,000 side mein", "3 mahine ka kharcha jama"]), 26, 136, 208, 216, -2],
    ["sticky", { heading: "Ek rule", text: "Pehle future-wale main ko do. Baaki paisa bina guilt ke kharch karo, chai bhi.", paper: "sage" }, 238, 150, 142, 164, 3],
    ["image", { ...SCENES[1] }, 52, 378, 172, 196, -3],
    ["sticker", { emoji: "🍀" }, 292, 424, 60, 60, 6],
  ]},
  { id: "health", title: "Sehat, pyaar se", subtitle: "No crash diet. Bas roz thoda sa.", emoji: "🚲", seeds: [
    ["text", { text: "Sehat, pyaar se", font: "serif", size: 32, color: "#5a2e2a", align: "center" }, 62, 54, 252, 58, -2],
    ["image", { ...SCENES[2] }, 22, 138, 164, 198, -3.5],
    ["goal", goal("5 km bina ruke", "Sehat", ["Pehla hafta: walk-run", "Chautha hafta: 3 km", "Ek din race wali feeling"]), 200, 142, 182, 214, 2],
    ["sticky", { heading: "Bas ye chaar", text: "Neend. Dhoop. Ghar ka khana. Aur khud se naram baatein.", paper: "rose" }, 54, 376, 182, 148, 1],
    ["sticker", { emoji: "🧘" }, 298, 396, 62, 62, -5],
  ]},
  { id: "travel", title: "Goa kab?", subtitle: "Group chat se bahar, train mein andar", emoji: "🌊", seeds: [
    ["text", { text: "Goa kab?", font: "serif", size: 36, color: "#2c3e55", align: "center" }, 92, 54, 200, 58, -1],
    ["image", { ...SCENES[2] }, 22, 134, 172, 202, -3.5],
    ["image", { ...SCENES[1] }, 210, 144, 160, 190, 3],
    ["sticky", { heading: "Pehla plan", text: "Date fix karo, ticket book karo, baaki sab raste mein ho jayega. Window seat meri.", paper: "denim" }, 62, 382, 196, 152, -2],
    ["sticker", { emoji: "📷" }, 304, 386, 60, 60, 7],
    ["text", { text: "“plan pakka, is baar.”", font: "hand", size: 24, color: "#2c3e55", align: "center" }, 88, 572, 220, 48, -1],
  ]},
  { id: "love", title: "Ghar jaisa feel", subtitle: "Log, khana, aur lambi shaamein", emoji: "🏠", seeds: [
    ["text", { text: "Ghar jaisa feel", font: "serif", size: 32, color: "#5a2e2a", align: "center" }, 62, 54, 252, 58, 1],
    ["image", { ...SCENES[3] }, 28, 142, 164, 198, -3],
    ["sticky", { heading: "Aur zyada ye", text: "Lambi dinner wali baatein, Sunday ki slow subah, aur 'dhyaan rakhna' bolna bina sharmaaye.", paper: "rose" }, 208, 150, 162, 172, 3],
    ["goal", goal("Mahine mein ek baar sabko bulana", "Ghar", ["Date pehle fix karo", "Menu simple rakho: dal, sabzi, mithaas", "Phone side mein"]), 46, 374, 206, 214, -1],
    ["sticker", { emoji: "🪔" }, 300, 420, 60, 60, -6],
  ]},
];

export function boardFromTemplate(t: Template): { board: Board; items: BoardItem[] } {
  const now = Date.now(); const id = uid();
  const board: Board = { id, title: t.title, subtitle: t.subtitle, background: BACKGROUNDS[0], layout: "freeform", createdAt: now, updatedAt: now };
  return { board, items: makeItems(id, t.seeds) };
}
export function seedDemo(): { board: Board; items: BoardItem[] } {
  const { board, items } = boardFromTemplate(TEMPLATES[0]);
  board.title = "Mera 2027"; board.subtitle = "jo chahiye, yahan chipka diya";
  return { board, items };
}
