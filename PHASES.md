# Build phases & assumptions

- **Phase 1 — Scaffold/design/local DB:** Next.js 16 App Router + TS strict + Tailwind v4 tokens, Fraunces/Nunito/Caveat/Special Elite, scrapbook design system, local-first IndexedDB (Dexie) store with seeded demo board. (User correction: no backend at all — Supabase/auth/API routes removed; backup/restore JSON replaces cloud sync.)
- **Phase 2 — Boards:** list grid/search/CRUD+undo, 6 templates, wish counter/milestones, goals dashboard, settings (export/import backup, storage usage, theme, reminder, haptics, delete-all), floating bottom dock navigation + Templates screen.
- **Phase 3 — Editor/gestures:** pointer-event drag/pinch/rotate, snap guides, undo/redo, bottom toolbar + sheets (Add/Layers/Style/Background/Share), wish composer + idea generator + confetti, sticker tray, goal cards, photo upload (≤1600px WebP)/URL/drop, freeform + auto-grid, tidy/clear-all.
- **Phase 4 — Share/export/PWA/OpenUI:** PNG/story export + Web Share, board JSON + full backup export/import, manifest + service worker offline shell, OpenUI component library + generated system prompt + streaming Renderer + on-device generator. Capacitor Android added (static export, plugins, icons/splash, local debug-APK build).
- **Phase 5 — Tests/perf/a11y:** Vitest (canvas math, store, OpenUI round-trip), Playwright iPhone-14 spec, lint/typecheck/build, keyboard alternatives, ARIA labels, reduced-motion, ≥44px targets.

## Assumptions

- Local-first is the product: no backend, no account, no env vars. Backup JSON is the sync story.
- Editor design space is fixed 390×700 and scaled, so boards look identical on every phone and export cleanly.
- TanStack Query / dnd-kit / vaul / next-pwa omitted deliberately (no server state yet; custom gestures + sheets + hand-rolled SW are smaller and testable). Zustand pinned to v4 for `@openuidev/react-ui` peer compatibility.
- Scene polaroids use gradient+emoji art instead of stock photos: offline-safe, CORS-safe for export, no licensing issues. Users pin real photos on top.
- Board ids are client-generated strings so backup merge-import can remap safely.
