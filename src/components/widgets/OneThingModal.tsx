import { ArrowRight, CheckCircle2, Droplets, Sparkles, Sun } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { WaterGlass } from '@/components/ui/water-glass'
import { useToday } from '@/hooks/useToday'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { MoodOption } from '@/types'

const MOOD_CHOICES: { id: MoodOption; label: string }[] = [
  { id: 'rough', label: 'Heavy' },
  { id: 'low', label: 'Low' },
  { id: 'okay', label: 'Okay' },
  { id: 'good', label: 'Good' },
  { id: 'great', label: 'Bright' },
]

interface OneThingModalProps {
  open: boolean
  onClose: () => void
}

/**
 * Daily "One Thing" Guided Mode — tap Start my day and glide through
 * Water → Mood → Top Habit → Top Reminder → Calm Done in 60 seconds.
 */
export function OneThingModal({ open, onClose }: OneThingModalProps) {
  const { state, actions } = useSanctuary()
  const todayKey = useToday()
  const [step, setStep] = useState(0)

  const todayWater = state.hydrationHistory[todayKey] ?? state.hydration
  const todayMood = state.moodHistory.find((m) => m.date === todayKey)?.mood ?? state.mood
  const topHabit = state.habits.find((h) => !h.completedDates.includes(todayKey)) ?? state.habits[0]
  const topReminder = state.reminders.find((r) => !r.completed)

  const handleClose = () => {
    setStep(0)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Start my day"
      subtitle={`Step ${Math.min(step + 1, 4)} of 4 · one calm check-in at a time`}
    >
      <div className="space-y-5">
        {/* Progress pills */}
        <div className="flex gap-1.5" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors duration-300',
                i <= step ? 'bg-[var(--accent-main)]' : 'bg-cream-300/60',
              )}
            />
          ))}
        </div>

        {step === 0 && (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2 text-sm font-medium text-brown-700">
              <Droplets size={16} className="text-sky-500" />
              <span>1. Begin with water</span>
            </div>
            <WaterGlass
              glasses={todayWater}
              target={state.hydrationTarget}
              bottleSizeMl={state.settings.bottleSizeMl}
              onChange={(n) => actions.setHydration(n, todayKey)}
            />
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-2 text-sm font-medium text-brown-700">
              <Sun size={16} className="text-amber-500" />
              <span>2. How does today feel so far?</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {MOOD_CHOICES.map((m) => {
                const active = todayMood === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => actions.setMood(m.id, todayKey)}
                    className={cn(
                      'rounded-xl py-2.5 text-xs font-medium transition-all cursor-pointer',
                      active
                        ? 'pill-active shadow-soft'
                        : 'bg-cream-200/70 text-brown-600 hover:bg-cream-200',
                    )}
                  >
                    {m.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-2 text-sm font-medium text-brown-700">
              <Sparkles size={16} className="text-[var(--accent-main)]" />
              <span>3. One anchor habit</span>
            </div>
            {topHabit ? (
              <button
                type="button"
                onClick={() => actions.toggleHabit(topHabit.id, todayKey)}
                className={cn(
                  'flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition-colors cursor-pointer',
                  topHabit.completedDates.includes(todayKey)
                    ? 'border-[var(--accent-main)] bg-[var(--accent-soft)]'
                    : 'border-cream-300 bg-cream-50/70 hover:bg-cream-200/60',
                )}
              >
                <div>
                  <p className="text-sm font-semibold text-brown-700">
                    {topHabit.emoji ? `${topHabit.emoji} ` : ''}
                    {topHabit.label}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)]">{topHabit.streak}d streak</p>
                </div>
                <span className="text-xs font-medium text-[var(--accent-deep)]">
                  {topHabit.completedDates.includes(todayKey) ? 'Done ✓' : 'Tap to complete'}
                </span>
              </button>
            ) : (
              <p className="rounded-2xl bg-cream-200/55 p-4 text-xs text-[var(--ink-muted)]">
                No habits added yet — skip ahead and enjoy an uncluttered morning.
              </p>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-2 text-sm font-medium text-brown-700">
              <CheckCircle2 size={16} className="text-emerald-500" />
              <span>4. Top reminder on deck</span>
            </div>
            {topReminder ? (
              <div className="rounded-2xl border border-cream-300/70 bg-cream-50/70 p-4 space-y-3">
                <p className="text-sm font-medium text-brown-700">{topReminder.title}</p>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    onClick={() => actions.toggleReminder(topReminder.id)}
                  >
                    Mark done
                  </Button>
                  <Button
                    size="sm"
                    variant="soft"
                    onClick={() => actions.snoozeReminder(topReminder.id, 'tonight')}
                  >
                    Tonight
                  </Button>
                  <Button
                    size="sm"
                    variant="soft"
                    onClick={() => actions.snoozeReminder(topReminder.id, 'tomorrow')}
                  >
                    Tomorrow
                  </Button>
                </div>
              </div>
            ) : (
              <p className="rounded-2xl bg-cream-200/55 p-4 text-xs text-[var(--ink-muted)]">
                Clear mind — no open reminders right now.
              </p>
            )}
          </div>
        )}

        {step >= 4 && (
          <div className="space-y-3 py-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 size={24} />
            </div>
            <h3 className="font-serif text-xl font-semibold text-brown-700">You’re centered</h3>
            <p className="text-xs text-[var(--ink-muted)]">
              That took less than a minute. Move through today at your own pace.
            </p>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          {step > 0 && step < 4 ? (
            <Button variant="ghost" size="sm" onClick={() => setStep((s) => Math.max(0, s - 1))}>
              Back
            </Button>
          ) : (
            <span />
          )}
          {step < 4 ? (
            <Button size="sm" onClick={() => setStep((s) => s + 1)}>
              {step === 3 ? 'Finish' : 'Next'} <ArrowRight size={14} />
            </Button>
          ) : (
            <Button size="sm" onClick={handleClose}>
              Back to Today
            </Button>
          )}
        </div>
      </div>
    </Modal>
  )
}
