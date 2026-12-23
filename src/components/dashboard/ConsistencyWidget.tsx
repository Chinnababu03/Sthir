import { useState } from 'react'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { formatShortDate } from '@/lib/format'
import { useSanctuary } from '@/store/SanctuaryContext'

function levelColor(v: number) {
  if (v < 0.25) return 'bg-cream-200'
  if (v < 0.5) return 'bg-sage-200'
  if (v < 0.75) return 'bg-sage-300'
  return 'bg-sage-500'
}

function labelForOffset(index: number, total: number): string {
  const daysAgo = total - 1 - index
  if (daysAgo === 0) return 'Today'
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return formatShortDate(date)
}

export function ConsistencyWidget() {
  const { state } = useSanctuary()
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)
  const data = state.consistencyData
  const avg = Math.round(
    (data.reduce((sum, v) => sum + v, 0) / Math.max(1, data.length)) * 100,
  )

  return (
    <Card className="col-span-12 lg:col-span-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <CardTitle>Consistency</CardTitle>
          <CardSubtitle>
            {focusedIndex !== null
              ? `${labelForOffset(focusedIndex, data.length)} · ${Math.round((data[focusedIndex] ?? 0) * 100)}% shown up`
              : `Last 5 weeks · ${avg}% average`}
          </CardSubtitle>
        </div>
        <div className="hidden items-center gap-1 text-[10px] text-brown-500/70 sm:flex" aria-hidden="true">
          <span>Less</span>
          <span className="h-2.5 w-2.5 rounded-sm bg-cream-200" />
          <span className="h-2.5 w-2.5 rounded-sm bg-sage-200" />
          <span className="h-2.5 w-2.5 rounded-sm bg-sage-300" />
          <span className="h-2.5 w-2.5 rounded-sm bg-sage-500" />
          <span>More</span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-7 gap-1.5" role="group" aria-label="35-day consistency heatmap">
        {data.map((v, i) => (
          <button
            key={i}
            type="button"
            onMouseEnter={() => setFocusedIndex(i)}
            onMouseLeave={() => setFocusedIndex(null)}
            onFocus={() => setFocusedIndex(i)}
            onBlur={() => setFocusedIndex(null)}
            aria-label={`${labelForOffset(i, data.length)}: ${Math.round(v * 100)}% consistency`}
            className={`aspect-square rounded-md transition-transform hover:scale-110 cursor-pointer ${levelColor(v)} ${
              i === data.length - 1 ? 'ring-2 ring-[var(--accent-deep)] ring-offset-1' : ''
            }`}
          />
        ))}
      </div>
    </Card>
  )
}
