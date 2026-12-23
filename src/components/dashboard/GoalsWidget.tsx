import { Minus, Plus, Target } from 'lucide-react'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useSanctuary } from '@/store/SanctuaryContext'

export function GoalsWidget() {
  const { state, actions } = useSanctuary()

  return (
    <Card className="col-span-12 lg:col-span-5">
      <div className="flex items-start justify-between">
        <div>
          <CardTitle>Goals</CardTitle>
          <CardSubtitle>What you're working toward</CardSubtitle>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-peach-100 text-peach-400">
          <Target size={18} />
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {state.goals.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-cream-300 bg-cream-100/60 px-4 py-6 text-center text-sm text-brown-500/80">
            No goals added yet. Tap Create to set a gentle intention.
          </p>
        ) : null}
        {state.goals.slice(0, 5).map((goal) => (
          <div key={goal.id}>
            <div className="flex items-center justify-between gap-2 text-sm">
              <div className="min-w-0">
                <span className="block truncate font-medium text-brown-700">{goal.title}</span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label={`Decrease progress for ${goal.title}`}
                  onClick={() => actions.updateGoalProgress(goal.id, goal.progress - 5)}
                  className="flex h-6 w-6 items-center justify-center rounded-lg bg-cream-200 text-brown-600 hover:bg-cream-300 cursor-pointer"
                >
                  <Minus size={11} />
                </button>
                <span className="w-9 text-center text-xs font-medium text-brown-600 tabular-nums">
                  {goal.progress}%
                </span>
                <button
                  type="button"
                  aria-label={`Increase progress for ${goal.title}`}
                  onClick={() => actions.updateGoalProgress(goal.id, goal.progress + 5)}
                  className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-deep)] hover:bg-[var(--accent-mid)] cursor-pointer"
                >
                  <Plus size={11} />
                </button>
              </div>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-cream-200">
              <div
                className="h-full rounded-full bg-[var(--accent-main)] transition-all duration-300"
                style={{ width: `${goal.progress}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
