import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { prefersReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

interface ProgressRingProps {
  value: number // 0 to 1
  size?: number
  strokeWidth?: number
  trackColor?: string
  strokeColor?: string
  label?: string
  className?: string
}

export function ProgressRing({
  value,
  size = 64,
  strokeWidth = 6,
  trackColor = 'color-mix(in srgb, var(--color-brown-400) 20%, transparent)',
  strokeColor = 'var(--accent-main)',
  label,
  className,
}: ProgressRingProps) {
  const clamped = Math.min(1, Math.max(0, value))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - clamped)
  const circleRef = useRef<SVGCircleElement | null>(null)

  useLayoutEffect(() => {
    const circle = circleRef.current
    if (!circle) return
    if (prefersReducedMotion()) {
      circle.style.strokeDashoffset = `${offset}`
      return
    }
    const tween = gsap.to(circle, {
      strokeDashoffset: offset,
      duration: 0.65,
      ease: 'power2.out',
    })
    return () => {
      tween.kill()
    }
  }, [offset])

  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progress'}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          ref={circleRef}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference}
        />
      </svg>
    </div>
  )
}
