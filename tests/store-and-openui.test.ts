import { describe, it, expect } from "vitest";
import { useBoardStore } from "@/store/useBoardStore";
import { TEMPLATES, boardFromTemplate } from "@/lib/data";
import { localGenerate, langToBoard, visionSystemPrompt } from "@/lib/openui";
describe("store", () => {
  it("creates, duplicates, deletes and undoes a board", () => {
    const s = useBoardStore.getState();
    const b = s.createBoard("Test board");
    expect(useBoardStore.getState().boards.some(x => x.id === b.id)).toBe(true);
    useBoardStore.getState().duplicateBoard(b.id);
    expect(useBoardStore.getState().boards.filter(x => x.title.startsWith("Test board")).length).toBe(2);
    useBoardStore.getState().deleteBoard(b.id);
    expect(useBoardStore.getState().boards.some(x => x.id === b.id)).toBe(false);
    useBoardStore.getState().undoDelete();
    expect(useBoardStore.getState().boards.some(x => x.id === b.id)).toBe(true);
  });
  it("imports a backup in merge and replace modes", () => {
    const { board, items } = boardFromTemplate(TEMPLATES[1]);
    const before = useBoardStore.getState().boards.length;
    useBoardStore.getState().importBackup([board], items, "merge");
    expect(useBoardStore.getState().boards.length).toBe(before + 1);
    useBoardStore.getState().importBackup([board], items, "replace");
    expect(useBoardStore.getState().boards.length).toBe(1);
    expect(useBoardStore.getState().items.length).toBe(items.length);
  });
  it("supports multi-step delete undo stack and board pinning", () => {
    const s = useBoardStore.getState();
    const b1 = s.createBoard("First board");
    const b2 = s.createBoard("Second board");
    useBoardStore.getState().toggleBoardPin(b1.id);
    expect(useBoardStore.getState().boards.find(x => x.id === b1.id)?.pinned).toBe(true);
    useBoardStore.getState().toggleBoardPin(b1.id);
    expect(useBoardStore.getState().boards.find(x => x.id === b1.id)?.pinned).toBe(false);
    useBoardStore.getState().deleteBoard(b1.id);
    useBoardStore.getState().deleteBoard(b2.id);
    expect(useBoardStore.getState().boards.some(x => x.id === b1.id || x.id === b2.id)).toBe(false);
    useBoardStore.getState().undoDelete();
    expect(useBoardStore.getState().boards.some(x => x.id === b2.id)).toBe(true);
    expect(useBoardStore.getState().boards.some(x => x.id === b1.id)).toBe(false);
    useBoardStore.getState().undoDelete();
    expect(useBoardStore.getState().boards.some(x => x.id === b1.id)).toBe(true);
  });
  it("templates seed non-empty boards", () => {
    for (const t of TEMPLATES) { const { items } = boardFromTemplate(t); expect(items.length).toBeGreaterThanOrEqual(5); }
  });
});
describe("OpenUI generation", () => {
  it("local generator emits valid-looking OpenUI Lang", () => {
    const { lang, title } = localGenerate({ theme: "My 2027", focus: ["Career", "Travel"], vibe: "shows up" });
    expect(title).toBe("My 2027");
    expect(lang).toContain('root = VisionBoard("My 2027"');
    expect(lang).toContain("AffirmationCard("); expect(lang).toContain("GoalCard("); expect(lang).toContain("Polaroid(");
  });
  it("converts OpenUI Lang back into editable board items", () => {
    const { lang } = localGenerate({ theme: "Leap Year", focus: ["Money", "Health", "Love"], vibe: "keeps going" });
    const { board, items } = langToBoard(lang, "Leap Year");
    expect(board.title).toBe("Leap Year");
    expect(items.length).toBeGreaterThanOrEqual(7);
    expect(items.some(i => i.type === "goal" && (i.content.steps?.length ?? 0) === 3)).toBe(true);
    expect(items.some(i => i.type === "sticker")).toBe(true);
  });
  it("system prompt is generated from the component library", () => {
    const prompt = visionSystemPrompt();
    expect(prompt).toContain("VisionBoard"); expect(prompt).toContain("AffirmationCard");
  });
});
