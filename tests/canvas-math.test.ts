import { describe, it, expect } from "vitest";
import { pinchTransform, snapToGuides, smartPlacement, goalProgress, milestoneMessage, normalizeRotation } from "@/lib/canvas-math";
describe("canvas math", () => {
  it("pinch scales size and rotates", () => {
    const t = pinchTransform(100, 200, 0, 30, 100, 80, 5);
    expect(t.w).toBe(200); expect(t.h).toBe(160); expect(t.rotation).toBe(35);
  });
  it("pinch clamps extreme scale", () => { expect(pinchTransform(100, 10000, 0, 0, 100, 100, 0).w).toBeLessThanOrEqual(560); });
  it("snaps to centre guides", () => {
    const s = snapToGuides(105, 320, 180, 60, 390, 700);
    expect(s.guideX).toBe(true); expect(s.x).toBe(105);
    expect(snapToGuides(0, 0, 100, 100, 390, 700).guideX).toBe(false);
  });
  it("smart placement spreads items and stays on board", () => {
    const pts = Array.from({ length: 8 }, (_, i) => smartPlacement(i, 390, 700, 170, 160));
    expect(new Set(pts.map(p => `${Math.round(p.x)},${Math.round(p.y)}`)).size).toBeGreaterThan(5);
    pts.forEach(p => { expect(p.x).toBeGreaterThanOrEqual(0); expect(p.y).toBeGreaterThanOrEqual(0); });
  });
  it("goal progress + milestones + rotation", () => {
    expect(goalProgress([{done:true},{done:false}])).toBe(50);
    expect(goalProgress([])).toBe(0);
    expect(milestoneMessage(20)).toContain("complete");
    expect(normalizeRotation(370)).toBe(10);
  });
});
