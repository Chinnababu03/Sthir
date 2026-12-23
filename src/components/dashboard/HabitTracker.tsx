import gsap from 'gsap'
import {
  BookOpen,
  Check,
  Droplets,
  Dumbbell,
  Flame,
  Flower2,
  Footprints,
  Heart,
  Music,
  PenTool,
  Phone,
  PiggyBank,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { prefersReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { HabitIcon } from '@/types'

const iconMap: Record<HabitIcon, typeof Droplets> = {
  droplets: Droplets,
  dumbbell: Dumbbell,
  'flower-2': Flower2,
  'book-open': BookOpen,
  sparkles: Sparkles,
  'piggy-bank': PiggyBank,
  phone: Phone,
  sun: Sun,
  heart: Heart,
  'pen-tool': PenTool,
  music: Music,
  footprints: Footprints,
}

const burstAngles = [0, 60, 120, 180, 240, 300]

export function HabitTracker() {
  const { state, actions } = useSanctuary()
  const [adding, setAdding] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [recentBurstId, setRecentBurstId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const completedCount = state.habits.filter((h) => h.completed).length
  const allDone = state.habits.length > 0 && completedCount === state.habits.length

  useLayoutEffect(() => {
    if (!recentBurstId || prefersReducedMotion() || !containerRef.current) return
    const ctx = gsap.context(() => {
      const petals = containerRef.current!.querySelectorAll<HTMLElement>(
        `[data-burst="${recentBurstId}"]`,
      )
      petals.forEach((petal, idx) => {
        const rad = ((burstAngles[idx] ?? 0) * Math.PI) / 180
        gsap.fromTo(
          petal,
          { opacity: 0.95, scale: 0.85, x: 0, y: 0 },
          {
            opacity: 0,
            scale: 0.3,
            x: Math.cos(rad) * 28,
            y: Math.sin(rad) * 28,
            duration: 0.55,
            ease: 'power2.out',
          },
        )
      })
    }, containerRef)
    return () => ctx.revert()
  }, [recentBurstId])

  function handleToggle(id: string, wasCompleted: boolean) {
    actions.toggleHabit(id)
    if (!wasCompleted) {
      setRecentBurstId(id)
      setTimeout(() => setRecentBurstId((cur) => (cur === id ? null : cur)), 650)
    }
  }

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!newLabel.trim()) return
    actions.addHabit({ label: newLabel, icon: 'sun', category: 'Growth' })
    setNewLabel('')
    setAdding(false)
  }

  return (
    <Card className="col-span-12">
      <div ref={containerRef}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Today's Habits</CardTitle>
            <CardSubtitle>
              {allDone
                ? `All ${state.habits.length} completed — daily bonus earned`
                : `${completedCount} of ${state.habits.length} completed`}
            </CardSubtitle>
          </div>

          <Button variant="soft" size="sm" onClick={() => setAdding((v) => !v)}>
            <Plus size={14} />
            {adding ? 'Close' : 'Add habit'}
          </Button>
        </div>

        {adding ? (
          <form onSubmit={handleAdd} className="mt-4 flex flex-wrap gap-2">
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g. Evening stretch"
              maxLength={60}
              aria-label="New habit name"
              className="min-w-[200px] flex-1 rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2 text-sm text-brown-700 placeholder:text-brown-400/70"
            />
            <Button type="submit" size="sm">
              Save
            </Button>
          </form>
        ) : null}

        <div data-lenis-prevent className="mt-5 flex gap-3 overflow-x-auto pb-1">
          {state.habits.length === 0 ? (
            <p className="w-full rounded-2xl border border-dashed border-cream-300 bg-cream-100/60 px-4 py-6 text-center text-sm text-[var(--ink-muted)]">
              No habits yet. Use <span className="font-medium text-brown-700">Add habit</span> to begin a calm daily rhythm.
            </p>
          ) : null}
          {state.habits.map((habit) => {
            const Icon = iconMap[habit.icon] ?? Sparkles
            const showBurst = recentBurstId === habit.id
            return (
              <button
                key={habit.id}
                type="button"
                aria-pressed={habit.completed}
                aria-label={`${habit.label}, ${habit.completed ? 'completed' : 'not completed'}, ${habit.streak} day streak, plus ${habit.xpReward} XP`}
                onClick={() => handleToggle(habit.id, habit.completed)}
                className={cn(
                  'relative flex min-w-[116px] flex-col items-center gap-2 rounded-2xl border px-4 py-4 text-center transition-all duration-200 active:scale-[0.98] cursor-pointer',
                  habit.completed
                    ? 'border-[var(--accent-mid)] bg-[var(--accent-soft)]'
                    : 'border-cream-300 bg-cream-50 hover:bg-cream-200/60',
                )}
              >
                <div
                  className={cn(
                    'relative flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-150 active:scale-90',
                    habit.completed
                      ? 'bg-[var(--accent-main)] text-cream-50'
                      : 'bg-cream-200 text-brown-500',
                  )}
                >
                  <Icon size={18} />
                  {habit.completed ? (
                    <div className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-cream-50 text-[var(--accent-deep)] shadow-soft">
                      <Check size={12} strokeWidth={3} />
                    </div>
                  ) : null}

                  {showBurst
                    ? burstAngles.map((deg) => (
                        <span
                          key={deg}
                          data-burst={habit.id}
                          className="pointer-events-none absolute h-2 w-2 rounded-full bg-peach-300"
                        />
                      ))
                    : null}
                </div>

                <span className="text-xs font-medium text-brown-700">{habit.label}</span>

                <div className="flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-0.5">
                    <Flame
                      size={11}
                      className={habit.streak > 0 ? 'text-peach-400' : 'text-brown-400/50'}
                    />
                    {habit.streak}d
                  </span>
                  <span>+{habit.xpReward}</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </Card>
  )
}
