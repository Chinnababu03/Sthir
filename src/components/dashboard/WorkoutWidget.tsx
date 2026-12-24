import { Dumbbell, Flame, Footprints, Pencil, RotateCcw, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { ProgressRing } from '@/components/ui/progress-ring'
import { formatIndianNumber } from '@/lib/format'
import { playGentleChime } from '@/lib/sound'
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
  const [showExact, setShowExact] = useState(false)
  const [stepInput, setStepInput] = useState('')
  const [editingGoal, setEditingGoal] = useState(false)
  const [goalDraft, setGoalDraft] = useState(String(workout.stepTarget))

  const isSteps = workout.mode !== 'sets'
  const ratio = isSteps
    ? Math.min(1, workout.steps / Math.max(1, workout.stepTarget))
    : Math.min(1, workout.completedSets / Math.max(1, workout.totalSets))
  const approxKm = (workout.steps * 0.00076).toFixed(1)

  function bumpSteps(next: number) {
    actions.setWorkoutSteps(next)
    if (state.settings.soundEnabled) playGentleChime('tick')
  }

  function handleLogExact(e: FormEvent) {
    e.preventDefault()
    const val = Number(stepInput)
    if (!Number.isFinite(val) || val < 0) return
    bumpSteps(val)
    setStepInput('')
    setShowExact(false)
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
    <Card className="col-span-12 flex flex-col justify-between gap-4 p-6 sm:col-span-6 lg:col-span-4">
      <div className="flex items-center justify-between gap-2">
        <CardTitle>Movement</CardTitle>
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

      <div className="flex items-center gap-4">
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
          <div className="min-w-0 flex-1 space-y-1">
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
              <p className="font-metric text-2xl font-semibold tracking-tight text-brown-700 leading-none">
                <AnimatedNumber value={workout.steps} format={formatIndianNumber} />
              </p>
            )}
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <span className="font-metric">
                / {formatIndianNumber(workout.stepTarget)} · ~{approxKm} km
              </span>
              <button
                type="button"
                onClick={() => {
                  setGoalDraft(String(workout.stepTarget))
                  setEditingGoal(true)
                }}
                aria-label="Edit daily step goal"
                title="Edit goal"
                className="inline-flex h-5 w-5 items-center justify-center rounded-md hover:bg-cream-200/80 hover:text-brown-700 cursor-pointer"
              >
                <Pencil size={11} />
              </button>
              {workout.steps > 0 ? (
                <button
                  type="button"
                  onClick={() => bumpSteps(0)}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-md hover:bg-cream-200/80 hover:text-brown-700 cursor-pointer"
                  aria-label="Reset today's steps"
                  title="Reset steps"
                >
                  <RotateCcw size={11} />
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex-1">
            <p className="flex items-center gap-1 text-sm font-medium text-brown-700">
              <Flame size={14} className="text-peach-400" /> {workout.completedSets}/{workout.totalSets} sets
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
        <div className="space-y-3">
          {/* Sleek milestone path */}
          <div className="relative pt-3.5" aria-hidden="true">
            <div className="relative h-1.5 w-full rounded-full bg-cream-300/45">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--accent-mid)] to-peach-400 transition-[width] duration-500 ease-out"
                style={{ width: `${Math.round(ratio * 100)}%` }}
              />
              <span
                className={cn(
                  'absolute left-1/2 top-1/2 flex h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-all',
                  ratio >= 0.5 ? 'border-amber-400 bg-amber-400 text-white scale-110' : 'border-cream-300 bg-cream-50',
                )}
              >
                {ratio >= 0.5 && <Sparkles size={8} />}
              </span>
              <span
                className={cn(
                  'absolute right-0 top-1/2 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center rounded-full border transition-all',
                  ratio >= 1 ? 'border-emerald-500 bg-emerald-500 text-white scale-115' : 'border-cream-300 bg-cream-50',
                )}
              >
                {ratio >= 1 && <Sparkles size={8} />}
              </span>
              <span
                className="absolute -top-4 -translate-x-1/2 text-[var(--accent-main)] transition-[left] duration-500 ease-out"
                style={{ left: `${Math.min(96, Math.max(4, Math.round(ratio * 100)))}%` }}
              >
                <Footprints size={12} />
              </span>
            </div>
          </div>

          {showExact ? (
            <form onSubmit={handleLogExact} className="flex gap-1.5">
              <input
                type="number"
                autoFocus
                min={0}
                max={100000}
                value={stepInput}
                onChange={(e) => setStepInput(e.target.value)}
                placeholder="Exact steps"
                aria-label="Exact step count"
                className="font-metric h-8 min-w-0 flex-1 rounded-full border border-cream-300 bg-cream-50/80 px-3 text-xs text-brown-700"
              />
              <Button type="submit" size="sm">
                Set
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowExact(false)}>
                ×
              </Button>
            </form>
          ) : (
            <div className="flex items-center gap-1.5">
              {STEP_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => bumpSteps(workout.steps + preset.delta)}
                  className="font-metric flex-1 rounded-full border border-cream-300/65 bg-cream-50/60 py-1.5 text-xs font-medium text-brown-700 transition-transform hover:bg-cream-200/70 active:scale-95 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowExact(true)}
                className="rounded-full px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-muted)] hover:text-brown-700 cursor-pointer"
              >
                Exact
              </button>
            </div>
          )}
        </div>
      ) : null}
    </Card>
  )
}
