# Upgrade Roadmap

This is a sequencing guide for evolving the dashboard foundation (see `docs/PRD.md`) into a richer, more alive, more gamified product. Each phase is additive and independent — none require re-architecting the widget system in `src/components/dashboard/`.

---

## Phase 1 — Motion & Micro-interaction Pass

Goal: make the existing UI feel alive without changing any layout or adding features.

- **Staggered dashboard entrance.** Wrap the grid in `Dashboard.tsx` with a Framer Motion `staggerChildren` container so widgets fade/slide in sequentially on load instead of appearing instantly.
- **Habit completion feedback.** On toggle, animate a small particle/confetti burst or checkmark "pop" (`motion.div` with `scale` + `opacity` keyframes) instead of the current instant swap — reinforces the dopamine hit of checking something off.
- **Hover depth.** Add subtle `whileHover={{ y: -4 }}` lift + shadow intensification on all `Card` instances (currently only a CSS shadow transition) for a tactile feel.
- **Hydration glass fill animation.** Animate the water level filling up (not just color swap) using an SVG clip-path or Framer `animate` on a fill rect.
- **Sleep bar entrance.** Animate the weekly sleep bars growing from 0 height on mount (same technique as the Forest XP bar).
- **Page transition.** Once routing exists (Phase 3), add a shared-layout fade/slide between pages.

**Tech:** all achievable with Framer Motion primitives already in the project; no new dependencies.

---

## Phase 2 — Gamification Layer

Goal: turn the existing "Forest" concept into a real system that ties the other widgets together, since right now XP/Level is static sample data.

- **Unified XP engine.** Define a single `useXp()` hook/context that every widget can call (`addXp(amount, source)`) — habit completions, meditation sessions, breathing sessions, reading progress all feed one XP pool instead of being visually separate.
- **Level-up moment.** When XP crosses a threshold, trigger a full-screen (or hero-area) celebratory animation — tree visibly grows a stage (`TreeIllustration` already scales with `level`, so this is mostly wiring + a modal/toast), plus a sound-optional confetti burst.
- **Streaks.** Add a streak counter per habit (consecutive days completed) surfaced as a small flame/badge icon next to the habit chip — classic habit-app gamification hook.
- **Badges / achievements.** A lightweight achievements shelf ("7-day meditation streak", "Finished 5 books", "30 consecutive hydration goals met") — could reuse the Bookshelf's illustrated-shelf visual language for consistency.
- **Daily quest framing.** Reframe the habit tracker as "today's quests" with a small reward (XP) shown per habit, and a completion-all bonus animation.
- **Forest grows literally.** Extend `TreeIllustration` into a small forest (`ForestWidget` → multiple trees, one per week or per goal category) so progress becomes a visual collection, not just a number.

**Tech:** needs a shared state layer (Zustand or React Context) once XP is cross-widget — see Phase 4 state management note.

---

## Phase 3 — Real Navigation & Persistence

Goal: make the sidebar functional and stop losing state on refresh.

- **Routing.** Introduce `react-router` (or TanStack Router) and give each sidebar item (Calendar, Goals, Journal, Library, Finance, Vision Board, Collections, History, Settings) a real route, even if the first version of each page is simple.
- **Local persistence.** Before any backend, persist local state (habits, water count, mood, XP) to `localStorage` via a small `usePersistedState` hook so a page refresh doesn't reset the day's progress.
- **Settings page.** Minimal theme/name customization (e.g. change "Maya" greeting, pick accent palette variant) — low effort, high personalization value given the product's personal/journal framing.

---

## Phase 4 — State & Data Architecture

Goal: prepare for cross-widget features (gamification, streaks) and eventual backend sync without a rewrite.

- **Introduce a lightweight global store** (Zustand recommended over Redux for this project's size) for: habits, XP/level, mood history, hydration log. Keep per-widget visual state (e.g. breathing timer countdown) local — only lift state that other widgets or pages need to read.
- **Data layer abstraction.** Define a `src/lib/storage.ts` interface (`get/set/subscribe`) backed by `localStorage` now, swappable for an API client later without touching components.
- **Sample data → seed data.** Keep `src/data/sampleData.ts` as the "seed" used to initialize the store on first run, rather than static render data.

---

## Phase 5 — Backend & Accounts (future, out of current scope per PRD)

Only pursue once the frontend experience above is solid:

- Lightweight backend (e.g. Supabase or a small Node/Postgres API) for real persistence across devices.
- Auth (email/passwordless) — single-user per account, no team/collab features needed.
- Daily/weekly summary emails or push notifications ("Your forest grew today 🌱") — opt-in, not default, to preserve the calm-not-naggy principle from the PRD.

---

## Phase 6 — Content & Polish Expansion

Lower-priority, high visual-payoff items:

- **Seasonal hero variants.** `LandscapeScene` could swap palette/elements by time of day (sunrise/midday/dusk) or season — reuses the existing SVG-gradient technique, just parameterize colors.
- **Vision board uploads.** Replace color-block placeholders with real user images (drag-drop), keeping the same grid.
- **Bookshelf interactions.** Click a book to expand progress/notes; add new books via a modal.
- **Journal module.** A genuinely new page (not in v1 scope) — simple rich-text daily entries, link to mood history.
- **Sound design (optional, off by default).** Soft ambient chime on habit completion / breathing session end, togglable in Settings.

---

## Suggested Build Order

1. Phase 1 (motion pass) — fast, no architecture change, immediate "premium feel" payoff.
2. Phase 4 (state architecture) — do this *before* Phase 2, since gamification needs shared state.
3. Phase 2 (gamification layer) — the most differentiating feature versus generic planners.
4. Phase 3 (routing + persistence) — makes the app feel like a real product instead of a single-page demo.
5. Phase 6 (polish) — ongoing, pick items opportunistically.
6. Phase 5 (backend/accounts) — only once the above is stable and validated.

## Guardrails (carried over from PRD design principles)

- Every new animation should reinforce calm/reward, not urgency (no aggressive red alerts, no countdown pressure outside the Breathing widget's intentional timer).
- Gamification should feel like a garden growing, not a leaderboard — no social comparison features planned, by design.
- Keep widgets independent: cross-widget features (XP engine, streaks) should read/write a shared store, but a widget should still render sensibly in isolation with just seed data.
