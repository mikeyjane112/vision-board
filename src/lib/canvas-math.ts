export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const distance = (a: {x:number;y:number}, b: {x:number;y:number}) => Math.hypot(b.x - a.x, b.y - a.y);
export const angleDeg = (a: {x:number;y:number}, b: {x:number;y:number}) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
export function normalizeRotation(deg: number) { let d = ((deg + 180) % 360 + 360) % 360 - 180; if (d === -180) d = 180; return Math.round(d * 10) / 10; }
/** Pinch: given start distance/angle/size/rotation, compute new size+rotation. */
export function pinchTransform(startDist: number, curDist: number, startAngle: number, curAngle: number, startW: number, startH: number, startRot: number) {
  const scale = startDist > 0 ? clamp(curDist / startDist, 0.3, 3.5) : 1;
  return { w: Math.round(clamp(startW * scale, 56, 560)), h: Math.round(clamp(startH * scale, 44, 560)), rotation: normalizeRotation(startRot + (curAngle - startAngle)), scale };
}
/** Snap item centre to board centre lines within threshold; returns snapped pos + guide flags. */
export function snapToGuides(x: number, y: number, w: number, h: number, boardW: number, boardH: number, threshold = 10) {
  let sx = x, sy = y, guideX = false, guideY = false;
  if (Math.abs(x + w / 2 - boardW / 2) <= threshold) { sx = boardW / 2 - w / 2; guideX = true; }
  if (Math.abs(y + h / 2 - boardH / 2) <= threshold) { sy = boardH / 2 - h / 2; guideY = true; }
  return { x: sx, y: sy, guideX, guideY };
}
export function clampToBoard(x: number, y: number, w: number, h: number, boardW: number, boardH: number, margin = 24) {
  return { x: clamp(x, -w + margin + 40, Math.max(boardW - 40, 0)), y: clamp(y, -h + margin + 40, Math.max(boardH - 40, 0)) };
}
/** Smart placement: golden-angle spiral so new items spread out instead of clustering top-left. */
export function smartPlacement(index: number, boardW: number, boardH: number, w: number, h: number) {
  const cols = Math.max(2, Math.floor(boardW / 170));
  const col = index % cols, row = Math.floor(index / cols) % 4;
  const jitter = ((index * 37) % 23) - 11;
  return { x: clamp(16 + col * ((boardW - w - 32) / Math.max(cols - 1, 1)) + jitter, 8, Math.max(boardW - w - 8, 8)),
           y: clamp(70 + row * ((boardH - h - 110) / 3) + jitter, 56, Math.max(boardH - h - 8, 56)) };
}
export function goalProgress(steps?: {done:boolean}[]) { if (!steps?.length) return 0; return Math.round((steps.filter(s => s.done).length / steps.length) * 100); }
export function milestoneMessage(count: number, target = 20) {
  if (count >= target) return "Board complete — time to live it ✨";
  if (count >= 15) return "Almost there. One brave wish more?";
  if (count >= 10) return "Halfway to a board that pulls you forward.";
  if (count >= 5) return "It's taking shape. Keep pinning.";
  if (count >= 1) return "First wish pinned. The year is listening.";
  return "Pin your first wish to begin.";
}
