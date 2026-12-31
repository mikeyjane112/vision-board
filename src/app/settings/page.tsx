"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Upload, Trash2, Bell, Moon, Sun, MonitorSmartphone, Vibrate, ShieldCheck, Database } from "lucide-react";
import { useBoardStore } from "@/store/useBoardStore";
import { btnPrimary, btnSoft, inputCls } from "@/components/BottomSheet";
import { useToast } from "@/components/AppShell";
import { AFFIRMATIONS } from "@/lib/data";
import { parseBackup, backupFilename, downloadOrShare, type ParsedBackup } from "@/lib/backup";
import { scheduleDailyReminder, cancelDailyReminder, isNative } from "@/lib/native";

type Theme = "light" | "dark" | "system";
export default function SettingsPage() {
  const toast = useToast(); const store = useBoardStore();
  const [theme, setTheme] = useState<Theme>("system");
  const [reminderOn, setReminderOn] = useState(false); const [reminder, setReminder] = useState("08:00");
  const [haptics, setHaptics] = useState(true);
  const [usage, setUsage] = useState<string>("…");
  const [pending, setPending] = useState<ParsedBackup | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read prefs once on mount
    setTheme((localStorage.getItem("vb-theme") as Theme) || "system");
    setReminder(localStorage.getItem("vb-reminder") ?? "08:00");
    setReminderOn(localStorage.getItem("vb-reminder-on") === "1");
    setHaptics(localStorage.getItem("vb-haptics") !== "off");
    const approx = new Blob([store.exportAll()]).size;
    if (navigator.storage?.estimate) navigator.storage.estimate().then(e =>
      setUsage(`${((e.usage ?? approx) / 1048576).toFixed(2)} MB used on this device`)).catch(() =>
      setUsage(`≈${(approx / 1048576).toFixed(2)} MB of board data`));
    else setUsage(`≈${(approx / 1048576).toFixed(2)} MB of board data`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.boards.length, store.items.length]);
  const applyTheme = (t: Theme) => { setTheme(t); localStorage.setItem("vb-theme", t);
    const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark); };
  const exportAll = async () => {
    const json = store.exportAll(); const mb = new Blob([json]).size / 1048576;
    if (mb > 20 && !confirm(`Your backup is ${mb.toFixed(1)} MB (photos embedded). Export anyway?`)) return;
    const how = await downloadOrShare(backupFilename(), json);
    toast(how === "shared" ? "Backup shared 📦 keep it somewhere safe" : `Backup downloaded 📦 ${backupFilename()}`);
  };
  const pickImport = async (f: File) => {
    try { setPending(parseBackup(await f.text())); }
    catch (e) { setPending(null); toast(String((e as Error).message)); }
  };
  const doImport = (mode: "merge" | "replace") => { if (!pending) return;
    if (mode === "replace" && !confirm("Replace ALL current boards with this backup? Export first if unsure.")) return;
    store.importBackup(pending.boards, pending.items, mode); setPending(null);
    toast(`Restored ${pending.boards.length} board(s), ${pending.items.length} pins 🎉`); };
  const toggleReminder = async (on: boolean) => {
    setReminderOn(on); localStorage.setItem("vb-reminder-on", on ? "1" : "0");
    localStorage.setItem("vb-reminder", reminder);
    if (!on) { await cancelDailyReminder(); toast("Daily affirmation off"); return; }
    const r = await scheduleDailyReminder(reminder, AFFIRMATIONS[new Date().getDate() % AFFIRMATIONS.length]);
    toast(r === "native" ? `Daily affirmation at ${reminder} 🔔` : r === "web"
      ? "Affirmation on 🌅 (in the Android app it arrives as a daily notification; on web it shows on Home)"
      : "Notifications are blocked — your affirmation still shows on Home 🌅");
  };
  const wipe = async () => { if (confirmText !== "DELETE") { toast("Type DELETE to confirm"); return; }
    await store.wipeAll(); setConfirmText(""); toast("All data deleted from this device"); location.href = "/"; };
  return (<main className="mx-auto w-full max-w-xl px-4 pb-36 safe-t">
    <header className="py-5"><p className="font-type text-[11px] uppercase tracking-[.25em] text-[#8a5a32]">your phone, your dreams</p>
      <h1 className="font-display text-4xl font-black italic">Settings</h1></header>

    <section className="space-y-3 rounded-[28px] border border-[var(--line)] bg-[var(--surface)] p-5 card-shadow" aria-label="Backup and restore">
      <h2 className="font-display flex items-center gap-2 text-xl font-bold italic"><Database size={20}/> Backup & restore</h2>
      <p className="text-sm text-[var(--muted)]">{store.boards.length} board(s) · {store.items.length} pins · {usage}. Photos are embedded in the backup file.</p>
      <button className={`${btnPrimary} w-full text-lg`} onClick={exportAll}><Download className="mr-1 inline" size={18}/> Export all my data</button>
      <button className={`${btnSoft} w-full`} onClick={() => fileRef.current?.click()}><Upload className="mr-1 inline" size={17}/> Import / restore from backup</button>
      <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Choose backup file"
        onChange={e => { const f = e.target.files?.[0]; if (f) pickImport(f); e.target.value = ""; }} />
      {pending && (<div className="rounded-3xl border-2 border-dashed border-[#b5522f] bg-[var(--bg)] p-4" role="group" aria-label="Import preview">
        <p className="font-extrabold">Found {pending.boards.length} board(s) and {pending.items.length} pins ({pending.sizeMb.toFixed(2)} MB).</p>
        <p className="text-sm text-[var(--muted)]">Merge keeps your current boards too. Replace wipes them first.</p>
        <div className="mt-3 flex gap-2">
          <button className={`${btnPrimary} flex-1`} onClick={() => doImport("merge")}>Merge</button>
          <button className="min-h-12 flex-1 rounded-full bg-red-50 font-bold text-red-700" onClick={() => doImport("replace")}>Replace all</button>
          <button className={btnSoft} onClick={() => setPending(null)}>Cancel</button>
        </div></div>)}
    </section>

    <section className="mt-4 space-y-4 rounded-[28px] border border-[var(--line)] bg-[var(--surface)] p-5 card-shadow" aria-label="Preferences">
      <h2 className="font-display text-xl font-bold italic">Preferences</h2>
      <div><p className="mb-2 text-sm font-extrabold">Theme</p>
        <div className="flex gap-2" role="group" aria-label="Theme">
          {([["light", Sun, "Light"], ["dark", Moon, "Dark"], ["system", MonitorSmartphone, "System"]] as const).map(([t, Icon, label]) => (
            <button key={t} aria-pressed={theme === t} onClick={() => applyTheme(t)}
              className={`flex min-h-11 flex-1 items-center justify-center gap-1 rounded-full font-bold ${theme === t ? "bg-[#b5522f] text-white" : "bg-[var(--bg)] border border-[var(--line)]"}`}>
              <Icon size={17}/> {label}</button>))}
        </div></div>
      <div className="flex items-center gap-3">
        <div className="flex-1"><p className="font-extrabold"><Bell className="mr-1 inline" size={17}/> Daily affirmation</p>
          <p className="text-sm text-[var(--muted)]">{isNative() ? "A gentle local notification, scheduled on-device." : "Shows on Home; daily notifications work in the Android app."}</p></div>
        <input aria-label="Reminder time" type="time" className="min-h-11 rounded-2xl border border-[var(--line)] bg-[var(--bg)] px-3" value={reminder}
          onChange={e => { setReminder(e.target.value); localStorage.setItem("vb-reminder", e.target.value); }} />
        <button role="switch" aria-checked={reminderOn} aria-label="Daily affirmation reminder" onClick={() => toggleReminder(!reminderOn)}
          className={`h-11 w-[68px] shrink-0 rounded-full p-1 transition ${reminderOn ? "bg-[#7d8f69]" : "bg-[var(--line)]"}`}>
          <span className={`block h-9 w-9 rounded-full bg-white shadow transition-transform ${reminderOn ? "translate-x-6" : ""}`} /></button>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1"><p className="font-extrabold"><Vibrate className="mr-1 inline" size={17}/> Haptics</p>
          <p className="text-sm text-[var(--muted)]">A tiny buzz when you pin something (Android app).</p></div>
        <button role="switch" aria-checked={haptics} aria-label="Haptics" onClick={() => { const v = !haptics; setHaptics(v); localStorage.setItem("vb-haptics", v ? "on" : "off"); }}
          className={`h-11 w-[68px] shrink-0 rounded-full p-1 transition ${haptics ? "bg-[#7d8f69]" : "bg-[var(--line)]"}`}>
          <span className={`block h-9 w-9 rounded-full bg-white shadow transition-transform ${haptics ? "translate-x-6" : ""}`} /></button>
      </div>
      <p className="text-sm text-[var(--muted)]">Reduced motion follows your system setting automatically.</p>
    </section>

    <section className="mt-4 space-y-3 rounded-[28px] border border-[var(--line)] bg-[var(--surface)] p-5 card-shadow" aria-label="Privacy and danger zone">
      <h2 className="font-display flex items-center gap-2 text-xl font-bold italic"><ShieldCheck size={20}/> Privacy</h2>
      <p className="text-sm text-[var(--muted)]"><strong className="text-[var(--ink)]">Your dreams stay on your phone.</strong> No account, no backend, no tracking.
        Boards live in this device&apos;s local storage and work fully offline. The only way data leaves is when <em>you</em> export or share it.</p>
      <p className="text-sm font-bold">Vision Board v0.1.0 · local-first edition</p>
      <label className="block text-sm font-extrabold text-red-700">Delete all my data — type DELETE to confirm
        <input className={`${inputCls} mt-1`} value={confirmText} onChange={e => setConfirmText(e.target.value)} placeholder="DELETE" autoComplete="off" /></label>
      <button className="min-h-12 w-full rounded-full bg-red-600 font-extrabold text-white disabled:opacity-40" disabled={confirmText !== "DELETE"} onClick={wipe}>
        <Trash2 className="mr-1 inline" size={17}/> Delete everything on this device</button>
    </section>
  </main>);
}
