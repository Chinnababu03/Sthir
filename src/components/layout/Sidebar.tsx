import { UserButton } from '@clerk/react'
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Droplets,
  HeartPulse,
  Home,
  IndianRupee,
  LogIn,
  LogOut,
  NotebookText,
  Plus,
  Search,
  Settings,
  ShoppingBasket,
  Sparkles,
  X,
} from 'lucide-react'
import { CairnIllustration } from '@/components/illustrations/CairnIllustration'
import { calculateDayPillars, getLocalDateKey } from '@/lib/gamification'
import { routeHref } from '@/lib/router'
import { THEMES } from '@/lib/themes'
import { cn } from '@/lib/utils'
import { useAuth } from '@/store/AuthContext'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { RouteId } from '@/types'

interface NavItem {
  id: RouteId
  label: string
  icon: typeof Home
}

const navItems: NavItem[] = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'wellness', label: 'Wellness', icon: HeartPulse },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'groceries', label: 'Groceries', icon: ShoppingBasket },
  { id: 'skin-hair', label: 'Skin & Hair', icon: Droplets },
  { id: 'notebook', label: 'Notebook', icon: NotebookText },
  { id: 'money', label: 'Money', icon: IndianRupee },
  { id: 'growth', label: 'Growth', icon: Sparkles },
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
  const todayPillars = calculateDayPillars(state, getLocalDateKey()).pillars

  const isCompact = collapsed && !isDrawer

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
        'glass-chrome flex shrink-0 flex-col border-r transition-[width] duration-200',
        isDrawer
          ? 'h-full w-72 max-w-[85vw] gap-5 px-4 py-5'
          : cn(
              'sticky top-0 hidden h-screen gap-5 py-6 lg:flex',
              isCompact ? 'w-[76px] px-2.5' : 'w-60 px-4',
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

      {/* Clean 8-route zero-duplicate navigation */}
      <nav
        data-lenis-prevent
        aria-label="Main navigation"
        className="flex flex-1 flex-col gap-1 overflow-y-auto pr-0.5"
      >
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = activeRoute === id
          return (
            <a
              key={id}
              href={routeHref(id)}
              title={isCompact ? label : undefined}
              aria-current={active ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault()
                handleNav(id)
              }}
              className={cn(
                'flex items-center rounded-2xl text-[13.5px] transition-colors',
                isCompact ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5',
                active
                  ? 'pill-active font-medium shadow-soft'
                  : 'text-brown-600 hover:bg-cream-200/70 hover:text-brown-700',
              )}
            >
              <Icon size={17} strokeWidth={active ? 2.2 : 1.75} className="shrink-0" />
              {!isCompact ? <span className="truncate">{label}</span> : null}
            </a>
          )
        })}
      </nav>

      {/* Footer: Themes, Settings, Account */}
      <div className="space-y-2 border-t border-cream-300/60 pt-3">
        {!isCompact ? (
          <div
            className="flex items-center justify-between gap-2 px-1"
            role="group"
            aria-label="Quick theme switcher"
          >
            <span className="text-[11px] font-medium text-[var(--ink-muted)]">Theme</span>
            <div className="flex items-center gap-1">
              {THEMES.map((t) => {
                const active = state.settings.theme === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={`${t.name} (${t.mode})`}
                    aria-label={`Switch to ${t.name} theme`}
                    aria-pressed={active}
                    onClick={() => actions.updateSettings({ theme: t.id })}
                    className={cn(
                      'relative h-4 w-4 rounded-full border transition-transform cursor-pointer hover:scale-110',
                      active
                        ? 'scale-110 ring-2 ring-[var(--accent-main)] ring-offset-1 ring-offset-cream-50'
                        : 'border-cream-300',
                    )}
                    style={{
                      background: `linear-gradient(135deg, ${t.preview.canvas} 45%, ${t.preview.accent} 45%)`,
                    }}
                  />
                )
              })}
            </div>
          </div>
        ) : null}

        <a
          href={routeHref('settings')}
          title={isCompact ? 'Settings' : undefined}
          aria-current={activeRoute === 'settings' ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault()
            handleNav('settings')
          }}
          className={cn(
            'flex items-center rounded-2xl text-[13.5px] transition-colors',
            isCompact ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5',
            activeRoute === 'settings'
              ? 'pill-active font-medium shadow-soft'
              : 'text-brown-600 hover:bg-cream-200/70 hover:text-brown-700',
          )}
        >
          <Settings size={17} strokeWidth={activeRoute === 'settings' ? 2.2 : 1.75} className="shrink-0" />
          {!isCompact ? <span>Settings</span> : null}
        </a>

        {configured && user ? (
          <div
            className={cn(
              'flex items-center rounded-2xl bg-cream-100/75',
              isCompact ? 'justify-center p-1.5' : 'justify-between gap-2 px-2.5 py-2',
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              <UserButton appearance={{ elements: { avatarBox: 'h-7 w-7' } }} />
              {!isCompact ? (
                <span className="truncate text-xs font-medium text-brown-700">
                  {user.name || user.email}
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
              'flex w-full items-center rounded-2xl text-xs font-medium text-[var(--accent-deep)] transition-colors hover:bg-[var(--accent-soft)] cursor-pointer',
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
