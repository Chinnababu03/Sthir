# Sthir — Calm Life Planner

A calm, frosted-glass personal life planner for daily rhythm, wellness, skincare, notes, and ₹ money KPIs — built with React 19, TypeScript, Tailwind CSS v4, **GSAP**, **Lenis**, **Vanta.js** (`three@0.134.0`), Recharts, and optional Supabase Postgres sync. Configured for **India (`en-IN`, `₹ INR`, `DD/MM/YYYY`, Monday-first calendar)** and starts **completely clean with zero demo data**.

## Features

- **Indian Locale & Currency (`en-IN` / `₹ INR`)** — All currency values use Indian lakh/crore grouping (`₹1,50,000`, `₹1,25,00,000`), dates use `DD/MM/YYYY` / `en-IN` editorial formatting, and the calendar uses a Monday-first week.
- **Clean, Demo-Free Start** — Starts at Level 1 (`Seedling`, `0 XP`) with empty habits, goals, books, journal, vision board, and finance ledgers. Every widget includes a calm empty state.
- **7 Full-Surface Themes (Pearl Frost Default + Light & Dark)** — Switch the entire canvas, frosted glass cards, ink, shadows, and obsidian/accent pills between **Pearl** (default stone frost), **Meadow** (Japandi Sage), **Monsoon** (Rain Mist & Teal), **Sandalwood** (Day One Sepia & Chai), **Lotus** (Soft Blush), **Twilight** (Velvet Indigo Dark), and **Matcha Night** (Deep Pine Dark). Includes **4-zone Typography Studio** (`Fraunces` / `Cormorant Garamond` / `Outfit` display, `Plus Jakarta Sans` UI, `Newsreader` journal prose, `Outfit` tabular metrics) and **Frost Glass vs Solid Paper** surfaces.
- **Ambient Frost Backdrop (Vanta.js) + Smooth Scroll (Lenis) + Unified GSAP Motion** — Lazy-loaded, theme-tinted WebGL backdrop (`Fog` default, `Clouds`, `Waves`, or `Off` in Settings) layered over an instant CSS `.frost-backdrop` fallback. Automatically falls back on Solid Paper, reduced motion/transparency, hidden tabs, or WebGL unavailability, with explicit WebGL context disposal on teardown. `Lenis` inertial scrolling syncs to `gsap.ticker` and `ScrollTrigger.update` with ref-counted pause/resume for stacked overlays. **GSAP** powers 100% of animations (zero `framer-motion` runtime dependency), including Hero Cairn drop-in/pointer parallax, count-up `%` and `₹` balances, segmented bar reveals, and classic dashboard widgets.
- **Unified Collapsible Frosted Sidebar (8 Zero-Duplicate Screens + Settings)** — Desktop persistent collapsible sidebar (`w-60` ↔ `w-[76px]`, persisted in `settings.sidebarCollapsed`) plus mobile top bar, bottom dock, and slide-over drawer. Every duplicate classic screen is cleanly merged with zero lost features (legacy hashes redirect automatically):
  - **Today** (`today`) — Cairn hero + breathing float, Mon–Sun week strip, Schedule, Trackers, Water droplets, Mood/Energy, Skin & Hair preview, Coming up, Reminders, Habits.
  - **Wellness** (`wellness`) — Sleep, Breathing timer, Workout, Meditation, Reading, Consistency heatmap, and Life Balance radar (merged from classic Dashboard).
  - **Calendar** (`calendar`) — Spacious Monday-first monthly grid, events modal, highlights.
  - **Groceries** (`groceries`) — Categorized pantry checklist + clear checked.
  - **Skin & Hair** (`skin-hair`) — Weekly AM/PM/Hair routine + Products shelf.
  - **Notebook** (`notebook`) — Tabbed `Journal` · `Books & Notes` · `Vision & Goals`.
  - **Money** (`money`) — Indian `₹` monthly income, left this month, category bar, quick logger, monthly bills, weekly bar chart, plus merged editable **Savings Target** and **No-spend day streak**.
  - **Growth** (`growth`) — Tabbed `Rules` · `Forest & Badges` · `Activity`.
  - Plus **`+ Create`** quick-entry modal, 7-theme 1-click swatches, `Settings`, and Clerk account menu.
- **Local-First Persistence + Optional Supabase Cloud Sync (Schema v3)** — Schema-validated `localStorage` (`sanctuary:state:v2:<userId>`) works offline immediately with automatic v2→v3 migration, `clearOnSignOut` option for shared devices, and read-only downgrade protection when a cloud snapshot has a newer `schema_version`.

## Authentication (Clerk + Google Sign-In)

Sthir uses **Clerk** (`@clerk/react`) for authentication — completely isolated from Finora's Supabase Auth and immune to Supabase's built-in email rate limits.

- Prebuilt **Sign In / Create Account** screens with **Google Sign-In**, Email + Password (min 8 chars + HIBP breach check), Email Verification Code, and `<UserButton />` profile menu.
- Guests can click **Continue locally without an account** anytime.
- Per-user local storage isolation (`sanctuary:state:v2:<clerkUserId>` or `:guest`).
- Clerk dev domain for Supabase Third-Party Auth: `enjoyed-mink-8728.clerk.accounts.dev` (configured with `role: "authenticated"` session claim).
- **Production checklist:** Before switching from `pk_test_` to `pk_live_`, add your production Clerk issuer domain (`https://clerk.<your-domain>`) to Supabase Third-Party Auth and the `AS RESTRICTIVE` RLS issuer check.

## Database Setup (Supabase — Isolated `sanctuary` Schema)

> **Zero collision with other apps:** Every table, index, trigger, and function lives inside the dedicated **`sanctuary`** Postgres schema — nothing is created in `public`.

1. **Apply the initial schema** [20261221144000_init_sanctuary.sql](file:///e:/Code/Antigravity/life-planner/supabase/migrations/20261221144000_init_sanctuary.sql) in Supabase **SQL Editor** (or `npx supabase db push`).
2. **Apply the Clerk Third-Party Auth migration** [20261221153000_clerk_third_party_auth.sql](file:///e:/Code/Antigravity/life-planner/supabase/migrations/20261221153000_clerk_third_party_auth.sql) (switches user IDs to `text` for Clerk `sub` claims + adds `AS RESTRICTIVE` issuer policies).
3. **Add Clerk as a Third-Party Auth provider** in **Supabase Dashboard → Authentication → Sign In / Providers → Third-Party Auth → Add Clerk**, entering domain `enjoyed-mink-8728.clerk.accounts.dev`.
4. **Expose the `sanctuary` schema** in **Supabase Dashboard → Settings → Integrations → Data API → Exposed schemas** by adding `sanctuary`.
5. **Configure `.env.local`** (see `.env.example`):
   ```bash
   VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   ```
   > Never place `CLERK_SECRET_KEY` or Supabase `service_role` keys in frontend env files.

### Schema Tables (`sanctuary.*`)

`profiles`, `habits`, `habit_logs`, `daily_checkins`, `goals`, `books`, `journal_entries`, `vision_items`, `finance_entries` (`amount_inr`), `activity_events`, and `sanctuary_snapshots`.

## Security Boundaries

- **Isolated Schema, RLS & Finora KPI Bridge**: Zero privileges for `anon`/`public` on the `sanctuary` schema or tables; RLS enabled on every table with `TO authenticated`, `(select auth.jwt()->>'sub') = user_id` (or `id`), `AS RESTRICTIVE` Clerk issuer (`iss`) policies, and explicit `USING` + `WITH CHECK` on `UPDATE`. Read-only cross-schema access to Finora's `public` schema runs exclusively through `sanctuary.get_finora_kpis(text)` (`SECURITY DEFINER`, `STABLE`, `SET search_path = ''`, strict `YYYY-MM` regex, revoked from `public`/`anon`, mapped strictly via `sanctuary.finora_links`).
- **XSS Prevention**: Zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function`. Optional Vision Board image URLs are restricted strictly to `https://` without embedded credentials (`sanitizeImageUrl`) with `referrerPolicy="no-referrer"`.
- **Backup & Cloud Import Validation**: Both JSON file imports (capped at `1 MB` before reading, verified to match a Sthir backup structure via `isLikelySanctuaryBackup`) and pulled Supabase snapshots pass through `validateSanctuaryState` with explicit field allowlisting and numeric clamping. DB snapshots enforce a matching `1 MB` JSONB size `CHECK` constraint.
- **Security Headers & CSP**: Configured in both `index.html` and `public/_headers` (enforcing HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, and `frame-ancestors 'none'`). Pin exact Clerk/Supabase hostnames before production launch.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server with HMR |
| `npm run build` | Type-check (`tsc -b`) and produce production build in `dist/` |
| `npm run lint` | Run Oxlint across the repository |
| `npm test` | Run Vitest unit, locale, and security validation tests |
| `npm run preview` | Preview the production bundle locally |
| `npm run deploy` | Build (`dist/`) and deploy to Cloudflare Workers (`Charan-Org`) |

## Live Deployment

Hosted on Cloudflare Workers Static Assets inside **Charan-Org**:
**https://sanctuary.charan-org.workers.dev**

After deploying, ensure `https://sanctuary.charan-org.workers.dev` is listed in **Clerk Dashboard → Redirect URLs** (already configured for the dev instance).
