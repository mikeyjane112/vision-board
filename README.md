# Vision Board 📌🌅

**Pin the life you're becoming.** A warm, mobile-first vision board web app (PWA) + Android app (Capacitor): pin wishes, photos, goals and stickers on a vintage scrapbook board, generate a whole board with **OpenUI**, and share your year as a story card.

**100% local-first, zero configuration** — no account, no backend, no env vars. Boards live in IndexedDB on the device and everything works offline.

## Quick start (web)

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm test           # Vitest unit tests
npm run lint && npm run typecheck
```

## What's inside

- **Boards** — 2-column mobile grid, search, create / rename / duplicate / delete-with-undo, wish counter (x/20) with milestone encouragement, a pre-decorated demo board on first open.
- **Templates** — 2027 Reset, Career Leap, Money Calmly, Strong & Soft, Wander List, Love & Home. First board in ~30 seconds.
- **Editor** — freeform scrapbook canvas (390×700 design space, scaled to any phone) + auto-grid toggle. Drag to move, **pinch to resize, two-finger rotate**, tap to select, double-tap to edit, long-press for options, snap guides, undo/redo, layers, tidy-grid, clear-all with confirmation. Touch-first selected-item toolbar (resize %, rotate, heart, duplicate, delete) — nothing is hover-only. Keyboard: arrows move, `[`/`]` rotate, `+`/`-` resize, Delete removes.
- **Pin types** — polaroid photos (camera/gallery upload compressed client-side to ≤1600px WebP, paste URL, or drag-and-drop), wish notes (heading + wish + 5 note papers: aged parchment, dried rose, pressed sage, faded denim, warm honey) with a "Need an idea?" generator and confetti on paste, quote text (font/size/colour/align), goal cards (category, target date, checkbox steps, progress bar), sticker tray (5 categories + random sticker).
- **Bottom toolbar** — Add, Layers, Style, Background, Share; everything is a bottom sheet in thumb reach.
- **Share** — PNG story-card export (html-to-image), native Web Share / Capacitor share sheet, board JSON backup export/import.
- **Goals dashboard** — every goal card across boards, overall progress, tick steps anywhere.
- **Daily affirmation** — rotating affirmation on Home + reminder setting (see push note below).
- **Design** — cream dotted paper, parchment dot-grid board, dashed stitching, washi tape, slightly rotated cards, italic serif display (Fraunces) + clean sans (Nunito Sans) + handwritten (Caveat) + typewriter labels (Special Elite), dark mode, `prefers-reduced-motion` respected, ≥44px touch targets, safe-area insets, `100dvh`.

## OpenUI — "Generate my board" ✨

UI generation uses [OpenUI](https://github.com/thesysdev/openui) (`@openuidev/react-lang`):

1. `src/lib/openui.tsx` defines a typed component library with Zod schemas — `VisionBoard` (root), `AffirmationCard`, `GoalCard`, `Polaroid` (image prompt), `Sticker`, `QuoteCard`, `ChecklistCard`, `WishNote` — each with a scrapbook-styled React renderer.
2. The LLM system prompt is **generated from that library** (`visionLibrary.prompt(...)`), so the model can only emit components we render.
3. `/generate` streams OpenUI Lang into `<Renderer>` progressively, previews the board, then converts the Lang back into editable board items ("Pin it as my board"). The raw Lang is viewable in-app ("Peek at the OpenUI Lang").
4. Generation is a deterministic **on-device generator** emitting real OpenUI Lang — fully offline, including inside the Android APK. (The library-generated system prompt is kept in code so an optional LLM could be added later without changing the UI.)

## Android (Capacitor) 🤖

Capacitor 9 · appId `io.github.mikeyjane112.visionboard` · minSdk 26, compile/target SDK 37 · plugins: app (back button), share, haptics, status-bar, splash-screen, filesystem, local-notifications (daily affirmation). All native calls are guarded by `Capacitor.isNativePlatform()`; photo picking uses the web file input (camera/gallery) which the Android WebView handles, so no camera permission is requested.

### Generate a testing APK

**Locally (from a fresh clone):**

```bash
# Prereqs: Node 22+, JDK 21, Android SDK (platform 37 + build-tools 37) — Android Studio installs both
export ANDROID_HOME=$HOME/Android/Sdk   # adjust to your SDK path
npm install
npm run assets:generate  # render icon/splash PNGs from resources/*.svg + Android densities
npm run build:android    # static export in out/
npx cap sync android
# First build only: the Gradle wrapper jar isn't committed (see below).
# Android Studio regenerates it automatically when you open android/;
# from the CLI, with Gradle 9.8.2 installed:
cd android && gradle wrapper --gradle-version 9.8.2 && cd ..
npm run android:debug    # assets → static export → cap sync → ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

`npm run cap:open` opens the project in Android Studio. `npm run cap:sync` builds + syncs into `android/`.

**How the build works:** one static export (`output: "export"`, `trailingSlash`, unoptimized images) serves web/PWA and Android identically — there is no server code at all. Editor routes use query params (`/board?id=…`) so they work in a static shell; pretty `/board/<id>` URLs redirect on the web. Security headers ship via `public/_headers` (Netlify) and `vercel.json` (Vercel).

**Icons/splash & text-only repo:** this repo commits **no binary files**. Icon/splash sources are `resources/icon.svg` and `resources/splash.svg`; `npm run assets:generate` (sharp + `@capacitor/assets`) renders `resources/icon.png` (1024²), `resources/splash.png` (2732²) and every Android mipmap/splash density. Those PNGs — and `android/gradle/wrapper/gradle-wrapper.jar` — are git-ignored and regenerated locally before building, so edit the SVGs, never the PNGs.

**Release:** create a keystore (`keytool -genkeypair -v -keystore release.jks -alias visionboard -keyalg RSA -keysize 2048 -validity 10000`), wire it via `android/key.properties` (git-ignored — **never commit keystores or passwords**), then `npm run android:release` produces a signed AAB for Play Console. Debug APKs are for testing only.

## Privacy: local-first, no backend 🔒

**Your dreams stay on your phone.** There is no account, no server, no tracking, and no env vars to configure. Boards, pins and photos live in IndexedDB on the device (small prefs in localStorage), autosave locally, and everything — including OpenUI generation — works fully offline in the PWA and the Android APK.

**Backup & restore** (Settings, reachable from the bottom dock): one-tap export of a versioned JSON backup (`vision-board-backup-YYYY-MM-DD.json`, photos embedded, size warning if huge) via share sheet on native / download on web; import with Zod validation, a preview of board/pin counts, and merge-vs-replace choice. Single boards also export as PNG, 1080×1920 story image, or board JSON from the editor's Share sheet. Settings also shows storage usage and a type-DELETE-to-confirm wipe.

## Deploy (web)

The build is a static export (`out/`) — host it anywhere static:

- **Vercel:** import repo (headers in `vercel.json`).
- **Netlify:** build `npm run build`, publish `out` (headers in `public/_headers`).
- Checks: `npm run lint && npm run typecheck && npm test && npm run build`.

## Architecture

```
src/app/            routes: / boards · /board editor · /templates · /generate OpenUI · /goals · /settings
src/components/     Dock (floating bottom navigation + Create sheet), Editor (gestures/sheets),
                    ItemView, BottomSheet, AppShell (toasts/PWA/native init)
src/lib/            types, data (templates/stickers/papers), canvas-math (tested), openui.tsx,
                    backup.ts (Zod-validated export/import), image.ts (WebP compression),
                    native.ts (Capacitor guards, local notifications)
src/store/          Zustand store persisted to IndexedDB via Dexie (debounced autosave)
android/            Capacitor Android project (committed; build outputs git-ignored)
resources/          icon/splash sources · tests/ Vitest · e2e/ Playwright (iPhone 14)
```

Navigation is a floating bottom dock everywhere — Boards | Goals | **[+] Create** | Templates | Settings — with a raised centre button opening a Create sheet (blank / template / OpenUI generate / import backup). The editor swaps in its own floating dock: Add, Layers, Style, Background, Share.

State: Zustand + Dexie. No server state exists, so no query library. Gestures are custom Pointer Events (multi-pointer pinch/rotate) so the math is unit-testable in `canvas-math.ts`; Framer Motion drives sheet/dock spring animations.

## Known limits (honest list)

- Daily affirmation: a real local notification in the Android app (Capacitor Local Notifications, scheduled on-device); on web it shows on Home — browsers can't schedule offline notifications without a push server, and we don't fake one.
- PNG export of cross-origin URL photos can be blocked by CORS (the app tells you); uploads/scene polaroids always export.
- OpenUI generation is template-based on-device (still real OpenUI Lang, rendered by the real Renderer).

## Roadmap

Collaboration (shared boards) · AI image suggestions from polaroid prompts · more template packs + yearly review ("Your year in pins") · iOS via Capacitor · **adding a backend later** (optional): sync/auth could layer on top of the local store (e.g. Supabase with the same client-generated ids) without changing the editor — deliberately not built now.
