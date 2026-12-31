/** Client-side compression to ≤1600px WebP before storing/uploading. */
export async function compressImage(file: File, maxPx = 1600): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > 15 * 1024 * 1024) throw new Error("That image is over 15MB — try a smaller one.");
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) {
    if (file.size > 2 * 1024 * 1024) {
      throw new Error("Could not process that image — try a smaller file under 2MB.");
    }
    return await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }
  const scale = Math.min(1, maxPx / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  if (typeof bmp.close === "function") bmp.close();
  return canvas.toDataURL("image/webp", 0.82);
}
const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
export const isSafeImageUrl = (u: string): boolean => {
  const s = u.trim();
  if (!s) return false;
  if (SAFE_DATA_IMAGE_RE.test(s)) return true;
  try {
    const url = new URL(s);
    return url.protocol === "https:";
  } catch {
    return false;
  }
};
