import gsap from 'gsap'
import { Droplet, Minus, Plus } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { prefersReducedMotion } from '@/lib/motion'
import { playWaterDrop } from '@/lib/sound'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'

interface WaterGlassProps {
  glasses: number
  target: number
  bottleSizeMl: number
  onChange: (nextGlasses: number) => void
}

const SPLASH_DROPS = [
  { dx: -16, dy: -18, r: 2.3, color: '#7dd3fc' },
  { dx: 15, dy: -20, r: 2.1, color: '#38bdf8' },
  { dx: -9, dy: -24, r: 1.7, color: '#e0f2fe' },
  { dx: 10, dy: -15, r: 1.9, color: '#0a84ff' },
  { dx: 0, dy: -26, r: 1.5, color: '#bae6fd' },
] as const

/**
 * Lottie-inspired Apple Crystal Water Glass with GSAP physics choreography:
 * - Animated pouring water stream shoots into the glass on every tap
 * - Parabolic impact splash droplets + expanding meniscus ripple
 * - Elastic liquid slosh + subtle glass weight-settle bounce
 * - Heavy crystal base with refracted caustic glow + seamless 60px dual waves
 */
export function WaterGlass({ glasses, target, bottleSizeMl, onChange }: WaterGlassProps) {
  const { state } = useSanctuary()
  const clipId = useId()
  const [customOpen, setCustomOpen] = useState(false)
  const [customMl, setCustomMl] = useState(String(bottleSizeMl))

  const glassGroupRef = useRef<SVGGElement | null>(null)
  const streamRef = useRef<SVGLineElement | null>(null)
  const sloshGroupRef = useRef<SVGGElement | null>(null)
  const splashGroupRef = useRef<SVGGElement | null>(null)
  const rippleRef = useRef<SVGEllipseElement | null>(null)

  const ratio = Math.min(1, Math.max(0, glasses / Math.max(1, target)))
  const goalReached = glasses >= target && target > 0

  // Glass interior spans y = 20 (rim) down to y = 84 (crystal base top) -> 64px fill travel
  const liquidY = 84 - ratio * 60
  // Tapered meniscus radius matches glass width at current liquidY
  const meniscusRx = 16.5 + ratio * 5.2
  const totalMl = Math.round(glasses * bottleSizeMl)
  const targetMl = Math.round(target * bottleSizeMl)
  const pct = Math.round((glasses / Math.max(1, target)) * 100)

  const triggerPourChoreography = (nextRatio: number) => {
    if (prefersReducedMotion()) return
    const impactY = 84 - nextRatio * 60

    const tl = gsap.timeline()

    // 1. Pouring stream shoots cleanly from above down to the water surface
    if (streamRef.current) {
      const len = Math.max(18, impactY - 2)
      gsap.set(streamRef.current, {
        attr: { y1: 0, y2: impactY },
        strokeDasharray: len,
        strokeDashoffset: len,
        opacity: 0.95,
      })
      tl.to(
        streamRef.current,
        { strokeDashoffset: 0, duration: 0.22, ease: 'power2.in' },
        0,
      ).to(
        streamRef.current,
        { strokeDashoffset: -len, opacity: 0, duration: 0.24, ease: 'power2.out' },
        0.2,
      )
    }

    // 2. Impact splash droplets arc upward & outward from the water surface
    if (splashGroupRef.current) {
      const dots = splashGroupRef.current.querySelectorAll<SVGCircleElement>('circle')
      dots.forEach((dot, i) => {
        const spec = SPLASH_DROPS[i]
        if (!spec) return
        gsap.set(dot, { attr: { cx: 36, cy: impactY }, x: 0, y: 0, scale: 0.4, opacity: 0 })
        tl.to(
          dot,
          {
            x: spec.dx,
            y: spec.dy,
            scale: 1.1,
            opacity: 1,
            duration: 0.24,
            ease: 'power2.out',
          },
          0.16,
        ).to(
          dot,
          {
            x: spec.dx * 1.35,
            y: spec.dy + 14,
            scale: 0.2,
            opacity: 0,
            duration: 0.28,
            ease: 'power2.in',
          },
          0.38,
        )
      })
    }

    // 3. Surface impact ripple expands across meniscus
    if (rippleRef.current) {
      gsap.set(rippleRef.current, {
        attr: { cy: impactY, rx: 4, ry: 1.4 },
        opacity: 0.9,
      })
      tl.to(
        rippleRef.current,
        {
          attr: { rx: 20, ry: 4.2 },
          opacity: 0,
          duration: 0.48,
          ease: 'power2.out',
        },
        0.16,
      )
    }

    // 4. Liquid sloshes gently left-right then settles
    if (sloshGroupRef.current) {
      tl.fromTo(
        sloshGroupRef.current,
        { rotation: 0, transformOrigin: '36px 60px' },
        {
          keyframes: [
            { rotation: -4.5, duration: 0.14, ease: 'sine.out' },
            { rotation: 3.2, duration: 0.18, ease: 'sine.inOut' },
            { rotation: -1.4, duration: 0.16, ease: 'sine.inOut' },
            { rotation: 0, duration: 0.18, ease: 'sine.out' },
          ],
        },
        0.15,
      )
    }

    // 5. Tactile crystal glass weight-settle bounce
    if (glassGroupRef.current) {
      tl.to(
        glassGroupRef.current,
        {
          keyframes: [
            { y: 2.5, scaleY: 0.97, scaleX: 1.02, duration: 0.12, ease: 'power2.out' },
            { y: -1, scaleY: 1.015, scaleX: 0.99, duration: 0.16, ease: 'sine.out' },
            { y: 0, scaleY: 1, scaleX: 1, duration: 0.2, ease: 'power2.out' },
          ],
          transformOrigin: '36px 94px',
        },
        0.14,
      )
    }
  }

  const handleAdd = (delta = 1) => {
    const next = Math.min(40, glasses + delta)
    if (next === glasses) return
    onChange(next)
    const nextRatio = Math.min(1, next / Math.max(1, target))
    triggerPourChoreography(nextRatio)
    if (state.settings.soundEnabled) {
      playWaterDrop(next, next >= target && glasses < target)
    }
  }

  const applyCustomMl = () => {
    const parsed = Number(customMl)
    if (!Number.isFinite(parsed) || parsed <= 0) return
    const deltaGlasses = Math.max(1, Math.round(parsed / Math.max(100, bottleSizeMl)))
    handleAdd(deltaGlasses)
    setCustomOpen(false)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        {/* Premium Apple Crystal Water Glass with GSAP Pour & Splash Choreography */}
        <button
          type="button"
          onClick={() => handleAdd(1)}
          aria-label={`Hydration ${glasses} of ${target} glasses (${pct}%). Tap to pour water.`}
          title="Tap to pour +1 glass"
          className={cn(
            'group relative flex h-[98px] w-[72px] shrink-0 items-center justify-center rounded-2xl cursor-pointer',
            goalReached && 'drop-shadow-[0_0_18px_rgba(56,189,248,0.38)]',
          )}
        >
          <svg viewBox="0 0 72 100" className="h-[98px] w-[72px] overflow-visible" aria-hidden="true">
            <defs>
              {/* Tapered premium crystal tumbler interior */}
              <clipPath id={clipId}>
                <path d="M13 18 L59 18 L53 84 Q52 88 46 88 L26 88 Q20 88 19 84 Z" />
              </clipPath>
              <linearGradient id={`${clipId}-water`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.94" />
                <stop offset="55%" stopColor="#0a84ff" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#0055cc" stopOpacity="0.96" />
              </linearGradient>
              <linearGradient id={`${clipId}-back`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0.32" />
              </linearGradient>
              <linearGradient id={`${clipId}-crystal`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.26)" />
                <stop offset="40%" stopColor="rgba(255,255,255,0.05)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <linearGradient id={`${clipId}-base`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.42)" />
              </linearGradient>
            </defs>

            {/* Refracted caustic light pool beneath crystal base */}
            <ellipse
              cx="36"
              cy="96"
              rx="22"
              ry="3.6"
              fill={glasses > 0 ? '#38bdf8' : 'currentColor'}
              opacity={glasses > 0 ? 0.16 + ratio * 0.28 : 0.08}
            />

            {/* Animated Pouring Stream (shoots down on tap) */}
            <line
              ref={streamRef}
              x1="36"
              y1="0"
              x2="36"
              y2="50"
              stroke="#5ac8fa"
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity="0"
            />

            <g ref={glassGroupRef}>
              {/* Outer crystal tumbler body */}
              <path
                d="M11 16 L61 16 L54 88 Q53 94 46 94 L26 94 Q19 94 18 88 Z"
                fill={`url(#${clipId}-crystal)`}
              />

              {/* Heavy crystal pedestal base */}
              <path
                d="M19 84 L53 84 L54 88 Q53 94 46 94 L26 94 Q19 94 18 88 Z"
                fill={`url(#${clipId}-base)`}
                opacity="0.55"
              />

              {/* Liquid Fill + Seamless Dual Waves + Slosh Group */}
              <g clipPath={`url(#${clipId})`}>
                <g ref={sloshGroupRef}>
                  <g
                    style={{
                      transform: `translate3d(0, ${liquidY}px, 0)`,
                      transition: 'transform 560ms cubic-bezier(0.22, 1.18, 0.36, 1)',
                    }}
                  >
                    <path
                      className="water-wave-path-slow"
                      d="M0 3 Q15 8 30 3 T60 3 T90 3 T120 3 L120 96 L0 96 Z"
                      fill={`url(#${clipId}-back)`}
                    />
                    <path
                      className="water-wave-path"
                      d="M0 4 Q15 -1 30 4 T60 4 T90 4 T120 4 L120 96 L0 96 Z"
                      fill={`url(#${clipId}-water)`}
                    />
                    {/* 3D Luminous Meniscus Rim */}
                    {glasses > 0 && (
                      <ellipse
                        cx="36"
                        cy="4"
                        rx={meniscusRx}
                        ry="3.2"
                        fill="#bae6fd"
                        fillOpacity="0.45"
                        stroke="#e0f2fe"
                        strokeOpacity="0.78"
                        strokeWidth="0.9"
                      />
                    )}
                    {/* Rising effervescent micro-bubbles */}
                    {glasses > 0 && (
                      <g opacity="0.72">
                        <circle className="water-bubble" cx="25" cy="36" r="1.9" fill="#e0f2fe" />
                        <circle
                          className="water-bubble"
                          style={{ animationDelay: '0.8s', animationDuration: '2.4s' }}
                          cx="43"
                          cy="48"
                          r="1.5"
                          fill="#ffffff"
                        />
                        <circle
                          className="water-bubble"
                          style={{ animationDelay: '1.5s', animationDuration: '3.1s' }}
                          cx="34"
                          cy="58"
                          r="2.1"
                          fill="#bae6fd"
                        />
                      </g>
                    )}
                  </g>
                </g>

                {/* Surface Impact Ripple */}
                <ellipse
                  ref={rippleRef}
                  cx="36"
                  cy={liquidY}
                  rx="4"
                  ry="1.4"
                  fill="none"
                  stroke="#e0f2fe"
                  strokeWidth="1.5"
                  opacity="0"
                />
              </g>

              {/* Subtle Empty-State Droplet */}
              {glasses === 0 && (
                <g opacity="0.3" transform="translate(28, 44)">
                  <path
                    d="M8 1.5 C8 1.5 2.5 8 2.5 11.5 A5.5 5.5 0 0 0 13.5 11.5 C13.5 8 8 1.5 8 1.5 Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </g>
              )}

              {/* Crystal glass contour + top elliptical rim + specular edge reflection */}
              <path
                d="M11 16 L61 16 L54 88 Q53 94 46 94 L26 94 Q19 94 18 88 Z"
                fill="none"
                stroke="var(--glass-border)"
                strokeWidth="1.5"
              />
              <ellipse
                cx="36"
                cy="16"
                rx="25"
                ry="3.4"
                fill="rgba(255,255,255,0.12)"
                stroke="rgba(255,255,255,0.48)"
                strokeWidth="1.1"
              />
              <path
                d="M18 24 L23 82"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d="M54 26 L50 78"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </g>

            {/* Impact Splash Droplets (GSAP parabolic arcs) */}
            <g ref={splashGroupRef}>
              {SPLASH_DROPS.map((d, i) => (
                <circle key={i} cx="36" cy="50" r={d.r} fill={d.color} opacity="0" />
              ))}
            </g>
          </svg>
        </button>

        {/* Right Metrics & Clean Controls */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-brown-700">Water</p>
              <p className="mt-0.5 flex items-baseline gap-1.5 text-2xl font-semibold tracking-tight text-brown-700 leading-none">
                <AnimatedNumber value={glasses} />
                <span className="text-xs font-normal text-[var(--ink-muted)]">
                  / {target} · {(totalMl / 1000).toFixed(2)} / {(targetMl / 1000).toFixed(1)} L
                </span>
              </p>
            </div>
            <span
              className={cn(
                'font-metric rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                goalReached
                  ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300'
                  : 'bg-cream-200/70 text-[var(--ink-muted)]',
              )}
            >
              {pct}%
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleAdd(1)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--accent-main)] px-3.5 text-xs font-medium text-white shadow-soft transition-transform hover:bg-[var(--accent-deep)] active:scale-95 cursor-pointer"
            >
              <Plus size={12} /> {bottleSizeMl} ml
            </button>
            {glasses > 0 ? (
              <button
                type="button"
                onClick={() => onChange(Math.max(0, glasses - 1))}
                aria-label="Remove one glass"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-cream-300/70 bg-cream-50/50 text-[var(--ink-muted)] hover:bg-cream-200/70 hover:text-brown-700 cursor-pointer"
              >
                <Minus size={12} />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setCustomOpen((v) => !v)}
              aria-expanded={customOpen}
              className={cn(
                'inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors cursor-pointer',
                customOpen
                  ? 'pill-active'
                  : 'text-[var(--ink-muted)] hover:bg-cream-200/60 hover:text-brown-700',
              )}
            >
              <Droplet size={11} /> Custom
            </button>
          </div>
        </div>
      </div>

      {/* Inline Custom ml bar — expands cleanly in flow, never overlaps Mood */}
      {customOpen ? (
        <div className="mat-inset flex items-center gap-2 rounded-2xl px-3 py-2">
          <input
            type="number"
            autoFocus
            min={50}
            max={2000}
            step={50}
            value={customMl}
            onChange={(e) => setCustomMl(e.target.value)}
            aria-label="Custom water amount in ml"
            className="font-metric h-8 min-w-0 flex-1 rounded-xl border border-cream-300/75 bg-cream-50/80 px-2.5 text-xs text-brown-700"
          />
          <span className="text-xs text-[var(--ink-muted)]">ml</span>
          <button
            type="button"
            onClick={applyCustomMl}
            className="h-8 rounded-full bg-[var(--accent-main)] px-3.5 text-xs font-medium text-white hover:bg-[var(--accent-deep)] cursor-pointer"
          >
            Add
          </button>
        </div>
      ) : null}
    </div>
  )
}
