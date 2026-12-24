import { Pause, Play, RotateCcw, Sprout, Timer } from 'lucide-react'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { Card } from '@/components/ui/card'
import { ProgressRing } from '@/components/ui/progress-ring'
import { useToday } from '@/hooks/useToday'
import { cn } from '@/lib/utils'
import { useFocus } from '@/store/FocusContext'
import { useSanctuary } from '@/store/SanctuaryContext'

const PRESETS = [15, 25, 45, 60] as const

/**
 * Prominent Apple-crafted Focus Timer card:
 * - Breathing ring pulse while running
 * - Live SVG sprout that grows smoothly inside the ring over the session
 * - Pomodoro Garden strip showing today's bloomed (or gently wilted) plants
 */
export function FocusTimerCard() {
  const focus = useFocus()
  const { state } = useSanctuary()
  const today = useToday()

  const todayPlants = state.pomodoroGarden.filter((p) => p.date === today)
  const sproutScale = focus.isSessionActive ? 0.5 + focus.ratio * 0.65 : 0.45

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="icon-well">
            <Timer size={15} className={focus.running ? 'animate-pulse' : undefined} />
          </span>
          <h2 className="font-serif text-lg font-medium text-brown-700">Focus</h2>
        </div>
        <span className="font-metric rounded-full bg-cream-200/80 px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
          {focus.todaySessions > 0 ? (
            <>
              {focus.todaySessions} · <AnimatedNumber value={focus.todayMinutes} />m
            </>
          ) : (
            '0m today'
          )}
        </span>
      </div>

      {/* Large visible circular timer with breathing pulse & growing sprout */}
      <div className="flex flex-col items-center py-1">
        <div
          className={cn(
            'relative flex h-[134px] w-[134px] items-center justify-center rounded-full',
            focus.running && 'focus-ring-breathe',
          )}
        >
          <ProgressRing
            value={focus.isSessionActive ? focus.ratio : 0}
            size={134}
            strokeWidth={6}
            trackColor="color-mix(in srgb, var(--color-brown-400) 16%, transparent)"
            strokeColor="var(--accent-main)"
            label={`Focus timer ${focus.formattedTime}`}
          />
          <div className="absolute flex flex-col items-center">
            {/* Growing live sprout */}
            <svg
              viewBox="0 0 32 24"
              className="mb-0.5 h-5 w-7 overflow-visible"
              aria-hidden="true"
              style={{
                transform: `scale(${sproutScale.toFixed(2)})`,
                transformOrigin: '16px 22px',
                transition: 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <path
                d="M16 22 V10"
                stroke="#30d158"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M16 14 C10 14, 7 9, 8 6 C12 6, 16 9, 16 14 Z"
                fill="#30d158"
                opacity={focus.ratio > 0.12 || !focus.isSessionActive ? 0.92 : 0.45}
              />
              <path
                d="M16 11 C22 11, 25 6, 24 3 C20 3, 16 6, 16 11 Z"
                fill="#5ac8fa"
                opacity={focus.ratio > 0.4 ? 0.92 : 0.3}
              />
            </svg>
            <span className="font-metric text-[28px] font-semibold leading-none tracking-tight text-brown-700">
              {focus.formattedTime}
            </span>
            <span className="mt-1 text-[10.5px] font-medium text-[var(--ink-muted)]">
              {focus.running ? 'In flow' : focus.elapsedSeconds > 0 ? 'Paused' : `${focus.minutes} min`}
            </span>
          </div>
        </div>
      </div>

      {/* Optional intention label */}
      <input
        type="text"
        value={focus.sessionLabel}
        onChange={(e) => focus.setSessionLabel(e.target.value)}
        placeholder="What are you focusing on?"
        aria-label="Focus session intention"
        maxLength={60}
        className="w-full rounded-xl border border-cream-300/75 bg-cream-50/65 px-3 py-2 text-center text-xs text-brown-700 placeholder:text-[var(--ink-muted)]"
      />

      {/* Preset durations */}
      <div
        role="group"
        aria-label="Focus duration presets"
        className="grid grid-cols-4 gap-1.5"
      >
        {PRESETS.map((p) => {
          const active = focus.minutes === p
          return (
            <button
              key={p}
              type="button"
              aria-pressed={active}
              onClick={() => focus.selectPreset(p)}
              className={cn(
                'font-metric rounded-full py-1.5 text-[11px] font-medium transition-colors cursor-pointer',
                active
                  ? 'pill-active shadow-soft'
                  : 'bg-cream-200/70 text-brown-600 hover:bg-cream-200 hover:text-brown-700',
              )}
            >
              {p}m
            </button>
          )
        })}
      </div>

      {/* Primary controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={focus.toggle}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--accent-main)] px-4 py-2.5 text-sm font-medium text-[var(--accent-fg)] shadow-soft transition-colors hover:bg-[var(--accent-deep)] cursor-pointer"
        >
          {focus.running ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
          <span>{focus.running ? 'Pause' : focus.elapsedSeconds > 0 ? 'Resume' : 'Start focus'}</span>
        </button>
        {focus.elapsedSeconds > 0 ? (
          <button
            type="button"
            onClick={focus.reset}
            aria-label="Reset focus timer"
            title="Reset"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cream-300/80 bg-cream-50/70 text-brown-600 transition-colors hover:bg-cream-200/70 hover:text-brown-700 cursor-pointer"
          >
            <RotateCcw size={15} />
          </button>
        ) : null}
      </div>

      {/* Pomodoro Garden — today's bloomed plants */}
      {todayPlants.length > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-cream-300/50 bg-cream-50/45 px-3 py-2">
          <span className="text-[11px] font-medium text-[var(--ink-muted)]">Today’s garden</span>
          <div className="flex flex-wrap items-center gap-1.5" aria-label={`${todayPlants.length} focus plants today`}>
            {todayPlants.slice(-10).map((plant) => (
              <span
                key={plant.id}
                title={
                  plant.status === 'bloomed'
                    ? `${plant.minutes}m focus session bloomed`
                    : `${plant.minutes}m session paused early`
                }
                className={cn(
                  'inline-flex h-6 w-6 items-center justify-center rounded-full transition-transform',
                  plant.status === 'bloomed'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-cream-300/40 text-[var(--ink-muted)] opacity-60 rotate-12',
                )}
              >
                <Sprout size={13} />
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}
