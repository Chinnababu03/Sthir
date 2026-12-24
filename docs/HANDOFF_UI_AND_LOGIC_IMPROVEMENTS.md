# Sthir — UI & Logic Improvement Handoff

Audience: another engineer or agent continuing work on Sthir. Read this file first, then `.claude/napkin.md`.
Repo: `https://github.com/Chinnababu03/Sthir.git` (work on `main`). Stack: React 19, TypeScript (strict), Vite 8, Tailwind v4, GSAP, Lenis, Recharts, Clerk, Supabase (`sanctuary` schema), Vitest, Oxlint.

## 0. State at handoff

- Last pushed commit: `c464498`. Everything after it is **uncommitted local work** (see section 5).
- Verified before the last edit batch: `npm run lint` 0 warnings, `npm test` 52/52, build was failing only on a missing `push_subscriptions` table typing in `src/types/database.ts`. That typing is now added. Re-run `npm run build` to confirm.
- Do not touch Finora's `public.*` schema. Do not read or print `.env.local`. Keep `docs/WhatsApp*` untracked.
- Invariants: `en-IN`, `₹ INR`, `DD/MM/YYYY`, Monday-first week, zero demo data (`createEmptyState()`), `clearOnSignOut` default `true`, `sanitizeImageUrl` https-only.

## 1. Product goal for the UI

The user wants Sthir to look and feel like a native **macOS app with real frosted glass** (Sequoia/Tahoe Liquid Glass), with **two apt themes only**: Light and Dark. Previous attempts were rejected as "bad themes" and "not enough frost". Success means a reviewer sees colour *behind* translucent panels, blurred and saturated, with crisp hairline edges and a bright top highlight. It must not look like flat white or flat grey cards.

### 1.1 Why the current result looks weak (diagnosis)

1. The frost needs a colourful backdrop to refract. `.frost-backdrop` in `src/index.css` has aurora orbs, but the Light theme orbs are pastel and cards are `rgba(255,255,255,0.44)` over a pale `#e8ecf4`, so contrast between glass and background is small.
2. Cards use one `backdrop-filter` recipe everywhere. Real macOS uses **different materials by role**: sidebar (thick), toolbar, content cards (regular), popovers/modals (ultra thick), inline controls (thin).
3. Nested surfaces (`bg-cream-50/55` inside a glass card) stack alpha and turn opaque and milky. Inner rows should be tinted fills, not more glass.
4. Dark theme borrowed Finora greys; it lacks the blue-violet depth and luminous rim of macOS dark mode.
5. Vanta was removed. The CSS aurora is the only backdrop now, so it carries the whole effect.

### 1.2 Target design tokens (implement in `src/index.css`)

Define a role-based material system instead of one glass class.

| Material | Used for | Light | Dark |
| --- | --- | --- | --- |
| `--mat-thick` | Sidebar, toolbar, modals | `rgba(255,255,255,0.58)` + `blur(44px) saturate(210%)` | `rgba(28,32,48,0.52)` + `blur(44px) saturate(190%) brightness(1.1)` |
| `--mat-regular` | Content cards | `rgba(255,255,255,0.46)` + `blur(30px) saturate(190%)` | `rgba(24,28,42,0.44)` + `blur(30px) saturate(180%) brightness(1.08)` |
| `--mat-thin` | Segmented pills, chips, inputs | `rgba(255,255,255,0.34)` + `blur(18px) saturate(170%)` | `rgba(255,255,255,0.07)` + `blur(18px)` |
| `--mat-inset` | Rows inside cards (no blur) | `rgba(255,255,255,0.38)` | `rgba(255,255,255,0.05)` |

Edges and light (every glass surface):
- 1px outer border `rgba(255,255,255,0.7)` light, `rgba(255,255,255,0.14)` dark.
- Inner top specular line: `inset 0 1px 0 rgba(255,255,255,0.9)` light, `rgba(255,255,255,0.22)` dark.
- Inner bottom soft line: `inset 0 -1px 0 rgba(255,255,255,0.25)`.
- Optional `::before` diagonal sheen gradient, 6–10% white, top-left to bottom-right.
- Shadows: two layers, one tight (`0 1px 2px`), one ambient (`0 18px 40px`), tinted with the theme ink, never pure black on Light.

Palette:
- **Light (macOS Sequoia day):** canvas `#dfe6f3`; backdrop orbs must be saturated enough to see through glass: blue `#4a8dff` at 0.45, violet `#9a7bff` at 0.38, peach `#ffb08a` at 0.40, aqua `#4fd1e6` at 0.42. Ink `#0e1117`. Accent System Blue `#007aff`. Secondary text `#4e5668` (must stay at or above 4.5:1 on glass).
- **Dark (macOS Sequoia night):** canvas `#0a0d16`; orbs: cobalt `#0a84ff` at 0.40, indigo `#5e5ce6` at 0.36, teal `#30d1c2` at 0.22, magenta `#bf5af2` at 0.20. Ink `#f5f7fb`. Accent `#0a84ff`. Secondary text `#a0a8bc`.
- Semantic colours follow Apple system colours: red `#ff3b30/#ff453a`, orange `#ff9500/#ff9f0a`, green `#34c759/#30d158`.

Typography:
- Stack: `-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Inter', system-ui, sans-serif`. Inter variable is the Windows/Android fallback. No serif anywhere.
- Scale: Large title 34/40 semibold, Title 22/28 semibold, Headline 17/22 semibold, Body 15/22 regular, Callout 13/18, Caption 11/14. Tracking: `-0.022em` at 22px and above, `-0.011em` body. Numerals `tabular-nums lining-nums` via `.font-metric`.

Shape and spacing: window-level radius 22px, cards 18–20px, controls 10–12px, pills fully round. Spacing steps 4, 8, 12, 16, 24. Touch targets at least 44px on mobile.

Theme model:
- Only two user-facing modes: Light (`pearl`) and Dark (`twilight`). Keep the other theme ids valid in `validation.ts` so old backups import, but do not surface them.
- Add `Auto (follow system)` using `prefers-color-scheme`, as a third state of the existing toggle. Persist as `settings.theme` plus a new `settings.appearance: 'light' | 'dark' | 'auto'` (add to `UserSettings`, validator, `createEmptyState`).

## 2. UI work items (ordered)

1. **Material system.** Replace `.glass-card` / `.glass-chrome` with `.mat-thick`, `.mat-regular`, `.mat-thin`, `.mat-inset` per section 1.2. Keep the old class names as aliases to avoid a big-bang edit. Files: `src/index.css`, `src/components/ui/card.tsx`, `segmented-pill.tsx`, `modal.tsx`.
2. **Backdrop.** Rework `.frost-backdrop` so orbs are larger, more saturated, and slowly drift (already `auroraDrift`, 18–22s). Add a faint noise-free vignette. Respect `prefers-reduced-motion` (stop drift) and `prefers-reduced-transparency` (solid fallback already exists; verify it still reads well).
3. **Remove nested glass.** Audit `bg-cream-50/..` and `border-cream-300/..` inside cards in `TodayView`, `SettingsView`, `GroceriesView`, `SkinHairView`, `CalendarView`, `MoneyView`, `FinoraKpiBoard`. Replace with `.mat-inset` or plain tinted fills.
4. **Sidebar.** Thick material, 22px radius, selected item as a soft translucent blue pill (macOS style) instead of the solid black `pill-active`. Keep expiry badges and sync dot.
5. **Controls.** Buttons: filled System Blue primary, translucent secondary. Inputs: inset thin material, 1px inner shadow, blue focus ring (`0 0 0 3px rgba(0,122,255,0.35)`). Selects keep the inset chevron.
6. **Selected states.** Replace black `pill-active` in week strip, segmented pills, chips with accent-tinted glass in Light and white-tinted glass in Dark, so Dark mode does not get a harsh white block.
7. **Dark mode pass.** Check every view for contrast (WCAG AA). Known risks: `status-danger/warn` pills, amber alert banners, Recharts colours, Calendar weekend tint, KPI footer rows.
8. **Today layout.** Rows currently mix `lg:col-span-5/4/3` with a 3-up row below. Make heights equalise (`items-stretch`) and move low-value cards (Coming up) into one combined "Upcoming" card with Reminders using tabs, to cut visual noise.
9. **Calendar.** Add week and day views (currently month only). Show recurring instances with a subtle repeat glyph.
10. **Mobile.** Verify bottom dock, safe areas, 44px targets, and that heavy blur is reduced (`blur(20px)`) on coarse pointers for battery.
11. **Motion.** One orchestrated page entrance only (`.route-enter` exists). Remove hover-lift from static cards. Keep GSAP for count-ups, SegmentedPill, Modal.
12. **Icon wells.** Use consistent 30px tinted rounded-square icon wells for card headers (class `.icon-well` exists).
13. **Empty states.** Calm illustration or icon plus one action per view.

Acceptance for UI: screenshots of Today, Calendar, Money, Settings in Light and Dark at 1440px and 390px; visible colour through every card; no horizontal overflow; no console errors; Lighthouse accessibility 95+.

## 3. Logic improvements (ordered by risk)

### 3.1 Data safety (finish and harden)
- Run the pending migrations in Supabase **after a backup**: `supabase/migrations/20261224171500_expiry_dates_and_profile.sql` and `20261224174500_push_and_recurrence.sql`. Note: the app currently syncs the whole state as one JSONB snapshot (`sanctuary_snapshots`). The relational tables `groceries`, `skin_hair_products`, `push_subscriptions` exist in SQL but only `push_subscriptions` is written by the client. Decide: either keep snapshot-only and delete the unused relational tables from the migration, or migrate to per-table sync. Do not leave both.
- Conflict handling lives in `src/lib/cloudSync.ts` (`pushSnapshotToCloud` with `expectedUpdatedAt`) and `SanctuaryContext` (`syncStatus`, `performPush`). Missing: a **field-level merge** (today it is "use cloud" or "overwrite"). Implement a 3-way merge by id for arrays (habits, schedule, groceries, reminders, events, journal) using `updatedAt` per item, falling back to the conflict prompt. Add `updatedAt` to item types.
- The read-then-write check in `pushSnapshotToCloud` is not atomic. Replace with a Postgres RPC or an `UPDATE ... WHERE updated_at = $expected` returning row count.
- Add an IndexedDB or at least a second `localStorage` backup slot (last good state) before applying any cloud pull or import.
- Test matrix to run by hand: two devices editing offline, sign-out with unsynced edits (must keep cache), quota exceeded, newer schema version.

### 3.2 Auth and production readiness
- Move from the Clerk development instance (`enjoyed-mink-8728.clerk.accounts.dev`) to a production instance. Update Supabase Third-Party Auth and the `AS RESTRICTIVE` issuer in **every** RLS policy (search migrations for the issuer URL; centralise it in one SQL function or script so it changes in one place).
- Finora bridge: write SQL tests proving an unverified email and a second verified user cannot read another user's data via `get_finora_kpis` and `auto_link_finora_by_email`. Confirm `email_verified` claim is required.

### 3.3 Reminders, recurrence, notifications
- Recurrence is implemented in `src/lib/recurrence.ts` (`nextOccurrenceDate`, `expandEventsForMonth`). Gaps: no end date or count, no "skip this occurrence", no exceptions, bills are events not linked to Money. Add `recurrenceEnd?: string` and `skipDates?: string[]`.
- Reminders that are recurring reschedule on completion (see `toggleReminder`). Overdue recurring reminders skip missed cycles; decide whether to catch up.
- Web Push: client subscribe code is in `src/lib/push.ts` and the handler is in `public/sw.js`. **Nothing sends pushes yet.** Build a sender: a Supabase Edge Function or Cloudflare Worker cron that holds the VAPID private key, reads `sanctuary.push_subscriptions` and snapshots (or a small `due_notifications` table), and sends with the Web Push protocol. Remove dead subscriptions on HTTP 404/410. Generate VAPID keys; put the public key in `VITE_VAPID_PUBLIC_KEY` and the private key only in server secrets. iOS needs the PWA installed to the Home Screen.
- Local digest (`src/lib/notifications.ts`) only runs while a tab is open and uses `new Notification`. Prefer `registration.showNotification` for consistency.

### 3.4 Medicines
- Dose model is minimal (`doseLog`, `stockCount`, `refillThreshold`, `dosePerDay`, `scheduleTime`). Add: per-dose time slots, missed-dose detection, "taken at" timestamps, refill ETA (`stock / dosePerDay` days), and an adherence summary for the monthly review. Surface scheduled doses on Today as checkable rows.
- Medicine data is sensitive. Consider excluding it from Markdown exports by default and noting it in the privacy copy.

### 3.5 Search
- `src/lib/globalSearch.ts` does substring match over everything on each keystroke. Add debounce, ranking (title match above body match), and highlight. For large journals, build an in-memory inverted index once per state version.

### 3.6 Reviews
- `WeeklyReviewModal` and `MonthlyReviewModal` read live state. Add trend deltas versus the previous period, a streak heatmap, and a saved "review notes" field. Auto-open the weekly review on Sunday evening once (store `lastReviewShown`).

### 3.7 Money
- Two sources of truth exist: Finora KPIs and the Local Tracker. Recommended: keep Finora for linked users and show the Local Tracker only for users without a Finora link, so records cannot disagree. Do this only after the user confirms.

### 3.8 Code health
- `SanctuaryContext.tsx` is about 1,900 lines. Split into slices (`schedule`, `groceries`, `skinHair`, `money`, `settings`, `sync`) with a reducer or `useReducer` plus per-slice selectors so components stop re-rendering on unrelated changes.
- `TodayView.tsx` is about 1,300 lines. Extract `ScheduleCard`, `CheckinsCard`, `HabitsCard`, `RemindersCard`, `HeroCard`.
- Replace `getLocalDateKey()` captured in `useState` (frozen at mount) with a `useToday()` hook that updates at midnight. Today the app can show a stale "today" after midnight.
- Move magic thresholds (7 and 30 day expiry, 19:30 evening) into a `settings`-driven config.
- Add component tests (Testing Library) for `CommandPalette`, `GroceriesView`, `SettingsView` sync states. Current tests cover only `src/lib`.
- Add a CSP review: `index.html` allows `'unsafe-inline'` styles and Google Fonts. Self-host Inter to drop the Google dependency and tighten CSP.
- Bundle: `index-*.js` is about 560 kB. Lazy-load `TodayView`'s modals, `WeeklyReviewModal`, `MonthlyReviewModal`, `CommandPalette`.

### 3.9 Accessibility
- Modals use `useDialogFocus`; verify focus return and `aria-labelledby`. Alert banners use `role="status"`; urgent expiry should be `role="alert"` once per session only.
- Colour is never the only signal: expiry pills already carry text. Keep it.
- Respect `prefers-reduced-motion` for the aurora drift and GSAP count-ups.

## 4. Suggested order of work for the next agent

1. Re-run `npm run lint; npm test; npm run build`. Fix anything red.
2. Commit the uncommitted work on a branch (`feat/recurrence-push-search`), push, open a PR.
3. UI items 1–7 (material system, backdrop, sidebar, controls, selected states, dark pass). Screenshot Light and Dark.
4. Logic 3.1 (atomic push, backup slot, merge) and 3.8 `useToday`.
5. Logic 3.3 push sender, then 3.4 medicine slots.
6. Remaining UI items 8–13 and 3.5–3.7.

## 5. Uncommitted work to commit first

Added or changed since `c464498`:
- Removed: `src/components/layout/VantaBackdrop.tsx`, `src/lib/vantaThemes.ts`, `src/lib/__tests__/vantaThemes.test.ts`, `src/types/vanta.d.ts`; packages `three` and `vanta` uninstalled; `src/lib/motion.ts` reduced to motion helpers.
- New: `src/lib/recurrence.ts`, `src/lib/globalSearch.ts`, `src/lib/push.ts`, `src/components/widgets/MonthlyReviewModal.tsx`, `src/lib/__tests__/recurrenceAndSearch.test.ts`, `supabase/migrations/20261224174500_push_and_recurrence.sql`.
- Changed: `public/sw.js` (push handler), `src/types/index.ts` and `src/types/database.ts`, `src/lib/validation.ts`, `src/store/SanctuaryContext.tsx` (recurrence, dose log, restock), `CommandPalette`, `TodayView`, `CalendarView`, `SkinHairView`, `SettingsView`, `Sidebar`, `AppShell`, `AuthScreen`.
- `settings.vantaEffect` still exists in types and validation for backward compatibility with old backups. It is unused; remove it with a schema bump (`SCHEMA_VERSION` 4) and a migration step.

## 6. Commands

```powershell
npm run lint
npm test
npm run build
npm run dev        # http://localhost:5173
```

Deploy: pushing `main` triggers `.github/workflows/deploy.yml` (Cloudflare Workers, `Charan-Org`).

## 7. Open questions for the owner

- Remove the Local Tracker from Money, or keep it for users without Finora?
- Use `Auto (follow system)` appearance by default?
- Which push sender: Supabase Edge Function or Cloudflare Worker cron?
- Production Clerk domain name?
