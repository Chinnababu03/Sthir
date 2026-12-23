import { useMemo } from 'react'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { addDaysToDateKey } from '@/lib/format'
import { calculateDayPillars, getLocalDateKey, type PillarStatus } from '@/lib/gamification'
import { useSanctuary } from '@/store/SanctuaryContext'

const PILLAR_ROWS: { id: PillarStatus['id']; label: string }[] = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'skinHair', label: 'Care' },
  { id: 'trackers', label: 'Trackers' },
  { id: 'habits', label: 'Habits' },
]

const DAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

/**
 * Calm 4-pillar × 7-day dot micro-heatmap showing weekly rhythm and balance
 * without noisy streak pressure.
 */
export function WeeklyRhythmWidget() {
  const { state } = useSanctuary()
  const todayKey = getLocalDateKey()

  const days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dateKey = addDaysToDateKey(todayKey, i - 6)
      const [y, m, d] = dateKey.split('-').map(Number)
      const weekday = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1).getDay()
      const summary = calculateDayPillars(state, dateKey)
      return {
        dateKey,
        letter: DAY_INITIALS[weekday] ?? '',
        isToday: i === 6,
        pillars: summary.pillars,
      }
    })
  }, [state, todayKey])

  return (
    <Card className="col-span-12 lg:col-span-6">
      <CardTitle>Weekly Rhythm</CardTitle>
      <CardSubtitle>Last 7 days across your four calm pillars</CardSubtitle>

      <div className="mt-4 overflow-x-auto">
        <div className="min-w-[260px] space-y-2.5">
          {/* Header row */}
          <div className="grid grid-cols-[78px_repeat(7,minmax(0,1fr))] items-center gap-1.5 text-center">
            <span />
            {days.map((d) => (
              <span
                key={d.dateKey}
                className={
                  d.isToday
                    ? 'text-[11px] font-semibold text-[var(--accent-deep)]'
                    : 'text-[11px] font-medium text-[var(--ink-muted)]'
                }
              >
                {d.letter}
              </span>
            ))}
          </div>

          {/* 4 pillar rows */}
          {PILLAR_ROWS.map((row) => (
            <div
              key={row.id}
              className="grid grid-cols-[78px_repeat(7,minmax(0,1fr))] items-center gap-1.5"
            >
              <span className="truncate text-xs font-medium text-brown-600">{row.label}</span>
              {days.map((d) => {
                const pillar = d.pillars.find((p) => p.id === row.id)
                const ratio = pillar?.ratio ?? 0
                const total = pillar?.total ?? 0
                const color = pillar?.color ?? 'var(--accent-main)'
                return (
                  <div
                    key={d.dateKey}
                    className="flex justify-center"
                    title={`${row.label} · ${d.dateKey}: ${pillar?.done ?? 0}/${total}`}
                  >
                    <span
                      className="h-5 w-5 rounded-lg border transition-transform duration-200 hover:scale-110"
                      style={{
                        borderColor:
                          total > 0 && ratio > 0
                            ? 'transparent'
                            : 'color-mix(in srgb, var(--color-brown-400) 16%, transparent)',
                        backgroundColor:
                          total > 0 && ratio > 0
                            ? color
                            : 'color-mix(in srgb, var(--color-cream-300) 42%, transparent)',
                        opacity: total === 0 ? 0.45 : ratio === 0 ? 0.5 : 0.35 + ratio * 0.65,
                      }}
                    />
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}
