import { useState } from 'react'
import { cn } from '@/lib/utils'

interface CashflowPaceBarProps {
  yearMonthKey: string
  income: number
  spent: number
  className?: string
}

/**
 * Slim side-by-side monthly pace indicator showing "% of month elapsed"
 * versus "% of income spent" so you immediately see spending rhythm.
 */
export function CashflowPaceBar({
  yearMonthKey,
  income,
  spent,
  className,
}: CashflowPaceBarProps) {
  const [now] = useState(() => new Date())
  if (income <= 0) return null

  const [y, m] = yearMonthKey.split('-').map(Number)
  const totalDays = new Date(y ?? now.getFullYear(), m ?? now.getMonth() + 1, 0).getDate()
  const isCurrentMonth =
    (y ?? 0) === now.getFullYear() && (m ?? 0) === now.getMonth() + 1
  const isPastMonth =
    (y ?? 0) < now.getFullYear() ||
    ((y ?? 0) === now.getFullYear() && (m ?? 0) < now.getMonth() + 1)

  const dayOfMonth = isCurrentMonth ? now.getDate() : isPastMonth ? totalDays : 0
  const monthPacePct = Math.min(100, Math.max(0, Math.round((dayOfMonth / Math.max(1, totalDays)) * 100)))
  const spendPct = Math.min(100, Math.max(0, Math.round((spent / income) * 100)))
  const rawSpendPct = Math.round((spent / income) * 100)
  const aheadOfPace = isCurrentMonth && rawSpendPct > monthPacePct + 8

  return (
    <div className={cn('mt-3 space-y-1.5', className)}>
      <div className="flex items-center justify-between text-[10.5px] text-[var(--ink-muted)]">
        <span className="font-metric">
          {isCurrentMonth
            ? `Day ${dayOfMonth} of ${totalDays} (${monthPacePct}%)`
            : isPastMonth
              ? 'Closed month'
              : 'Upcoming month'}
        </span>
        <span
          className={cn(
            'font-metric font-medium',
            rawSpendPct > 100
              ? 'text-rose-700 dark:text-rose-300'
              : aheadOfPace
                ? 'text-amber-700 dark:text-amber-300'
                : 'text-[var(--accent-deep)]',
          )}
        >
          {rawSpendPct}% of income spent
        </span>
      </div>

      <div
        className="relative h-2 w-full overflow-hidden rounded-full bg-cream-200/80"
        role="img"
        aria-label={`${rawSpendPct}% of monthly income spent versus ${monthPacePct}% of month elapsed`}
      >
        <div
          className="h-full w-full origin-left rounded-full transition-transform duration-500 ease-out"
          style={{
            transform: `scaleX(${spendPct / 100})`,
            backgroundColor:
              rawSpendPct > 100
                ? '#cf566a'
                : aheadOfPace
                  ? '#d9a441'
                  : 'var(--accent-main)',
          }}
        />
        {isCurrentMonth ? (
          <div
            aria-hidden="true"
            title={`Today: ${monthPacePct}% through month`}
            className="absolute inset-y-0 w-0.5 bg-brown-700/75"
            style={{ left: `${monthPacePct}%` }}
          />
        ) : null}
      </div>
    </div>
  )
}
