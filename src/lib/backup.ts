import { z } from "zod";
import type { Board, BoardItem, GoalStep, ItemContent } from "./types";
import { isSafeImageUrl } from "./image";

const SAFE_ID_RE = /^[a-z0-9-]+$/i;
const SAFE_HEX_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const SAFE_FUNC_COLOR_RE = /^(?:rgba?|hsla?)\(\s*[\d.,%\s/+-]+\s*\)$/i;
const SAFE_GRADIENT_RE = /^(?:repeating-)?(?:linear|radial|conic)-gradient\(\s*[#a-z0-9.,%\s()+\/-]+\s*\)$/i;

const isSafeColor = (v: string) => {
  const s = v.trim();
  return SAFE_HEX_RE.test(s) || SAFE_FUNC_COLOR_RE.test(s);
};
const isSafeGradient = (v: string) => {
  const s = v.trim();
  if (/url\(|expression\(|var\(/i.test(s)) return false;
  return SAFE_GRADIENT_RE.test(s);
};
const isSafeBackgroundValue = (kind: Board["background"]["kind"], value: string): boolean => {
  const s = value.trim();
  if (!s || s.length > 500 && kind !== "image") return false;
  if (kind === "image") return isSafeImageUrl(s);
  if (kind === "color") return isSafeColor(s);
  if (kind === "gradient") return isSafeGradient(s);
  return SAFE_ID_RE.test(s);
};

function sanitizeGoalSteps(raw: unknown): GoalStep[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw
    .filter((s): s is Record<string, unknown> => !!s && typeof s === "object")
    .filter((s) => typeof s.id === "string" && typeof s.label === "string")
    .map((s) => ({ id: s.id as string, label: s.label as string, done: Boolean(s.done) }));
}

function sanitizeContent(type: BoardItem["type"], raw: Record<string, unknown>): ItemContent {
  const out: ItemContent = {};
  if (typeof raw.loved === "boolean") out.loved = raw.loved;
  if (type === "image") {
    if (typeof raw.src === "string" && isSafeImageUrl(raw.src)) out.src = raw.src.trim();
    if (typeof raw.alt === "string") out.alt = raw.alt;
    if (typeof raw.caption === "string") out.caption = raw.caption;
    if (typeof raw.scene === "string") out.scene = raw.scene;
    if (typeof raw.gradient === "string" && isSafeGradient(raw.gradient)) out.gradient = raw.gradient.trim();
  } else if (type === "text") {
    if (typeof raw.text === "string") out.text = raw.text;
    if (raw.font === "serif" || raw.font === "sans" || raw.font === "hand" || raw.font === "type") out.font = raw.font;
    if (typeof raw.size === "number" && Number.isFinite(raw.size) && raw.size > 0 && raw.size <= 200) out.size = raw.size;
    if (typeof raw.color === "string" && isSafeColor(raw.color)) out.color = raw.color.trim();
    if (raw.align === "left" || raw.align === "center" || raw.align === "right") out.align = raw.align;
  } else if (type === "sticky") {
    if (typeof raw.heading === "string") out.heading = raw.heading;
    if (typeof raw.text === "string") out.text = raw.text;
    if (typeof raw.paper === "string" && SAFE_ID_RE.test(raw.paper)) out.paper = raw.paper;
  } else if (type === "goal") {
    if (typeof raw.heading === "string") out.heading = raw.heading;
    if (typeof raw.category === "string") out.category = raw.category;
    if (typeof raw.targetDate === "string") out.targetDate = raw.targetDate;
    const steps = sanitizeGoalSteps(raw.steps);
    if (steps) out.steps = steps;
  } else if (type === "sticker") {
    if (typeof raw.emoji === "string") out.emoji = raw.emoji;
  }
  return out;
}

const ItemSchema = z.object({
  id: z.string().min(1), boardId: z.string().min(1),
  type: z.enum(["image", "text", "sticky", "goal", "sticker"]),
  content: z.record(z.string(), z.unknown()).default({}),
  x: z.number(), y: z.number(), w: z.number().positive(), h: z.number().positive(),
  rotation: z.number().default(0), z: z.number().default(1),
  createdAt: z.number().default(0), updatedAt: z.number().default(0),
});
const BoardSchema = z.object({
  id: z.string().min(1), title: z.string().min(1).max(200), subtitle: z.string().optional(),
  background: z
    .object({ kind: z.enum(["paper","color","gradient","texture","image"]), value: z.string(), label: z.string() })
    .refine((bg) => isSafeBackgroundValue(bg.kind, bg.value), { message: "Unsafe or unsupported board background." }),
  layout: z.enum(["freeform", "grid"]).default("freeform"),
  createdAt: z.number().default(0), updatedAt: z.number().default(0),
});
export const BackupSchema = z.object({
  app: z.literal("vision-board"), version: z.literal(1),
  exportedAt: z.string().optional(), boards: z.array(BoardSchema).max(500), items: z.array(ItemSchema).max(20000),
});
export interface ParsedBackup { boards: Board[]; items: BoardItem[]; sizeMb: number; droppedOrphans?: number }
export function parseBackup(text: string): ParsedBackup {
  if (text.length > 80 * 1024 * 1024) throw new Error("That backup is over 80MB — too large to import safely.");
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new Error("That file isn't valid JSON — pick a vision-board-backup file."); }
  // Also accept a single-board export.
  const single = z.object({ app: z.literal("vision-board"), version: z.literal(1), board: BoardSchema, items: z.array(ItemSchema) }).safeParse(json);
  if (single.success) {
    const board = single.data.board as Board;
    const valid = single.data.items.filter((i) => i.boardId === board.id);
    const items = valid.map((i) => ({ ...i, content: sanitizeContent(i.type, i.content) })) as BoardItem[];
    return { boards: [board], items, sizeMb: text.length / 1048576, droppedOrphans: single.data.items.length - valid.length };
  }
  const parsed = BackupSchema.safeParse(json);
  if (!parsed.success) throw new Error("That doesn't look like a Vision Board backup (wrong app or version).");
  const boardIds = new Set(parsed.data.boards.map((b) => b.id));
  const valid = parsed.data.items.filter((i) => boardIds.has(i.boardId));
  const items = valid.map((i) => ({ ...i, content: sanitizeContent(i.type, i.content) })) as BoardItem[];
  return {
    boards: parsed.data.boards as Board[],
    items,
    sizeMb: text.length / 1048576,
    droppedOrphans: parsed.data.items.length - valid.length,
  };
}
export const backupFilename = () => `vision-board-backup-${new Date().toISOString().slice(0, 10)}.json`;
export async function downloadOrShare(filename: string, content: string, mime = "application/json") {
  const { shareFileNative } = await import("./native");
  const blob = new Blob([content], { type: mime });
  if (await shareFileNative(blob, filename, "Vision Board backup")) return "shared";
  const file = new File([blob], filename, { type: mime });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: filename }); return "shared"; } catch { /* fall through */ } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); return "downloaded";
}
