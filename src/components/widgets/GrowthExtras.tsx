import { Check, Download, Flame, Luggage, Plus, Sparkles, Trash2, Trophy } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useToday } from '@/hooks/useToday'
import { addDaysToIso, downloadPostcardPng } from '@/lib/delight'
import { formatIndianNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'

/**
 * Growth Gentle Progress & Utility Suite:
 * - Year Heatmap (16-week life rhythm grid)
 * - Personal Bests (compete only with yourself)
 * - Shareable Milestone / Year-in-Review Postcard PNG export
 * - Trip Mode (packing checklist + automatic streak pause)
 */
export function GrowthExtras() {
  const { state, actions } = useSanctuary()
  const todayKey = useToday()
  const [packDraft, setPackDraft] = useState('')

  // 16-week (112-day) activity heatmap built from habits, water, focus, journal
  const heatmapCells = useMemo(() => {
    const activeSet = new Map<string, number>()
    const bump = (d: string, w = 1) => activeSet.set(d, (activeSet.get(d) ?? 0) + w)

    for (const h of state.habits) {
      for (const d of h.completedDates) bump(d, 1)
    }
    for (const [d, g] of Object.entries(state.hydrationHistory)) {
      if (g >= Math.ceil(state.hydrationTarget * 0.5)) bump(d, 1)
    }
    for (const [d, f] of Object.entries(state.focusHistory)) {
      if (f.minutes > 0) bump(d, 1)
    }
    for (const j of state.journal) bump(j.date, 1)

    return Array.from({ length: 112 }, (_, idx) => {
      const date = addDaysToIso(todayKey, idx - 111)
      const score = activeSet.get(date) ?? 0
      return { date, score }
    })
  }, [state.focusHistory, state.habits, state.hydrationHistory, state.hydrationTarget, state.journal, todayKey])

  // Personal bests
  const bestStreak = state.habits.reduce((m, h) => Math.max(m, h.streak), 0)
  const longestFocusDay = Object.values(state.focusHistory).reduce(
    (m, f) => Math.max(m, f.minutes),
    0,
  )
  const totalGlasses = Object.values(state.hydrationHistory).reduce((a, b) => a + b, 0)
  const totalFocusHours = Math.round(
    (Object.values(state.focusHistory).reduce((a, f) => a + f.minutes, 0) / 60) * 10,
  ) / 10

  // Friendly Tiny Wins feed
  const tinyWins = useMemo(() => {
    const wins: string[] = []
    const todayWater = state.hydrationHistory[todayKey] ?? state.hydration
    if (todayWater > 0) wins.push(`You drank ${todayWater} ${todayWater === 1 ? 'glass' : 'glasses'} of water today.`)
    if (state.workout.steps > 0) wins.push(`You walked ${formatIndianNumber(state.workout.steps)} steps today.`)
    const todayFocus = state.focusHistory[todayKey]?.minutes ?? 0
    if (todayFocus > 0) wins.push(`You stayed focused for ${todayFocus} minutes today.`)
    const doneHabits = state.habits.filter((h) => h.completed).length
    if (doneHabits > 0) wins.push(`You checked off ${doneHabits} daily ${doneHabits === 1 ? 'habit' : 'habits'}.`)
    return wins
  }, [state.focusHistory, state.habits, state.hydration, state.hydrationHistory, state.workout.steps, todayKey])

  function handleExportMilestoneCard() {
    const isDark = state.settings.theme === 'twilight' || state.settings.theme === 'forest'
    downloadPostcardPng({
      eyebrow: 'Sthir · Personal Milestone',
      title: bestStreak >= 7 ? `${bestStreak}-Day Steady Streak` : 'Calm Rhythm Snapshot',
      subtitle: state.settings.weeklyWord
        ? `Theme: ${state.settings.weeklyWord}`
        : 'Quiet consistency, zero noise.',
      stats: [
        { label: 'Best streak', value: `${bestStreak}d` },
        { label: 'Focus logged', value: `${totalFocusHours}h` },
        { label: 'Water glasses', value: formatIndianNumber(totalGlasses) },
        { label: 'Journal notes', value: String(state.journal.length) },
      ],
      dark: isDark,
      filename: `sthir-milestone-${todayKey}.png`,
    })
    actions.notify('Milestone card saved', 'PNG postcard downloaded — nothing posted online.', 'sage')
  }

  function handleAddPackItem(e: FormEvent) {
    e.preventDefault()
    if (!packDraft.trim()) return
    actions.addTripPackingItem(packDraft)
    setPackDraft('')
  }

  return (
    <div className="space-y-4">
      {/* Personal Bests + Shareable Postcard */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="space-y-4 p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Personal bests</CardTitle>
              <CardSubtitle>Last 16 weeks</CardSubtitle>
            </div>
            <Button size="sm" variant="soft" onClick={handleExportMilestoneCard}>
              <Download size={13} /> Share card (PNG)
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="mat-inset rounded-2xl p-3">
              <p className="text-[11px] text-[var(--ink-muted)]">Best streak</p>
              <p className="mt-1 flex items-center gap-1 text-xl font-semibold text-brown-700">
                <Flame size={15} className="text-amber-500" />
                <AnimatedNumber value={bestStreak} />d
              </p>
            </div>
            <div className="mat-inset rounded-2xl p-3">
              <p className="text-[11px] text-[var(--ink-muted)]">Longest focus day</p>
              <p className="mt-1 text-xl font-semibold text-brown-700">
                <AnimatedNumber value={longestFocusDay} />m
              </p>
            </div>
            <div className="mat-inset rounded-2xl p-3">
              <p className="text-[11px] text-[var(--ink-muted)]">Total glasses</p>
              <p className="mt-1 text-xl font-semibold text-brown-700">
                <AnimatedNumber value={totalGlasses} />
              </p>
            </div>
            <div className="mat-inset rounded-2xl p-3">
              <p className="text-[11px] text-[var(--ink-muted)]">Focus hours</p>
              <p className="mt-1 flex items-center gap-1 text-xl font-semibold text-brown-700">
                <Trophy size={14} className="text-[var(--accent-main)]" />
                {totalFocusHours}h
              </p>
            </div>
          </div>

          {/* 16-week Life Rhythm Heatmap */}
          <div className="overflow-x-auto pt-1">
            <div
              className="grid grid-flow-col grid-rows-7 gap-1"
              role="img"
              aria-label="16-week activity rhythm heatmap"
            >
              {heatmapCells.map((cell) => (
                <span
                  key={cell.date}
                  title={`${cell.date}: ${cell.score} rhythm check-ins`}
                  className={cn(
                    'h-3 w-3 rounded-[3px] transition-colors',
                    cell.score === 0 && 'bg-cream-300/45',
                    cell.score === 1 && 'bg-[var(--accent-main)]/35',
                    cell.score === 2 && 'bg-[var(--accent-main)]/65',
                    cell.score >= 3 && 'bg-[var(--accent-main)]',
                  )}
                />
              ))}
            </div>
          </div>
        </Card>

        {/* Friendly Tiny Wins Feed */}
        <Card className="space-y-3 p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <CardTitle>Tiny wins</CardTitle>
            <span className="icon-well">
              <Sparkles size={15} />
            </span>
          </div>
          {tinyWins.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">Nothing logged yet today.</p>
          ) : (
            <ul className="space-y-2">
              {tinyWins.map((win, idx) => (
                <li key={idx} className="flex items-start gap-2 rounded-xl bg-cream-200/45 px-3 py-2 text-xs text-brown-700">
                  <Check size={13} className="mt-0.5 shrink-0 text-emerald-500" />
                  <span>{win}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Trip Mode: Packing checklist + Streak pause dates */}
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="icon-well">
              <Luggage size={15} />
            </span>
            <div>
              <CardTitle>Trip mode</CardTitle>
              <CardSubtitle>
                {state.tripMode.active ? 'Active · streaks paused' : 'Pause streaks & pack'}
              </CardSubtitle>
            </div>
          </div>
          <Button
            size="sm"
            variant={state.tripMode.active ? 'primary' : 'soft'}
            onClick={() => actions.updateTripMode({ active: !state.tripMode.active })}
          >
            {state.tripMode.active ? 'Trip active ✓' : 'Enable trip mode'}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            value={state.tripMode.title}
            onChange={(e) => actions.updateTripMode({ title: e.target.value })}
            placeholder="Trip name (e.g. Goa weekend)"
            maxLength={60}
            className="h-9 rounded-xl border border-cream-300/80 bg-cream-50/75 px-3 text-xs text-brown-700"
          />
          <input
            type="date"
            value={state.tripMode.startDate ?? ''}
            onChange={(e) => actions.updateTripMode({ startDate: e.target.value || undefined })}
            aria-label="Trip start date"
            className="h-9 rounded-xl border border-cream-300/80 bg-cream-50/75 px-3 text-xs text-brown-700"
          />
          <input
            type="date"
            value={state.tripMode.endDate ?? ''}
            onChange={(e) => actions.updateTripMode({ endDate: e.target.value || undefined })}
            aria-label="Trip end date"
            className="h-9 rounded-xl border border-cream-300/80 bg-cream-50/75 px-3 text-xs text-brown-700"
          />
        </div>

        <form onSubmit={handleAddPackItem} className="flex gap-2">
          <input
            value={packDraft}
            onChange={(e) => setPackDraft(e.target.value)}
            placeholder="Add packing item (e.g. Charger, Sunscreen, Passport)"
            maxLength={80}
            className="h-9 min-w-0 flex-1 rounded-xl border border-cream-300/80 bg-cream-50/75 px-3 text-xs text-brown-700"
          />
          <Button type="submit" size="sm" variant="soft">
            <Plus size={14} /> Add
          </Button>
        </form>

        {state.tripMode.packing.length > 0 ? (
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {state.tripMode.packing.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-cream-200/45 px-3 py-2 text-xs"
              >
                <button
                  type="button"
                  onClick={() => actions.toggleTripPackingItem(item.id)}
                  className={cn(
                    'flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer',
                    item.packed ? 'line-through text-[var(--ink-muted)]' : 'text-brown-700',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                      item.packed
                        ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-white'
                        : 'border-cream-300',
                    )}
                  >
                    {item.packed && <Check size={10} strokeWidth={3} />}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${item.label}`}
                  onClick={() => actions.removeTripPackingItem(item.id)}
                  className="text-[var(--ink-muted)] hover:text-brown-700 cursor-pointer"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </Card>
    </div>
  )
}
