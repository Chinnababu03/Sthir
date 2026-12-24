import gsap from 'gsap'
import {
  BookOpen,
  Check,
  Clock,
  Droplets,
  Dumbbell,
  Flame,
  Flower2,
  Footprints,
  Heart,
  Link2,
  Music,
  PenTool,
  Phone,
  PiggyBank,
  Plus,
  Snowflake,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useToday } from '@/hooks/useToday'
import { addDaysToIso } from '@/lib/delight'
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

const CALM_SWATCHES = [
  { name: 'Sky', hex: '#5ac8fa' },
  { name: 'Sage', hex: '#30d158' },
  { name: 'Amber', hex: '#ff9f0a' },
  { name: 'Iris', hex: '#7d7aff' },
] as const

/** Optional 20-second calm colour-match micro-moment unlocked after checking off a habit. */
function CalmMicroGame({ onClose }: { onClose: () => void }) {
  const [targetIdx, setTargetIdx] = useState(() => Math.floor(Math.random() * CALM_SWATCHES.length))
  const [score, setScore] = useState(0)
  const target = CALM_SWATCHES[targetIdx] ?? CALM_SWATCHES[0]

  const pick = (idx: number) => {
    if (idx === targetIdx) {
      const next = score + 1
      setScore(next)
      if (next >= 3) {
        onClose()
        return
      }
      setTargetIdx((idx + 1 + Math.floor(Math.random() * 3)) % CALM_SWATCHES.length)
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--pill-active-border)] bg-[var(--pill-active-bg)] px-4 py-3">
      <div className="text-xs">
        <p className="font-semibold text-brown-700">
          20-sec calm reset · tap <span className="underline">{target.name}</span> ({score}/3)
        </p>
        <p className="text-[11px] text-[var(--ink-muted)]">Skippable anytime — just a tiny brain-stretch.</p>
      </div>
      <div className="flex items-center gap-2">
        {CALM_SWATCHES.map((s, idx) => (
          <button
            key={s.name}
            type="button"
            onClick={() => pick(idx)}
            aria-label={`Match ${s.name}`}
            className="h-7 w-7 rounded-full border-2 border-white/70 shadow-sm transition-transform active:scale-90 cursor-pointer"
            style={{ backgroundColor: s.hex }}
          />
        ))}
        <button
          type="button"
          onClick={onClose}
          className="ml-1 rounded-full px-2 py-1 text-[11px] text-[var(--ink-muted)] hover:text-brown-700 cursor-pointer"
        >
          Skip
        </button>
      </div>
    </div>
  )
}

export function HabitTracker() {
  const { state, actions } = useSanctuary()
  const today = useToday()
  const [adding, setAdding] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [newEmoji, setNewEmoji] = useState('')
  const [newStackAfter, setNewStackAfter] = useState('')
  const [newTimeSlot, setNewTimeSlot] = useState('')
  const [recentBurstId, setRecentBurstId] = useState<string | null>(null)
  const [lastCompletedLabel, setLastCompletedLabel] = useState<string | null>(null)
  const [showMicroGame, setShowMicroGame] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const completedCount = state.habits.filter((h) => h.completed).length
  const allDone = state.habits.length > 0 && completedCount === state.habits.length
  const isRestDay = state.restDays.includes(today)

  const graceLeft = useMemo(() => {
    const sevenDaysAgo = addDaysToIso(today, -7)
    const used = state.gracePassesUsed.filter((d) => d >= sevenDaysAgo).length
    return Math.max(0, 2 - used)
  }, [state.gracePassesUsed, today])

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

  function handleToggle(id: string, label: string, wasCompleted: boolean) {
    actions.toggleHabit(id)
    if (!wasCompleted) {
      setRecentBurstId(id)
      setLastCompletedLabel(label.toLowerCase())
      setShowMicroGame(true)
      setTimeout(() => setRecentBurstId((cur) => (cur === id ? null : cur)), 650)
    }
  }

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!newLabel.trim()) return
    actions.addHabit({
      label: newLabel,
      icon: 'sun',
      category: 'Growth',
      emoji: newEmoji.trim() || undefined,
      stackAfter: newStackAfter.trim() || undefined,
      timeSlot: newTimeSlot || undefined,
    })
    setNewLabel('')
    setNewEmoji('')
    setNewStackAfter('')
    setNewTimeSlot('')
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

          <div className="flex flex-wrap items-center gap-2">
            {/* Streak with grace indicator */}
            <span
              title="Up to 2 automatic streak-freeze grace passes per week so a rough day never resets you."
              className="inline-flex items-center gap-1 rounded-full border border-cream-300/70 bg-cream-50/60 px-2.5 py-1 text-[11px] font-medium text-brown-600"
            >
              <Snowflake size={12} className="text-sky-500" />
              {isRestDay ? 'Rest shield on' : `${graceLeft} free ${graceLeft === 1 ? 'pass' : 'passes'} left`}
            </span>

            <Button variant="soft" size="sm" onClick={() => setAdding((v) => !v)}>
              <Plus size={14} />
              {adding ? 'Close' : 'Add habit'}
            </Button>
          </div>
        </div>

        {adding ? (
          <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-12">
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g. Evening stretch"
              maxLength={60}
              aria-label="New habit name"
              className="sm:col-span-4 rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2 text-sm text-brown-700 placeholder:text-brown-400/70"
            />
            <input
              value={newEmoji}
              onChange={(e) => setNewEmoji(e.target.value)}
              placeholder="Emoji (opt)"
              maxLength={4}
              aria-label="Optional habit emoji"
              className="sm:col-span-2 rounded-2xl border border-cream-300 bg-cream-100 px-3 py-2 text-sm text-brown-700 placeholder:text-brown-400/70"
            />
            <input
              value={newStackAfter}
              onChange={(e) => setNewStackAfter(e.target.value)}
              placeholder="After… (e.g. skincare)"
              maxLength={60}
              aria-label="Habit stack cue"
              className="sm:col-span-3 rounded-2xl border border-cream-300 bg-cream-100 px-3 py-2 text-sm text-brown-700 placeholder:text-brown-400/70"
            />
            <input
              type="time"
              value={newTimeSlot}
              onChange={(e) => setNewTimeSlot(e.target.value)}
              aria-label="Optional schedule time slot"
              title="Optional time slot (auto-appears in Today's schedule)"
              className="sm:col-span-2 rounded-2xl border border-cream-300 bg-cream-100 px-2.5 py-2 text-xs text-brown-700"
            />
            <Button type="submit" size="sm" className="sm:col-span-1">
              Save
            </Button>
          </form>
        ) : null}

        {showMicroGame && <CalmMicroGame onClose={() => setShowMicroGame(false)} />}

        <div data-lenis-prevent className="mt-5 flex gap-3 overflow-x-auto pb-1">
          {state.habits.length === 0 ? (
            <p className="w-full rounded-2xl border border-dashed border-cream-300 bg-cream-100/60 px-4 py-6 text-center text-sm text-[var(--ink-muted)]">
              No habits yet. Use <span className="font-medium text-brown-700">Add habit</span> to begin a calm daily rhythm.
            </p>
          ) : null}
          {state.habits.map((habit) => {
            const Icon = iconMap[habit.icon] ?? Sparkles
            const showBurst = recentBurstId === habit.id
            const isStackedNext =
              !habit.completed &&
              Boolean(habit.stackAfter && lastCompletedLabel && habit.stackAfter.toLowerCase().includes(lastCompletedLabel))

            // Streak flame tier: grows at 7, 30, and 100 days
            const flameSize = habit.streak >= 100 ? 15 : habit.streak >= 30 ? 13.5 : habit.streak >= 7 ? 12.5 : 11
            const flameColor =
              habit.streak >= 100
                ? 'text-indigo-500'
                : habit.streak >= 30
                  ? 'text-rose-500'
                  : habit.streak >= 7
                    ? 'text-amber-500'
                    : habit.streak > 0
                      ? 'text-peach-400'
                      : 'text-brown-400/50'

            return (
              <button
                key={habit.id}
                type="button"
                aria-pressed={habit.completed}
                aria-label={`${habit.label}, ${habit.completed ? 'completed' : 'not completed'}, ${habit.streak} day streak, plus ${habit.xpReward} XP`}
                onClick={() => handleToggle(habit.id, habit.label, habit.completed)}
                className={cn(
                  'relative flex min-w-[128px] flex-col items-center gap-2 rounded-2xl border px-4 py-4 text-center transition-all duration-200 active:scale-[0.98] cursor-pointer',
                  habit.completed
                    ? 'border-[var(--accent-mid)] bg-[var(--accent-soft)]'
                    : isStackedNext
                      ? 'border-[var(--accent-main)] bg-[var(--pill-active-bg)] ring-2 ring-[var(--accent-main)]/30'
                      : 'border-cream-300 bg-cream-50 hover:bg-cream-200/60',
                )}
              >
                {isStackedNext && (
                  <span className="absolute -top-2 rounded-full bg-[var(--accent-main)] px-2 py-0.5 text-[9px] font-semibold text-white">
                    Next up
                  </span>
                )}
                <div
                  className={cn(
                    'relative flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-150 active:scale-90',
                    habit.completed
                      ? 'bg-[var(--accent-main)] text-cream-50'
                      : 'bg-cream-200 text-brown-500',
                  )}
                >
                  {habit.emoji ? (
                    <span className="text-lg leading-none" aria-hidden="true">
                      {habit.emoji}
                    </span>
                  ) : (
                    <Icon size={18} />
                  )}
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

                {habit.stackAfter && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-[var(--ink-muted)]">
                    <Link2 size={9} /> {habit.stackAfter}
                  </span>
                )}
                {habit.timeSlot && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-[var(--ink-muted)]">
                    <Clock size={9} /> {habit.timeSlot}
                  </span>
                )}

                <div className="flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-0.5">
                    {isRestDay ? (
                      <Snowflake size={12} className="text-sky-400" />
                    ) : (
                      <Flame size={flameSize} className={flameColor} />
                    )}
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
