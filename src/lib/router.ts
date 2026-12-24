import type { GrowthTab, NotebookTab, RouteId } from '@/types'

export const ROUTE_IDS: readonly RouteId[] = [
  'today',
  'wellness',
  'calendar',
  'groceries',
  'skin-hair',
  'notebook',
  'money',
  'growth',
  'unwind',
  'settings',
] as const

const ROUTE_SET = new Set<string>(ROUTE_IDS)

export interface ParsedRoute {
  route: RouteId
  notebookTab?: NotebookTab
  growthTab?: GrowthTab
}

const VALID_NOTEBOOK_TABS = new Set<NotebookTab>(['journal', 'books', 'goals'])
const VALID_GROWTH_TABS = new Set<GrowthTab>(['rules', 'forest', 'history'])

/**
 * Parses a location hash into one of the 9 clean canonical routes (8 main + Settings).
 * Redirects legacy/duplicate URLs (`dashboard`, `finance`, `journal`, `library`,
 * `goals`, `vision`, `rules`, `collections`, `history`) directly to their merged home.
 */
export function parseRouteHash(hash: string): ParsedRoute {
  const withoutPrefix = hash.replace(/^#\/?/, '')
  const [rawPath = '', rawQuery = ''] = withoutPrefix.split('?')
  const cleaned = rawPath.trim().toLowerCase()

  if (!cleaned) return { route: 'today' }

  // Backward-compatible redirects for merged duplicate views
  if (cleaned === 'dashboard') return { route: 'wellness' }
  if (cleaned === 'finance') return { route: 'money' }
  if (cleaned === 'journal') return { route: 'notebook', notebookTab: 'journal' }
  if (cleaned === 'library') return { route: 'notebook', notebookTab: 'books' }
  if (cleaned === 'goals' || cleaned === 'vision') return { route: 'notebook', notebookTab: 'goals' }
  if (cleaned === 'rules') return { route: 'growth', growthTab: 'rules' }
  if (cleaned === 'collections') return { route: 'growth', growthTab: 'forest' }
  if (cleaned === 'history') return { route: 'growth', growthTab: 'history' }

  if (ROUTE_SET.has(cleaned)) {
    const route = cleaned as RouteId
    if (rawQuery) {
      const params = new URLSearchParams(rawQuery)
      const requestedTab = params.get('tab')?.toLowerCase()
      if (route === 'notebook' && requestedTab && VALID_NOTEBOOK_TABS.has(requestedTab as NotebookTab)) {
        return { route, notebookTab: requestedTab as NotebookTab }
      }
      if (route === 'growth' && requestedTab && VALID_GROWTH_TABS.has(requestedTab as GrowthTab)) {
        return { route, growthTab: requestedTab as GrowthTab }
      }
    }
    return { route }
  }

  return { route: 'today' }
}

/** Formats a RouteId (and optional Notebook/Growth sub-tab) as a hash href. */
export function routeHref(
  route: RouteId,
  tab?: NotebookTab | GrowthTab,
): string {
  if ((route === 'notebook' || route === 'growth') && tab) {
    return `#/${route}?tab=${tab}`
  }
  return `#/${route}`
}
