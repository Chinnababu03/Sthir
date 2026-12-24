import { Check, Droplet, Flame, Sparkles, Timer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { formatMonthYear } from '@/lib/format'
import { getLocalDateKey } from '@/lib/gamification'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { MoodOption } from '@/types'

interface MonthlyReviewModalProps {
  open: boolean
  onClose: () => void
}

const MOOD_META: { id: MoodOption; label: string; color: string }[] = [
  { id: 'great', label: 'Bright', color: '#34c759' },
  { id: 'good', label: 'Good', color: '#30d158' },
  { id: 'okay', label: 'Okay', color: '#0a84ff' },
  { id: 'low', label: 'Low', color: '#ff9f0a' },
  { id: 'rough', label: 'Heavy', color: '#ff453a' },
]

/** Calm calendar-month digest summarizing habits, mood distribution, energy, hydration, and focus minutes. */
export function MonthlyReviewModal({ open, onClose }: MonthlyReviewModalProps) {
  const { state } = useSanctuary()
  const [today] = useState(() => new Date())
  const monthPrefix = getLocalDateKey(today).slice(0, 7)
  const monthLabel = formatMonthYear(today)

  const stats = useMemo(() => {
    const habitChecks = state.habits.reduce(
      (sum, h) => sum + h.completedDates.filter((d) => d.startsWith(monthPrefix)).length,
      0,
    )
    const bestStreak = state.habits.reduce((max, h) => Math.max(max, h.streak), 0)
    const restDays = state.restDays.filter((d) => d.startsWith(monthPrefix)).length

    const waterEntries = Object.entries(state.hydrationHistory).filter(
      ([d, v]) => d.startsWith(monthPrefix) && v > 0,
    )
    const avgWater =
      waterEntries.length > 0
        ? (waterEntries.reduce((sum, [, v]) => sum + v, 0) / waterEntries.length).toFixed(1)
        : '—'

    const focusEntries = Object.entries(state.focusHistory).filter(([d]) => d.startsWith(monthPrefix))
    const focusMinutes = focusEntries.reduce((sum, [, v]) => sum + v.minutes, 0)
    const focusSessions = focusEntries.reduce((sum, [, v]) => sum + v.sessions, 0)

    const moods = state.moodHistory.filter((m) => m.date.startsWith(monthPrefix))
    const moodCounts: Record<MoodOption, number> = {
      great: 0,
      good: 0,
      okay: 0,
      low: 0,
      rough: 0,
    }
    for (const m of moods) moodCounts[m.mood] += 1

    const energies = state.energyHistory.filter((e) => e.date.startsWith(monthPrefix))
    const avgEnergy =
      energies.length > 0
        ? (energies.reduce((sum, e) => sum + e.value, 0) / energies.length).toFixed(1)
        : '—'

    return {
      habitChecks,
      bestStreak,
      restDays,
      avgWater,
      focusMinutes,
      focusSessions,
      moodTotal: moods.length,
      moodCounts,
      avgEnergy,
    }
  }, [state, monthPrefix])

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Monthly Review"
      subtitle={`${monthLabel} · Habits, mood, energy & focus trends`}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <Check size={12} className="text-[var(--accent-main)]" /> Habits
            </div>
            <p className="font-metric mt-1 text-xl font-semibold text-brown-700">
              {stats.habitChecks}
            </p>
            <p className="text-[10.5px] text-[var(--ink-muted)]">checks</p>
          </div>
          <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <Flame size={12} className="text-amber-500" /> Streak
            </div>
            <p className="font-metric mt-1 text-xl font-semibold text-brown-700">
              {stats.bestStreak}d
            </p>
            <p className="text-[10.5px] text-[var(--ink-muted)]">{stats.restDays} rest days</p>
          </div>
          <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <Droplet size={12} className="text-sky-500" /> Water / Energy
            </div>
            <p className="font-metric mt-1 text-xl font-semibold text-brown-700">
              {stats.avgWater}
            </p>
            <p className="text-[10.5px] text-[var(--ink-muted)]">avg energy {stats.avgEnergy}/5</p>
          </div>
          <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <Timer size={12} className="text-[var(--accent-main)]" /> Focus
            </div>
            <p className="font-metric mt-1 text-xl font-semibold text-brown-700">
              {stats.focusMinutes}m
            </p>
            <p className="text-[10.5px] text-[var(--ink-muted)]">{stats.focusSessions} sessions</p>
          </div>
        </div>

        {/* Mood Distribution Bar */}
        <div className="space-y-2 rounded-xl border border-cream-300/60 bg-cream-50/55 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-brown-700">
              <Sparkles size={13} className="text-[var(--accent-main)]" /> Mood breakdown
            </span>
            <span className="font-metric text-[var(--ink-muted)]">
              {stats.moodTotal} check-ins
            </span>
          </div>
          {stats.moodTotal === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">
              No mood check-ins logged yet in {monthLabel}.
            </p>
          ) : (
            <>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-cream-200/80">
                {MOOD_META.map((m) => {
                  const count = stats.moodCounts[m.id]
                  if (count === 0) return null
                  return (
                    <div
                      key={m.id}
                      title={`${m.label}: ${count}`}
                      style={{
                        width: `${(count / stats.moodTotal) * 100}%`,
                        backgroundColor: m.color,
                      }}
                    />
                  )
                })}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--ink-muted)]">
                {MOOD_META.filter((m) => stats.moodCounts[m.id] > 0).map((m) => (
                  <span key={m.id} className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: m.color }} />
                    {m.label} <span className="font-metric font-semibold text-brown-700">{stats.moodCounts[m.id]}</span>
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  )
}
