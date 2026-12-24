import { Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { ProgressRing } from '@/components/ui/progress-ring'
import { cn } from '@/lib/utils'
import { useFocus } from '@/store/FocusContext'

const PRESETS = [15, 25, 45, 60] as const

/**
 * Prominent, calm macOS-inspired Focus Timer card placed directly in TodayView
 * so deep work stays visible and inviting instead of tucked in a screen corner.
 */
export function FocusTimerCard() {
  const focus = useFocus()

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
          {focus.todaySessions > 0
            ? `${focus.todaySessions} · ${focus.todayMinutes}m`
            : '0m today'}
        </span>
      </div>

      {/* Large visible circular timer */}
      <div className="flex flex-col items-center py-1">
        <div className="relative flex h-[126px] w-[126px] items-center justify-center">
          <ProgressRing
            value={focus.isSessionActive ? focus.ratio : 0}
            size={126}
            strokeWidth={6}
            trackColor="color-mix(in srgb, var(--color-brown-400) 16%, transparent)"
            strokeColor="var(--accent-main)"
            label={`Focus timer ${focus.formattedTime}`}
          />
          <div className="absolute flex flex-col items-center">
            <span className="font-metric text-[30px] font-semibold leading-none tracking-tight text-brown-700">
              {focus.formattedTime}
            </span>
            <span className="mt-1.5 text-[10.5px] font-medium text-[var(--ink-muted)]">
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
    </Card>
  )
}
