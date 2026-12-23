import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { LandscapeScene } from '@/components/illustrations/LandscapeScene'
import { ProgressRing } from '@/components/ui/progress-ring'
import { formatHeroDate } from '@/lib/format'
import { prefersReducedMotion } from '@/lib/motion'
import { useSanctuary } from '@/store/SanctuaryContext'

export function DashboardHero() {
  const { state, meta } = useSanctuary()
  const { greeting, palette } = meta.timeContext
  const isDusk = palette === 'dusk'
  const headline = state.settings.name.trim()
    ? `${greeting}, ${state.settings.name.trim()}`
    : greeting
  const textRef = useRef<HTMLDivElement | null>(null)
  const ringRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      if (textRef.current) {
        gsap.fromTo(
          textRef.current,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', clearProps: 'transform' },
        )
      }
      if (ringRef.current) {
        gsap.fromTo(
          ringRef.current,
          { opacity: 0, scale: 0.92 },
          { opacity: 1, scale: 1, duration: 0.45, delay: 0.1, ease: 'power2.out', clearProps: 'transform' },
        )
      }
    })
    return () => ctx.revert()
  }, [])

  return (
    <div
      data-motion="reveal"
      className="relative col-span-12 h-72 overflow-hidden rounded-3xl shadow-soft-lg sm:h-80 lg:h-96"
    >
      <LandscapeScene palette={palette} />
      <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-8 lg:p-10">
        <div className="flex items-start justify-between gap-4">
          <div ref={textRef}>
            <p
              className={
                isDusk
                  ? 'text-sm font-medium text-[#efeaf7]/90'
                  : 'text-sm font-medium text-[#6b5544]/90'
              }
            >
              {formatHeroDate()}
            </p>
            <h1
              className={
                isDusk
                  ? 'mt-1 text-3xl font-medium text-[#fdfbf7] sm:text-4xl lg:text-5xl'
                  : 'mt-1 text-3xl font-medium text-[#4f3f33] sm:text-4xl lg:text-5xl'
              }
            >
              {headline}
            </h1>
            <p
              className={
                isDusk
                  ? 'font-journal italic mt-2 max-w-md text-base text-[#efeaf7]/90 sm:text-lg'
                  : 'font-journal italic mt-2 max-w-md text-base text-[#6b5544]/90 sm:text-lg'
              }
            >
              {state.settings.dailyIntention}
            </p>
          </div>

          <div
            ref={ringRef}
            className="hidden shrink-0 items-center gap-3 rounded-2xl border border-[#fdfbf7]/60 bg-[#fdfbf7]/82 px-4 py-3 backdrop-blur-sm sm:flex"
          >
            <div className="relative flex items-center justify-center">
              <ProgressRing
                value={meta.todayProgress}
                size={64}
                strokeWidth={6}
                label="Today's progress"
              />
              <span className="font-metric absolute text-sm font-semibold text-[#4f3f33]">
                {Math.round(meta.todayProgress * 100)}%
              </span>
            </div>
            <div>
              <p className="text-xs text-[#6b5544]/85">Today's progress</p>
              <p className="font-metric text-lg font-semibold text-[#4f3f33]">+{state.dailyXp} XP</p>
            </div>
          </div>
        </div>

        {/* Compact mobile progress chip */}
        <div className="flex items-center justify-between sm:hidden">
          <div className="inline-flex items-center gap-2 rounded-2xl bg-[#fdfbf7]/85 px-3 py-1.5 backdrop-blur-sm">
            <ProgressRing
              value={meta.todayProgress}
              size={28}
              strokeWidth={4}
              label="Today's progress"
            />
            <span className="text-xs font-medium text-[#4f3f33]">
              {Math.round(meta.todayProgress * 100)}% · +{state.dailyXp} XP
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
