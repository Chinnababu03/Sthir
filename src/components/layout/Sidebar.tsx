import { UserButton } from '@clerk/react'
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  HeartPulse,
  Home,
  IndianRupee,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  NotebookText,
  Plus,
  Search,
  Settings,
  ShoppingBasket,
  Sparkles,
  Sun,
  WifiOff,
  Wind,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { CairnIllustration } from '@/components/illustrations/CairnIllustration'
import { useToday } from '@/hooks/useToday'
import { getExpiringAlerts } from '@/lib/expiry'
import { calculateDayPillars } from '@/lib/gamification'
import { getRefillAlerts } from '@/lib/recurrence'
import { prefetchRoute } from '@/lib/routePrefetch'
import { routeHref } from '@/lib/router'
import { cn } from '@/lib/utils'
import { useAuth } from '@/store/AuthContext'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { AppearanceMode, RouteId } from '@/types'

interface NavItem {
  id: RouteId
  label: string
  icon: typeof Home
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    label: 'Daily',
    items: [
      { id: 'today', label: 'Today', icon: Home },
      { id: 'calendar', label: 'Calendar', icon: Calendar },
      { id: 'groceries', label: 'Groceries', icon: ShoppingBasket },
      { id: 'skin-hair', label: 'Skin & Hair', icon: Droplets },
    ],
  },
  {
    label: 'Life & Growth',
    items: [
      { id: 'wellness', label: 'Wellness', icon: HeartPulse },
      { id: 'notebook', label: 'Notebook', icon: NotebookText },
      { id: 'money', label: 'Money', icon: IndianRupee },
      { id: 'growth', label: 'Growth', icon: Sparkles },
      { id: 'unwind', label: 'Unwind', icon: Wind },
    ],
  },
]

interface SidebarProps {
  activeRoute: RouteId
  onNavigate: (route: RouteId) => void
  onOpenCreate: () => void
  onOpenSearch?: () => void
  collapsed?: boolean
  onToggleCollapse?: () => void
  onAfterNavigate?: () => void
  isDrawer?: boolean
  onCloseDrawer?: () => void
}

export function Sidebar({
  activeRoute,
  onNavigate,
  onOpenCreate,
  onOpenSearch,
  collapsed = false,
  onToggleCollapse,
  onAfterNavigate,
  isDrawer = false,
  onCloseDrawer,
}: SidebarProps) {
  const { state, actions, meta } = useSanctuary()
  const { configured, user, signOut, leaveGuestMode } = useAuth()
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )
  useEffect(() => {
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])
  const todayKey = useToday()
  const todayPillars = useMemo(
    () => calculateDayPillars(state, todayKey).pillars,
    [state, todayKey],
  )
  const expiryBadges = useMemo(() => {
    const alerts = getExpiringAlerts(state, todayKey)
    const groceryAlerts = alerts.filter((a) => a.kind === 'grocery')
    const productAlerts = alerts.filter((a) => a.kind === 'product')
    const refills = getRefillAlerts(state.skinHair.products)
    return {
      groceries: {
        count: groceryAlerts.length,
        hasExpired: groceryAlerts.some((a) => a.tone === 'expired'),
      },
      'skin-hair': {
        count: productAlerts.length + refills.length,
        hasExpired:
          productAlerts.some((a) => a.tone === 'expired') || refills.some((r) => r.outOfStock),
      },
    }
  }, [state, todayKey])

  const isCompact = collapsed && !isDrawer
  const appearance = state.settings.appearance ?? 'auto'

  function cycleAppearance() {
    const order: AppearanceMode[] = ['light', 'dark', 'auto']
    const next = order[(order.indexOf(appearance) + 1) % order.length] ?? 'auto'
    actions.updateSettings({
      appearance: next,
      theme: next === 'dark' ? 'twilight' : 'pearl',
    })
  }

  function handleNav(id: RouteId) {
    onNavigate(id)
    onAfterNavigate?.()
  }

  async function handleSignOut() {
    if (state.settings.clearOnSignOut) {
      actions.clearLocalCache()
    }
    await signOut()
  }

  return (
    <aside
      className={cn(
        'glass-chrome flex shrink-0 flex-col transition-[width] duration-200',
        isDrawer
          ? 'h-full w-72 max-w-[85vw] gap-5 border-r px-4 py-5'
          : cn(
              'sticky top-3 my-3 ml-3 hidden h-[calc(100vh-1.5rem)] gap-4 rounded-[22px] py-5 lg:flex',
              isCompact ? 'w-[74px] px-2.5' : 'w-[244px] px-3.5',
            ),
      )}
    >
      {/* Brand + Level + Collapse */}
      <div className={cn('flex items-center gap-2', isCompact ? 'flex-col' : 'justify-between px-1')}>
        <a
          href={routeHref('today')}
          onClick={(e) => {
            e.preventDefault()
            handleNav('today')
          }}
          aria-label="Sthir home"
          className={cn('flex items-center gap-2 rounded-xl', isCompact && 'justify-center')}
        >
          <CairnIllustration pillars={todayPillars} size="sm" />
          {!isCompact ? (
            <span className="font-serif text-lg font-medium text-brown-700">Sthir</span>
          ) : null}
        </a>

        <div className="flex items-center gap-1.5">
          {!isCompact ? (
            <span className="font-metric rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-deep)]">
              Lv {meta.levelInfo.level}
            </span>
          ) : null}
          {isDrawer && onCloseDrawer ? (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-brown-600 hover:bg-cream-200/70 hover:text-brown-700 cursor-pointer"
            >
              <X size={18} />
            </button>
          ) : null}
          {!isDrawer && onToggleCollapse ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              className="flex h-7 w-7 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-cream-200/70 hover:text-brown-700 cursor-pointer"
            >
              {isCompact ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>
          ) : null}
        </div>
      </div>

      {/* Quick Create & Command Search */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => {
            onOpenCreate()
            onAfterNavigate?.()
          }}
          title={isCompact ? 'Create entry' : undefined}
          aria-label="Create entry"
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent-main)] text-sm font-medium text-cream-50 shadow-soft transition-colors hover:bg-[var(--accent-deep)] cursor-pointer',
            isCompact ? 'mx-auto h-10 w-10 p-0' : 'px-4 py-2.5',
          )}
        >
          <Plus size={16} />
          {!isCompact ? <span>Create</span> : null}
        </button>

        {onOpenSearch ? (
          <button
            type="button"
            onClick={onOpenSearch}
            title={isCompact ? 'Search (Ctrl+K)' : undefined}
            aria-label="Open command palette"
            className={cn(
              'flex w-full items-center rounded-2xl border border-cream-300/70 bg-cream-50/55 text-xs text-[var(--ink-muted)] transition-colors hover:bg-cream-50/85 hover:text-brown-700 cursor-pointer',
              isCompact ? 'mx-auto h-9 w-9 justify-center p-0' : 'justify-between gap-2 px-3 py-2',
            )}
          >
            <span className="flex items-center gap-2">
              <Search size={14} className="shrink-0" />
              {!isCompact ? <span>Search…</span> : null}
            </span>
            {!isCompact ? (
              <kbd className="rounded-md border border-cream-300/80 bg-cream-100/80 px-1.5 py-0.5 font-sans text-[10px] font-medium text-[var(--ink-muted)]">
                ⌘K
              </kbd>
            ) : null}
          </button>
        ) : null}
      </div>

      {/* Grouped macOS Sidebar navigation with idle/hover chunk prefetching */}
      <nav
        data-lenis-prevent
        aria-label="Main navigation"
        className="flex flex-1 flex-col gap-4 overflow-y-auto pr-0.5"
      >
        {navGroups.map((group) => (
          <div key={group.label} className="space-y-1">
            {!isCompact ? (
              <p className="px-3 pb-0.5 text-[10.5px] font-semibold tracking-wide text-[var(--ink-muted)]/85">
                {group.label}
              </p>
            ) : null}
            <div className="flex flex-col gap-0.5">
              {group.items.map(({ id, label, icon: Icon }) => {
                const active = activeRoute === id
                const badge =
                  id === 'groceries'
                    ? expiryBadges.groceries
                    : id === 'skin-hair'
                      ? expiryBadges['skin-hair']
                      : null
                const badgeActive = badge && badge.count > 0
                return (
                  <a
                    key={id}
                    href={routeHref(id)}
                    title={
                      isCompact
                        ? badgeActive
                          ? `${label} (${badge.count} expiring)`
                          : label
                        : undefined
                    }
                    aria-current={active ? 'page' : undefined}
                    onMouseEnter={() => prefetchRoute(id)}
                    onFocus={() => prefetchRoute(id)}
                    onClick={(e) => {
                      e.preventDefault()
                      handleNav(id)
                    }}
                    className={cn(
                      'relative flex items-center rounded-xl text-[13.5px] transition-all duration-150',
                      isCompact ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2',
                      active
                        ? 'pill-active font-medium shadow-soft'
                        : 'text-brown-600 hover:bg-cream-200/65 hover:text-brown-700',
                    )}
                  >
                    <Icon size={16.5} strokeWidth={active ? 2.2 : 1.75} className="shrink-0" />
                    {!isCompact ? <span className="min-w-0 flex-1 truncate">{label}</span> : null}
                    {badgeActive ? (
                      isCompact ? (
                        <span
                          aria-label={`${badge.count} expiring`}
                          className={cn(
                            'absolute right-1.5 top-1.5 h-2 w-2 rounded-full',
                            badge.hasExpired ? 'bg-rose-500' : 'bg-amber-500',
                          )}
                        />
                      ) : (
                        <span
                          title={`${badge.count} expired or expiring soon`}
                          className={cn(
                            'font-metric inline-flex min-w-[20px] shrink-0 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none',
                            active
                              ? 'bg-white/20 text-current'
                              : badge.hasExpired
                                ? 'status-danger'
                                : 'status-warn',
                          )}
                        >
                          {badge.count}
                        </span>
                      )
                    ) : null}
                  </a>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Compact unified Finora-style footer: Settings + Light/Dark toggle, then Profile bar */}
      <div className="space-y-2 border-t border-cream-300/55 pt-3">
        {!isOnline && !isCompact ? (
          <div
            role="status"
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/12 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300"
          >
            <WifiOff size={12} className="shrink-0" />
            <span className="truncate">Offline · saved on device</span>
          </div>
        ) : null}
        <div className={cn('flex items-center gap-1.5', isCompact && 'flex-col')}>
          <a
            href={routeHref('settings')}
            title={isCompact ? 'Settings' : undefined}
            aria-current={activeRoute === 'settings' ? 'page' : undefined}
            onMouseEnter={() => prefetchRoute('settings')}
            onFocus={() => prefetchRoute('settings')}
            onClick={(e) => {
              e.preventDefault()
              handleNav('settings')
            }}
            className={cn(
              'flex items-center rounded-xl text-[13.5px] transition-all duration-150',
              isCompact ? 'justify-center px-2 py-2.5' : 'min-w-0 flex-1 gap-2.5 px-3 py-2',
              activeRoute === 'settings'
                ? 'pill-active font-medium shadow-soft'
                : 'text-brown-600 hover:bg-cream-200/65 hover:text-brown-700',
            )}
          >
            <Settings size={16.5} strokeWidth={activeRoute === 'settings' ? 2.2 : 1.75} className="shrink-0" />
            {!isCompact ? <span className="truncate">Settings</span> : null}
          </a>

          <button
            type="button"
            onClick={cycleAppearance}
            aria-label={`Appearance: ${appearance}. Tap to cycle Light, Dark, Auto`}
            title={`Appearance: ${appearance} (click for Light / Dark / Auto)`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cream-300/70 bg-cream-50/50 text-brown-600 transition-colors hover:bg-cream-200/70 hover:text-brown-700 cursor-pointer"
          >
            {appearance === 'dark' ? (
              <Moon size={15.5} />
            ) : appearance === 'light' ? (
              <Sun size={15.5} />
            ) : (
              <Monitor size={15.5} />
            )}
          </button>
        </div>

        {configured && user ? (
          <div
            className={cn(
              'flex items-center rounded-xl bg-cream-200/55 border border-cream-300/50',
              isCompact ? 'justify-center p-1.5' : 'justify-between gap-2 px-2.5 py-2',
            )}
          >
            <div className="relative flex min-w-0 items-center gap-2">
              <div className="relative shrink-0">
                <UserButton appearance={{ elements: { avatarBox: 'h-7 w-7' } }} />
                <span
                  title={
                    meta.syncStatus.phase === 'conflict'
                      ? 'Sync conflict — review in Settings'
                      : meta.syncStatus.phase === 'error'
                        ? 'Sync failed — retry in Settings'
                        : meta.syncStatus.phase === 'syncing'
                          ? 'Syncing…'
                          : meta.syncStatus.phase === 'pending'
                            ? 'Unsynced changes pending'
                            : 'Cloud synced'
                  }
                  aria-label="Sync status"
                  className={cn(
                    'absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full border-2 border-cream-50 text-white transition-all duration-300',
                    meta.syncStatus.phase === 'synced' ? 'h-3.5 w-3.5 bg-emerald-500 scale-100' : 'h-2.5 w-2.5',
                    meta.syncStatus.phase === 'conflict' || meta.syncStatus.phase === 'error'
                      ? 'bg-rose-500'
                      : meta.syncStatus.phase === 'syncing'
                        ? 'bg-sky-500 animate-pulse'
                        : meta.syncStatus.phase === 'pending'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500',
                  )}
                >
                  {meta.syncStatus.phase === 'synced' && <Check size={8} strokeWidth={3.5} />}
                </span>
              </div>
              {!isCompact ? (
                <span className="truncate text-xs font-medium text-brown-700">
                  {state.settings.name || user.name || user.email}
                </span>
              ) : null}
            </div>
            {!isCompact ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                aria-label="Sign out"
                title="Sign out"
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-cream-200 hover:text-brown-700 cursor-pointer"
              >
                <LogOut size={14} />
              </button>
            ) : null}
          </div>
        ) : configured ? (
          <button
            type="button"
            onClick={leaveGuestMode}
            title={isCompact ? 'Sign in to sync' : undefined}
            className={cn(
              'flex w-full items-center rounded-xl text-xs font-medium text-[var(--accent-deep)] transition-colors hover:bg-[var(--accent-soft)] cursor-pointer',
              isCompact ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2 text-left',
            )}
          >
            <LogIn size={16} strokeWidth={1.9} className="shrink-0" />
            {!isCompact ? <span>Sign in to sync</span> : null}
          </button>
        ) : null}
      </div>
    </aside>
  )
}
