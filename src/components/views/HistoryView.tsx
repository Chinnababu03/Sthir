import { Sparkles } from 'lucide-react'
import { useRef, useState } from 'react'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { formatShortDate } from '@/lib/format'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { ActivityEvent } from '@/types'
import { PageHeader } from './PageHeader'

const sourceFilters: ('all' | ActivityEvent['source'])[] = [
  'all',
  'habit',
  'hydration',
  'workout',
  'meditation',
  'breathing',
  'reading',
  'journal',
  'bonus',
]

function formatRelative(iso: string): string {
  const diffMin = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (!Number.isFinite(diffMin) || diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.round(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return formatShortDate(iso)
}

export function HistoryView() {
  const { state } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [filter, setFilter] = useState<'all' | ActivityEvent['source']>('all')

  const items =
    filter === 'all'
      ? state.activityLog
      : state.activityLog.filter((evt) => evt.source === filter)

  return (
    <div ref={rootRef}>
      <div data-motion="reveal">
      <PageHeader
        title="Activity History"
        subtitle="A calm record of the small moments you showed up for."
      />
      </div>

      <div className="mb-5 flex flex-wrap gap-1.5">
        {sourceFilters.map((src) => (
          <button
            key={src}
            type="button"
            onClick={() => setFilter(src)}
            className={
              filter === src
                ? 'rounded-xl bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium capitalize text-[var(--accent-deep)] cursor-pointer'
                : 'rounded-xl bg-cream-50 px-3 py-1.5 text-xs capitalize text-brown-600 shadow-soft cursor-pointer'
            }
          >
            {src}
          </button>
        ))}
      </div>

      <Card>
        <CardTitle>Timeline</CardTitle>
        <CardSubtitle>{items.length} events recorded</CardSubtitle>

        <div className="mt-4 divide-y divide-cream-300/60">
          {items.map((evt) => (
            <div key={evt.id} className="flex items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-deep)]">
                  <Sparkles size={15} />
                </div>
                <div>
                  <p className="text-sm font-medium text-brown-700">{evt.label}</p>
                  <p className="text-xs capitalize text-brown-500/75">
                    {evt.source} · {formatRelative(evt.timestamp)}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent-deep)] tabular-nums">
                +{evt.xp} XP
              </span>
            </div>
          ))}
          {items.length === 0 ? (
            <p className="py-8 text-center text-sm text-brown-500/75">
              No activity logged in this category yet.
            </p>
          ) : null}
        </div>
      </Card>
    </div>
  )
}
