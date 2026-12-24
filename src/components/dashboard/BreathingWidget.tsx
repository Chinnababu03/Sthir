import gsap from 'gsap'
import { CloudRain, Pause, Play, RotateCcw, Trees, Volume2, VolumeX, Waves } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { prefersReducedMotion } from '@/lib/motion'
import { startAmbientSoundscape, type AmbientSoundscapeMode } from '@/lib/sound'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'

const durations = [1, 3, 5] as const
const PETALS = [0, 60, 120, 180, 240, 300] as const

type BreathPattern = 'box' | '478'

const AMBIENT_ORDER: AmbientSoundscapeMode[] = ['off', 'rain', 'ocean', 'forest', 'warm']

function phaseLabel(elapsedSeconds: number, pattern: BreathPattern): string {
  if (pattern === '478') {
    const c = elapsedSeconds % 19
    if (c < 4) return 'Inhale'
    if (c < 11) return 'Hold'
    return 'Exhale'
  }
  const cycle = elapsedSeconds % 16
  if (cycle < 4) return 'Inhale'
  if (cycle < 8) return 'Hold'
  if (cycle < 12) return 'Exhale'
  return 'Rest'
}

export function BreathingWidget() {
  const { actions } = useSanctuary()
  const [duration, setDuration] = useState<number>(3)
  const [pattern, setPattern] = useState<BreathPattern>('box')
  const [ambient, setAmbient] = useState<AmbientSoundscapeMode>('off')
  const [isRunning, setIsRunning] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(duration * 60)
  const lotusRef = useRef<HTMLDivElement | null>(null)

  const totalSeconds = duration * 60
  const elapsed = totalSeconds - secondsLeft

  // Procedural ambient soundscape (Rain, Ocean waves, Forest breeze, Warm noise)
  useEffect(() => {
    if (!isRunning || ambient === 'off') return
    return startAmbientSoundscape(ambient)
  }, [ambient, isRunning])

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

  // Apple Watch Breathe 6-petal geometric lotus expansion & rotation
  useEffect(() => {
    const el = lotusRef.current
    if (!el) return
    if (!isRunning || prefersReducedMotion()) {
      const reset = gsap.to(el, { scale: 0.72, rotation: 0, duration: 0.45, ease: 'power2.out' })
      return () => {
        reset.kill()
      }
    }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ repeat: -1 })
      if (pattern === '478') {
        tl.to(el, { scale: 1.12, rotation: 45, duration: 4, ease: 'sine.inOut' })
          .to(el, { scale: 1.08, rotation: 60, duration: 7, ease: 'sine.inOut' })
          .to(el, { scale: 0.68, rotation: 0, duration: 8, ease: 'sine.inOut' })
      } else {
        tl.to(el, { scale: 1.12, rotation: 45, duration: 4, ease: 'sine.inOut' })
          .to(el, { scale: 1.08, rotation: 60, duration: 4, ease: 'sine.inOut' })
          .to(el, { scale: 0.68, rotation: 15, duration: 4, ease: 'sine.inOut' })
          .to(el, { scale: 0.72, rotation: 0, duration: 4, ease: 'sine.inOut' })
      }
    })
    return () => ctx.revert()
  }, [isRunning, pattern])

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60

  const cycleAmbient = () => {
    const next = AMBIENT_ORDER[(AMBIENT_ORDER.indexOf(ambient) + 1) % AMBIENT_ORDER.length] ?? 'off'
    setAmbient(next)
  }

  return (
    <Card className="col-span-12 flex flex-col items-center justify-between gap-4 p-6 text-center sm:col-span-6 lg:col-span-4">
      <div className="flex w-full items-center justify-between gap-2">
        <CardTitle>Breathe</CardTitle>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPattern((p) => (p === 'box' ? '478' : 'box'))}
            title={
              pattern === 'box'
                ? 'Box: 4s inhale · 4s hold · 4s exhale · 4s rest'
                : '4-7-8: 4s inhale · 7s hold · 8s exhale'
            }
            className="rounded-full bg-cream-200/75 px-2.5 py-1 text-[10.5px] font-medium text-brown-700 hover:bg-cream-200 cursor-pointer"
          >
            {pattern === 'box' ? 'Box' : '4-7-8'}
          </button>
          <button
            type="button"
            onClick={cycleAmbient}
            title="Cycle ambient sound: Off / Rain / Ocean / Forest / Warm"
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-medium cursor-pointer',
              ambient === 'off' ? 'bg-cream-200/75 text-[var(--ink-muted)]' : 'pill-active',
            )}
          >
            {ambient === 'rain' ? (
              <>
                <CloudRain size={11} /> Rain
              </>
            ) : ambient === 'ocean' ? (
              <>
                <Waves size={11} /> Ocean
              </>
            ) : ambient === 'forest' ? (
              <>
                <Trees size={11} /> Forest
              </>
            ) : ambient === 'warm' ? (
              <>
                <Volume2 size={11} /> Warm
              </>
            ) : (
              <VolumeX size={11} />
            )}
          </button>
        </div>
      </div>

      {/* Apple Watch 6-petal translucent geometric lotus — mathematically dead-center */}
      <div className="relative flex h-36 w-36 items-center justify-center">
        <div
          ref={lotusRef}
          className="h-36 w-36"
          style={{ transform: 'scale(0.76)', transformOrigin: 'center center' }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 144 144" className="h-full w-full overflow-visible">
            <defs>
              <radialGradient id="breathe-petal-grad" cx="38%" cy="38%" r="65%">
                <stop offset="0%" stopColor="var(--accent-mid)" stopOpacity="0.62" />
                <stop offset="100%" stopColor="var(--accent-main)" stopOpacity="0.24" />
              </radialGradient>
            </defs>
            {PETALS.map((deg) => (
              <circle
                key={deg}
                cx="72"
                cy="50"
                r="28"
                fill="url(#breathe-petal-grad)"
                transform={`rotate(${deg} 72 72)`}
                style={{ mixBlendMode: 'screen' }}
              />
            ))}
          </svg>
        </div>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-metric text-2xl font-semibold tracking-tight text-brown-700 leading-none drop-shadow-[0_1px_6px_rgba(0,0,0,0.28)]">
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </span>
          {isRunning ? (
            <span className="mt-1 text-[10.5px] font-semibold text-brown-700/90" aria-live="polite">
              {phaseLabel(elapsed, pattern)}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex w-full items-center justify-between gap-2">
        <div className="inline-flex rounded-full bg-cream-200/70 p-0.5">
          {durations.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={duration === d}
              onClick={() => {
                setIsRunning(false)
                setDuration(d)
                setSecondsLeft(d * 60)
              }}
              className={cn(
                'font-metric rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                duration === d ? 'pill-active' : 'text-[var(--ink-muted)] hover:text-brown-700',
              )}
            >
              {d}m
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {elapsed > 0 ? (
            <button
              type="button"
              onClick={() => {
                setIsRunning(false)
                setSecondsLeft(duration * 60)
              }}
              aria-label="Reset breathing timer"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-cream-300/70 bg-cream-50/60 text-brown-600 hover:bg-cream-200/70 cursor-pointer"
            >
              <RotateCcw size={13} />
            </button>
          ) : null}
          <Button size="sm" onClick={() => setIsRunning((r) => !r)}>
            {isRunning ? <Pause size={13} /> : <Play size={13} />}
            {isRunning ? 'Pause' : 'Start'}
          </Button>
        </div>
      </div>
    </Card>
  )
}
