import { Minus, Plus, RotateCcw } from 'lucide-react'
import { useId } from 'react'
import { Card, CardTitle } from '@/components/ui/card'
import { formatSleepDuration } from '@/lib/gamification'
import { playGentleChime } from '@/lib/sound'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'

const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/** Luminous Apple-style Moon Phase SVG that fills proportionally to hours slept. */
function SleepMoonPhase({ ratio }: { ratio: number }) {
  const maskId = useId()
  const clamped = Math.min(1, Math.max(0, ratio))
  const shadowCx = 24 + clamped * 32

  return (
    <svg
      viewBox="0 0 48 48"
      className="h-11 w-11 shrink-0 overflow-visible"
      role="img"
      aria-label={`Sleep moon ${Math.round(clamped * 100)}% illuminated`}
    >
      <defs>
        <mask id={maskId}>
          <rect width="48" height="48" fill="black" />
          <circle cx="24" cy="24" r="15" fill="white" />
          <circle
            cx={shadowCx}
            cy="20"
            r="14.5"
            fill="black"
            style={{ transition: 'cx 520ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </mask>
        <radialGradient id={`${maskId}-glow`} cx="35%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fff8e3" />
          <stop offset="65%" stopColor="#f0d39a" />
          <stop offset="100%" stopColor="#c7a063" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="15" fill="currentColor" opacity="0.08" />
      <circle
        cx="24"
        cy="24"
        r="15"
        fill={`url(#${maskId}-glow)`}
        mask={`url(#${maskId})`}
        style={
          clamped >= 0.85
            ? { filter: 'drop-shadow(0 0 8px rgba(240, 211, 154, 0.45))' }
            : undefined
        }
      />
    </svg>
  )
}

export function SleepWidget() {
  const { state, actions } = useSanctuary()
  const { sleep } = state
  const maxHours = Math.max(sleep.targetHours + 1, ...sleep.weekHours)
  const sleepRatio = sleep.lastNightHours / Math.max(1, sleep.targetHours)

  const adjust = (next: number) => {
    actions.setLastNightSleep(next)
    if (state.settings.soundEnabled) playGentleChime('tick')
  }

  return (
    <Card className="col-span-12 flex flex-col justify-between gap-5 p-6 sm:col-span-6 lg:col-span-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <CardTitle>Sleep</CardTitle>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Target {sleep.targetHours}h
          </p>
        </div>
        <SleepMoonPhase ratio={sleepRatio} />
      </div>

      <div className="flex items-end justify-between gap-3">
        <p className="font-metric text-4xl font-semibold tracking-tight text-brown-700 leading-none" aria-live="polite">
          {formatSleepDuration(sleep.lastNightHours)}
        </p>

        <div className="flex items-center gap-1.5">
          {sleep.lastNightHours > 0 ? (
            <button
              type="button"
              aria-label="Reset sleep to 0h"
              title="Reset to 0h"
              onClick={() => adjust(0)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-cream-300/70 bg-cream-50/60 text-[var(--ink-muted)] transition-colors hover:bg-cream-200/70 hover:text-brown-700 cursor-pointer"
            >
              <RotateCcw size={12} />
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Decrease sleep by 30 minutes"
            disabled={sleep.lastNightHours <= 0}
            onClick={() => adjust(Math.max(0, sleep.lastNightHours - 0.5))}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-cream-300/70 bg-cream-50/70 text-brown-700 transition-transform hover:bg-cream-200/70 active:scale-90 disabled:opacity-35 cursor-pointer"
          >
            <Minus size={13} />
          </button>
          <button
            type="button"
            aria-label="Increase sleep by 30 minutes"
            onClick={() => adjust(sleep.lastNightHours + 0.5)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-main)] text-white shadow-soft transition-transform hover:bg-[var(--accent-deep)] active:scale-90 cursor-pointer"
          >
            <Plus size={13} />
          </button>
        </div>
      </div>

      {/* Apple Health sleek capsule bars */}
      <div className="grid grid-cols-7 gap-2.5 pt-1">
        {days.map((day, i) => {
          const hours = sleep.weekHours[i] ?? 0
          const heightPct = hours > 0 ? Math.max(14, Math.min(100, Math.round((hours / maxHours) * 100))) : 0
          const hitTarget = hours >= sleep.targetHours - 0.2
          return (
            <div
              key={i}
              className="flex flex-col items-center gap-2"
              title={`${day}: ${formatSleepDuration(hours)}`}
            >
              <div className="flex h-16 w-2.5 items-end overflow-hidden rounded-full bg-cream-300/40">
                <div
                  className={cn(
                    'w-full rounded-full transition-[height] duration-500 ease-out',
                    i === 6
                      ? 'bg-gradient-to-t from-indigo-500 to-sky-400'
                      : hitTarget
                        ? 'bg-[var(--accent-main)]'
                        : 'bg-[var(--accent-mid)]/65',
                  )}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span className={cn('text-[10.5px] font-medium', i === 6 ? 'text-brown-700' : 'text-[var(--ink-muted)]')}>
                {day}
              </span>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
