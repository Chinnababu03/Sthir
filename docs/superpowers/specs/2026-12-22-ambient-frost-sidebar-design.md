# Sanctuary Ambient Frost & Unified Sidebar Design

**Date:** 2026-12-22
**Status:** Updated with Builder Check & Decisions (1B, 2A) — Ready for User Approval

## Intent & Why

Sanctuary already combines an Indian-locale (`en-IN`, `₹ INR`, `DD/MM/YYYY`, Monday-first) clean-start personal planner, Clerk + Google Sign-In, isolated Supabase `sanctuary` schema sync, 7 full-surface themes (`Pearl` default), 4-zone premium typography, and the screenshot-inspired v3 views (`Today`, `Calendar`, `Groceries`, `Skin & Hair`, `Notebook`, `Money`, `Rules`).

The user wants two specific upgrades together:
1. **Rich, calm ambient motion and frost depth** using the newly installed `gsap` (`^3.15.1`), `vanta` (`^0.5.24` with pinned `three@0.134.0`), and `lenis` (`^1.3.32`) — combining the quiet, theme-tinted **Calm Studio Frost** feel with user-selectable **Vanta backdrop effects**, subtle Hero Cairn parallax, and scroll-linked transitions.
2. **A persistent frosted Sidebar exposing ALL navigation options — both the new v3 views AND all original classic views** (`Dashboard`, `Goals`, `Journal`, `Library`, `Finance`, `Vision Board`, `Collections`, `Activity History`, `Settings`) plus the `+ Create` quick-entry modal.

## Goals, Non-Goals & Anti-Goals

### Goals
- Visible, calm, theme-tinted WebGL frosted backdrop (`Vanta.js`) refracting softly behind translucent glass cards and chrome, with automatic CSS `.frost-backdrop` fallback.
- User-selectable Vanta backdrop effect in Settings (`Fog` default, `Clouds`, `Waves`, `Off`).
- Smooth inertial page scrolling (`Lenis`) synced cleanly to GSAP's ticker and `ScrollTrigger`, pausing cleanly for modals/drawers and honoring `data-lenis-prevent` on nested scroll containers.
- Single unified motion engine: **GSAP** (`gsap@^3.15.1`) owns ALL animations across the entire app (Decision **1B** — full migration off Framer Motion across all 29 files, including `Modal`, `ToastViewport`, `ProgressRing`, `CairnIllustration`, `TreeIllustration`, `AuthScreen`, classic dashboard widgets, and every route view), eliminating mixed-library jitter and duplicate runtime weight.
- Fixed **`pearl` + `fog`** `VantaBackdrop` on `AuthScreen` via explicit props (Decision **2A**), matching its light Clerk card without introducing a non-user-scoped `localStorage` key.
- Persistent frosted **Sidebar** on desktop (collapsible `w-64` ↔ `w-[76px]`) + slide-over mobile drawer exposing **every new v3 route and every original classic route** pointing to its own live component — zero views hidden or aliased away.
- Full accessibility and performance hygiene: `prefers-reduced-motion`, `prefers-reduced-transparency`, pause/destroy Vanta with `renderer.forceContextLoss()`/`dispose()` when tab is hidden or WebGL fails, GPU-composited transforms/opacity only, WCAG AA contrast across all 7 themes.

### Non-Goals
- Changing Supabase SQL migrations, Clerk auth config, Cloudflare Workers config, or Indian locale rules.
- Removing or deleting any existing classic view (`Dashboard`, `FinanceView`, `GoalsView`, `JournalView`, `LibraryView`, `VisionBoardView`, `CollectionsView`, `HistoryView`).
- Reintroducing demo data (`createEmptyState()` remains completely empty).
- Adding a non-user-scoped `localStorage` key for `AuthScreen` theme persistence (Decision **2A**).

### Anti-Goals (Failure Conditions)
- **Motion conflict/jitter:** Framer Motion and GSAP animating the same DOM element simultaneously.
- **Unreadable glass:** Vivid/high-contrast Vanta animations muddying card typography or dropping contrast below WCAG AA.
- **Broken nested scrolling:** Lenis hijacking scroll inside the sidebar nav, modals, horizontal pill strips, or calendar grids.
- **Bundle bloat on first paint:** Importing all Vanta effects and Three.js synchronously into the entry chunk instead of lazy-loading only the active effect.
- **Dead/redundant nav links:** Sidebar links that silently redirect to a different screen instead of opening their own live view.

## Constraints

- **Installed packages:** `gsap@^3.15.1`, `vanta@^0.5.24`, `three@0.134.0` (pinned for Vanta shader compatibility), `lenis@^1.3.32`. Do not install extra dependencies unless strictly required; declare minimal ambient types in `src/types/vanta.d.ts`.
- **TypeScript & Linting:** `verbatimModuleSyntax: true`, `erasableSyntaxOnly: true`, `noUnusedLocals: true`, `noUnusedParameters: true`. Oxlint enforces React Compiler rules (`set-state-in-effect`, `purity`, `only-export-components`).
- **CSP & Security:** Zero `eval`, `new Function`, or external CDN scripts. All Three.js/Vanta code bundles locally via Vite. Keep `sanitizeImageUrl`, `MAX_IMPORT_BYTES`, prototype-pollution defenses, and explicit allowlisting in `src/lib/validation.ts`.
- **Persistence:** Keep storage key `sanctuary:state:v2:<userId>` (`SCHEMA_VERSION = 3`). New `UserSettings` fields (`vantaEffect`, `smoothScroll`, `sidebarCollapsed`) must have explicit allowlist validation and safe defaults; no SQL migration required because snapshots store `state` as JSONB.
- **Locale & Data:** `en-IN`, `₹ INR`, `DD/MM/YYYY`, Monday-first week, zero demo data.
- **Deployment:** Do NOT deploy until the user reviews and approves completion.

## Approaches Considered

1. **Approach 1 — Calm Studio Frost:** Single subtle theme-tinted Vanta `FOG` backdrop, Lenis smooth scroll, GSAP route entrance + Cairn settle + counters, CSS fallback. *(Quiet, fast, low customization.)*
2. **Approach 2 — Full Ambient Sanctuary:** User-selectable Vanta mode (`Fog`, `Clouds`, `Waves`, `Off`), hero Cairn parallax, scroll-linked section transitions across `Today`, `Money`, and `Skin & Hair`. *(Expressive & customizable, slightly heavier GPU/bundle.)*
3. **Approach 3 — Targeted Motion Only:** Vanta only on `AuthScreen` and `Today` hero, minimal micro-tweens. *(Lightest footprint, loses unified frost depth on inner tabs.)*

**Selected Approach:** **1 + 2 combined** (user choice), keeping **Approach 1's calm defaults** (`fog`, subtle slow motion, automatic WebGL/reduced-motion/hidden-tab fallback, strict motion ownership) while adding **Approach 2's Settings controls** (`Fog | Clouds | Waves | Off`), subtle desktop-only Cairn parallax, and scroll-linked reveals on `Today`, `Money`, and `Skin & Hair`.

## Design Details

### 1. Ambient Vanta Backdrop (`src/components/layout/VantaBackdrop.tsx`)
- Renders a `fixed inset-0 -z-10 pointer-events-none overflow-hidden` container replacing/layering cleanly over `.frost-backdrop`.
- **Always** renders `.frost-backdrop` CSS radial mesh orbs beneath the WebGL canvas so:
  - First paint is instant and never flashes blank.
  - WebGL-less devices, `vantaEffect === 'off'`, `surfaceStyle === 'paper'`, `prefers-reduced-motion: reduce`, and `prefers-reduced-transparency: reduce` cleanly show the calm CSS backdrop with zero WebGL overhead.
- **Per-effect lazy dynamic import:** Maps `'fog' | 'clouds' | 'waves'` to separate dynamic `import()` factories (`vanta/dist/vanta.fog.min`, `vanta/dist/vanta.clouds.min`, `vanta/dist/vanta.waves.min`) plus dynamic `import('three')`.
- **Theme-tinted palettes (`src/lib/vantaThemes.ts`):** Explicit muted color palettes for all 7 themes (`pearl`, `meadow`, `monsoon`, `sandalwood`, `lotus`, `twilight`, `forest`) so fog/clouds/waves harmonize softly with glass cards and never reduce text readability.
- **Prop contract (Decision 2A):** Accepts explicit props `{ theme: ThemeId; effect: VantaEffectId; surfaceStyle?: SurfaceStyle }` so it does **not** depend on `SanctuaryContext`. `AppShell` passes the signed-in user's live settings; `AuthScreen` passes fixed `theme="pearl" effect="fog" surfaceStyle="frost"`.
- **Lifecycle & performance:**
  - `speed: 0.4–0.65`, `mouseControls: false` on mobile/touch (`window.matchMedia('(pointer: fine)')`), subtle `mouseControls: true` on desktop for `clouds`/`waves` (or gentle drift for `fog`).
  - Listen to `document.visibilitychange`: destroy (or pause) WebGL effect while tab is hidden and re-mount cleanly when visible (prevents laptop battery drain).
  - Always call `effect.destroy()` **plus** `renderer?.forceContextLoss?.()` and `renderer?.dispose?.()` (when exposed on the Vanta instance) on cleanup, theme change, or effect change so switching options never leaks WebGL contexts.
  - Wrap WebGL init in `try / catch` and silently fall back to `.frost-backdrop` if context creation throws.
  - Mounted in both `AppShell` and `AuthScreen`.
- **Opacity / Frost harmony:** Place a subtle translucent veil (`rgba(...)` matching theme tint) or tuned canvas opacity (`0.55–0.75` depending on light/dark theme) above the Vanta canvas so frosted glass cards (`backdrop-filter: blur(20–24px)`) stay luminous and crisp with guaranteed WCAG AA foreground text contrast.

### 2. Lenis Smooth Scroll (`src/components/layout/LenisProvider.tsx`)
- Initializes a single `Lenis` instance when `settings.smoothScroll` is `true` **and** `prefers-reduced-motion` is `no-preference`.
- Syncs with GSAP:
  ```ts
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(onTick) // calls lenis.raf(time * 1000)
  gsap.ticker.lagSmoothing(0)
  ```
  Cleanly removes ticker listener and calls `lenis.destroy()` on unmount or setting toggle.
- Exposes a minimal context (`scrollToTop()`, `pause()`, `resume()`):
  - `App.tsx` calls `scrollToTop()` on route navigation (falling back to `window.scrollTo({ top: 0 })` when Lenis is off).
  - `Modal`, mobile sidebar drawer, **and** `ToastViewport`'s level-up dialog call `pause()` while open and `resume()` on close (reference-counted so stacked overlays stay safe).
- Disable/remove CSS `html { scroll-behavior: smooth }` when Lenis is active (apply via a class on `<html>` only when Lenis is off) so browsers never double-smooth wheel scroll.
- Adds `data-lenis-prevent` to scrollable inner containers: sidebar `<nav>`, modals, horizontal pill strips, and wide tables/scroll regions.

### 3. Full GSAP Choreography & Framer Motion Removal (`src/lib/motion.ts` & `src/hooks/useRouteMotion.ts`)
- Central helper registers `ScrollTrigger` once and wraps every tween in `gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', ...)` inside `gsap.context(fn, rootRef)` with `ctx.revert()` cleanup.
- **Full Migration (Decision 1B — 29 files, zero `framer-motion` imports remaining):**
  - Remove `<MotionConfig>` from `src/main.tsx` (replaced globally by `gsap.matchMedia()` checks).
  - **UI primitives (3):** `src/components/ui/modal.tsx`, `toast.tsx`, `progress-ring.tsx` (GSAP enter/exit fades, scale pops, and stroke-dashoffset tween).
  - **Illustrations (2):** `CairnIllustration.tsx` (plain SVG `<g data-cairn-stone>`, animated by GSAP strictly scoped to `[data-cairn="hero"]` so the `size="sm"` sidebar/mobile logo is never touched) and `TreeIllustration.tsx`.
  - **Auth (1):** `AuthScreen.tsx` (subtle entrance + explicit `VantaBackdrop`).
  - **Classic Dashboard widgets (8):** `Dashboard.tsx`, `DashboardHero.tsx`, `BreathingWidget.tsx`, `ForestWidget.tsx`, `HabitTracker.tsx`, `HydrationWidget.tsx`, `ReadingWidget.tsx`, `SleepWidget.tsx`.
  - **Route views (14):** `TodayView.tsx`, `CalendarView.tsx`, `GroceriesView.tsx`, `SkinHairView.tsx`, `MoneyView.tsx`, `RulesView.tsx`, `CollectionsView.tsx`, `HistoryView.tsx`, `SettingsView.tsx`, `FinanceView.tsx`, `GoalsView.tsx`, `JournalView.tsx`, `LibraryView.tsx`, `VisionBoardView.tsx`.
  - *(Note: Once all 29 imports are migrated and verified, `framer-motion` can be uninstalled from `package.json` as a clean optional step — we will keep it out of runtime bundle either way.)*
- **Key choreographed moments (calm, restrained):**
  - **Route entrance (`[data-motion="reveal"]`):** Single short staggered `y: 14 → 0, opacity: 0 → 1` (`duration: 0.45`, `stagger: 0.045`, `ease: 'power2.out'`) on mount — never infinite or bouncy.
  - **Scroll reveals (`[data-motion="scroll-reveal"]`):** `ScrollTrigger` (`start: 'top 90%', once: true`) revealing below-the-fold cards on `Today`, `Money`, `Skin & Hair`, and `Dashboard`.
  - **Cairn Hero (`TodayView`):** Scoped to `[data-cairn="hero"]` (`size="lg"` only) — gentle staggered stone settle (`scale: 0.94 → 1, y: -6 → 0`) + subtle desktop-only `pointermove` parallax (`x/y ±6px` via `gsap.quickTo`, cleaned up on unmount) + smooth count-up tween on the hero completion percentage (`0 → N%`).
  - **Money Hero (`MoneyView`):** Smooth count-up tween on the hero `₹` balance figure (formatted with `formatINR` on tick) and horizontal `scaleX: 0 → 1` fill on the segmented category bar.

### 4. Unified Frosted Sidebar & Complete Route Map (New + Old)
- **Every route is a first-class canonical `RouteId`** — zero legacy aliasing that hides old screens:
  - **Daily (New v3):**
    1. `today` → `Today` (`TodayView`) — *default landing route*
    2. `calendar` → `Calendar` (`CalendarView`)
    3. `groceries` → `Groceries` (`GroceriesView`)
    4. `skin-hair` → `Skin & Hair` (`SkinHairView`)
    5. `notebook` → `Notebook` (`NotebookView` — tabbed Journal / Books & Notes / Vision & Goals)
    6. `money` → `Money` (`MoneyView`)
    7. `rules` → `Rules` (`RulesView`)
  - **Classic (All Original Views Preserved):**
    8. `dashboard` → `Dashboard` (`Dashboard` from `src/components/dashboard/Dashboard.tsx`)
    9. `goals` → `Goals` (`GoalsView`)
    10. `journal` → `Journal` (`JournalView`)
    11. `library` → `Library` (`LibraryView`)
    12. `finance` → `Finance` (`FinanceView`)
    13. `vision` → `Vision Board` (`VisionBoardView`)
    14. `collections` → `Collections` (`CollectionsView`)
    15. `history` → `Activity History` (`HistoryView`)
  - **Footer:**
    16. `settings` → `Settings` (`SettingsView`)
- **Desktop Layout (`AppShell`):**
  - Left sticky frosted **`Sidebar`** (`hidden lg:flex`, `h-screen`, `w-64` expanded ↔ `w-[76px]` collapsed via subtle toggle button persisted in `settings.sidebarCollapsed`).
  - Sidebar contents top-to-bottom:
    1. Sanctuary Cairn logo + `Sanctuary` wordmark + `Lv N` badge + collapse toggle.
    2. **`+ Create`** quick-entry button opening existing `CreateModal`.
    3. Scrollable grouped `<nav data-lenis-prevent aria-label="Main navigation">` with collapsible/labeled section headings (`Daily` and `Classic`), active route using semantic `.pill-active` contrast styling, tooltips via `title` when collapsed.
    4. Footer: 7-theme 1-click swatch strip, `Settings` link, and Clerk `<UserButton />` / Sign in / Sign out button (honoring `settings.clearOnSignOut` by calling `actions.clearLocalCache()` before `signOut()`).
  - Compact optional floating top pill strip inside `main`? **No** — avoid duplicating all nav links twice on desktop (our call: keeps the canvas airy like the screenshots and avoids visual clutter). Instead, render a slim mobile/tablet header bar (`lg:hidden`) with Menu drawer button + Cairn brand + quick Theme button + Sign in/UserButton, and keep the floating mobile bottom dock (`Today | Calendar | Care | Money | More` where `More` opens the full slide-over Sidebar drawer containing all 16 routes).
- **Tablet & Mobile Slide-over Drawer:**
  - Triggered by the `Menu` button in the mobile/tablet top bar or `More` in `MobileNav`.
  - Uses frosted `.glass-chrome`, closes on backdrop click / `Escape` / route select, calls `lenis.pause()`/`resume()`, renders the full grouped Sidebar with all 16 links + `+ Create` + theme swatches + Settings + account controls.
- **`CreateModal`:** Mounted once in `AppShell` and triggered from the Sidebar / drawer `+ Create` button.
- **`TopNav.tsx`:** Retired from `AppShell` (can be kept unused or removed during implementation — our call: keep minimal dead-code cleanup by removing unused import from `AppShell`).

### 5. Settings & Validation (`SettingsView.tsx`, `src/types/index.ts`, `src/lib/validation.ts`)
- Add to `UserSettings`:
  - `vantaEffect: 'fog' | 'clouds' | 'waves' | 'off'` (default `'fog'`)
  - `smoothScroll: boolean` (default `true`)
  - `sidebarCollapsed: boolean` (default `false`)
- Add controls in `SettingsView.tsx`:
  - **Ambient backdrop (Vanta.js)** selector (`Fog` | `Clouds` | `Waves` | `Off`) with brief calm helper noting auto-fallback on Paper surface or reduced motion.
  - **Smooth scroll (Lenis)** toggle.
  - Retain all existing settings: 7 themes (`Pearl` default), Typography Studio, Frost Glass / Solid Paper, Hero sky scene, Gentle chimes, Cloud Sync, Export/Restore, `Clear local cache on sign out`, Clear all local data.
- Validate all 3 new fields strictly in `validateSanctuaryState` (allowlist `VALID_VANTA_EFFECTS`, boolean checks with safe defaults).
- Also ensure `Dashboard.tsx` and `FinanceView.tsx` still compile and render cleanly against v3 `SanctuaryState` (update `router.test.ts` and `validation.test.ts` accordingly).

### 6. Decisions Confirmed & Our Calls
- **Full GSAP migration (User — 1B):** All 29 `framer-motion` files migrate to GSAP so one animation engine runs the entire app cleanly.
- **`AuthScreen` backdrop (User — 2A):** Fixed `theme="pearl" effect="fog" surfaceStyle="frost"` passed via explicit props to `VantaBackdrop`; no non-user-scoped `localStorage` key.
- **Default route (Our call):** Empty or unknown hashes land on `today` (screenshot v3 hero).
- **Sidebar grouping (Our call):** Two clear groups (`Daily` for the 7 new views, `Classic` for the 8 original views) + `Settings` in footer.
- **No duplicate desktop nav bar (Our call):** Only the frosted left Sidebar on desktop (`lg+`); mobile/tablet (`< lg`) gets a compact top bar + bottom dock + full slide-over drawer.
- **Default Vanta effect (Our call):** `'fog'` (calmest, best contrast under frosted glass), with `'clouds'`, `'waves'`, and `'off'` selectable in Settings.
- **Collapsed Sidebar state (Our call):** Persisted in `settings.sidebarCollapsed` (default expanded `w-64`).
- **Sidebar sign-out privacy (Builder check):** `Sidebar.tsx` honors `settings.clearOnSignOut` before calling `signOut()`.
- **Uninstall `framer-motion` (Our call):** Wait until all 29 imports are migrated, then remove `framer-motion` from `package.json` once tests & build pass.
- **`src/types/vanta.d.ts` (Our call):** Minimal hand-written declarations for `three` and `vanta/dist/vanta.*.min` rather than installing `@types/three`.
- **Verification before deploy:** Run `npm run lint`, `npm test`, and `npm run build` cleanly; keep deployment paused until explicitly requested.

## Left to the Builder
- Exact RGB/hex tuning of Vanta palettes in `src/lib/vantaThemes.ts` for each of the 7 themes (keeping low saturation and WCAG AA readability).
- Exact easing, durations, and stagger timings inside `src/lib/motion.ts` (keeping calm 0.35–0.6s ranges).
- Exact Lucide icon assignments for each of the 16 sidebar routes.
- Whether `TopNav.tsx` is deleted or left unimported (prefer removing unused dead code only once all references are gone).
- Unit test details for `router.ts`, `validation.ts`, `vantaThemes.ts`, and `themes.ts`.
