import { Dumbbell, Flame, Footprints, Pencil, RotateCcw } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { ProgressRing } from '@/components/ui/progress-ring'
import { formatIndianNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'

const STEP_PRESETS = [
  { label: '+500', delta: 500 },
  { label: '+1k', delta: 1000 },
  { label: '+2.5k', delta: 2500 },
]

export function WorkoutWidget() {
  const { state, actions } = useSanctuary()
  const { workout } = state
  const [stepInput, setStepInput] = useState('')
  const [editingGoal, setEditingGoal] = useState(false)
  const [goalDraft, setGoalDraft] = useState(String(workout.stepTarget))

  const isSteps = workout.mode !== 'sets'
  const ratio = isSteps
    ? Math.min(1, workout.steps / Math.max(1, workout.stepTarget))
    : Math.min(1, workout.completedSets / Math.max(1, workout.totalSets))
  const approxKm = (workout.steps * 0.00076).toFixed(1)

  function handleLogExact(e: FormEvent) {
    e.preventDefault()
    const val = Number(stepInput)
    if (!Number.isFinite(val) || val < 0) return
    actions.setWorkoutSteps(val)
    setStepInput('')
  }

  function handleSaveGoal(e: FormEvent) {
    e.preventDefault()
    const val = Number(goalDraft)
    if (Number.isFinite(val) && val >= 500) {
      actions.setWorkoutStepTarget(val)
    }
    setEditingGoal(false)
  }

  return (
    <Card className="col-span-12 sm:col-span-6 lg:col-span-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <CardTitle>Daily movement</CardTitle>
          <CardSubtitle>{isSteps ? 'Daily walk & steps' : workout.title}</CardSubtitle>
        </div>
        <div className="flex items-center gap-1.5">
          <div
            role="tablist"
            aria-label="Movement tracking mode"
            className="inline-flex rounded-full bg-cream-200/80 p-0.5 text-[11px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isSteps}
              onClick={() => actions.setWorkoutMode('steps')}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium cursor-pointer transition-colors',
                isSteps ? 'pill-active' : 'text-[var(--ink-muted)]',
              )}
            >
              <Footprints size={11} /> Steps
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isSteps}
              onClick={() => actions.setWorkoutMode('sets')}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium cursor-pointer transition-colors',
                !isSteps ? 'pill-active' : 'text-[var(--ink-muted)]',
              )}
            >
              <Dumbbell size={11} /> Sets
            </button>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
          <ProgressRing
            value={ratio}
            size={64}
            strokeWidth={6}
            trackColor="color-mix(in srgb, var(--color-peach-300) 24%, transparent)"
            strokeColor="var(--color-peach-400)"
            label={isSteps ? 'Daily steps progress' : 'Workout progress'}
          />
          <span className="font-metric absolute text-sm font-semibold text-brown-700">
            {Math.round(ratio * 100)}%
          </span>
        </div>

        {isSteps ? (
          <div className="min-w-0 flex-1 space-y-1.5">
            {editingGoal ? (
              <form onSubmit={handleSaveGoal} className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={500}
                  max={50000}
                  step={500}
                  autoFocus
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  aria-label="Daily step goal"
                  className="font-metric w-24 rounded-lg border border-cream-300 bg-cream-50 px-2 py-1 text-xs"
                />
                <Button type="submit" size="sm">
                  Save
                </Button>
              </form>
            ) : (
              <p className="font-metric text-sm font-semibold text-brown-700">
                {formatIndianNumber(workout.steps)}{' '}
                <span className="font-normal text-[var(--ink-muted)]">
                  / {formatIndianNumber(workout.stepTarget)} steps
                </span>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)]">
              <span className="font-metric">~{approxKm} km</span>
              <span>·</span>
              <button
                type="button"
                onClick={() => {
                  setGoalDraft(String(workout.stepTarget))
                  setEditingGoal(true)
                }}
                aria-label="Edit daily step goal"
                title="Edit goal"
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg hover:bg-cream-200/80 hover:text-brown-700 cursor-pointer"
              >
                <Pencil size={12} />
              </button>
              {workout.steps > 0 ? (
                <button
                  type="button"
                  onClick={() => actions.setWorkoutSteps(0)}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg hover:bg-cream-200/80 hover:text-brown-700 cursor-pointer"
                  aria-label="Reset today's steps"
                  title="Reset steps"
                >
                  <RotateCcw size={12} />
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex-1">
            <p className="flex items-center gap-1 text-sm text-brown-700">
              <Flame size={14} className="text-peach-400" /> {workout.durationMinutes} min session
            </p>
            <p className="text-xs text-[var(--ink-muted)]">
              {workout.completedSets} of {workout.totalSets} sets · tap bars below
            </p>

            <div className="mt-2.5 flex gap-1.5" role="group" aria-label="Toggle completed workout sets">
              {Array.from({ length: workout.totalSets }, (_, idx) => {
                const done = idx < workout.completedSets
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Mark ${idx + 1} sets completed`}
                    aria-pressed={done}
                    onClick={() =>
                      actions.setWorkoutSets(idx + 1 === workout.completedSets ? idx : idx + 1)
                    }
                    className={cn(
                      'h-2.5 flex-1 rounded-full transition-colors cursor-pointer',
                      done ? 'bg-peach-400' : 'bg-cream-200 hover:bg-peach-200',
                    )}
                  />
                )
              })}
            </div>
          </div>
        )}
      </div>

      {isSteps ? (
        <div className="mt-4 space-y-2.5">
          <div className="flex gap-1.5">
            {STEP_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => actions.setWorkoutSteps(workout.steps + preset.delta)}
                className="font-metric flex-1 rounded-xl border border-cream-300/70 bg-cream-50/75 py-1.5 text-xs font-medium text-brown-700 transition-colors hover:bg-peach-100 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <form onSubmit={handleLogExact} className="flex gap-1.5">
            <input
              type="number"
              min={0}
              max={100000}
              value={stepInput}
              onChange={(e) => setStepInput(e.target.value)}
              placeholder="Set exact steps (e.g. 6420)"
              aria-label="Exact step count"
              className="font-metric min-w-0 flex-1 rounded-xl border border-cream-300 bg-cream-50/80 px-3 py-1.5 text-xs text-brown-700"
            />
            <Button type="submit" variant="soft" size="sm">
              Set
            </Button>
          </form>
        </div>
      ) : null}
    </Card>
  )
}
