import gsap from 'gsap'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { prefersReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'

const durations = [1, 3, 5]

function phaseLabel(elapsedSeconds: number): string {
  const cycle = elapsedSeconds % 12
  if (cycle < 4) return 'Inhale slowly'
  if (cycle < 8) return 'Hold gently'
  return 'Exhale softly'
}

export function BreathingWidget() {
  const { actions } = useSanctuary()
  const [duration, setDuration] = useState(3)
  const [isRunning, setIsRunning] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(duration * 60)
  const outerOrbRef = useRef<HTMLDivElement | null>(null)
  const innerOrbRef = useRef<HTMLDivElement | null>(null)

  const totalSeconds = duration * 60
  const elapsed = totalSeconds - secondsLeft

  useEffect(() => {
    if (!isRunning) return
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false)
          queueMicrotask(() => actions.completeBreathingSession(duration))
          return duration * 60
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [actions, duration, isRunning])

  useEffect(() => {
    const outer = outerOrbRef.current
    const inner = innerOrbRef.current
    if (!outer || !inner) return

    if (!isRunning || prefersReducedMotion()) {
      const resetTween = gsap.to([outer, inner], { scale: 1, duration: 0.35, ease: 'power2.out' })
      return () => {
        resetTween.kill()
      }
    }

    // Exact 12s 4-4-4 timeline synced to phaseLabel(): inhale (4s), hold shimmer (4s), exhale (4s)
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ repeat: -1 })
      tl.to(outer, { scale: 1.26, duration: 4, ease: 'sine.inOut' }, 0)
        .to(inner, { scale: 1.18, duration: 4, ease: 'sine.inOut' }, 0.12)
        .to(outer, { scale: 1.22, duration: 2, ease: 'sine.inOut' }, 4)
        .to(outer, { scale: 1.26, duration: 2, ease: 'sine.inOut' }, 6)
        .to(outer, { scale: 1, duration: 4, ease: 'sine.inOut' }, 8)
        .to(inner, { scale: 1, duration: 4, ease: 'sine.inOut' }, 8.08)
    })
    return () => ctx.revert()
  }, [isRunning])

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60

  return (
    <Card className="col-span-12 flex flex-col items-center text-center sm:col-span-6 lg:col-span-4">
      <CardTitle>Breathe</CardTitle>
      <CardSubtitle aria-live="polite">
        {isRunning ? phaseLabel(elapsed) : 'Settle your mind'}
      </CardSubtitle>

      <div className="relative my-5 flex h-28 w-28 items-center justify-center">
        <div
          ref={outerOrbRef}
          className="absolute h-full w-full rounded-full bg-[var(--accent-soft)]"
        />
        <div
          ref={innerOrbRef}
          className="absolute h-20 w-20 rounded-full bg-[var(--accent-mid)]/65"
        />
        <span className="font-metric relative z-10 text-xl font-semibold text-brown-700">
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </span>
      </div>

      <div className="flex gap-2">
        {durations.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={duration === d}
            onClick={() => {
              setDuration(d)
              setSecondsLeft(d * 60)
              setIsRunning(false)
            }}
            className={cn(
              'rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              duration === d
                ? 'bg-[var(--accent-main)] text-[var(--accent-fg)]'
                : 'bg-cream-200 text-brown-600 hover:bg-cream-300',
            )}
          >
            {d} min
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Button onClick={() => setIsRunning((r) => !r)}>
          {isRunning ? <Pause size={16} /> : <Play size={16} />}
          {isRunning ? 'Pause' : 'Start'}
        </Button>
        {elapsed > 0 ? (
          <Button
            variant="subtle"
            size="icon"
            aria-label="Reset breathing timer"
            onClick={() => {
              setIsRunning(false)
              setSecondsLeft(duration * 60)
            }}
          >
            <RotateCcw size={15} />
          </Button>
        ) : null}
      </div>
    </Card>
  )
}
