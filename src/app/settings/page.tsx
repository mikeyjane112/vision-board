"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Upload, Trash2, Bell, Moon, Sun, MonitorSmartphone, Vibrate } from "lucide-react";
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
      setUsage(`phone mein lagbhag ${((e.usage ?? approx) / 1048576).toFixed(2)} MB jagah le raha hai`)).catch(() =>
      setUsage(`lagbhag ${(approx / 1048576).toFixed(2)} MB ka data hai`));
    else setUsage(`lagbhag ${(approx / 1048576).toFixed(2)} MB ka data hai`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.boards.length, store.items.length]);
  const applyTheme = (t: Theme) => { setTheme(t); localStorage.setItem("vb-theme", t);
    const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark); };
  const exportAll = async () => {
    const json = store.exportAll(); const mb = new Blob([json]).size / 1048576;
    if (mb > 20 && !confirm(`Copy ${mb.toFixed(1)} MB ki hai, photos ke saath. Phir bhi bhejun?`)) return;
    const how = await downloadOrShare(backupFilename(), json);
    toast(how === "shared" ? "Copy bhej di — kahin safe rakh lena" : `Copy download ho gayi: ${backupFilename()}`);
  };
  const pickImport = async (f: File) => {
    try { setPending(parseBackup(await f.text())); }
    catch (e) { setPending(null); toast(String((e as Error).message)); }
  };
  const doImport = (mode: "merge" | "replace") => { if (!pending) return;
    if (mode === "replace" && !confirm("Abhi wale saare boards hata ke ye copy rakh dun? Pakka na ho toh pehle apni copy nikaal lo.")) return;
    store.importBackup(pending.boards, pending.items, mode); setPending(null);
    toast(`Aa gaye wapas — ${pending.boards.length} board, ${pending.items.length} pins`); };
  const toggleReminder = async (on: boolean) => {
    setReminderOn(on); localStorage.setItem("vb-reminder-on", on ? "1" : "0");
    localStorage.setItem("vb-reminder", reminder);
    if (!on) { await cancelDailyReminder(); toast("Subah wala note band kar diya"); return; }
    const r = await scheduleDailyReminder(reminder, AFFIRMATIONS[new Date().getDate() % AFFIRMATIONS.length]);
    toast(r === "native" ? `Roz ${reminder} baje ek chhota sa note milega` : r === "web"
      ? "Note on hai — Android app mein roz notification aayega, yahan Home par dikhega"
      : "Notification band hai phone mein, par note Home par phir bhi dikhega");
  };
  const wipe = async () => { if (confirmText !== "DELETE") { toast("Pakka karne ke liye DELETE likho"); return; }
    await store.wipeAll(); setConfirmText(""); toast("Sab saaf kar diya is phone se"); location.href = "/"; };
  return (<main className="mx-auto w-full max-w-xl px-4 pb-36 safe-t">
    <header className="py-5">
      <p className="font-type text-[11px] uppercase tracking-[.22em] text-[#8a5a32]">tumhara phone, tumhare sapne</p>
      <h1 className="font-display text-[38px] font-black leading-tight">Settings</h1>
      <p className="font-hand text-[21px] text-[var(--muted)]">yeh wala page diary ke aakhri panne jaisa hai</p>
    </header>

    <section className="index-card relative space-y-3 rounded-[14px] py-5 pl-12 pr-5" aria-label="Backup and restore">
      <span className="tape-corner -top-2.5 left-10 -rotate-3" aria-hidden />
      <p className="stamp text-[#8a4b2f]">copy sambhal ke</p>
      <h2 className="font-display text-[22px] font-bold leading-tight">Apne boards ki copy rakho</h2>
      <p className="text-[15px] leading-relaxed text-[var(--muted)]">
        {store.boards.length} board, {store.items.length} pins — {usage}. Ek file mein sab aa jayega, photos ke saath.
        Phone badlo toh yehi file wapas la degi sab kuch.
      </p>
      <button className={`${btnPrimary} w-full text-lg`} onClick={exportAll}><Download className="mr-1 inline" size={18}/> Meri copy nikaalo</button>
      <button className={`${btnSoft} w-full`} onClick={() => fileRef.current?.click()}><Upload className="mr-1 inline" size={17}/> Purani copy wapas lao</button>
      <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Choose backup file"
        onChange={e => { const f = e.target.files?.[0]; if (f) pickImport(f); e.target.value = ""; }} />
      {pending && (<div className="rounded-[12px] border-2 border-dashed border-[#a94e2c] bg-[var(--bg)] p-4" role="group" aria-label="Import preview">
        <p className="font-extrabold">Is file mein {pending.boards.length} board aur {pending.items.length} pins mile ({pending.sizeMb.toFixed(2)} MB).</p>
        <p className="mt-1 text-sm text-[var(--muted)]">“Saath rakho” matlab abhi wale boards bhi rahenge. “Badal do” matlab sirf ye copy rahegi.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className={`${btnPrimary} flex-1`} onClick={() => doImport("merge")}>Saath rakho</button>
          <button className="min-h-12 flex-1 rounded-[12px] border-[1.5px] border-red-200 bg-red-50 font-bold text-red-700" onClick={() => doImport("replace")}>Badal do</button>
          <button className={btnSoft} onClick={() => setPending(null)}>Rehne do</button>
        </div></div>)}
    </section>

    <section className="index-card relative mt-5 space-y-5 rounded-[14px] py-5 pl-12 pr-5" aria-label="Preferences">
      <span className="tape-corner -top-2.5 right-10 rotate-3" aria-hidden />
      <h2 className="font-display text-[22px] font-bold leading-tight">Jaise tumhe pasand hai</h2>
      <div><p className="mb-2 text-sm font-extrabold">Roshni kaisi rakhein?</p>
        <div className="flex gap-2" role="group" aria-label="Theme">
          {([["light", Sun, "Din"], ["dark", Moon, "Raat"], ["system", MonitorSmartphone, "Phone jaisa"]] as const).map(([t, Icon, label]) => (
            <button key={t} aria-pressed={theme === t} onClick={() => applyTheme(t)}
              className={`flex min-h-11 flex-1 items-center justify-center gap-1 rounded-[10px] px-1 font-bold ${theme === t ? "border-2 border-[#7c3a20] bg-[#a94e2c] text-[#fff6e8]" : "border-[1.5px] border-[var(--line)] bg-[var(--bg)]"}`}>
              <Icon size={17}/> {label}</button>))}
        </div></div>
      <div className="border-t border-dashed border-[var(--line)] pt-4">
        <p className="font-extrabold"><Bell className="mr-1 inline" size={17}/> Subah wala chhota note</p>
        <p className="mt-0.5 text-sm leading-relaxed text-[var(--muted)]">{isNative() ? "Roz subah ek line, phone se hi aayegi. Koi server nahi jaagta iske liye." : "Yahan Home par dikhta hai. Android app mein roz notification ban ke aayega."}</p>
        <div className="mt-3 flex items-center gap-3">
          <input aria-label="Reminder time" type="time" className="min-h-11 flex-1 rounded-[10px] border-[1.5px] border-[var(--line)] bg-[var(--paper)] px-3" value={reminder}
            onChange={e => { setReminder(e.target.value); localStorage.setItem("vb-reminder", e.target.value); }} />
          <button role="switch" aria-checked={reminderOn} aria-label="Daily affirmation reminder" onClick={() => toggleReminder(!reminderOn)}
            className={`h-11 w-[68px] shrink-0 rounded-full p-1 transition ${reminderOn ? "bg-[#71855c]" : "bg-[var(--line)]"}`}>
            <span className={`block h-9 w-9 rounded-full bg-white shadow transition-transform ${reminderOn ? "translate-x-6" : ""}`} /></button>
        </div>
      </div>
      <div className="flex items-center gap-3 border-t border-dashed border-[var(--line)] pt-4">
        <div className="flex-1"><p className="font-extrabold"><Vibrate className="mr-1 inline" size={17}/> Chhota sa buzz</p>
          <p className="mt-0.5 text-sm text-[var(--muted)]">Pin lagao toh phone halka sa kaanpe (Android app mein).</p></div>
        <button role="switch" aria-checked={haptics} aria-label="Haptics" onClick={() => { const v = !haptics; setHaptics(v); localStorage.setItem("vb-haptics", v ? "on" : "off"); }}
          className={`h-11 w-[68px] shrink-0 rounded-full p-1 transition ${haptics ? "bg-[#71855c]" : "bg-[var(--line)]"}`}>
          <span className={`block h-9 w-9 rounded-full bg-white shadow transition-transform ${haptics ? "translate-x-6" : ""}`} /></button>
      </div>
      <p className="text-sm text-[var(--muted)]">Phone mein “kam movement” on hai toh app khud hi shaant ho jayegi.</p>
    </section>

    <section className="paper-card relative mt-5 space-y-3 rounded-[14px] p-5" aria-label="Privacy and danger zone">
      <p className="stamp text-[#55663f]">sirf tumhara</p>
      <h2 className="font-display text-[22px] font-bold leading-tight">Ye sab phone se bahar nahi jata</h2>
      <p className="text-[15px] leading-relaxed text-[var(--muted)]">
        Koi account nahi, koi server nahi, koi tracking nahi. Boards isi phone mein rehte hain aur bina net ke chalte hain.
        Kuch bahar jayega toh sirf tab, jab <em>tum</em> khud copy nikaalo ya photo share karo.
      </p>
      <p className="font-hand text-[20px] text-[var(--muted)]">Vision Board v0.1.0 — haathon se banaya hua</p>
      <div className="border-t border-dashed border-[var(--line)] pt-4">
        <label className="block text-sm font-extrabold text-red-700">Sab kuch mitaana hai? Pakka karne ke liye DELETE likho
          <input className={`${inputCls} mt-1`} value={confirmText} onChange={e => setConfirmText(e.target.value)} placeholder="DELETE" autoComplete="off" /></label>
        <button className="mt-3 min-h-12 w-full rounded-[12px] border-2 border-red-800 bg-red-600 font-extrabold text-white shadow-[2px_3px_0_rgba(58,42,28,.3)] disabled:opacity-40" disabled={confirmText !== "DELETE"} onClick={wipe}>
          <Trash2 className="mr-1 inline" size={17}/> Is phone se sab mita do</button>
      </div>
    </section>
  </main>);
}
