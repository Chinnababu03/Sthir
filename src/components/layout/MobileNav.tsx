import { Calendar, Droplets, Home, Menu, IndianRupee } from 'lucide-react'
import { routeHref } from '@/lib/router'
import { cn } from '@/lib/utils'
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
  return (
    <nav
      aria-label="Mobile navigation"
      className="glass-chrome fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex items-center justify-around rounded-3xl px-2 py-1.5 sm:hidden"
    >
      {items.map(({ id, label, icon: Icon }) => {
        const active = activeRoute === id
        return (
          <a
            key={id}
            href={routeHref(id)}
            aria-current={active ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault()
              onNavigate(id)
            }}
            className={cn(
              'flex min-w-[56px] flex-col items-center gap-0.5 rounded-2xl px-2.5 py-1.5 text-[11px] font-medium transition-colors',
              active ? 'pill-active' : 'text-[var(--ink-muted)]',
            )}
          >
            <Icon size={17} strokeWidth={active ? 2.25 : 1.75} />
            {label}
          </a>
        )
      })}

      <button
        type="button"
        onClick={onOpenDrawer}
        aria-label="Open all navigation options"
        className="flex min-w-[56px] flex-col items-center gap-0.5 rounded-2xl px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:text-brown-700 cursor-pointer"
      >
        <Menu size={17} strokeWidth={1.85} />
        More
      </button>
    </nav>
  )
}
