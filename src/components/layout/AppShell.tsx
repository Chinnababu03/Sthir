import { UserButton } from '@clerk/react'
import { Menu, Settings, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { CairnIllustration } from '@/components/illustrations/CairnIllustration'
import { ToastViewport } from '@/components/ui/toast'
import { calculateDayPillars, getLocalDateKey } from '@/lib/gamification'
import { routeHref } from '@/lib/router'
import { useAuth } from '@/store/AuthContext'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { RouteId } from '@/types'
import { CreateModal } from './CreateModal'
import { LenisProvider, useLenisControl } from './LenisProvider'
import { MobileNav } from './MobileNav'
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

  const todayPillars = calculateDayPillars(state, getLocalDateKey()).pillars

  useEffect(() => {
    if (!drawerOpen) return
    pause()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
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

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-cream-50 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-brown-700 focus:shadow-soft-lg"
      >
        Skip to content
      </a>

      <div className="flex min-h-screen">
        {/* Persistent frosted desktop Sidebar (all 16 Daily + Classic routes) */}
        <Sidebar
          activeRoute={activeRoute}
          onNavigate={onNavigate}
          onOpenCreate={() => setCreateOpen(true)}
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
            className="mx-auto w-full max-w-[1380px] flex-1 px-3 pb-24 pt-4 sm:px-6 sm:pb-12 sm:pt-6 lg:px-8"
          >
            {children}
          </main>
        </div>
      </div>

      {/* Tablet & Mobile slide-over Sidebar drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-brown-700/25 backdrop-blur-[2px] cursor-pointer"
          />
          <div className="relative z-10 h-full">
            <Sidebar
              activeRoute={activeRoute}
              onNavigate={onNavigate}
              onOpenCreate={() => setCreateOpen(true)}
              isDrawer
              onAfterNavigate={() => setDrawerOpen(false)}
            />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="glass-chrome absolute -right-11 top-4 flex h-9 w-9 items-center justify-center rounded-full text-brown-700 cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>
        </div>
      ) : null}

      <MobileNav
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        onOpenDrawer={() => setDrawerOpen(true)}
      />
      <CreateModal open={createOpen} onClose={() => setCreateOpen(false)} />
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
