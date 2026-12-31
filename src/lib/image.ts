/** Client-side compression to ≤1600px WebP before storing/uploading. */
export async function compressImage(file: File, maxPx = 1600): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > 15 * 1024 * 1024) throw new Error("That image is over 15MB — try a smaller one.");
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(file); });
  const scale = Math.min(1, maxPx / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.82);
}
export const isSafeImageUrl = (u: string) => { try { const url = new URL(u); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; } };
