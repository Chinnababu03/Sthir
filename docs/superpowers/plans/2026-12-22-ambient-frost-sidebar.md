# Ambient Frost & Unified Sidebar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add theme-tinted lazy-loaded Vanta.js backdrops (`fog` / `clouds` / `waves` / `off`), Lenis smooth scrolling, a full GSAP migration replacing all 29 `framer-motion` imports, and a collapsible frosted Sidebar exposing all 16 routes (7 new v3 views + 8 classic views + Settings).

**Architecture:** Explicit-prop `VantaBackdrop` layers softly over `.frost-backdrop` with automatic CSS fallbacks (Paper surface, reduced motion/transparency, hidden tabs, WebGL failure) and strict WebGL context disposal. `LenisProvider` syncs inertial scrolling with `gsap.ticker` and `ScrollTrigger.update` using a reference-counted pause/resume API for overlays. `Sidebar` becomes the unified desktop nav (`w-64` ↔ `w-[76px]`) paired with a mobile top bar, bottom dock, and slide-over drawer. Every classic route (`dashboard`, `goals`, `journal`, `library`, `finance`, `vision`, `collections`, `history`) becomes a first-class canonical `RouteId` alongside every new v3 route (`today`, `calendar`, `groceries`, `skin-hair`, `notebook`, `money`, `rules`).

**Tech Stack:** React 19, TypeScript (`verbatimModuleSyntax`, `erasableSyntaxOnly`), Vite 8, Tailwind CSS v4, `gsap@^3.15.1`, `lenis@^1.3.32`, `vanta@^0.5.24`, `three@0.134.0`, Vitest, Oxlint.

**Spec:** [2026-12-22-ambient-frost-sidebar-design.md](file:///e:/Code/Antigravity/life-planner/docs/superpowers/specs/2026-12-22-ambient-frost-sidebar-design.md)

## Global Constraints

- **Installed packages only:** Use already-installed `gsap@^3.15.1`, `lenis@^1.3.32`, `vanta@^0.5.24`, `three@0.134.0`. Do not install `@types/three` or other packages; use hand-written `src/types/vanta.d.ts`.
- **TypeScript & Oxlint:** Maintain `verbatimModuleSyntax: true`, `erasableSyntaxOnly: true`, `noUnusedLocals: true`, `noUnusedParameters: true`. Satisfy React Compiler rules (`set-state-in-effect`, `purity`, `only-export-components`).
- **CSP & Security:** Zero `eval`, `new Function`, or external CDN scripts. Keep `sanitizeImageUrl`, `MAX_IMPORT_BYTES`, prototype-pollution defenses, and explicit field allowlisting in `src/lib/validation.ts`.
- **Locale & Data:** Always `en-IN`, `₹ INR`, `DD/MM/YYYY`, Monday-first week, and zero demo data (`createEmptyState()`).
- **Persistence:** Keep `sanctuary:state:v2:<userId>` (`SCHEMA_VERSION = 3`). No Supabase SQL migration needed.
- **Decisions Locked:** **1B** (migrate all 29 `framer-motion` files to GSAP; uninstall `framer-motion` after lint/tests/build pass) and **2A** (`AuthScreen` passes fixed `theme="pearl" effect="fog" surfaceStyle="frost"` to `VantaBackdrop`; no non-user-scoped `localStorage` key).
- **Do NOT deploy:** Keep deployment paused until explicitly requested by the user.

## Review Focus

1. **Stacked overlay scroll lock:** Closing a `Modal` while the mobile sidebar drawer or level-up dialog is still open must keep Lenis paused (ref-counted `pause()` / `resume()` — pinned by Task 2 test).
2. **Async Vanta import race:** Rapidly switching `fog` → `clouds` → `waves` → `off` or unmounting mid-import must discard stale resolved effects and call `destroy()` + `forceContextLoss()`/`dispose()` (pinned by Task 2 test).
3. **Classic vs v3 routing fidelity:** Clicking `Dashboard`, `Goals`, `Journal`, `Library`, `Finance`, or `Vision Board` must resolve directly to its own standalone route (not alias to `today` / `money` / `notebook`), while empty/unknown/malicious hashes fall back to `today` (pinned by Task 1 test).
4. **Scoped Cairn GSAP selectors:** Hero stone drop-in and pointer parallax must target only `[data-cairn="hero"]`, leaving the `size="sm"` sidebar/mobile logo untouched (pinned by Task 4 & Task 5 verification).
5. **Untrusted backdrop/scroll/sidebar settings:** Malicious or wrong-typed `vantaEffect`, `smoothScroll`, or `sidebarCollapsed` values in JSON imports/cloud snapshots must fall back cleanly to `'fog'`, `true`, `false` (pinned by Task 1 test).

---

### Task 1: Settings Schema, Vanta Palettes, Types & 16-Route Canonical Router

**Files:**
- Create: `src/types/vanta.d.ts`
- Create: `src/lib/vantaThemes.ts`
- Modify: `src/types/index.ts`
- Modify: `src/data/sampleData.ts`
- Modify: `src/lib/validation.ts`
- Modify: `src/lib/router.ts`
- Test: `src/lib/__tests__/router.test.ts`
- Test: `src/lib/__tests__/validation.test.ts`
- Test: `src/lib/__tests__/themes.test.ts`
- Test: `src/lib/__tests__/vantaThemes.test.ts`

**Interfaces:**
- Produces:
  - `export type VantaEffectId = 'fog' | 'clouds' | 'waves' | 'off'` in `src/types/index.ts`
  - `export type RouteId = 'today' | 'calendar' | 'groceries' | 'skin-hair' | 'notebook' | 'money' | 'rules' | 'dashboard' | 'goals' | 'journal' | 'library' | 'finance' | 'vision' | 'collections' | 'history' | 'settings'` in `src/types/index.ts`
  - `UserSettings`: adds `vantaEffect: VantaEffectId`, `smoothScroll: boolean`, `sidebarCollapsed: boolean`
  - `VantaPaletteConfig` & `getVantaPalette(theme: ThemeId): VantaPaletteConfig` & `VANTA_EFFECTS` (`readonly { id: VantaEffectId; label: string; description: string }[]`) in `src/lib/vantaThemes.ts`
  - `parseRouteHash(hash: string): ParsedRoute` (canonical 16 routes, zero aliasing of classic views; empty/unknown/malicious → `{ route: 'today' }`)

- [ ] **Step 1: Write failing tests for canonical 16-route router, `vantaEffect`/`smoothScroll`/`sidebarCollapsed` validation, and `vantaThemes`**

Update `src/lib/__tests__/router.test.ts` to assert:
- All 16 `ROUTE_IDS` round-trip via `routeHref(id)` → `{ route: id }`.
- Classic routes resolve standalone: `#/dashboard` → `{ route: 'dashboard' }`, `#/finance` → `{ route: 'finance' }`, `#/Journal?from=mood` → `{ route: 'journal' }`, `#library` → `{ route: 'library' }`, `#/goals` → `{ route: 'goals' }`, `#/vision` → `{ route: 'vision' }`.
- `#/notebook?tab=BOOKS` → `{ route: 'notebook', tab: 'books' }`, `#/notebook?tab=invalid` → `{ route: 'notebook' }`.
- Empty, `#/unknown-route`, `#/../etc/passwd`, `#/javascript:alert(1)` → `{ route: 'today' }`.

Update `src/lib/__tests__/themes.test.ts` to assert `THEMES` has 7 entries (`pearl` default, 5 light, 2 dark), and `validateSanctuaryState` accepts valid `vantaEffect: 'waves'`, `smoothScroll: false`, `sidebarCollapsed: true`, `clearOnSignOut: true`, while invalid values fall back to `'fog'`, `true`, `false`, `false`.

Create `src/lib/__tests__/vantaThemes.test.ts` verifying every `ThemeId` in `THEME_IDS` returns numeric `0x000000..0xffffff` colors for `fog` (`highlightColor`, `midtoneColor`, `lowlightColor`, `baseColor`), `clouds` (`backgroundColor`, `skyColor`, `cloudColor`, `cloudShadowColor`, `sunColor`), and `waves` (`color`), plus `veilColor` string and `canvasOpacity` in `(0, 1]`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/__tests__/router.test.ts src/lib/__tests__/themes.test.ts src/lib/__tests__/vantaThemes.test.ts`
Expected: FAIL (missing `vantaThemes.ts`, updated `RouteId` / router aliasing, new `UserSettings` fields).

- [ ] **Step 3: Implement `src/types/vanta.d.ts`, update `src/types/index.ts`, `src/data/sampleData.ts`, `src/lib/validation.ts`, `src/lib/router.ts`, and create `src/lib/vantaThemes.ts`**

- `src/types/vanta.d.ts`: ambient module declarations for `'three'`, `'vanta/dist/vanta.fog.min'`, `'vanta/dist/vanta.clouds.min'`, `'vanta/dist/vanta.waves.min'` returning `VantaEffectInstance { destroy(): void; renderer?: { forceContextLoss?: () => void; dispose?: () => void } }`.
- `src/types/index.ts`: add `VantaEffectId`, expand `RouteId` to all 16 routes, add `vantaEffect`, `smoothScroll`, `sidebarCollapsed` to `UserSettings`.
- `src/data/sampleData.ts`: set defaults `vantaEffect: 'fog'`, `smoothScroll: true`, `sidebarCollapsed: false`.
- `src/lib/validation.ts`: allowlist `VALID_VANTA_EFFECTS = new Set(['fog', 'clouds', 'waves', 'off'])`, validate all 3 fields with strict boolean / allowlist checks and safe fallbacks (`'fog'`, `true`, `false`).
- `src/lib/router.ts`: expand `ROUTE_IDS` to all 16 canonical routes and remove legacy aliasing of `dashboard`, `finance`, `journal`, `library`, `goals`, `vision`. Keep empty/unknown fallback as `{ route: 'today' }`.
- `src/lib/vantaThemes.ts`: define `VANTA_EFFECTS` and muted WCAG-safe hex palettes for all 7 themes (`pearl`, `meadow`, `monsoon`, `sandalwood`, `lotus`, `twilight`, `forest`) with `veilColor` and `canvasOpacity` tuned per light/dark mode.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/__tests__/router.test.ts src/lib/__tests__/themes.test.ts src/lib/__tests__/vantaThemes.test.ts src/lib/__tests__/validation.test.ts`
Expected: PASS (all 4 test files green).

- [ ] **Step 5: Commit (optional — if repo uses git)**

Skip committing unless user requests commits; otherwise keep working tree clean for final verification.

---

### Task 2: GSAP Motion Utilities, Ref-Counted Lenis Provider & Lazy Vanta Backdrop

**Files:**
- Create: `src/lib/motion.ts`
- Create: `src/hooks/useRouteMotion.ts`
- Create: `src/components/layout/LenisProvider.tsx`
- Create: `src/components/layout/VantaBackdrop.tsx`
- Modify: `src/index.css` (remove unconditional `scroll-behavior: smooth`; gate it behind `:root.native-smooth-scroll` when Lenis is inactive)
- Test: `src/lib/__tests__/motion.test.ts`

**Interfaces:**
- Produces:
  - `src/lib/motion.ts`:
    - `registerMotionPlugins(): void` (idempotent `gsap.registerPlugin(ScrollTrigger)`)
    - `prefersReducedMotion(): boolean`
    - `shouldEnableLenis(smoothScroll: boolean, reducedMotion: boolean): boolean`
    - `shouldEnableVanta(opts: { effect: VantaEffectId; surfaceStyle: SurfaceStyle; reducedMotion: boolean; reducedTransparency: boolean; hidden: boolean; webglSupported: boolean }): boolean`
    - `createPauseCounter(): { pause: () => number; resume: () => number; isPaused: () => boolean }`
    - `destroyVantaInstance(instance: VantaEffectInstance | null): void` (calls `destroy()`, `renderer?.forceContextLoss?.()`, `renderer?.dispose?.()` safely in `try/catch`)
    - `createCancelGuard(): { cancel: () => void; isCancelled: () => boolean }`
  - `src/hooks/useRouteMotion.ts`:
    - `useRouteMotion(rootRef: RefObject<HTMLElement | null>, deps?: unknown[]): void` (runs `[data-motion="reveal"]` entrance stagger and `[data-motion="scroll-reveal"]` `ScrollTrigger` once-only reveals inside `gsap.matchMedia()` + `gsap.context()` with `revert()` cleanup)
  - `src/components/layout/LenisProvider.tsx`:
    - `LenisProvider({ enabled: boolean; children: ReactNode })`
    - `useLenisControl(): { scrollToTop: () => void; pause: () => void; resume: () => void }`
  - `src/components/layout/VantaBackdrop.tsx`:
    - `VantaBackdrop({ theme: ThemeId; effect: VantaEffectId; surfaceStyle?: SurfaceStyle })`

- [ ] **Step 1: Write failing tests in `src/lib/__tests__/motion.test.ts`**

Test:
- `shouldEnableLenis(true, false)` is `true`; `(false, false)` and `(true, true)` are `false`.
- `shouldEnableVanta(...)` returns `true` only when `effect !== 'off'`, `surfaceStyle === 'frost'`, `!reducedMotion`, `!reducedTransparency`, `!hidden`, and `webglSupported === true`.
- `createPauseCounter()` keeps `isPaused() === true` across nested `pause()` → `pause()` → `resume()`, returns `false` only after the matching second `resume()`, and never drops below `0` on extra `resume()` calls.
- `destroyVantaInstance()` calls `destroy()`, `renderer.forceContextLoss()`, and `renderer.dispose()` exactly once and swallows thrown errors gracefully (and handles `null`).
- `createCancelGuard()` starts `false`, flips to `true` after `cancel()`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/__tests__/motion.test.ts`
Expected: FAIL (`Cannot find module '@/lib/motion'`).

- [ ] **Step 3: Implement `src/lib/motion.ts`, `src/hooks/useRouteMotion.ts`, `src/components/layout/LenisProvider.tsx`, `src/components/layout/VantaBackdrop.tsx`, and update `src/index.css`**

- `VantaBackdrop.tsx`: always renders `<div className="frost-backdrop" aria-hidden="true" />` beneath the WebGL layer; dynamically imports `three` + the single active Vanta effect (`fog`, `clouds`, or `waves`) inside `useEffect` with `createCancelGuard()`; listens to `visibilitychange`, `prefers-reduced-motion`, `prefers-reduced-transparency`; checks WebGL availability safely; tears down with `destroyVantaInstance()` on effect/theme change, hide, or unmount; renders theme-tinted translucent veil above canvas for crisp frosted contrast.
- `LenisProvider.tsx`: mounts `Lenis` once when `shouldEnableLenis(enabled, prefersReducedMotion())` is true; syncs `lenis.on('scroll', ScrollTrigger.update)`, `gsap.ticker.add(onTick)`, `gsap.ticker.lagSmoothing(0)`; toggles `document.documentElement.classList.toggle('native-smooth-scroll', !active)`; uses `createPauseCounter()` to `lenis.stop()` on first pause and `lenis.start()` when count returns to `0`.
- `src/index.css`: remove unconditional `scroll-behavior: smooth` on `html` and apply it only to `html.native-smooth-scroll` (so Lenis never double-smooths wheel input).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/__tests__/motion.test.ts`
Expected: PASS.

---

### Task 3: Unified Collapsible Frosted Sidebar, Mobile Drawer, AppShell, App Routing & Settings Controls

**Files:**
- Modify: `src/components/layout/Sidebar.tsx`
- Modify: `src/components/layout/MobileNav.tsx`
- Modify: `src/components/layout/AppShell.tsx`
- Modify: `src/App.tsx`
- Modify: `src/components/views/SettingsView.tsx`
- Delete: `src/components/layout/TopNav.tsx` (once unimported)

**Interfaces:**
- Consumes: `VantaBackdrop`, `LenisProvider` / `useLenisControl`, `VANTA_EFFECTS`, `RouteId` (16 routes), `UserSettings.{vantaEffect, smoothScroll, sidebarCollapsed, clearOnSignOut}`, `actions.clearLocalCache()`
- Produces:
  - `Sidebar({ activeRoute: RouteId; onNavigate: (route: RouteId) => void; onOpenCreate: () => void; collapsed?: boolean; onToggleCollapse?: () => void; onAfterNavigate?: () => void })`
  - `MobileNav({ activeRoute: RouteId; onNavigate: (route: RouteId) => void; onOpenDrawer: () => void })`
  - `AppShell({ activeRoute: RouteId; onNavigate: (route: RouteId) => void; children: ReactNode })`

- [ ] **Step 1: Upgrade `Sidebar.tsx` to expose all 16 routes grouped as `Daily` (7 new v3 views) and `Classic` (8 original views) + `Settings` footer**

- Include Sanctuary `CairnIllustration size="sm"` logo + `Lv N` badge + desktop collapse toggle (`w-64` ↔ `w-[76px]`, persisted in `settings.sidebarCollapsed`).
- Keep **`+ Create`** button opening `CreateModal`.
- Put `data-lenis-prevent` on the scrollable `<nav aria-label="Main navigation">`.
- Style active route with `.pill-active shadow-soft` (semantic contrast across all 7 themes).
- Footer: 7-theme 1-click swatch strip, `Settings` link, and Clerk `<UserButton />` / Sign in / Sign out button calling `actions.clearLocalCache()` before `signOut()` when `state.settings.clearOnSignOut` is `true`.

- [ ] **Step 2: Update `MobileNav.tsx`, `AppShell.tsx`, and `App.tsx`**

- `MobileNav.tsx`: bottom dock items `Today | Calendar | Care (skin-hair) | Money | More` where `More` invokes `onOpenDrawer()`.
- `AppShell.tsx`:
  - Wrap app inside `<LenisProvider enabled={state.settings.smoothScroll}>`.
  - Mount `<VantaBackdrop theme={state.settings.theme} effect={state.settings.vantaEffect} surfaceStyle={state.settings.surfaceStyle} />`.
  - Desktop (`lg+`): sticky frosted `<Sidebar />`.
  - Mobile/tablet (`< lg`): slim frosted top header bar with Menu drawer button + Cairn logo + quick Settings/Account icon; slide-over frosted drawer rendering full `Sidebar` (all 16 routes + `+ Create` + themes + account), pausing Lenis while open, closing on `Escape` / backdrop click / route select.
  - Mount `<CreateModal />` once inside `AppShell`.
- `App.tsx`: add lazy imports and `switch` cases for `dashboard` (`Dashboard`), `goals` (`GoalsView`), `journal` (`JournalView`), `library` (`LibraryView`), `finance` (`FinanceView`), `vision` (`VisionBoardView`), alongside all 7 new v3 routes + `collections`, `history`, `settings`. Use `useLenisControl().scrollToTop()` on navigation.

- [ ] **Step 3: Add Ambient Backdrop & Smooth Scroll controls to `SettingsView.tsx`**

- Add **Ambient backdrop (Vanta.js)** selector (`Fog` | `Clouds` | `Waves` | `Off`) with concise calm note on automatic fallback for Paper surface / reduced motion.
- Add **Smooth scroll (Lenis)** toggle bound to `state.settings.smoothScroll`.
- Remove `framer-motion` from `SettingsView.tsx` and use `useRouteMotion`.

- [ ] **Step 4: Remove unused `src/components/layout/TopNav.tsx`**

- [ ] **Step 5: Run TypeScript & lint check on Task 3 files**

Run: `npx oxlint src/components/layout src/App.tsx src/components/views/SettingsView.tsx`
Expected: 0 errors, 0 warnings.

---

### Task 4: Migrate UI Primitives, Illustrations & AuthScreen from Framer Motion to GSAP

**Files:**
- Modify: `src/main.tsx` (remove `<MotionConfig>`)
- Modify: `src/components/ui/modal.tsx` (GSAP enter/exit + `useLenisControl().pause()/resume()` + `data-lenis-prevent` on modal scroll body)
- Modify: `src/components/ui/toast.tsx` (GSAP toast + level-up dialog enter/exit + `useLenisControl().pause()/resume()` on level-up dialog)
- Modify: `src/components/ui/progress-ring.tsx` (GSAP `strokeDashoffset` tween respecting `prefersReducedMotion()`)
- Modify: `src/components/illustrations/CairnIllustration.tsx` (plain SVG `<g data-cairn-stone>` + `data-cairn="hero"` when `size === 'lg'`, opacity animated via GSAP/CSS transition, zero Framer Motion)
- Modify: `src/components/illustrations/TreeIllustration.tsx` (GSAP subtle sway/grow respecting `prefersReducedMotion()`)
- Modify: `src/components/auth/AuthScreen.tsx` (GSAP entrance + explicit `<VantaBackdrop theme="pearl" effect="fog" surfaceStyle="frost" />`)

**Interfaces:**
- Consumes: `useLenisControl`, `prefersReducedMotion`, `VantaBackdrop`
- Produces: Zero `framer-motion` imports in `src/main.tsx`, `src/components/ui/`, `src/components/illustrations/`, and `src/components/auth/`.

- [ ] **Step 1: Update all 7 files above to replace Framer Motion with GSAP (gated by `gsap.matchMedia()` / `prefersReducedMotion()`)**

Ensure `Modal.tsx` and `ToastViewport` (`toast.tsx`) call `pause()` when open and `resume()` on cleanup, keeping `data-lenis-prevent` on scrollable dialog panels.
Ensure `CairnIllustration.tsx` marks `data-cairn={size === 'lg' ? 'hero' : 'logo'}` so GSAP hero selectors never touch the small sidebar/mobile logo.
Ensure `AuthScreen.tsx` renders `<VantaBackdrop theme="pearl" effect="fog" surfaceStyle="frost" />` (Decision **2A**).

- [ ] **Step 2: Verify zero `framer-motion` imports remain in those folders**

Run: `Select-String -Path src\main.tsx,src\components\ui\*.tsx,src\components\illustrations\*.tsx,src\components\auth\*.tsx -Pattern "framer-motion"`
Expected: empty output.

---

### Task 5: Migrate New v3 Views to GSAP & Add Hero Choreography

**Files:**
- Modify: `src/components/views/TodayView.tsx`
- Modify: `src/components/views/MoneyView.tsx`
- Modify: `src/components/views/SkinHairView.tsx`
- Modify: `src/components/views/CalendarView.tsx`
- Modify: `src/components/views/GroceriesView.tsx`
- Modify: `src/components/views/RulesView.tsx`

- [ ] **Step 1: Migrate `TodayView.tsx`**
  - Replace `motion.div` with `useRouteMotion(rootRef)`.
  - Add `[data-motion="reveal"]` on hero + week strip + primary bento cards and `[data-motion="scroll-reveal"]` on lower sections.
  - Scope Cairn stone stagger settle (`scale: 0.94 → 1, y: -6 → 0`) and desktop-only `pointermove` parallax (`x/y ±6px` via `gsap.quickTo`, cleaned up on unmount) strictly inside `[data-cairn="hero"]`.
  - Tween hero completion percentage text (`0 → daySummary.percent`) smoothly via GSAP respecting `prefersReducedMotion()`.

- [ ] **Step 2: Migrate `MoneyView.tsx`**
  - Replace `motion.div` with `useRouteMotion(rootRef)`.
  - Tween the hero `₹` balance figure formatted with `formatINR` on tick.
  - Animate the segmented category bar (`scaleX: 0 → 1`, `transformOrigin: 'left center'`) on mount/scroll reveal.

- [ ] **Step 3: Migrate `SkinHairView.tsx`, `CalendarView.tsx`, `GroceriesView.tsx`, `RulesView.tsx`**
  - Replace `motion.div` wrappers with `useRouteMotion(rootRef)` and mark cards with `[data-motion="reveal"]` / `[data-motion="scroll-reveal"]`.

- [ ] **Step 4: Verify zero `framer-motion` imports remain in these 6 views**

Run: `Select-String -Path src\components\views\TodayView.tsx,src\components\views\MoneyView.tsx,src\components\views\SkinHairView.tsx,src\components\views\CalendarView.tsx,src\components\views\GroceriesView.tsx,src\components\views\RulesView.tsx -Pattern "framer-motion"`
Expected: empty output.

---

### Task 6: Migrate Classic Views & Dashboard Widgets from Framer Motion to GSAP

**Files:**
- Modify: `src/components/dashboard/Dashboard.tsx`
- Modify: `src/components/dashboard/DashboardHero.tsx`
- Modify: `src/components/dashboard/BreathingWidget.tsx`
- Modify: `src/components/dashboard/ForestWidget.tsx`
- Modify: `src/components/dashboard/HabitTracker.tsx`
- Modify: `src/components/dashboard/HydrationWidget.tsx`
- Modify: `src/components/dashboard/ReadingWidget.tsx`
- Modify: `src/components/dashboard/SleepWidget.tsx`
- Modify: `src/components/views/CollectionsView.tsx`
- Modify: `src/components/views/HistoryView.tsx`
- Modify: `src/components/views/FinanceView.tsx`
- Modify: `src/components/views/GoalsView.tsx`
- Modify: `src/components/views/JournalView.tsx`
- Modify: `src/components/views/LibraryView.tsx`
- Modify: `src/components/views/VisionBoardView.tsx`

- [ ] **Step 1: Migrate all 8 dashboard files (`Dashboard.tsx` + 7 widgets) to GSAP**
  - Route wrapper uses `useRouteMotion(rootRef)`.
  - Interactive pulses/bars (`BreathingWidget` orb scale, `HydrationWidget` fill, `HabitTracker` check pop, `ReadingWidget`/`SleepWidget`/`ForestWidget`/`DashboardHero`) use `gsap.to` inside `gsap.context()` gated by `prefersReducedMotion()`.

- [ ] **Step 2: Migrate all 7 classic view files (`CollectionsView`, `HistoryView`, `FinanceView`, `GoalsView`, `JournalView`, `LibraryView`, `VisionBoardView`) to GSAP via `useRouteMotion(rootRef)`**

- [ ] **Step 3: Confirm zero `framer-motion` imports remain anywhere in `src/`**

Run: `Select-String -Path (Get-ChildItem -Path src -Recurse -Include *.ts,*.tsx | Select-Object -ExpandProperty FullName) -Pattern "framer-motion"`
Expected: empty output (0 matches).

---

### Task 7: Uninstall `framer-motion`, Full Verification & Documentation Update

**Files:**
- Modify: `package.json` / `package-lock.json` (uninstall `framer-motion`)
- Modify: `README.md`
- Modify: `.claude/napkin.md`

- [ ] **Step 1: Uninstall `framer-motion` (`BypassSandbox: true` per Windows npm registry rule)**

Run: `npm uninstall framer-motion`
Expected: removed cleanly, 0 vulnerabilities.

- [ ] **Step 2: Run full sandbox verification suite (`lint`, `test`, `build`)**

Run: `npm run lint; echo "LINT=$LASTEXITCODE"; npm test; echo "TEST=$LASTEXITCODE"; npm run build; echo "BUILD=$LASTEXITCODE"`
Expected: `LINT=0` (0 warnings, 0 errors), `TEST=0` (all test files passing including `router`, `themes`, `vantaThemes`, `motion`, `validation`, `gamification`, `format`, `storage`), `BUILD=0` (`tsc -b && vite build` clean with separate lazy chunks for `vanta.fog`, `vanta.clouds`, `vanta.waves`).

- [ ] **Step 3: Update `README.md` and `.claude/napkin.md`**
  - Document the 16-route unified frosted Sidebar (`Daily` + `Classic` + `Settings`), Vanta (`Fog | Clouds | Waves | Off`), Lenis smooth scroll, GSAP motion engine, and zero-`framer-motion` bundle.
  - Record any new recurring technical rules in `.claude/napkin.md`.
  - Keep Cloudflare deployment paused until the user explicitly requests `npm run deploy`.
