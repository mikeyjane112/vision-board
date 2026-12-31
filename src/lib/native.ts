"use client";
/** Capacitor native helpers. Every call is guarded so web/PWA is unaffected. */
import { Capacitor } from "@capacitor/core";
import { AFFIRMATIONS } from "./data";
const REMINDER_IDS = [2027, 2028, 2029, 2030, 2031, 2032, 2033];
export const isNative = () => { try { return Capacitor.isNativePlatform(); } catch { return false; } };
let backListener: { remove: () => Promise<void> } | null = null;
let initInFlight = false;
const cleanupBackListener = () => {
  if (!backListener) return;
  const handle = backListener;
  backListener = null;
  void handle.remove().catch(() => {});
};
export async function initNative(): Promise<(() => void) | undefined> {
  if (!isNative()) return undefined;
  if (backListener || initInFlight) return cleanupBackListener;
  initInFlight = true;
  try {
    const [{ StatusBar, Style }, { SplashScreen }, { App }] = await Promise.all([
      import("@capacitor/status-bar"), import("@capacitor/splash-screen"), import("@capacitor/app")]);
    await StatusBar.setStyle({ style: Style.Light }).catch(() => {});
    await StatusBar.setBackgroundColor({ color: "#fbf3e2" }).catch(() => {});
    await SplashScreen.hide().catch(() => {});
    if (!backListener) {
      backListener = await App.addListener("backButton", ({ canGoBack }) => {
        if (canGoBack || location.pathname !== "/") history.back(); else App.exitApp();
      });
    }
    return cleanupBackListener;
  } catch {
    /* native shell still works without plugins */
    return undefined;
  } finally {
    initInFlight = false;
  }
}
export async function haptic() {
  if (!isNative() || (typeof localStorage !== "undefined" && localStorage.getItem("vb-haptics") === "off")) return;
  try { const { Haptics, ImpactStyle } = await import("@capacitor/haptics");
    await Haptics.impact({ style: ImpactStyle.Light }); } catch { /* ignore */ }
}
/** Share any file via the native sheet (Filesystem cache + Share). False on web. */
export async function shareFileNative(blob: Blob, filename: string, title: string): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import("@capacitor/filesystem"), import("@capacitor/share")]);
    const base64 = await new Promise<string>((res, rej) => { const r = new FileReader();
      r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });
    const written = await Filesystem.writeFile({ path: filename, data: base64, directory: Directory.Cache });
    await Share.share({ title, text: "My vision board ✨ Pin yours too!", files: [written.uri] });
    return true;
  } catch { return false; }
}
export const sharePngNative = shareFileNative;
/** Daily affirmation via Capacitor Local Notifications (native only). */
export async function scheduleDailyReminder(time: string, body: string): Promise<"native" | "web" | "denied"> {
  const [hh, mm] = time.split(":").map(Number);
  if (isNative()) {
    try {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display !== "granted") return "denied";
      await LocalNotifications.cancel({ notifications: REMINDER_IDS.map(id => ({ id })) }).catch(() => {});
      const base = new Date(); base.setHours(hh || 8, mm || 0, 0, 0);
      if (base.getTime() <= Date.now()) base.setDate(base.getDate() + 1);
      const notifications = REMINDER_IDS.map((id, i) => {
        const at = new Date(base); at.setDate(base.getDate() + i);
        const msg = i === 0 && body ? body : AFFIRMATIONS[i % AFFIRMATIONS.length];
        return { id, title: "Vision Board", body: msg, schedule: { at, allowWhileIdle: true } };
      });
      await LocalNotifications.schedule({ notifications });
      return "native";
    } catch { return "denied"; }
  }
  if ("Notification" in window) {
    const perm = await Notification.requestPermission();
    if (perm === "granted") { new Notification("Vision Board 🌅", { body }); return "web"; }
    return "denied";
  }
  return "denied";
}
export async function cancelDailyReminder() {
  if (!isNative()) return;
  try { const { LocalNotifications } = await import("@capacitor/local-notifications");
    await LocalNotifications.cancel({ notifications: REMINDER_IDS.map(id => ({ id })) }); } catch { /* ignore */ }
}
