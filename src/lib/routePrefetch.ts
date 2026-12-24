import type { RouteId } from '@/types'

/** Canonical user-facing titles shared between desktop toolbar and document title. */
export const ROUTE_TITLES: Record<RouteId, string> = {
  today: 'Today',
  wellness: 'Wellness',
  calendar: 'Calendar',
  groceries: 'Groceries',
  'skin-hair': 'Skin & Hair',
  notebook: 'Notebook',
  money: 'Money',
  growth: 'Growth',
  unwind: 'Unwind',
  settings: 'Settings',
}

const ROUTE_LOADERS: Partial<Record<RouteId, () => Promise<unknown>>> = {
  wellness: () => import('@/components/views/WellnessView'),
  calendar: () => import('@/components/views/CalendarView'),
  groceries: () => import('@/components/views/GroceriesView'),
  'skin-hair': () => import('@/components/views/SkinHairView'),
  notebook: () => import('@/components/views/NotebookView'),
  money: () => import('@/components/views/MoneyView'),
  growth: () => import('@/components/views/GrowthView'),
  unwind: () => import('@/components/views/UnwindView'),
  settings: () => import('@/components/views/SettingsView'),
}

const prefetched = new Set<RouteId>()

/** Warm-loads a lazy route chunk once on hover/focus for instant Mac-native navigation. */
export function prefetchRoute(route: RouteId): void {
  if (prefetched.has(route)) return
  const loader = ROUTE_LOADERS[route]
  if (!loader) return
  prefetched.add(route)
  void loader().catch(() => {
    prefetched.delete(route)
  })
}
