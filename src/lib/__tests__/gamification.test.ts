import { describe, expect, it } from 'vitest'
import { createEmptyState } from '@/data/sampleData'
import {
  calculateDayPillars,
  calculateLifeBalance,
  calculateTodayProgress,
  evaluateAchievements,
  formatSleepDuration,
  getLevelInfo,
  getLocalDateKey,
  resolveTimeContext,
  xpThresholdForLevel,
} from '@/lib/gamification'

describe('gamification engine', () => {
  it('computes strictly increasing XP thresholds per level', () => {
    expect(xpThresholdForLevel(1)).toBe(0)
    expect(xpThresholdForLevel(2)).toBe(140)
    expect(xpThresholdForLevel(3)).toBeGreaterThan(xpThresholdForLevel(2))
    expect(xpThresholdForLevel(10)).toBeGreaterThan(xpThresholdForLevel(9))
  })

  it('derives level info safely across edges and negative inputs', () => {
    const start = getLevelInfo(0)
    expect(start.level).toBe(1)
    expect(start.rank).toBe('Seedling')
    expect(start.currentXp).toBe(0)

    const negative = getLevelInfo(-250)
    expect(negative.level).toBe(1)
    expect(negative.currentXp).toBe(0)

    const threshold = xpThresholdForLevel(6)
    const lv6 = getLevelInfo(threshold + 20)
    expect(lv6.level).toBe(6)
    expect(lv6.currentXp).toBe(20)
    expect(lv6.rank).toBe('Mindful Grower')

    const max = getLevelInfo(999_999_999)
    expect(max.level).toBe(99)
  })

  it('resolves time-of-day greetings and manual sky overrides', () => {
    expect(resolveTimeContext('auto', 7)).toEqual({ greeting: 'Good morning', palette: 'sunrise' })
    expect(resolveTimeContext('auto', 14)).toEqual({ greeting: 'Good afternoon', palette: 'midday' })
    expect(resolveTimeContext('auto', 20)).toEqual({ greeting: 'Good evening', palette: 'dusk' })
    expect(resolveTimeContext('dusk', 8).palette).toBe('dusk')
    expect(resolveTimeContext('sunrise', 22).palette).toBe('sunrise')
  })

  it('starts completely clean with zero demo data', () => {
    const empty = createEmptyState()
    expect(empty.xp).toBe(0)
    expect(empty.habits).toEqual([])
    expect(empty.goals).toEqual([])
    expect(empty.bookshelf).toEqual([])
    expect(empty.journal).toEqual([])
    expect(empty.finance).toEqual([])
    expect(empty.visionItems).toEqual([])
    expect(empty.settings.name).toBe('')
    expect(empty.settings.theme).toBe('pearl')
    expect(calculateTodayProgress(empty)).toBe(0)
  })

  it('calculates Cairn day pillars safely including 0/0 empty days', () => {
    const empty = createEmptyState()
    const key = '2026-12-22'
    const zero = calculateDayPillars(empty, key)
    expect(zero.percent).toBe(0)
    expect(zero.done).toBe(0)
    expect(zero.total).toBe(0)
    expect(zero.pillars.every((p) => p.ratio === 0)).toBe(true)

    const partial = createEmptyState()
    partial.scheduleItems = [
      { id: 's1', date: key, time: '08:00', title: 'Walk', completed: true },
      { id: 's2', date: key, time: '10:00', title: 'Deep work', completed: false },
    ]
    partial.trackers = [
      { id: 't1', label: 'Magnesium', completedDates: [key] },
    ]
    partial.habits = [
      {
        id: 'h1',
        label: 'Read',
        icon: 'book-open',
        category: 'Mind',
        completed: true,
        completedDates: [key],
        streak: 1,
        xpReward: 15,
      },
    ]
    partial.skinHair.morningSteps = [
      { id: 'r1', title: 'Cleanser', completedDates: [key] },
    ]
    const res = calculateDayPillars(partial, key)
    expect(res.done).toBe(4)
    expect(res.total).toBe(5)
    expect(res.percent).toBe(80)
  })

  it('calculates live daily progress accurately from 0% to 100%', () => {
    const full = createEmptyState()
    full.habits = [
      {
        id: 'h1',
        label: 'Walk',
        icon: 'footprints',
        category: 'Body',
        completed: true,
        completedDates: [full.lastActiveDate],
        streak: 1,
        xpReward: 15,
      },
    ]
    full.hydration = full.hydrationTarget
    full.workout.steps = full.workout.stepTarget
    full.meditation.completedToday = true
    full.skincare = full.skincare.map((r) => ({ ...r, done: true }))
    expect(calculateTodayProgress(full)).toBe(1)

    // Verify legacy gym 'sets' mode still contributes to daily progress
    full.workout.mode = 'sets'
    full.workout.completedSets = full.workout.totalSets
    expect(calculateTodayProgress(full)).toBe(1)
  })

  it('recomputes dynamic life balance scores within [15, 100]', () => {
    const state = createEmptyState()
    const baseline = calculateLifeBalance(state)
    expect(baseline).toHaveLength(4)
    for (const entry of baseline) {
      expect(entry.value).toBeGreaterThanOrEqual(15)
      expect(entry.value).toBeLessThanOrEqual(100)
    }

    const improved = createEmptyState()
    improved.habits = [
      {
        id: 'h1',
        label: 'Run',
        icon: 'dumbbell',
        category: 'Body',
        completed: true,
        completedDates: [improved.lastActiveDate],
        streak: 3,
        xpReward: 20,
      },
    ]
    improved.mood = 'great'
    improved.hydration = improved.hydrationTarget
    const better = calculateLifeBalance(improved)
    const bodyBase = baseline.find((b) => b.area === 'Body')!.value
    const bodyBetter = better.find((b) => b.area === 'Body')!.value
    expect(bodyBetter).toBeGreaterThan(bodyBase)
  })

  it('evaluates achievement unlocks and clamps progress at target', () => {
    const state = createEmptyState()
    state.hydration = state.hydrationTarget
    state.habits = [
      {
        id: 'h1',
        label: 'Yoga',
        icon: 'flower-2',
        category: 'Mind',
        completed: true,
        completedDates: [state.lastActiveDate],
        streak: 10,
        xpReward: 20,
      },
    ]

    const badges = evaluateAchievements(state)
    expect(badges.find((b) => b.id === 'hydrated')?.unlocked).toBe(true)
    expect(badges.find((b) => b.id === 'steady-flame')?.unlocked).toBe(true)
    expect(badges.find((b) => b.id === 'daily-sweep')?.unlocked).toBe(true)
    for (const badge of badges) {
      expect(badge.progress).toBeLessThanOrEqual(badge.target)
    }
  })

  it('formats sleep duration and local dates cleanly', () => {
    expect(formatSleepDuration(8)).toBe('8h')
    expect(formatSleepDuration(7.5)).toBe('7h 30m')
    expect(formatSleepDuration(7.7)).toBe('7h 42m')
    expect(getLocalDateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})
