import { UserButton } from '@clerk/react'
import gsap from 'gsap'
import { Menu, Pause, Play, Search, Settings, Timer } from 'lucide-react'
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CairnIllustration } from '@/components/illustrations/CairnIllustration'
import { ToastViewport } from '@/components/ui/toast'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { useToday } from '@/hooks/useToday'
import { calculateDayPillars } from '@/lib/gamification'
import { prefersReducedMotion } from '@/lib/motion'
import { maybeSendMorningDigest } from '@/lib/notifications'
import { routeHref } from '@/lib/router'
import { useAuth } from '@/store/AuthContext'
import { FocusProvider, useFocus } from '@/store/FocusContext'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { GrowthTab, NotebookTab, RouteId } from '@/types'
import { LenisProvider, useLenisControl } from './LenisProvider'
import { MobileNav } from './MobileNav'
import { ScrollProgressBar } from './ScrollProgressBar'
import { Sidebar } from './Sidebar'

const CommandPalette = lazy(() =>
  import('./CommandPalette').then((m) => ({ default: m.CommandPalette })),
)
const CreateModal = lazy(() =>
  import('./CreateModal').then((m) => ({ default: m.CreateModal })),
)
const ShortcutsModal = lazy(() =>
  import('./ShortcutsModal').then((m) => ({ default: m.ShortcutsModal })),
)
const WeeklyReviewModal = lazy(() =>
  import('@/components/widgets/WeeklyReviewModal').then((m) => ({ default: m.WeeklyReviewModal })),
)
const MonthlyReviewModal = lazy(() =>
  import('@/components/widgets/MonthlyReviewModal').then((m) => ({
    default: m.MonthlyReviewModal,
  })),
)

interface AppShellProps {
  activeRoute: RouteId
  onNavigate: (route: RouteId, tab?: NotebookTab | GrowthTab) => void
  children: ReactNode
}

const SHORTCUT_ROUTES: RouteId[] = [
  'today',
  'calendar',
  'groceries',
  'skin-hair',
  'wellness',
  'notebook',
  'money',
  'growth',
]

function AppShellInner({ activeRoute, onNavigate, children }: AppShellProps) {
  const { state, actions } = useSanctuary()
  const { configured, user } = useAuth()
  const { pause, resume } = useLenisControl()
  const focus = useFocus()
  const [createOpen, setCreateOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [monthlyOpen, setMonthlyOpen] = useState(false)
  const drawerRef = useRef<HTMLDivElement | null>(null)
  const drawerPanelRef = useRef<HTMLDivElement | null>(null)
  const todayKey = useToday()

  useEffect(() => {
    maybeSendMorningDigest(state)
  }, [state])

  const todayPillars = useMemo(
    () => calculateDayPillars(state, todayKey).pillars,
    [state, todayKey],
  )

  useDialogFocus({
    open: drawerOpen,
    containerRef: drawerRef,
    onClose: () => setDrawerOpen(false),
  })

  useLayoutEffect(() => {
    if (!drawerOpen || !drawerPanelRef.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        drawerPanelRef.current,
        { x: '-100%' },
        { x: '0%', duration: 0.28, ease: 'power3.out', clearProps: 'transform' },
      )
    })
    return () => ctx.revert()
  }, [drawerOpen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((prev) => !prev)
        return
      }
      const target = event.target as HTMLElement | null
      const tag = target?.tagName
      const typing =
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable
      if (typing) return

      if (event.key === '?' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault()
        setShortcutsOpen((prev) => !prev)
        return
      }

      if (event.altKey && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
        const digit = Number(event.key)
        if (digit >= 1 && digit <= SHORTCUT_ROUTES.length) {
          const next = SHORTCUT_ROUTES[digit - 1]
          if (next) {
            event.preventDefault()
            onNavigate(next)
          }
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onNavigate])

  useEffect(() => {
    if (!drawerOpen) return
    pause()
    return () => {
      resume()
    }
  }, [drawerOpen, pause, resume])

  return (
    <div className="relative min-h-screen">
      <div className="frost-backdrop" aria-hidden="true" />
      <div className="frost-grain" aria-hidden="true" />
      <ScrollProgressBar />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-cream-50 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-brown-700 focus:shadow-soft-lg"
      >
        Skip to content
      </a>

      <div className="flex min-h-screen">
        {/* Persistent frosted desktop Sidebar */}
        <Sidebar
          activeRoute={activeRoute}
          onNavigate={onNavigate}
          onOpenCreate={() => setCreateOpen(true)}
          onOpenSearch={() => setPaletteOpen(true)}
          collapsed={state.settings.sidebarCollapsed}
          onToggleCollapse={() =>
            actions.updateSettings({ sidebarCollapsed: !state.settings.sidebarCollapsed })
          }
        />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Compact mobile/tablet top bar */}
          <header className="sticky top-0 z-20 px-3 pt-3 sm:px-6 lg:hidden">
            <div className="glass-chrome flex items-center justify-between gap-2 rounded-full px-2.5 py-1.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-brown-700 hover:bg-cream-200/70 cursor-pointer"
                >
                  <Menu size={18} />
                </button>
                <a
                  href={routeHref('today')}
                  onClick={(e) => {
                    e.preventDefault()
                    onNavigate('today')
                  }}
                  className="flex items-center gap-1.5"
                >
                  <CairnIllustration pillars={todayPillars} size="sm" />
                  <span className="font-serif text-base font-medium text-brown-700">
                    Sthir
                  </span>
                </a>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label="Search commands"
                  title="Search (Ctrl+K)"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-brown-600 hover:bg-cream-200/70 cursor-pointer"
                >
                  <Search size={17} />
                </button>
                <a
                  href={routeHref('settings')}
                  onClick={(e) => {
                    e.preventDefault()
                    onNavigate('settings')
                  }}
                  aria-label="Settings"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-brown-600 hover:bg-cream-200/70"
                >
                  <Settings size={17} />
                </a>
                {configured && user ? (
                  <div className="flex h-8 w-8 items-center justify-center">
                    <UserButton appearance={{ elements: { avatarBox: 'h-7 w-7' } }} />
                  </div>
                ) : null}
              </div>
            </div>
          </header>

          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-[1380px] flex-1 px-3 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 focus:outline-none sm:px-6 sm:pb-12 sm:pt-5 lg:px-8 lg:pt-4"
          >
            {/* Active focus session bar — visible only while running/paused away from Today */}
            {focus.isSessionActive && activeRoute !== 'today' ? (
              <div className="mb-4 flex justify-center">
                <div className="glass-chrome inline-flex items-center gap-3 rounded-full py-1.5 pl-3.5 pr-2 shadow-soft-lg">
                  <button
                    type="button"
                    onClick={() => onNavigate('today')}
                    className="flex items-center gap-2 text-xs font-medium text-brown-700 hover:opacity-80 cursor-pointer"
                  >
                    <Timer
                      size={14}
                      className={focus.running ? 'text-[var(--accent-main)] animate-pulse' : 'text-[var(--ink-muted)]'}
                    />
                    <span className="font-metric text-sm font-semibold">{focus.formattedTime}</span>
                    {focus.sessionLabel.trim() ? (
                      <span className="max-w-[160px] truncate text-[var(--ink-muted)]">
                        {focus.sessionLabel}
                      </span>
                    ) : null}
                  </button>
                  <button
                    type="button"
                    onClick={focus.toggle}
                    aria-label={focus.running ? 'Pause focus session' : 'Resume focus session'}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent-main)] text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-deep)] cursor-pointer"
                  >
                    {focus.running ? <Pause size={12} /> : <Play size={12} className="ml-0.5" />}
                  </button>
                </div>
              </div>
            ) : null}
            {children}
          </main>
        </div>
      </div>

      {/* Tablet & Mobile slide-over Sidebar drawer */}
      {drawerOpen ? (
        <div
          ref={drawerRef}
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-brown-700/25 backdrop-blur-[2px] cursor-pointer"
          />
          <div ref={drawerPanelRef} className="relative z-10 h-full">
            <Sidebar
              activeRoute={activeRoute}
              onNavigate={onNavigate}
              onOpenCreate={() => setCreateOpen(true)}
              onOpenSearch={() => {
                setDrawerOpen(false)
                setPaletteOpen(true)
              }}
              isDrawer
              onCloseDrawer={() => setDrawerOpen(false)}
              onAfterNavigate={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <MobileNav
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        onOpenDrawer={() => setDrawerOpen(true)}
      />
      <Suspense fallback={null}>
        {paletteOpen ? (
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            onNavigate={onNavigate}
            onOpenCreate={() => setCreateOpen(true)}
            onOpenShortcuts={() => setShortcutsOpen(true)}
            onOpenReview={() => setReviewOpen(true)}
            onOpenMonthlyReview={() => setMonthlyOpen(true)}
          />
        ) : null}
        {reviewOpen ? (
          <WeeklyReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} />
        ) : null}
        {monthlyOpen ? (
          <MonthlyReviewModal open={monthlyOpen} onClose={() => setMonthlyOpen(false)} />
        ) : null}
        {shortcutsOpen ? (
          <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        ) : null}
        {createOpen ? (
          <CreateModal open={createOpen} onClose={() => setCreateOpen(false)} />
        ) : null}
      </Suspense>
      <ToastViewport />
    </div>
  )
}

export function AppShell(props: AppShellProps) {
  const { state } = useSanctuary()
  return (
    <FocusProvider>
      <LenisProvider enabled={state.settings.smoothScroll}>
        <AppShellInner {...props} />
      </LenisProvider>
    </FocusProvider>
  )
}
