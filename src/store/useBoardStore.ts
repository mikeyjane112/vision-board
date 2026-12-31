"use client";
import { create } from "zustand";
import Dexie, { type Table } from "dexie";
import type { Board, BoardItem } from "@/lib/types";
import { uid } from "@/lib/types";
import { BACKGROUNDS, seedDemo } from "@/lib/data";

class DB extends Dexie {
  boards!: Table<Board, string>; items!: Table<BoardItem, string>; kv!: Table<{k:string;v:unknown}, string>;
  constructor(){ super("vision-board"); this.version(1).stores({ boards:"id,updatedAt", items:"id,boardId", kv:"k" }); }
}
let db: DB | null = null;
const getDb = () => { if (typeof window === "undefined") return null; db ??= new DB(); return db; };

interface State {
  boards: Board[]; items: BoardItem[]; loaded: boolean; savedAt: number | null; saving: boolean;
  saveError: string | null;
  deleted: { board: Board; items: BoardItem[] } | null;
  deletedStack: Array<{ board: Board; items: BoardItem[] }>;
  replacedSnapshot: { boards: Board[]; items: BoardItem[] } | null;
  load: () => Promise<void>;
  flushPersist: () => Promise<void>;
  createBoard: (title?: string) => Board;
  addBoardWithItems: (b: Board, items: BoardItem[]) => void;
  renameBoard: (id: string, title: string) => void;
  updateBoard: (id: string, patch: Partial<Board>) => void;
  toggleBoardPin: (id: string) => void;
  duplicateBoard: (id: string) => void;
  deleteBoard: (id: string) => void;
  undoDelete: () => void;
  undoReplace: () => void;
  setItems: (boardId: string, items: BoardItem[]) => void;
  upsertItem: (item: BoardItem) => void;
  removeItem: (id: string) => void;
  importBackup: (boards: Board[], items: BoardItem[], mode: "merge" | "replace") => void;
  exportAll: () => string;
  wipeAll: () => Promise<void>;
}
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let flushHooksBound = false;

async function writeToDb(get: () => State, set: (p: Partial<State>) => void): Promise<void> {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  const d = getDb();
  if (!d) {
    set({ saving: false });
    return;
  }
  const { boards, items } = get();
  try {
    await d.transaction("rw", d.boards, d.items, async () => {
      await d.boards.clear();
      await d.items.clear();
      if (boards.length) await d.boards.bulkPut(boards);
      if (items.length) await d.items.bulkPut(items);
    });
    set({ saving: false, savedAt: Date.now(), saveError: null });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not save changes to device storage.";
    set({ saving: false, saveError: msg });
  }
}

function persist(get: () => State, set: (p: Partial<State>) => void) {
  set({ saving: true });
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void writeToDb(get, set);
  }, 450);
}

function bindFlushHooks(flush: () => Promise<void>) {
  if (typeof window === "undefined" || flushHooksBound) return;
  flushHooksBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flush();
  });
  window.addEventListener("pagehide", () => {
    void flush();
  });
  window.addEventListener("beforeunload", () => {
    void flush();
  });
}

export const useBoardStore = create<State>((set, get) => {
  const commit = (patch: Partial<State>) => { set(patch); persist(get, set); };
  const flushPersist = async () => {
    if (!saveTimer && !get().saving) return;
    await writeToDb(get, set);
  };
  bindFlushHooks(flushPersist);
  return {
    boards: [], items: [], loaded: false, savedAt: null, saving: false, saveError: null, deleted: null, deletedStack: [], replacedSnapshot: null,
    flushPersist,
    load: async () => {
      if (get().loaded) return;
      const d = getDb();
      try {
        const [boards, items] = d ? await Promise.all([d.boards.toArray(), d.items.toArray()]) : [[], []];
        if (boards.length) set({ boards: boards.sort((a,b)=>b.updatedAt-a.updatedAt), items, loaded: true, saveError: null });
        else { const s = seedDemo(); set({ boards: [s.board], items: s.items, loaded: true, saveError: null }); persist(get, set); }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not load saved boards from device storage.";
        set({ loaded: true, saveError: msg });
      }
    },
    createBoard: (title = "Untitled board") => {
      const now = Date.now();
      const board: Board = { id: uid(), title, background: BACKGROUNDS[0], layout: "freeform", createdAt: now, updatedAt: now };
      commit({ boards: [board, ...get().boards] }); return board;
    },
    addBoardWithItems: (b, items) => commit({ boards: [b, ...get().boards], items: [...get().items, ...items] }),
    renameBoard: (id, title) => commit({ boards: get().boards.map(b => b.id === id ? { ...b, title: title.trim() || b.title, updatedAt: Date.now() } : b) }),
    updateBoard: (id, patch) => commit({ boards: get().boards.map(b => b.id === id ? { ...b, ...patch, updatedAt: Date.now() } : b) }),
    toggleBoardPin: (id) => commit({ boards: get().boards.map(b => b.id === id ? { ...b, pinned: !b.pinned, updatedAt: Date.now() } : b) }),
    duplicateBoard: (id) => {
      const src = get().boards.find(b => b.id === id); if (!src) return;
      const now = Date.now(); const nid = uid();
      const copy: Board = { ...src, id: nid, title: src.title + " copy", createdAt: now, updatedAt: now };
      const items = get().items.filter(i => i.boardId === id).map(i => ({ ...i, id: uid(), boardId: nid }));
      commit({ boards: [copy, ...get().boards], items: [...get().items, ...items] });
    },
    deleteBoard: (id) => {
      const board = get().boards.find(b => b.id === id); if (!board) return;
      const items = get().items.filter(i => i.boardId === id);
      const entry = { board, items };
      const nextStack = [...get().deletedStack, entry].slice(-20);
      commit({ boards: get().boards.filter(b => b.id !== id), items: get().items.filter(i => i.boardId !== id), deleted: entry, deletedStack: nextStack });
    },
    undoDelete: () => {
      const stack = get().deletedStack;
      const d = stack.length ? stack[stack.length - 1] : get().deleted;
      if (!d) return;
      const nextStack = stack.length ? stack.slice(0, -1) : [];
      commit({
        boards: [d.board, ...get().boards],
        items: [...get().items, ...d.items],
        deleted: nextStack.length ? nextStack[nextStack.length - 1] : null,
        deletedStack: nextStack,
      });
    },
    undoReplace: () => { const snap = get().replacedSnapshot; if (!snap) return; commit({ boards: snap.boards, items: snap.items, replacedSnapshot: null }); },
    setItems: (boardId, items) => commit({ items: [...get().items.filter(i => i.boardId !== boardId), ...items],
      boards: get().boards.map(b => b.id === boardId ? { ...b, updatedAt: Date.now() } : b) }),
    upsertItem: (item) => { const rest = get().items.filter(i => i.id !== item.id); commit({ items: [...rest, { ...item, updatedAt: Date.now() }] }); },
    removeItem: (id) => commit({ items: get().items.filter(i => i.id !== id) }),
    importBackup: (boards, items, mode) => {
      if (mode === "replace") {
        commit({ boards, items, replacedSnapshot: { boards: get().boards, items: get().items } });
        return;
      }
      const remap = new Map<string, string>();
      const newBoards = boards.map(b => { const nid = uid(); remap.set(b.id, nid); return { ...b, id: nid, updatedAt: Date.now() }; });
      const newItems = items.map(i => ({ ...i, id: uid(), boardId: remap.get(i.boardId) ?? i.boardId }));
      commit({ boards: [...newBoards, ...get().boards], items: [...get().items, ...newItems] });
    },
    exportAll: () => JSON.stringify({ app: "vision-board", version: 1, exportedAt: new Date().toISOString(), boards: get().boards, items: get().items }, null, 2),
    wipeAll: async () => {
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
      const d = getDb();
      if (d) await Promise.all([d.boards.clear(), d.items.clear(), d.kv.clear()]);
      set({ boards: [], items: [], deleted: null, deletedStack: [], replacedSnapshot: null, saveError: null, saving: false });
    },
  };
});
export const itemsFor = (items: BoardItem[], boardId: string) => items.filter(i => i.boardId === boardId).sort((a,b)=>a.z-b.z);
