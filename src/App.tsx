import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { useLenisControl } from '@/components/layout/LenisProvider'
import { ErrorBoundary } from '@/components/ui/error-boundary'
import { TodayView } from '@/components/views/TodayView'
import { parseRouteHash, routeHref } from '@/lib/router'
import type { GrowthTab, NotebookTab, RouteId } from '@/types'

const ROUTE_TITLES: Record<RouteId, string> = {
  today: 'Today',
  wellness: 'Wellness',
  calendar: 'Calendar',
  groceries: 'Groceries',
  'skin-hair': 'Skin & Hair',
  notebook: 'Notebook',
  money: 'Money',
  growth: 'Growth',
  settings: 'Settings',
}

const WellnessView = lazy(() =>
  import('@/components/views/WellnessView').then((m) => ({ default: m.WellnessView })),
)
const CalendarView = lazy(() =>
  import('@/components/views/CalendarView').then((m) => ({ default: m.CalendarView })),
)
const GroceriesView = lazy(() =>
  import('@/components/views/GroceriesView').then((m) => ({ default: m.GroceriesView })),
)
const SkinHairView = lazy(() =>
  import('@/components/views/SkinHairView').then((m) => ({ default: m.SkinHairView })),
)
const NotebookView = lazy(() =>
  import('@/components/views/NotebookView').then((m) => ({ default: m.NotebookView })),
)
const MoneyView = lazy(() =>
  import('@/components/views/MoneyView').then((m) => ({ default: m.MoneyView })),
)
const GrowthView = lazy(() =>
  import('@/components/views/GrowthView').then((m) => ({ default: m.GrowthView })),
)
const SettingsView = lazy(() =>
  import('@/components/views/SettingsView').then((m) => ({ default: m.SettingsView })),
)

function ViewFallback() {
  return (
    <div className="space-y-4 py-4" aria-live="polite">
      <div className="glass-card h-10 w-52 animate-pulse rounded-2xl" />
      <div className="glass-card h-64 w-full animate-pulse rounded-3xl" />
    </div>
  )
}

interface RouterOutletProps {
  route: RouteId
  notebookTab: NotebookTab
  growthTab: GrowthTab
  onNavigate: (next: RouteId, tab?: NotebookTab | GrowthTab) => void
  onNotebookTab: (tab: NotebookTab) => void
  onGrowthTab: (tab: GrowthTab) => void
}

function RouterOutlet({
  route,
  notebookTab,
  growthTab,
  onNavigate,
  onNotebookTab,
  onGrowthTab,
}: RouterOutletProps) {
  const { scrollToTop } = useLenisControl()

  useEffect(() => {
    scrollToTop()
    document.title = `${ROUTE_TITLES[route] ?? 'Sthir'} — Sthir`
  }, [route, scrollToTop])

  switch (route) {
    case 'wellness':
      return <WellnessView />
    case 'calendar':
      return <CalendarView />
    case 'groceries':
      return <GroceriesView />
    case 'skin-hair':
      return <SkinHairView />
    case 'notebook':
      return <NotebookView activeTab={notebookTab} onTabChange={onNotebookTab} />
    case 'money':
      return <MoneyView />
    case 'growth':
      return <GrowthView activeTab={growthTab} onTabChange={onGrowthTab} />
    case 'settings':
      return <SettingsView />
    case 'today':
    default:
      return <TodayView onNavigate={onNavigate} />
  }
}

export function App() {
  const [parsed, setParsed] = useState(() => parseRouteHash(window.location.hash))
  const [notebookTab, setNotebookTab] = useState<NotebookTab>(parsed.notebookTab ?? 'journal')
  const [growthTab, setGrowthTab] = useState<GrowthTab>(parsed.growthTab ?? 'rules')

  useEffect(() => {
    const onHashChange = () => {
      const next = parseRouteHash(window.location.hash)
      setParsed(next)
      if (next.notebookTab) setNotebookTab(next.notebookTab)
      if (next.growthTab) setGrowthTab(next.growthTab)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = useCallback((next: RouteId, tab?: NotebookTab | GrowthTab) => {
    window.location.hash = routeHref(next, tab)
    setParsed({
      route: next,
      notebookTab: next === 'notebook' ? (tab as NotebookTab | undefined) : undefined,
      growthTab: next === 'growth' ? (tab as GrowthTab | undefined) : undefined,
    })
    if (next === 'notebook' && tab) setNotebookTab(tab as NotebookTab)
    if (next === 'growth' && tab) setGrowthTab(tab as GrowthTab)
  }, [])

  const handleNotebookTab = useCallback((tab: NotebookTab) => {
    setNotebookTab(tab)
    window.location.hash = routeHref('notebook', tab)
  }, [])

  const handleGrowthTab = useCallback((tab: GrowthTab) => {
    setGrowthTab(tab)
    window.location.hash = routeHref('growth', tab)
  }, [])

  return (
    <AppShell activeRoute={parsed.route} onNavigate={navigate}>
      <ErrorBoundary scope={parsed.route} key={parsed.route}>
        <Suspense fallback={<ViewFallback />}>
          <RouterOutlet
            route={parsed.route}
            notebookTab={notebookTab}
            growthTab={growthTab}
            onNavigate={navigate}
            onNotebookTab={handleNotebookTab}
            onGrowthTab={handleGrowthTab}
          />
        </Suspense>
      </ErrorBoundary>
    </AppShell>
  )
}

export default App
