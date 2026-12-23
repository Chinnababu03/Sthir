import { lazy, Suspense, useRef } from 'react'
import { BreathingWidget } from '@/components/dashboard/BreathingWidget'
import { ConsistencyWidget } from '@/components/dashboard/ConsistencyWidget'
import { MeditationWidget } from '@/components/dashboard/MeditationWidget'
import { ReadingWidget } from '@/components/dashboard/ReadingWidget'
import { SleepWidget } from '@/components/dashboard/SleepWidget'
import { WeeklyRhythmWidget } from '@/components/dashboard/WeeklyRhythmWidget'
import { WorkoutWidget } from '@/components/dashboard/WorkoutWidget'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { PageHeader } from './PageHeader'

const LifeBalanceWidget = lazy(() =>
  import('@/components/dashboard/LifeBalanceWidget').then((m) => ({
    default: m.LifeBalanceWidget,
  })),
)

function LifeBalanceFallback() {
  return (
    <Card className="col-span-12 lg:col-span-6">
      <CardTitle>Life Balance</CardTitle>
      <CardSubtitle>Loading balance chart...</CardSubtitle>
      <div className="mt-4 h-52 w-full animate-pulse rounded-2xl bg-cream-200/70" />
    </Card>
  )
}

/**
 * Focused wellness & rhythm hub containing only the unique non-duplicate widgets
 * merged from the classic Dashboard (Sleep, Workout, Meditation, Breathing, Reading,
 * Consistency heatmap, and Life Balance radar).
 */
export function WellnessView() {
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)

  return (
    <div ref={rootRef} className="space-y-4">
      <div data-motion="reveal">
        <PageHeader
          title="Wellness & Focus"
          subtitle="Sleep, movement, stillness, reading, and long-term balance in one calm space."
        />
      </div>

      <div data-motion="stagger" className="grid grid-cols-12 gap-5">
        <SleepWidget />
        <BreathingWidget />
        <WorkoutWidget />
        <MeditationWidget />
        <ReadingWidget />
        <ConsistencyWidget />
        <WeeklyRhythmWidget />
        <Suspense fallback={<LifeBalanceFallback />}>
          <LifeBalanceWidget />
        </Suspense>
      </div>
    </div>
  )
}
