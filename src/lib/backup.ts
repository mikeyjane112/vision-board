import { z } from "zod";
import type { Board, BoardItem } from "./types";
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
  background: z.object({ kind: z.enum(["paper","color","gradient","texture","image"]), value: z.string(), label: z.string() }),
  layout: z.enum(["freeform", "grid"]).default("freeform"),
  createdAt: z.number().default(0), updatedAt: z.number().default(0),
});
export const BackupSchema = z.object({
  app: z.literal("vision-board"), version: z.literal(1),
  exportedAt: z.string().optional(), boards: z.array(BoardSchema).max(500), items: z.array(ItemSchema).max(20000),
});
export interface ParsedBackup { boards: Board[]; items: BoardItem[]; sizeMb: number }
export function parseBackup(text: string): ParsedBackup {
  if (text.length > 80 * 1024 * 1024) throw new Error("That backup is over 80MB — too large to import safely.");
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new Error("That file isn't valid JSON — pick a vision-board-backup file."); }
  // Also accept a single-board export.
  const single = z.object({ app: z.literal("vision-board"), version: z.literal(1), board: BoardSchema, items: z.array(ItemSchema) }).safeParse(json);
  if (single.success) return { boards: [single.data.board as Board], items: single.data.items as BoardItem[], sizeMb: text.length / 1048576 };
  const parsed = BackupSchema.safeParse(json);
  if (!parsed.success) throw new Error("That doesn't look like a Vision Board backup (wrong app or version).");
  const boardIds = new Set(parsed.data.boards.map(b => b.id));
  return { boards: parsed.data.boards as Board[],
    items: (parsed.data.items as BoardItem[]).filter(i => boardIds.has(i.boardId)),
    sizeMb: text.length / 1048576 };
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
