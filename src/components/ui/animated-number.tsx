import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '@/lib/motion'

interface AnimatedNumberProps {
  value: number
  format?: (val: number) => string
  durationMs?: number
  className?: string
}

/**
 * Odometer-style smooth number roll using rAF + easeOutExpo.
 * Respects `prefers-reduced-motion` and uses `tabular-nums` to prevent layout jitter.
 */
export function AnimatedNumber({
  value,
  format = (n) => Math.round(n).toLocaleString('en-IN'),
  durationMs = 520,
  className = '',
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value)
  const fromRef = useRef(value)

  useEffect(() => {
    const startVal = fromRef.current
    if (startVal === value || prefersReducedMotion()) {
      fromRef.current = value
      const id = requestAnimationFrame(() => setDisplay(value))
      return () => cancelAnimationFrame(id)
    }

    let rafId = 0
    const startTime = performance.now()
    const delta = value - startVal

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs)
      // Apple-style easeOutQuart
      const eased = 1 - Math.pow(1 - t, 4)
      const current = startVal + delta * eased
      setDisplay(current)
      if (t < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        fromRef.current = value
        setDisplay(value)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafId)
      fromRef.current = value
    }
  }, [durationMs, value])

  return <span className={`font-metric tabular-nums ${className}`}>{format(display)}</span>
}
