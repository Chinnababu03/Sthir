import { UserButton } from '@clerk/react'
import gsap from 'gsap'
import { Menu, Search, Settings } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { CairnIllustration } from '@/components/illustrations/CairnIllustration'
import { ToastViewport } from '@/components/ui/toast'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { calculateDayPillars, getLocalDateKey } from '@/lib/gamification'
import { prefersReducedMotion } from '@/lib/motion'
import { routeHref } from '@/lib/router'
import { useAuth } from '@/store/AuthContext'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { RouteId } from '@/types'
import { CommandPalette } from './CommandPalette'
import { CreateModal } from './CreateModal'
import { FocusPill } from './FocusPill'
import { LenisProvider, useLenisControl } from './LenisProvider'
import { MobileNav } from './MobileNav'
import { ScrollProgressBar } from './ScrollProgressBar'
import { Sidebar } from './Sidebar'
import { VantaBackdrop } from './VantaBackdrop'

interface AppShellProps {
  activeRoute: RouteId
  onNavigate: (route: RouteId) => void
  children: ReactNode
}

function AppShellInner({ activeRoute, onNavigate, children }: AppShellProps) {
  const { state, actions } = useSanctuary()
  const { configured, user } = useAuth()
  const { pause, resume } = useLenisControl()
  const [createOpen, setCreateOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const drawerRef = useRef<HTMLDivElement | null>(null)
  const drawerPanelRef = useRef<HTMLDivElement | null>(null)

  const todayPillars = calculateDayPillars(state, getLocalDateKey()).pillars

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
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (!drawerOpen) return
    pause()
    return () => {
      resume()
    }
  }, [drawerOpen, pause, resume])

  return (
    <div className="relative min-h-screen">
      <VantaBackdrop
        theme={state.settings.theme}
        effect={state.settings.vantaEffect}
        surfaceStyle={state.settings.surfaceStyle}
      />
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
            className="mx-auto w-full max-w-[1380px] flex-1 px-3 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 focus:outline-none sm:px-6 sm:pb-12 sm:pt-6 lg:px-8"
          >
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
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={onNavigate}
        onOpenCreate={() => setCreateOpen(true)}
      />
      <CreateModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <FocusPill />
      <ToastViewport />
    </div>
  )
}

export function AppShell(props: AppShellProps) {
  const { state } = useSanctuary()
  return (
    <LenisProvider enabled={state.settings.smoothScroll}>
      <AppShellInner {...props} />
    </LenisProvider>
  )
}
