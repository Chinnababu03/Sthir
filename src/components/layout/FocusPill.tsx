import { Pause, Play, RotateCcw, Timer, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ProgressRing } from '@/components/ui/progress-ring'
import { playGentleChime } from '@/lib/sound'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'

const PRESETS = [25, 45, 60]

/**
 * Subtle persistent frosted Focus / Pomodoro pill that stays quietly accessible
 * across all routes without interrupting calm browsing.
 */
export function FocusPill() {
  const { state, actions } = useSanctuary()
  const [expanded, setExpanded] = useState(false)
  const [minutes, setMinutes] = useState(25)
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          if (state.settings.soundEnabled) playGentleChime()
          queueMicrotask(() => {
            actions.notify(
              'Focus session complete',
              `You stayed steady for ${minutes} minutes.`,
              'sage',
            )
          })
          return minutes * 60
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running, minutes, state.settings.soundEnabled, actions])

  const totalSeconds = minutes * 60
  const elapsed = totalSeconds - secondsLeft
  const ratio = elapsed / Math.max(1, totalSeconds)
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')

  function selectPreset(nextMin: number) {
    setRunning(false)
    setMinutes(nextMin)
    setSecondsLeft(nextMin * 60)
  }

  return (
    <div className="fixed bottom-[calc(5.2rem+env(safe-area-inset-bottom))] left-3 z-30 hidden sm:block lg:bottom-5 lg:left-auto lg:right-6">
      {expanded ? (
        <div className="glass-chrome flex items-center gap-3 rounded-full py-1.5 pl-2 pr-2 shadow-soft-lg">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
            <ProgressRing
              value={running || elapsed > 0 ? ratio : 0}
              size={36}
              strokeWidth={3}
              strokeColor="var(--accent-main)"
              label="Focus timer progress"
            />
            <Timer size={13} className="absolute text-brown-700" />
          </div>

          <div className="flex flex-col">
            <span className="font-metric text-sm font-semibold leading-none text-brown-700">
              {mm}:{ss}
            </span>
            <div className="mt-1 flex gap-1">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => selectPreset(p)}
                  className={cn(
                    'font-metric rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer',
                    minutes === p ? 'pill-active' : 'text-[var(--ink-muted)] hover:text-brown-700',
                  )}
                >
                  {p}m
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1 pl-1">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              aria-label={running ? 'Pause focus timer' : 'Start focus timer'}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-main)] text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-deep)] cursor-pointer"
            >
              {running ? <Pause size={13} /> : <Play size={13} className="ml-0.5" />}
            </button>
            {elapsed > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setRunning(false)
                  setSecondsLeft(minutes * 60)
                }}
                aria-label="Reset focus timer"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-cream-200/70 hover:text-brown-700 cursor-pointer"
              >
                <RotateCcw size={12} />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Minimize focus timer"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-cream-200/70 hover:text-brown-700 cursor-pointer"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label="Open focus timer"
          title="Focus timer"
          className="glass-chrome flex items-center gap-2 rounded-full px-3 py-2 text-xs font-medium text-brown-700 shadow-soft transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <Timer size={14} className={running ? 'text-[var(--accent-main)] animate-pulse' : 'text-[var(--ink-muted)]'} />
          <span className="font-metric">{running || elapsed > 0 ? `${mm}:${ss}` : 'Focus'}</span>
        </button>
      )}
    </div>
  )
}
