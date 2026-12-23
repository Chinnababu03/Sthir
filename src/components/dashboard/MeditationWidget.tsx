import { Flower2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { ProgressRing } from '@/components/ui/progress-ring'
import { useSanctuary } from '@/store/SanctuaryContext'

export function MeditationWidget() {
  const { state, actions } = useSanctuary()
  const { meditation } = state

  return (
    <Card className="col-span-12 sm:col-span-6 lg:col-span-3 flex flex-col items-center text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-lavender-100 text-lavender-400">
        <Flower2 size={20} />
      </div>
      <CardTitle className="mt-3">Meditation</CardTitle>
      <CardSubtitle>
        {meditation.durationMinutes} min · {meditation.title}
      </CardSubtitle>

      <div className="relative mt-4 flex h-20 w-20 items-center justify-center">
        <ProgressRing
          value={meditation.completedToday ? 1 : 0.08}
          size={80}
          strokeWidth={6}
          trackColor="color-mix(in srgb, var(--color-lavender-300) 24%, transparent)"
          strokeColor="var(--color-lavender-400)"
          label="Meditation completion"
        />
        <span className="absolute text-sm font-medium text-brown-700">
          {meditation.completedToday ? 'Done' : 'Ready'}
        </span>
      </div>

      <Button
        variant={meditation.completedToday ? 'subtle' : 'soft'}
        size="sm"
        className="mt-4"
        onClick={actions.toggleMeditationDone}
      >
        {meditation.completedToday ? 'Undo today' : 'Mark complete'}
      </Button>
    </Card>
  )
}
