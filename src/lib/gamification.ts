import type { Achievement, LifeBalanceArea, SanctuaryState } from '@/types'
import { clamp } from './validation'

export interface LevelInfo {
  level: number
  currentXp: number
  xpForNext: number
  progressPercent: number
  rank: string
}

export interface PillarStatus {
  id: 'schedule' | 'skinHair' | 'trackers' | 'habits'
  label: string
  done: number
  total: number
  ratio: number // 0..1
  color: string
}

export interface DayPillarsSummary {
  pillars: PillarStatus[]
  done: number
  total: number
  percent: number // 0..100 integer
  ratio: number // 0..1
}

const RANK_TITLES = [
  'Seedling',
  'Sprout',
  'Tender Leaf',
  'Sapling',
  'Quiet Gardener',
  'Mindful Grower',
  'Grove Keeper',
  'Woodland Guide',
  'Elder Canopy',
  'Sanctuary Sage',
] as const

/** Computes cumulative XP threshold needed to enter `level`. */
export function xpThresholdForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level))
  let total = 0
  for (let l = 1; l < safeLevel; l++) {
    total += 100 + l * 40
  }
  return total
}

/** Computes level, in-level XP progress, and rank title from total XP. */
export function getLevelInfo(totalXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(totalXp))
  let level = 1
  while (xp >= xpThresholdForLevel(level + 1) && level < 99) {
    level += 1
  }
  const levelStart = xpThresholdForLevel(level)
  const levelEnd = xpThresholdForLevel(level + 1)
  const currentXp = xp - levelStart
  const xpForNext = Math.max(1, levelEnd - levelStart)
  const progressPercent = Math.round((currentXp / xpForNext) * 100)
  const rank = RANK_TITLES[Math.min(level - 1, RANK_TITLES.length - 1)] ?? 'Sanctuary Sage'

  return { level, currentXp, xpForNext, progressPercent, rank }
}

/** Returns today's local date as YYYY-MM-DD (never UTC-shifted near midnight). */
export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Returns a calm greeting and resolved sky palette based on hour or user override. */
export function resolveTimeContext(
  skyMode: SanctuaryState['settings']['skyMode'],
  hour = new Date().getHours(),
): { greeting: string; palette: 'sunrise' | 'midday' | 'dusk' } {
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  if (skyMode !== 'auto') {
    return { greeting, palette: skyMode }
  }
  if (hour < 11) return { greeting, palette: 'sunrise' }
  if (hour < 18) return { greeting, palette: 'midday' }
  return { greeting, palette: 'dusk' }
}

/**
 * Computes exact per-date completion for the 4 Cairn pillars
 * (`Schedule`, `Skin & hair`, `Trackers`, `Habits`), Hero `%`, and week-strip rings.
 * Zero division guarded safely (empty list = 0%).
 */
export function calculateDayPillars(
  state: SanctuaryState,
  dateKey: string,
): DayPillarsSummary {
  const daySchedule = state.scheduleItems.filter((item) => item.date === dateKey)
  const schedDone = daySchedule.filter((item) => item.completed).length
  const schedTotal = daySchedule.length

  const skinSteps = [
    ...state.skinHair.morningSteps,
    ...state.skinHair.nightSteps,
    ...state.skinHair.hairSteps,
  ]
  const skinDone = skinSteps.filter((step) => step.completedDates.includes(dateKey)).length
  const skinTotal = skinSteps.length

  const trackerDone = state.trackers.filter((t) => t.completedDates.includes(dateKey)).length
  const trackerTotal = state.trackers.length

  const habitsDone = state.habits.filter((h) => h.completedDates.includes(dateKey)).length
  const habitsTotal = state.habits.length

  const pillars: PillarStatus[] = [
    {
      id: 'schedule',
      label: 'Schedule',
      done: schedDone,
      total: schedTotal,
      ratio: schedTotal === 0 ? 0 : schedDone / schedTotal,
      color: '#9db2c4', // Quartz stone
    },
    {
      id: 'skinHair',
      label: 'Skin & hair',
      done: skinDone,
      total: skinTotal,
      ratio: skinTotal === 0 ? 0 : skinDone / skinTotal,
      color: '#e5a87a', // Amber peach stone
    },
    {
      id: 'trackers',
      label: 'Trackers',
      done: trackerDone,
      total: trackerTotal,
      ratio: trackerTotal === 0 ? 0 : trackerDone / trackerTotal,
      color: '#dfb2be', // Blush rose stone
    },
    {
      id: 'habits',
      label: 'Habits',
      done: habitsDone,
      total: habitsTotal,
      ratio: habitsTotal === 0 ? 0 : habitsDone / habitsTotal,
      color: '#92b38b', // Sage base stone
    },
  ]

  const done = schedDone + skinDone + trackerDone + habitsDone
  const total = schedTotal + skinTotal + trackerTotal + habitsTotal
  const ratio = total === 0 ? 0 : clamp(done / total, 0, 1)
  const percent = total === 0 ? 0 : Math.round(ratio * 100)

  return { pillars, done, total, percent, ratio }
}

/** Legacy weighted daily progress helper preserved for tests & Forest overview. */
export function calculateTodayProgress(state: SanctuaryState): number {
  const habitRatio =
    state.habits.length > 0
      ? state.habits.filter((h) => h.completed).length / state.habits.length
      : 0
  const hydrationRatio = clamp(state.hydration / Math.max(1, state.hydrationTarget), 0, 1)
  const workoutRatio =
    state.workout.mode === 'steps'
      ? clamp(state.workout.steps / Math.max(1, state.workout.stepTarget), 0, 1)
      : clamp(state.workout.completedSets / Math.max(1, state.workout.totalSets), 0, 1)
  const meditationRatio = state.meditation.completedToday ? 1 : 0
  const todayKey = getLocalDateKey()
  const activeCareSteps = [
    ...state.skinHair.morningSteps,
    ...state.skinHair.nightSteps,
    ...state.skinHair.hairSteps,
  ]
  const skincareRatio =
    activeCareSteps.length > 0
      ? activeCareSteps.filter((s) => s.completedDates.includes(todayKey)).length /
        activeCareSteps.length
      : state.skincare.length > 0
        ? state.skincare.filter((r) => r.done).length / state.skincare.length
        : 0

  const weighted =
    habitRatio * 0.45 +
    hydrationRatio * 0.15 +
    workoutRatio * 0.15 +
    meditationRatio * 0.15 +
    skincareRatio * 0.1

  return clamp(weighted, 0, 1)
}

/** Computes dynamic Life Balance radar scores from live user activity. */
export function calculateLifeBalance(state: SanctuaryState): LifeBalanceArea[] {
  const scoreCategory = (cat: 'Body' | 'Mind' | 'Relationships' | 'Growth', bonus: number) => {
    const catHabits = state.habits.filter((h) => h.category === cat)
    const habitPart =
      catHabits.length > 0
        ? (catHabits.filter((h) => h.completed).length / catHabits.length) * 45
        : 22

    const catGoals = state.goals.filter((g) => g.category === cat)
    const goalPart =
      catGoals.length > 0
        ? (catGoals.reduce((sum, g) => sum + g.progress, 0) / catGoals.length) * 0.35
        : 20

    return Math.round(clamp(habitPart + goalPart + bonus, 15, 100))
  }

  const sleepRatio = clamp(state.sleep.lastNightHours / Math.max(1, state.sleep.targetHours), 0, 1)
  const bodyBonus =
    (state.hydration / Math.max(1, state.hydrationTarget)) * 12 + sleepRatio * 10

  const moodScores: Record<SanctuaryState['mood'], number> = {
    great: 18,
    good: 15,
    okay: 11,
    low: 7,
    rough: 4,
  }
  const mindBonus =
    (state.meditation.completedToday ? 10 : 0) + moodScores[state.mood] * 0.6

  const relBonus = state.habits.some((h) => h.category === 'Relationships' && h.completed)
    ? 28
    : 14

  const finishedBooks = state.bookshelf.filter((b) => b.completed).length
  const growthBonus = Math.min(24, finishedBooks * 6 + state.journal.length * 2)

  return [
    { area: 'Body', value: scoreCategory('Body', bodyBonus) },
    { area: 'Mind', value: scoreCategory('Mind', mindBonus) },
    { area: 'Relationships', value: scoreCategory('Relationships', relBonus) },
    { area: 'Growth', value: scoreCategory('Growth', growthBonus) },
  ]
}

/** Evaluates achievements shelf progress from the current Sanctuary state. */
export function evaluateAchievements(state: SanctuaryState): Achievement[] {
  const { level } = getLevelInfo(state.xp)
  const finishedBooks = state.bookshelf.filter((b) => b.completed).length
  const maxStreak = state.habits.reduce((max, h) => Math.max(max, h.streak), 0)
  const wellRestedDays = state.sleep.weekHours.filter((h) => h >= state.sleep.targetHours - 0.25).length
  const completedToday = state.habits.filter((h) => h.completed).length

  const items: Omit<Achievement, 'unlocked'>[] = [
    {
      id: 'first-bloom',
      title: 'First Bloom',
      description: 'Reach Level 5 in your growing forest.',
      icon: 'sprout',
      progress: Math.min(level, 5),
      target: 5,
    },
    {
      id: 'steady-flame',
      title: 'Steady Rhythm',
      description: 'Keep any habit streak alive for 7 days.',
      icon: 'flame',
      progress: Math.min(maxStreak, 7),
      target: 7,
    },
    {
      id: 'bookworm',
      title: 'Quiet Reader',
      description: 'Finish 3 books on your wooden shelf.',
      icon: 'book',
      progress: Math.min(finishedBooks, 3),
      target: 3,
    },
    {
      id: 'hydrated',
      title: 'Well Watered',
      description: 'Reach your daily hydration goal.',
      icon: 'droplets',
      progress: Math.min(state.hydration, state.hydrationTarget),
      target: state.hydrationTarget,
    },
    {
      id: 'rested',
      title: 'Moonlit Rest',
      description: 'Hit your sleep goal 4 nights this week.',
      icon: 'moon',
      progress: Math.min(wellRestedDays, 4),
      target: 4,
    },
    {
      id: 'calm-breath',
      title: 'Unrushed Breath',
      description: 'Complete 3 mindful breathing or meditation sessions.',
      icon: 'sparkles',
      progress: Math.min(state.meditation.totalSessions + state.breathingSessions, 3),
      target: 3,
    },
    {
      id: 'reflector',
      title: 'Kind Pages',
      description: 'Write 3 entries in your personal journal.',
      icon: 'heart',
      progress: Math.min(state.journal.length, 3),
      target: 3,
    },
    {
      id: 'daily-sweep',
      title: 'Full Sanctuary',
      description: 'Complete all daily habits in a single day.',
      icon: 'trophy',
      progress: completedToday,
      target: Math.max(1, state.habits.length),
    },
  ]

  return items.map((item) => ({
    ...item,
    unlocked: item.progress >= item.target,
  }))
}

/** Formats minutes/hours concisely for sleep display (e.g. 7h 42m). */
export function formatSleepDuration(hours: number): string {
  const safe = clamp(hours, 0, 24)
  const h = Math.floor(safe)
  const m = Math.round((safe - h) * 60)
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

/** Generates a collision-resistant local ID without external deps. */
export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
