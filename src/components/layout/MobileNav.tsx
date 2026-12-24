import { Calendar, Droplets, Home, IndianRupee, Menu } from 'lucide-react'
import { useMemo, useState } from 'react'
import { getExpiringAlerts } from '@/lib/expiry'
import { getLocalDateKey } from '@/lib/gamification'
import { prefetchRoute } from '@/lib/routePrefetch'
import { routeHref } from '@/lib/router'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { RouteId } from '@/types'

const items: { id: RouteId; label: string; icon: typeof Home }[] = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'skin-hair', label: 'Care', icon: Droplets },
  { id: 'money', label: 'Money', icon: IndianRupee },
]

interface MobileNavProps {
  activeRoute: RouteId
  onNavigate: (route: RouteId) => void
  onOpenDrawer: () => void
}

export function MobileNav({ activeRoute, onNavigate, onOpenDrawer }: MobileNavProps) {
  const { state } = useSanctuary()
  const [todayKey] = useState(() => getLocalDateKey())
  const alerts = useMemo(() => getExpiringAlerts(state, todayKey), [state, todayKey])
  const productAlerts = alerts.filter((a) => a.kind === 'product')
  const groceryAlerts = alerts.filter((a) => a.kind === 'grocery')

  return (
    <nav
      aria-label="Mobile navigation"
      className="glass-chrome fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex items-center justify-around rounded-full px-2 py-1.5 shadow-soft-lg sm:hidden"
    >
      {items.map(({ id, label, icon: Icon }) => {
        const active = activeRoute === id
        const showCareBadge = id === 'skin-hair' && productAlerts.length > 0
        const careExpired = productAlerts.some((a) => a.tone === 'expired')
        return (
          <a
            key={id}
            href={routeHref(id)}
            aria-current={active ? 'page' : undefined}
            aria-label={showCareBadge ? `${label}, ${productAlerts.length} expiring` : label}
            onTouchStart={() => prefetchRoute(id)}
            onClick={(e) => {
              e.preventDefault()
              onNavigate(id)
            }}
            className={cn(
              'relative flex min-w-[58px] flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[10.5px] font-medium transition-all duration-150',
              active ? 'pill-active shadow-soft' : 'text-[var(--ink-muted)] hover:text-brown-700',
            )}
          >
            <Icon size={17} strokeWidth={active ? 2.25 : 1.75} />
            {showCareBadge ? (
              <span
                className={cn(
                  'font-metric absolute right-2 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold text-white',
                  careExpired ? 'bg-rose-500' : 'bg-amber-500',
                )}
              >
                {productAlerts.length}
              </span>
            ) : null}
            {label}
          </a>
        )
      })}

      <button
        type="button"
        onClick={onOpenDrawer}
        aria-label={
          groceryAlerts.length > 0
            ? `Open all navigation options (${groceryAlerts.length} groceries expiring)`
            : 'Open all navigation options'
        }
        className="relative flex min-w-[56px] flex-col items-center gap-0.5 rounded-2xl px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:text-brown-700 cursor-pointer"
      >
        <Menu size={17} strokeWidth={1.85} />
        {groceryAlerts.length > 0 ? (
          <span
            className={cn(
              'absolute right-3 top-1.5 h-2 w-2 rounded-full',
              groceryAlerts.some((a) => a.tone === 'expired') ? 'bg-rose-500' : 'bg-amber-500',
            )}
          />
        ) : null}
        More
      </button>
    </nav>
  )
}
