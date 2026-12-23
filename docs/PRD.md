# Life Planner — Product Requirements Document

## 1. Overview

**Product name:** Sanctuary (working name, see `Sidebar.tsx`)
**Type:** Personal life planning web application
**Current stage:** Visual + interaction foundation (frontend-only, local state, sample data)

Sanctuary is a personal digital space that brings routines, habits, goals, reading, mood, sleep, and reflection into one calm, visually premium dashboard. It is designed to feel like a journal and lifestyle sanctuary rather than a productivity/admin tool.

## 2. Problem Statement

Most personal planning tools (Notion, Todoist, habit trackers) are either too generic (task lists, no personality) or too clinical (charts, metrics, SaaS aesthetics). People who want to build consistent routines and reflect on their life holistically don't have a single calm space that is both functional and emotionally pleasant to open every morning.

## 3. Target User

A single persona for v1: an individual (e.g. "Maya") who wants to:
- Track daily habits, sleep, hydration, workouts, mood, meditation, skincare
- Keep light personal goals and a reading list
- Look at a vision board for motivation
- Feel a sense of calm and progress, not pressure or clutter

Not built for: teams, multi-user accounts, enterprise, or power-user task management (no sub-tasks, recurring complex rules, etc. at this stage).

## 4. Current Scope (Implemented)

| Area | Status |
|---|---|
| App shell (sidebar, mobile nav, responsive layout) | ✅ Built |
| Dashboard hero with illustrated landscape + greeting + daily progress ring | ✅ Built |
| Habit tracker (7 habits, toggleable) | ✅ Built, local state |
| Hydration widget (tap-to-fill glasses) | ✅ Built, local state |
| Workout widget (progress ring, sample data) | ✅ Built, static |
| Sleep widget (dark lavender night card, weekly bars) | ✅ Built, static |
| Meditation widget | ✅ Built, static |
| Reading widget | ✅ Built, static |
| Skincare widget (AM/PM routine) | ✅ Built, static |
| Forest gamification widget (tree illustration, level, XP bar) | ✅ Built, static w/ entrance animation |
| Breathing widget (duration selector, start/pause, animated circles) | ✅ Built, functional timer |
| Mood widget (5-option selector) | ✅ Built, local state |
| Consistency heatmap (35-day grid) | ✅ Built, static |
| Life Balance radar chart (Body/Mind/Relationships/Growth) | ✅ Built, static (Recharts) |
| Goals widget (progress bars) | ✅ Built, static |
| Vision Board widget (color-block collage) | ✅ Built, static |
| Illustrated wooden bookshelf | ✅ Built, static |

**Explicitly out of scope for v1:** backend, authentication, data persistence, AI features, subscriptions, notifications, multi-page routing (sidebar items other than Dashboard are visual-only placeholders).

## 5. Design Principles (keep for all future work)

1. **Calm over stimulating.** Motion and color should soothe, not demand attention.
2. **Editorial, not administrative.** Serif headings, warm neutrals, generous whitespace — never a dense admin-panel look.
3. **Widgets stay independent.** Every dashboard card is a self-contained component with its own data shape, so features can be added without touching others.
4. **Real interactions, light logic.** Interactive elements (toggles, counters, timers) should feel responsive even before there's a backend.
5. **No feature creep.** New modules should be added deliberately (see roadmap), not bolted on ad hoc.

## 6. Success Criteria for v1 (already met)

- Every widget renders with realistic sample data and no layout overflow at desktop/tablet/mobile widths.
- `npm run build` produces a clean TypeScript build.
- Core interactive widgets (habits, hydration, breathing, mood) work via local React state.
- Visual language is consistent across all widgets (color tokens, radii, shadows, typography).

## 7. Known Gaps / Risks

- **No persistence** — refreshing the page resets all local state (habit toggles, water count, mood, breathing).
- **Sidebar is mostly decorative** — only Dashboard is a real route; other nav items don't navigate anywhere yet.
- **Bundle size** — single JS chunk is ~760KB (Recharts + Framer Motion pull weight); not yet code-split.
- **No tests** — no unit/visual regression coverage exists yet.
- **Accessibility** — icon-only interactive elements (habit chips, mood icons) have partial `aria-label` coverage; needs an audit pass.

See `docs/UPGRADE_ROADMAP.md` for how these gaps and new features should be sequenced.
