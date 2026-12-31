import { describe, it, expect } from "vitest";
import { parseBackup } from "@/lib/backup";
import { TEMPLATES, boardFromTemplate } from "@/lib/data";
describe("backup import validation", () => {
  it("parses a full backup and a single-board export", () => {
    const { board, items } = boardFromTemplate(TEMPLATES[0]);
    const full = parseBackup(JSON.stringify({ app: "vision-board", version: 1, boards: [board], items }));
    expect(full.boards.length).toBe(1); expect(full.items.length).toBe(items.length);
    const single = parseBackup(JSON.stringify({ app: "vision-board", version: 1, board, items }));
    expect(single.boards[0].title).toBe(board.title);
  });
  it("rejects corrupt and foreign files", () => {
    expect(() => parseBackup("not json")).toThrow(/valid JSON/);
    expect(() => parseBackup(JSON.stringify({ app: "other", version: 1, boards: [], items: [] }))).toThrow(/doesn't look/);
    expect(() => parseBackup(JSON.stringify({ app: "vision-board", version: 99, boards: [], items: [] }))).toThrow();
  });
  it("drops orphan items", () => {
    const { board, items } = boardFromTemplate(TEMPLATES[0]);
    const orphan = { ...items[0], id: "orphan", boardId: "nope" };
    const parsed = parseBackup(JSON.stringify({ app: "vision-board", version: 1, boards: [board], items: [...items, orphan] }));
    expect(parsed.items.some(i => i.id === "orphan")).toBe(false);
  });
});
