import { AlertTriangle, Check, Download, Droplet, Flame, Sparkles, Timer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { downloadPostcardPng, getWeeklyReflectionQuestion } from '@/lib/delight'
import { getExpiringAlerts } from '@/lib/expiry'
import { formatShortDate, getWeekRange } from '@/lib/format'
import { getLocalDateKey } from '@/lib/gamification'
import { useFocus } from '@/store/FocusContext'
import { useSanctuary } from '@/store/SanctuaryContext'

interface WeeklyReviewModalProps {
  open: boolean
  onClose: () => void
}

/**
 * Calm 1-screen "Sunday Reset" weekly digest summarizing rhythm, rest days,
 * focus minutes, hydration, mood insight, expiring items, and top 3 priorities.
 */
export function WeeklyReviewModal({ open, onClose }: WeeklyReviewModalProps) {
  const { state, actions } = useSanctuary()
  const focus = useFocus()
  const [todayKey] = useState(() => getLocalDateKey())
  const week = useMemo(() => getWeekRange(todayKey), [todayKey])

  const existingPriorities = state.weeklyPriorities[week.startKey] ?? ['', '', '']
  const [drafts, setDrafts] = useState<[string, string, string]>([
    existingPriorities[0] ?? '',
    existingPriorities[1] ?? '',
    existingPriorities[2] ?? '',
  ])

  const stats = useMemo(() => {
    const daySet = new Set(week.days)
    const restCount = state.restDays.filter((d) => daySet.has(d)).length

    let waterSum = 0
    let waterDays = 0
    for (const d of week.days) {
      const val = state.hydrationHistory[d]
      if (typeof val === 'number' && val > 0) {
        waterSum += val
        waterDays += 1
      }
    }
    const avgWater = waterDays > 0 ? (waterSum / waterDays).toFixed(1) : '—'

    const weekMoods = state.moodHistory.filter((m) => daySet.has(m.date))
    const brightCount = weekMoods.filter((m) => m.mood === 'great' || m.mood === 'good').length
    const bestStreak = state.habits.reduce((max, h) => Math.max(max, h.streak), 0)
    const habitChecks = state.habits.reduce(
      (sum, h) => sum + h.completedDates.filter((d) => daySet.has(d)).length,
      0,
    )
    const alerts = getExpiringAlerts(state, todayKey)

    return {
      restCount,
      avgWater,
      moodCount: weekMoods.length,
      brightCount,
      bestStreak,
      habitChecks,
      alerts,
    }
  }, [state, week.days, todayKey])

  function handleSavePriorities() {
    actions.setWeeklyPriorities(week.startKey, drafts)
    actions.notify('Weekly priorities saved', 'Ready for a calm week ahead.', 'sage')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sunday Reset"
      subtitle={`${formatShortDate(week.startKey)} – ${formatShortDate(week.endKey)} · Weekly reflection`}
    >
      <div className="space-y-4">
        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <Check size={12} className="text-[var(--accent-main)]" /> Habits
            </div>
            <p className="font-metric mt-1 text-xl font-semibold text-brown-700">
              {stats.habitChecks}
            </p>
            <p className="text-[10.5px] text-[var(--ink-muted)]">checked this week</p>
          </div>

          <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <Flame size={12} className="text-amber-500" /> Best streak
            </div>
            <p className="font-metric mt-1 text-xl font-semibold text-brown-700">
              {stats.bestStreak}d
            </p>
            <p className="text-[10.5px] text-[var(--ink-muted)]">
              {stats.restCount > 0 ? `${stats.restCount} rest day saved` : 'steady rhythm'}
            </p>
          </div>

          <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <Droplet size={12} className="text-sky-500" /> Avg water
            </div>
            <p className="font-metric mt-1 text-xl font-semibold text-brown-700">
              {stats.avgWater}
            </p>
            <p className="text-[10.5px] text-[var(--ink-muted)]">
              of {state.hydrationTarget} glasses
            </p>
          </div>

          <div className="rounded-xl border border-cream-300/60 bg-cream-50/55 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <Timer size={12} className="text-[var(--accent-main)]" /> Focus today
            </div>
            <p className="font-metric mt-1 text-xl font-semibold text-brown-700">
              {focus.todayMinutes}m
            </p>
            <p className="text-[10.5px] text-[var(--ink-muted)]">
              {focus.todaySessions} {focus.todaySessions === 1 ? 'session' : 'sessions'}
            </p>
          </div>
        </div>

        {/* Calm Insight Line */}
        <div className="flex items-start gap-2.5 rounded-xl border border-cream-300/60 bg-[var(--accent-soft)]/50 px-3.5 py-3 text-xs text-brown-700">
          <Sparkles size={15} className="mt-0.5 shrink-0 text-[var(--accent-deep)]" />
          <p className="leading-relaxed">
            {stats.moodCount > 0
              ? `You logged ${stats.moodCount} mood check-ins this week — ${stats.brightCount} felt Good or Bright.`
              : 'Log your mood and energy a few days this week to unlock personal rhythm insights.'}
          </p>
        </div>

        {/* Upcoming Expiring Items */}
        {stats.alerts.length > 0 ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-brown-700">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <p>
              <strong>{stats.alerts.length}</strong> expiring soon:{' '}
              {stats.alerts
                .slice(0, 3)
                .map((a) => `${a.name} (${a.label})`)
                .join(', ')}
            </p>
          </div>
        ) : null}

        {/* Rotating Weekly Reflection Question & Weekly Theme */}
        <div className="rounded-2xl border border-[var(--pill-active-border)] bg-[var(--pill-active-bg)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[var(--pill-active-fg)]">
              Weekly reflection prompt
            </span>
            {state.settings.weeklyWord ? (
              <span className="rounded-full bg-cream-50/70 px-2 py-0.5 text-[10px] font-semibold text-brown-700">
                Theme: {state.settings.weeklyWord}
              </span>
            ) : null}
          </div>
          <p className="font-journal mt-1.5 text-sm italic text-brown-700">
            “{getWeeklyReflectionQuestion(week.startKey)}”
          </p>
        </div>

        {/* Top 3 Priorities for the Week */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-brown-700">Top 3 priorities for this week</p>
          {[0, 1, 2].map((idx) => (
            <input
              key={idx}
              value={drafts[idx]}
              onChange={(e) => {
                const next: [string, string, string] = [...drafts]
                next[idx] = e.target.value
                setDrafts(next)
              }}
              placeholder={`Priority ${idx + 1}…`}
              maxLength={100}
              className="h-10 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <Button
            variant="soft"
            size="sm"
            onClick={() => {
              const isDark = state.settings.theme === 'twilight' || state.settings.theme === 'forest'
              downloadPostcardPng({
                eyebrow: `Sunday Reset · ${formatShortDate(week.startKey)} – ${formatShortDate(week.endKey)}`,
                title: state.settings.weeklyWord ? `Week of ${state.settings.weeklyWord}` : 'My Calm Week',
                subtitle: getWeeklyReflectionQuestion(week.startKey).slice(0, 52),
                stats: [
                  { label: 'Habits checked', value: String(stats.habitChecks) },
                  { label: 'Best streak', value: `${stats.bestStreak}d` },
                  { label: 'Avg water', value: `${stats.avgWater} gl` },
                  { label: 'Focus today', value: `${focus.todayMinutes}m` },
                ],
                dark: isDark,
                filename: `sthir-weekly-postcard-${week.startKey}.png`,
              })
              actions.notify('Weekly postcard saved', 'PNG downloaded to your device.', 'sage')
            }}
          >
            <Download size={13} /> Postcard PNG
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button size="sm" onClick={handleSavePriorities}>
              Save priorities
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
