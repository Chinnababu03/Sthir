# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-12-21] TypeScript uses `verbatimModuleSyntax` and `erasableSyntaxOnly`**
   Do instead: always use `import type` for type-only imports and union/`as const` types instead of `enum` or parameter properties.
2. **[2026-12-21] Oxlint enforces React Compiler rules (`set-state-in-effect`, `purity`)**
   Do instead: update derived timer/duration state in event handlers or interval callbacks, and initialize `new Date()` lazily via `useState(() => new Date())` instead of calling it bare during render.
3. **[2026-12-21] Keep `SanctuaryContext` actions identity stable**
   Do instead: read latest state via `stateRef.current` inside callbacks like `exportBackupJson` so `actions` memo does not churn on every state update and reset timers.

## Shell & Command Reliability
1. **[2026-12-21] Sandbox blocks npm registry network, Wrangler config dir (`xdg.config`), and external `.agents` scripts**
   Do instead: run `npm install` and `npx wrangler ...` with `BypassSandbox: true`; run lint, test, and build inside the sandbox.
2. **[2026-12-21] Always deploy Sanctuary to Cloudflare account `Charan-Org` (`76eeb0cd019d11fe9455fc152053cf07`)**
   Do instead: keep `account_id` pinned in `wrangler.jsonc` and use `npm run deploy` (`https://sanctuary.charan-org.workers.dev`).
3. **[2026-12-21] Avoid recursive `Get-ChildItem -Depth 2` at root when `node_modules` exists**
   Do instead: list explicit folders (`src, docs, public`) with `Get-ChildItem -Recurse -File`.

## Domain Behavior Guardrails
1. **[2026-12-24] macOS Liquid Glass optical material + GPU-safe performance**
   Do instead: keep Pearl canvas at `#f5f5f7`, lead fonts with Apple SF Pro (`-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text'`), use GPU-free linear sheen on `.frost-grain` (no live SVG `<feTurbulence>`), gate `VantaBackdrop` via `isVantaCapableDevice()` (`capableDevice` prop on `shouldEnableVanta`), split `motion-vendor` (`gsap`/`lenis`) in `vite.config.ts`, and warm-load lazy views with `prefetchRoute(id)` on hover/focus.
2. **[2026-12-22] Full-surface Frost UI + Vanta (`three@0.134.0`) + Lenis + GSAP (zero `framer-motion`)**
   Do instead: keep `VantaBackdrop` on explicit props (`theme`, `effect`, `surfaceStyle`) so `AuthScreen` uses fixed `pearl` + `fog`. Always dispose Vanta with `destroy()` + `renderer.forceContextLoss()`/`dispose()` + `createCancelGuard()`. Gate CSS `scroll-behavior: smooth` behind `html.native-smooth-scroll` when Lenis is off, and ref-count `pause()`/`resume()` across `Modal`, mobile drawer, and `ToastViewport` level-up dialogs. Scope Cairn GSAP selectors strictly to `[data-cairn="hero"]`.
1. **[2026-12-22] Vanta.js dist files are double-wrapped webpack UMD bundles under Vite 8**
   Do instead: unwrap dynamic imports with `resolveVantaFactory(rawMod)` (`mod`, `mod.default`, or `mod.default.default`) in `src/lib/motion.ts` and warn via `console.warn` on failure instead of silently swallowing errors.
2. **[2026-12-22] Clean 8-screen zero-duplicate architecture with backward-compatible hash redirects**
   Do instead: keep canonical routes to `today`, `wellness`, `calendar`, `groceries`, `skin-hair`, `notebook`, `money`, `growth`, `settings`. Redirect legacy `#/dashboard`→`wellness`, `#/finance`→`money`, `#/journal|library|goals|vision`→`notebook`, `#/rules|collections|history`→`growth`.
3. **[2026-12-22] Finora KPI bridge stays read-only inside `sanctuary` (`finora_links` + `get_finora_kpis`)**
   Do instead: never modify Finora's `public.*` tables or RLS. Resolve `finora_user_id` strictly from admin-managed `sanctuary.finora_links` inside `SECURITY DEFINER` RPC with `SET search_path = ''`, Clerk issuer check, `YYYY-MM` regex, and `REVOKE ALL FROM public, anon`. Keep `MoneyView` toggle (`Finora KPIs | Local Tracker`) so unlinked users never hit errors.
4. **[2026-12-22] Pure ambient `.d.ts` declarations only**
   Do instead: never mix `export interface` with `declare module '...'` in the same `.d.ts` file (TypeScript treats the whole file as a module and ignores the ambient declarations). Export shared types like `VantaEffectInstance` from `src/lib/motion.ts`.
3. **[2026-12-22] Unified 16-route Sidebar keeps ALL Daily (v3) and Classic views standalone**
   Do instead: never alias `dashboard`, `goals`, `journal`, `library`, `finance`, or `vision` away in `src/lib/router.ts`. Use strict `typeof val === 'boolean'` (not `Boolean(val)`) for boolean settings in `validation.ts`.
4. **[2026-12-21] Always use Indian locale (`en-IN`, `₹ INR`, `DD/MM/YYYY`, Monday-first week)**
   Do instead: format currency with `formatINR()` and dates with `src/lib/format.ts` helpers; never hardcode `$` or `en-US`.
2. **[2026-12-21] Keep Sanctuary isolated in the `sanctuary` Postgres schema with Clerk Third-Party Auth**
   Do instead: keep all Supabase tables/policies inside `sanctuary.*` using `text` user IDs, `(select auth.jwt()->>'sub')`, and `AS RESTRICTIVE` issuer checks for Clerk (`enjoyed-mink-8728.clerk.accounts.dev`). Scope the JS client with `db: { schema: 'sanctuary' }` and `accessToken: () => session.getToken()`.
3. **[2026-12-21] `@clerk/react` 6.x uses `routing="hash" | "path"` (not `"virtual"`)**
   Do instead: pass `routing="hash"` on `<SignIn />` / `<SignUp />` inside `AuthScreen.tsx` and keep `CLERK_SECRET_KEY` out of client bundles.
3. **[2026-12-21] Start clean with zero demo data (`createEmptyState()`)**
   Do instead: keep all lists empty on fresh load (`sanctuary:state:v2`), avoid fake names or sample entries, and render calm empty states in every widget/view.
4. **[2026-12-21] Preserve calm-first editorial identity (`docs/PRD.md`)**
   Do instead: keep sound chimes opt-in (off by default), avoid aggressive red alerts or leaderboards, and wrap Framer Motion root in `<MotionConfig reducedMotion="user">`.
5. **[2026-12-21] Untrusted JSON & URLs must go through `src/lib/validation.ts`**
   Do instead: validate imports with `MAX_IMPORT_BYTES` before reading text, rebuild state via explicit allowlisting in `validateSanctuaryState`, and sanitize image URLs with `sanitizeImageUrl`.

## User Directives
1. **[2026-12-21] Follow strict skill phase order with security, tests, and docs**
   Do instead: run napkin first/last, maintain design tokens, run security review & tests before completing, and keep `README.md` + CI updated.
