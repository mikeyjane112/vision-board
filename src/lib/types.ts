export type ItemType = "image" | "text" | "sticky" | "goal" | "sticker";
export type LayoutMode = "freeform" | "grid";
export interface GoalStep { id: string; label: string; done: boolean }
export interface ItemContent {
  text?: string; heading?: string; src?: string; alt?: string; emoji?: string;
  caption?: string; gradient?: string; scene?: string;
  font?: "serif" | "sans" | "hand" | "type"; size?: number; color?: string;
  align?: "left" | "center" | "right"; paper?: string;
  category?: string; targetDate?: string; steps?: GoalStep[]; loved?: boolean;
}
export interface BoardItem {
  id: string; boardId: string; type: ItemType; content: ItemContent;
  x: number; y: number; w: number; h: number; rotation: number; z: number;
  createdAt: number; updatedAt: number;
}
export interface BoardBackground { kind: "paper" | "color" | "gradient" | "texture" | "image"; value: string; label: string }
export interface Board {
  id: string; title: string; subtitle?: string; background: BoardBackground;
  layout: LayoutMode;
  pinned?: boolean;
  createdAt: number; updatedAt: number;
}
export const defaultTargetDate = () => `${new Date().getFullYear()}-12-31`;
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "my-board";
