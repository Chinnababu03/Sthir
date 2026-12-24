import { getLocalDateKey } from '@/lib/gamification'
import { SCHEMA_VERSION } from '@/lib/validation'
import type { SanctuaryState, WeekdayIndex } from '@/types'

export const DEFAULT_DAY_LABELS: Record<WeekdayIndex, string> = {
  0: 'Focus day',
  1: 'Recovery day',
  2: 'Midweek reset',
  3: 'Deep work',
  4: 'Light flow',
  5: 'Slow weekend',
  6: 'Rest & prep',
}

/**
 * Returns a completely clean, demo-free starting state for a new user.
 * No prefilled habits, schedule blocks, groceries, bills, books, or journal entries.
 */
export function createEmptyState(): SanctuaryState {
  const today = getLocalDateKey()

  return {
    schemaVersion: SCHEMA_VERSION,
    lastActiveDate: today,
    xp: 0,
    dailyXp: 0,
    dailyQuestBonusClaimed: false,
    moodCheckInClaimed: false,
    hydrationGoalClaimed: false,
    workoutGoalClaimed: false,
    habits: [],
    scheduleItems: [],
    scheduleTemplates: [],
    restDays: [],
    weeklyPriorities: {},
    trackers: [],
    reminders: [],
    calendarEvents: [],
    groceries: [],
    skinHair: {
      dayLabels: { ...DEFAULT_DAY_LABELS },
      morningSteps: [],
      nightSteps: [],
      hairSteps: [],
      products: [],
    },
    money: {
      monthlyIncomeInr: 0,
      bills: [],
    },
    rules: [],
    dayFocus: {},
    focusHistory: {},
    hydration: 0,
    hydrationTarget: 8,
    hydrationHistory: {},
    mood: 'okay',
    moodHistory: [],
    energyHistory: [],
    sleep: {
      targetHours: 8,
      lastNightHours: 0,
      weekHours: [0, 0, 0, 0, 0, 0, 0],
    },
    workout: {
      title: 'Daily walk',
      durationMinutes: 30,
      completedSets: 0,
      totalSets: 4,
      mode: 'steps',
      steps: 0,
      stepTarget: 10000,
    },
    meditation: {
      title: 'Quiet stillness',
      durationMinutes: 10,
      completedToday: false,
      totalSessions: 0,
    },
    breathingSessions: 0,
    skincare: [
      { id: 'morning', label: 'Morning', done: false, steps: [] },
      { id: 'evening', label: 'Evening', done: false, steps: [] },
    ],
    goals: [],
    visionItems: [],
    bookshelf: [],
    activeBookId: '',
    journal: [],
    finance: [],
    noSpendStreak: 0,
    savingsTarget: 50000, // ₹50,000 default target, editable in Money
    consistencyData: Array.from({ length: 35 }, () => 0),
    activityLog: [],
    settings: {
      name: '',
      skyMode: 'auto',
      accent: 'sage',
      theme: 'pearl',
      appearance: 'auto',
      fontStyle: 'studio',
      surfaceStyle: 'frost',
      vantaEffect: 'fog',
      smoothScroll: true,
      sidebarCollapsed: false,
      soundEnabled: false,
      digestEnabled: false,
      clearOnSignOut: true,
      dailyIntention: 'Take a breath. Today is yours to shape, gently.',
      moodNote: '',
    },
  }
}
