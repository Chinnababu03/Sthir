import { lazy, Suspense, useRef } from 'react'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { Bookshelf } from './Bookshelf'
import { BreathingWidget } from './BreathingWidget'
import { ConsistencyWidget } from './ConsistencyWidget'
import { DashboardHero } from './DashboardHero'
import { ForestWidget } from './ForestWidget'
import { GoalsWidget } from './GoalsWidget'
import { HabitTracker } from './HabitTracker'
import { HydrationWidget } from './HydrationWidget'
import { MeditationWidget } from './MeditationWidget'
import { MoodWidget } from './MoodWidget'
import { ReadingWidget } from './ReadingWidget'
import { SkincareWidget } from './SkincareWidget'
import { SleepWidget } from './SleepWidget'
import { VisionBoardWidget } from './VisionBoardWidget'
import { WorkoutWidget } from './WorkoutWidget'

// Code-split Recharts radar chart to keep the initial dashboard chunk lean
const LifeBalanceWidget = lazy(() =>
  import('./LifeBalanceWidget').then((m) => ({ default: m.LifeBalanceWidget })),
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

export function Dashboard() {
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)

  return (
    <div ref={rootRef} className="grid grid-cols-12 gap-5">
      <DashboardHero />
      <HabitTracker />
      <HydrationWidget />
      <WorkoutWidget />
      <MoodWidget />
      <SleepWidget />
      <MeditationWidget />
      <ReadingWidget />
      <ForestWidget />
      <BreathingWidget />
      <SkincareWidget />
      <ConsistencyWidget />
      <Suspense fallback={<LifeBalanceFallback />}>
        <LifeBalanceWidget />
      </Suspense>
      <GoalsWidget />
      <VisionBoardWidget />
      <Bookshelf />
    </div>
  )
}
