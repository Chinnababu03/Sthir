import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createEmptyState } from '@/data/sampleData'
import { pullSnapshotFromCloud, pushSnapshotToCloud } from '@/lib/cloudSync'
import {
  calculateLifeBalance,
  calculateTodayProgress,
  createId,
  evaluateAchievements,
  getLevelInfo,
  getLocalDateKey,
  resolveTimeContext,
  type LevelInfo,
} from '@/lib/gamification'
import { playGentleChime } from '@/lib/sound'
import { addDaysToIso, triggerHaptic } from '@/lib/delight'
import { nextOccurrenceDate } from '@/lib/recurrence'
import { createLocalStorageAdapter, STORAGE_KEY } from '@/lib/storage'
import { getThemeDefinition } from '@/lib/themes'
import {
  getUtf8ByteLength,
  isLikelySanctuaryBackup,
  isNewerSchemaVersion,
  MAX_IMPORT_BYTES,
  sanitizeImageUrl,
  validateSanctuaryState,
} from '@/lib/validation'
import type {
  Achievement,
  ActivityEvent,
  BodyMetricEntry,
  BookEntry,
  CalendarEvent,
  CycleLogEntry,
  EnergyLevel,
  FinanceEntry,
  GoalEntry,
  GroceryCategory,
  GroceryItem,
  Habit,
  HabitIcon,
  JournalEntry,
  LevelUpEvent,
  LifeBalanceArea,
  LifeCategory,
  LifeRule,
  MealSlot,
  MoneyCategory,
  MoodOption,
  RecurrenceRule,
  RecurringBill,
  ReminderItem,
  RoutineStep,
  SanctuaryState,
  ScheduleItem,
  ScheduleTemplate,
  SkinHairProduct,
  ToastMessage,
  TrackerItem,
  TripModeState,
  UserSettings,
  VisionItem,
  WeekdayIndex,
} from '@/types'

const emptySnapshot = createEmptyState()

function makeStorageAdapter(userId?: string) {
  const key = userId ? `${STORAGE_KEY}:${userId}` : `${STORAGE_KEY}:guest`
  return createLocalStorageAdapter<SanctuaryState>(key, (raw) =>
    validateSanctuaryState(raw, emptySnapshot),
  )
}

function toggleDateInList(dates: string[], dateKey: string): string[] {
  if (dates.includes(dateKey)) {
    return dates.filter((d) => d !== dateKey)
  }
  return [...dates, dateKey].sort().slice(-365)
}

function rolloverIfNewDay(state: SanctuaryState): SanctuaryState {
  const today = getLocalDateKey()
  if (state.lastActiveDate === today) return state

  const prevCompletion = calculateTodayProgress(state)
  const nextConsistency = [...state.consistencyData.slice(1), Number(prevCompletion.toFixed(2))]
  const wasRestDay = state.restDays.includes(state.lastActiveDate)
  const inTripMode =
    state.tripMode.active &&
    (!state.tripMode.startDate || state.lastActiveDate >= state.tripMode.startDate) &&
    (!state.tripMode.endDate || state.lastActiveDate <= state.tripMode.endDate)

  // Streak with grace: up to 2 auto-freeze passes in the last 7 days so one rough day never shatters momentum
  const sevenDaysAgo = addDaysToIso(today, -7)
  const recentGracePasses = state.gracePassesUsed.filter((d) => d >= sevenDaysAgo)
  const hasMissedStreak = state.habits.some((h) => !h.completed && h.streak > 0)
  const canAutoGrace =
    !wasRestDay &&
    !inTripMode &&
    hasMissedStreak &&
    recentGracePasses.length < 2 &&
    !recentGracePasses.includes(state.lastActiveDate)
  const protectStreaks = wasRestDay || inTripMode || canAutoGrace
  const nextGracePasses = canAutoGrace
    ? [...recentGracePasses, state.lastActiveDate]
    : recentGracePasses

  return {
    ...state,
    lastActiveDate: today,
    gracePassesUsed: nextGracePasses,
    dailyXp: 0,
    dailyQuestBonusClaimed: false,
    moodCheckInClaimed: false,
    hydrationGoalClaimed: false,
    workoutGoalClaimed: false,
    hydration: state.hydrationHistory[today] ?? 0,
    habits: state.habits.map((h) => ({
      ...h,
      completed: h.completedDates.includes(today),
      // Calm-first streak protection: rest days, trip mode, or weekly grace passes preserve streaks
      streak: h.completed || protectStreaks ? h.streak : 0,
    })),
    workout: { ...state.workout, completedSets: 0, steps: 0 },
    meditation: { ...state.meditation, completedToday: false },
    skincare: state.skincare.map((r) => ({ ...r, done: false })),
    bookshelf: state.bookshelf.map((b) => ({ ...b, minutesToday: 0 })),
    consistencyData: nextConsistency,
  }
}

function appendActivity(
  log: ActivityEvent[],
  source: ActivityEvent['source'],
  label: string,
  xp: number,
): ActivityEvent[] {
  const event: ActivityEvent = {
    id: createId('evt'),
    timestamp: new Date().toISOString(),
    source,
    label,
    xp,
  }
  return [event, ...log].slice(0, 120)
}

export type RoutineGroup = 'morningSteps' | 'nightSteps' | 'hairSteps'

export interface SanctuaryActions {
  // Schedule (per date) & reusable templates
  addScheduleItem: (input: { date: string; time: string; title: string; subtitle?: string }) => void
  toggleScheduleItem: (id: string) => void
  updateScheduleItem: (id: string, patch: { time?: string; title?: string; subtitle?: string }) => void
  removeScheduleItem: (id: string) => void
  saveScheduleTemplate: (name: string, dateKey: string) => void
  applyScheduleTemplate: (templateId: string, dateKey: string) => void
  removeScheduleTemplate: (templateId: string) => void

  // Rest-day streak freeze, focus history & weekly review priorities
  toggleRestDay: (dateKey: string) => void
  setWeeklyPriorities: (weekStartKey: string, items: string[]) => void
  recordFocusSession: (dateKey: string, minutes: number) => void

  // Trackers (per date)
  addTracker: (input: { label: string; note?: string }) => void
  toggleTrackerForDate: (id: string, dateKey: string) => void
  removeTracker: (id: string) => void

  // Habits (per date)
  toggleHabit: (id: string, dateKey?: string) => void
  addHabit: (input: {
    label: string
    icon: HabitIcon
    category: LifeCategory
    xpReward?: number
    emoji?: string
    stackAfter?: string
    timeSlot?: string
  }) => void
  removeHabit: (id: string) => void

  // Reminders
  addReminder: (input: {
    title: string
    note?: string
    dueDate?: string
    recurrence?: RecurrenceRule
  }) => void
  toggleReminder: (id: string) => void
  snoozeReminder: (id: string, mode: '10m' | 'tonight' | 'tomorrow') => void
  removeReminder: (id: string) => void

  // Calendar events
  addCalendarEvent: (input: {
    date: string
    title: string
    time?: string
    category?: string
    recurrence?: RecurrenceRule
  }) => void
  removeCalendarEvent: (id: string) => void

  // Day focus subtitle
  setDayFocus: (dateKey: string, text: string) => void

  // Hydration, Mood, Energy (per date)
  setHydration: (glasses: number, dateKey?: string) => void
  setHydrationTarget: (target: number) => void
  setMood: (mood: MoodOption, dateKey?: string) => void
  setEnergy: (value: EnergyLevel, dateKey?: string) => void

  // Groceries & Pantry
  addGrocery: (input: {
    label: string
    quantity?: string
    category: GroceryCategory
    expiryDate?: string
    inPantry?: boolean
  }) => void
  toggleGrocery: (id: string) => void
  moveGroceryToPantry: (id: string) => void
  restockGroceryFromPantry: (id: string) => void
  removeGrocery: (id: string) => void
  clearCheckedGroceries: () => void

  // Skin & Hair
  renameSkinHairDay: (weekday: WeekdayIndex, label: string) => void
  addRoutineStep: (group: RoutineGroup, input: { title: string; note?: string }) => void
  toggleRoutineStepForDate: (group: RoutineGroup, id: string, dateKey: string) => void
  removeRoutineStep: (group: RoutineGroup, id: string) => void
  addSkinHairProduct: (input: {
    name: string
    category: string
    note?: string
    expiryDate?: string
    openedDate?: string
    paoMonths?: number
    scheduleTime?: string
    dosePerDay?: number
    stockCount?: number
    refillThreshold?: number
  }) => void
  logProductDose: (id: string, dateKey: string) => void
  restockProduct: (id: string, quantity: number) => void
  removeSkinHairProduct: (id: string) => void

  // Money (₹ INR)
  setMonthlyIncomeInr: (amount: number) => void
  addRecurringBill: (input: { title: string; category: MoneyCategory; amountInr: number; dueDay: number }) => void
  toggleBillPaidForMonth: (id: string, yearMonth: string) => void
  removeRecurringBill: (id: string) => void
  addFinanceEntry: (input: {
    label: string
    amount: number
    kind: 'expense' | 'saving'
    category: string
    date?: string
  }) => void
  removeFinanceEntry: (id: string) => void
  incrementNoSpendStreak: () => void
  setSavingsTarget: (amountInr: number) => void

  // Rules
  addRule: (input: { title: string; detail?: string; category: string }) => void
  toggleRulePinned: (id: string) => void
  removeRule: (id: string) => void

  // Legacy wellness / notebook
  setWorkoutSets: (sets: number) => void
  setWorkoutMode: (mode: 'steps' | 'sets') => void
  setWorkoutSteps: (steps: number) => void
  setWorkoutStepTarget: (target: number) => void
  toggleMeditationDone: () => void
  completeBreathingSession: (minutes: number) => void
  toggleSkincare: (id: 'morning' | 'evening') => void
  setLastNightSleep: (hours: number) => void
  updateBookProgress: (id: string, currentPage: number, minutesDelta?: number) => void
  updateBookNotes: (id: string, notes: string) => void
  setActiveBook: (id: string) => void
  addBook: (input: {
    title: string
    author: string
    totalPages: number
    coverColor: string
    coverUrl?: string
    notes?: string
  }) => void
  removeBook: (id: string) => void
  addGoal: (input: { title: string; category: LifeCategory; progress?: number; targetDate?: string; note?: string }) => void
  updateGoalProgress: (id: string, progress: number) => void
  removeGoal: (id: string) => void
  addJournalEntry: (input: { title: string; content: string; mood: MoodOption; gratitude: string[] }) => void
  removeJournalEntry: (id: string) => void
  addVisionItem: (input: { label: string; note?: string; colorFrom: string; colorTo: string; imageUrl?: string }) => void
  removeVisionItem: (id: string) => void

  // Delight, Momentum & Feature Adds
  toggleSavedQuote: (text: string) => void
  completeTinyQuest: (dateKey: string) => void
  recordRoulettePrompt: (dateKey: string, prompt: string) => void
  recordPomodoroPlant: (minutes: number, status: 'bloomed' | 'wilted') => void
  addBodyMetric: (input: Omit<BodyMetricEntry, 'id'>) => void
  removeBodyMetric: (id: string) => void
  addMealLog: (input: { date: string; slot: MealSlot; note: string; protein: boolean }) => void
  removeMealLog: (id: string) => void
  addDetoxSession: (minutes: number) => void
  updateTripMode: (patch: Partial<TripModeState>) => void
  addTripPackingItem: (label: string) => void
  toggleTripPackingItem: (id: string) => void
  removeTripPackingItem: (id: string) => void
  logCycleEntry: (entry: CycleLogEntry) => void

  // Settings, sync & backup
  updateSettings: (patch: Partial<UserSettings>) => void
  exportBackupJson: () => string
  importBackupJson: (jsonText: string) => { ok: boolean; error?: string }
  applyCloudState: (nextState: SanctuaryState, updatedAt?: string) => void
  syncNow: (force?: boolean) => Promise<{ ok: boolean; error?: string; conflict?: boolean }>
  resolveConflictUseCloud: () => Promise<{ ok: boolean; error?: string }>
  clearLocalCache: () => void
  resetToSeed: () => void
  dismissToast: (id: string) => void
  dismissLevelUp: () => void
  notify: (
    title: string,
    description?: string,
    tone?: ToastMessage['tone'],
    undo?: { label?: string; onUndo: () => void },
  ) => void
}

export type SyncPhase = 'idle' | 'pending' | 'syncing' | 'synced' | 'error' | 'conflict'

export interface SyncStatus {
  phase: SyncPhase
  lastSyncedAt?: string
  lastError?: string
  pendingChanges: boolean
}

export interface SanctuaryMeta {
  levelInfo: LevelInfo
  todayProgress: number
  lifeBalance: LifeBalanceArea[]
  achievements: Achievement[]
  activeBook: BookEntry | undefined
  timeContext: { greeting: string; palette: 'sunrise' | 'midday' | 'dusk' }
  toasts: ToastMessage[]
  levelUpEvent: LevelUpEvent | null
  syncStatus: SyncStatus
}

interface SanctuaryContextValue {
  state: SanctuaryState
  actions: SanctuaryActions
  meta: SanctuaryMeta
}

const SanctuaryContext = createContext<SanctuaryContextValue | null>(null)

export function SanctuaryProvider({
  children,
  userId,
}: {
  children: ReactNode
  userId?: string
}) {
  const storage = useMemo(() => makeStorageAdapter(userId), [userId])
  const [state, setState] = useState<SanctuaryState>(() => {
    const loaded = storage.get()
    return rolloverIfNewDay(loaded ?? createEmptyState())
  })
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [levelUpEvent, setLevelUpEvent] = useState<LevelUpEvent | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    phase: 'idle',
    pendingChanges: false,
  })
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())
  const stateRef = useRef<SanctuaryState>(state)
  const hydratedFromCloudRef = useRef(false)
  const hasLocalEditsRef = useRef(false)
  const readOnlySchemaRef = useRef(false)
  const quotaWarnedRef = useRef(false)
  const serverUpdatedAtRef = useRef<string | null>(null)
  const dirtyRef = useRef(false)

  const setDirtyFlag = useCallback(
    (dirty: boolean) => {
      dirtyRef.current = dirty
      if (!userId) return
      try {
        window.localStorage.setItem(`sanctuary:dirty:${userId}`, dirty ? '1' : '0')
      } catch {
        // Ignore storage restrictions
      }
    },
    [userId],
  )

  useEffect(() => {
    stateRef.current = state
  }, [state])

  const notify = useCallback(
    (
      title: string,
      description?: string,
      tone: ToastMessage['tone'] = 'sage',
      undo?: { label?: string; onUndo: () => void },
    ) => {
      const id = createId('toast')
      setToasts((prev) => {
        // Deduplicate identical active toasts (prevents React StrictMode double-toasts)
        const filtered = prev.filter((t) => !(t.title === title && t.description === description))
        return [
          ...filtered.slice(-2),
          { id, title, description, tone, undoLabel: undo?.label ?? (undo ? 'Undo' : undefined), onUndo: undo?.onUndo },
        ]
      })
      const timer = setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
        toastTimersRef.current.delete(id)
      }, undo ? 5200 : 3200)
      toastTimersRef.current.set(id, timer)
    },
    [],
  )

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      toastTimersRef.current.delete(id)
    }
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const dismissLevelUp = useCallback(() => setLevelUpEvent(null), [])

  useEffect(() => {
    const timers = toastTimersRef.current
    return () => {
      timers.forEach((timer) => clearTimeout(timer))
      timers.clear()
    }
  }, [])

  // Mirror clearOnSignOut flag so AuthContext cleans localStorage even on Clerk <UserButton /> sign-out
  useEffect(() => {
    if (!userId) return
    try {
      window.localStorage.setItem(
        `sanctuary:clear_on_signout:${userId}`,
        state.settings.clearOnSignOut ? '1' : '0',
      )
    } catch {
      // Ignore storage restrictions
    }
  }, [userId, state.settings.clearOnSignOut])

  // Debounced persist to user-scoped localStorage (prevents sync JSON.stringify per keystroke)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const ok = storage.set(state)
      if (!ok && !quotaWarnedRef.current) {
        quotaWarnedRef.current = true
        notify('Storage almost full', 'Export a backup from Settings to keep your data safe.', 'peach')
      }
    }, 250)
    return () => window.clearTimeout(timer)
  }, [notify, state, storage])

  // Auto-pull cloud snapshot once on sign-in (guards against downgrading newer schemas & clobbering edits)
  useEffect(() => {
    if (!userId) return
    let active = true
    void pullSnapshotFromCloud(userId).then((res) => {
      if (!active) return
      if (res.newerSchema) {
        readOnlySchemaRef.current = true
        setSyncStatus({
          phase: 'error',
          lastError: res.error ?? 'A newer version saved your cloud data.',
          pendingChanges: dirtyRef.current,
        })
        notify('Update available', res.error ?? 'Refresh to sync with the latest version.', 'peach')
        return
      }
      if (!res.ok) {
        setSyncStatus({
          phase: 'error',
          lastError: res.error ?? 'Could not reach cloud.',
          pendingChanges: dirtyRef.current,
        })
        return
      }
      hydratedFromCloudRef.current = true
      if (res.data) {
        serverUpdatedAtRef.current = res.data.updatedAt
        if (!hasLocalEditsRef.current && !dirtyRef.current) {
          setState(rolloverIfNewDay(res.data.state))
          setDirtyFlag(false)
          setSyncStatus({
            phase: 'synced',
            lastSyncedAt: res.data.updatedAt,
            pendingChanges: false,
          })
        } else {
          setSyncStatus({
            phase: 'conflict',
            lastSyncedAt: res.data.updatedAt,
            lastError: 'Local unsynced changes differ from the cloud snapshot.',
            pendingChanges: true,
          })
        }
      } else {
        serverUpdatedAtRef.current = null
        setSyncStatus({
          phase: dirtyRef.current ? 'pending' : 'synced',
          pendingChanges: dirtyRef.current,
        })
      }
    })
    return () => {
      active = false
    }
  }, [notify, setDirtyFlag, userId])

  const performPush = useCallback(
    async (force = false): Promise<{ ok: boolean; error?: string; conflict?: boolean }> => {
      if (!userId) return { ok: false, error: 'Sign in first to sync.' }
      if (readOnlySchemaRef.current) {
        return { ok: false, error: 'Refresh Sthir before syncing to a newer schema.' }
      }
      setSyncStatus((prev) => ({ ...prev, phase: 'syncing', lastError: undefined }))
      const res = await pushSnapshotToCloud(stateRef.current, userId, {
        expectedUpdatedAt: serverUpdatedAtRef.current,
        force,
      })
      if (res.ok) {
        serverUpdatedAtRef.current = res.data ?? new Date().toISOString()
        setDirtyFlag(false)
        setSyncStatus({
          phase: 'synced',
          lastSyncedAt: serverUpdatedAtRef.current,
          pendingChanges: false,
        })
        return { ok: true }
      }
      if (res.conflict) {
        setSyncStatus((prev) => ({
          ...prev,
          phase: 'conflict',
          lastError: res.error,
          pendingChanges: true,
        }))
        return { ok: false, conflict: true, error: res.error }
      }
      setSyncStatus((prev) => ({
        ...prev,
        phase: 'error',
        lastError: res.error,
        pendingChanges: true,
      }))
      return { ok: false, error: res.error }
    },
    [setDirtyFlag, userId],
  )

  // Debounced background cloud push after local edits when signed in
  useEffect(() => {
    if (!userId || !hydratedFromCloudRef.current || readOnlySchemaRef.current) return
    if (!dirtyRef.current) return
    const timer = setTimeout(() => {
      void performPush(false)
    }, 3000)
    return () => clearTimeout(timer)
  }, [state, userId, performPush])

  // Sync appearance (Light / Dark / Auto system), surface, sky mode, and browser theme-color
  useEffect(() => {
    const root = document.documentElement
    const media =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null

    const applyAppearance = () => {
      const appearance = state.settings.appearance ?? 'auto'
      const resolvedId =
        appearance === 'dark'
          ? 'twilight'
          : appearance === 'light'
            ? 'pearl'
            : media?.matches
              ? 'twilight'
              : 'pearl'
      const themeDef = getThemeDefinition(resolvedId)
      root.setAttribute('data-theme', themeDef.id)
      root.setAttribute('data-accent', state.settings.accent)
      root.setAttribute('data-wallpaper', state.settings.wallpaper ?? 'aurora')
      root.setAttribute('data-font', state.settings.fontStyle)
      root.setAttribute('data-surface', state.settings.surfaceStyle)
      root.style.colorScheme = themeDef.mode
      try {
        window.localStorage.setItem('sthir:appearance', appearance)
        window.localStorage.setItem('sthir:accent', state.settings.accent)
        window.localStorage.setItem('sthir:wallpaper', state.settings.wallpaper ?? 'aurora')
      } catch {
        // Ignore storage errors in private browsing
      }
      const { palette } = resolveTimeContext(
        state.settings.skyMode === 'auto' && themeDef.mode === 'dark'
          ? 'dusk'
          : state.settings.skyMode,
      )
      root.setAttribute('data-sky', palette)
      const metaTheme = document.querySelector('meta[name="theme-color"]')
      if (metaTheme) metaTheme.setAttribute('content', themeDef.metaThemeColor)
    }

    applyAppearance()
    media?.addEventListener('change', applyAppearance)
    return () => {
      media?.removeEventListener('change', applyAppearance)
    }
  }, [
    state.settings.accent,
    state.settings.appearance,
    state.settings.fontStyle,
    state.settings.skyMode,
    state.settings.surfaceStyle,
    state.settings.theme,
    state.settings.wallpaper,
  ])

  // Cross-tab localStorage sync
  useEffect(() => {
    return storage.subscribe(() => {
      const next = storage.get()
      if (next) setState(rolloverIfNewDay(next))
    })
  }, [storage])

  const markEdit = useCallback(() => {
    hasLocalEditsRef.current = true
    setDirtyFlag(true)
    if (userId) {
      setSyncStatus((prev) => ({
        ...prev,
        phase: prev.phase === 'conflict' ? 'conflict' : 'pending',
        pendingChanges: true,
      }))
    }
  }, [setDirtyFlag, userId])

  const applyXp = useCallback(
    (
      prev: SanctuaryState,
      xpDelta: number,
      source: ActivityEvent['source'],
      label: string,
    ): SanctuaryState => {
      const prevLevel = getLevelInfo(prev.xp)
      const nextXp = Math.max(0, prev.xp + xpDelta)
      const nextLevel = getLevelInfo(nextXp)
      const nextDailyXp = Math.max(0, prev.dailyXp + xpDelta)

      if (nextLevel.level > prevLevel.level) {
        queueMicrotask(() => {
          setLevelUpEvent({ level: nextLevel.level, rank: nextLevel.rank })
          if (prev.settings.soundEnabled) playGentleChime('levelup')
        })
      } else if (xpDelta > 0 && prev.settings.soundEnabled) {
        queueMicrotask(() => playGentleChime(source === 'breathing' ? 'breath' : 'complete'))
      }

      return {
        ...prev,
        xp: nextXp,
        dailyXp: nextDailyXp,
        activityLog: xpDelta > 0 ? appendActivity(prev.activityLog, source, label, xpDelta) : prev.activityLog,
      }
    },
    [],
  )

  const actions = useMemo<SanctuaryActions>(
    () => ({
      // Schedule
      addScheduleItem({ date, time, title, subtitle }) {
        const cleanTitle = title.trim().slice(0, 120)
        if (!cleanTitle) return
        markEdit()
        const item: ScheduleItem = {
          id: createId('sch'),
          date,
          time: /^\d{2}:\d{2}$/.test(time) ? time : '09:00',
          title: cleanTitle,
          subtitle: subtitle?.trim().slice(0, 200) || undefined,
          completed: false,
        }
        setState((prev) => ({
          ...prev,
          scheduleItems: [...prev.scheduleItems, item].slice(-500),
        }))
      },

      toggleScheduleItem(id) {
        markEdit()
        setState((prev) => {
          const target = prev.scheduleItems.find((s) => s.id === id)
          if (!target) return prev
          const nextDone = !target.completed
          let next: SanctuaryState = {
            ...prev,
            scheduleItems: prev.scheduleItems.map((s) =>
              s.id === id ? { ...s, completed: nextDone } : s,
            ),
          }
          if (nextDone) next = applyXp(next, 10, 'schedule', `Completed ${target.title}`)
          return next
        })
      },

      updateScheduleItem(id, patch) {
        markEdit()
        setState((prev) => ({
          ...prev,
          scheduleItems: prev.scheduleItems.map((s) =>
            s.id === id
              ? {
                  ...s,
                  time: patch.time && /^\d{2}:\d{2}$/.test(patch.time) ? patch.time : s.time,
                  title: patch.title !== undefined ? patch.title.trim().slice(0, 120) || s.title : s.title,
                  subtitle:
                    patch.subtitle !== undefined
                      ? patch.subtitle.trim().slice(0, 200) || undefined
                      : s.subtitle,
                }
              : s,
          ),
        }))
      },

      removeScheduleItem(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          scheduleItems: prev.scheduleItems.filter((s) => s.id !== id),
        }))
      },

      // Trackers
      addTracker({ label, note }) {
        const clean = label.trim().slice(0, 80)
        if (!clean) return
        markEdit()
        const tracker: TrackerItem = {
          id: createId('trk'),
          label: clean,
          note: note?.trim().slice(0, 140) || undefined,
          completedDates: [],
        }
        setState((prev) => ({
          ...prev,
          trackers: [...prev.trackers, tracker].slice(0, 60),
        }))
      },

      toggleTrackerForDate(id, dateKey) {
        markEdit()
        setState((prev) => {
          const target = prev.trackers.find((t) => t.id === id)
          if (!target) return prev
          const wasDone = target.completedDates.includes(dateKey)
          let next: SanctuaryState = {
            ...prev,
            trackers: prev.trackers.map((t) =>
              t.id === id
                ? { ...t, completedDates: toggleDateInList(t.completedDates, dateKey) }
                : t,
            ),
          }
          if (!wasDone) next = applyXp(next, 10, 'tracker', `Checked ${target.label}`)
          return next
        })
      },

      removeTracker(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          trackers: prev.trackers.filter((t) => t.id !== id),
        }))
      },

      // Habits (per date)
      toggleHabit(id, dateKey) {
        markEdit()
        setState((prev) => {
          const targetDate = dateKey ?? prev.lastActiveDate
          const isToday = targetDate === prev.lastActiveDate
          const target = prev.habits.find((h) => h.id === id)
          if (!target) return prev

          const wasDone = target.completedDates.includes(targetDate)
          const completing = !wasDone

          const updatedHabits = prev.habits.map((h) => {
            if (h.id !== id) return h
            const nextDates = toggleDateInList(h.completedDates, targetDate)
            return {
              ...h,
              completedDates: nextDates,
              completed: isToday ? completing : h.completed,
              streak: isToday
                ? completing
                  ? h.streak + 1
                  : Math.max(0, h.streak - 1)
                : h.streak,
            }
          })

          let next: SanctuaryState = { ...prev, habits: updatedHabits }
          if (isToday) {
            next = applyXp(
              next,
              completing ? target.xpReward : -target.xpReward,
              'habit',
              `Completed ${target.label}`,
            )
            const allDone = updatedHabits.length > 0 && updatedHabits.every((h) => h.completed)
            if (allDone && !prev.dailyQuestBonusClaimed) {
              next = { ...next, dailyQuestBonusClaimed: true }
              next = applyXp(next, 50, 'bonus', 'All daily habits completed')
              queueMicrotask(() =>
                notify('Daily sanctuary complete', '+50 bonus XP earned for showing up today.', 'sage'),
              )
            }
          }
          const todayRatio = calculateTodayProgress(next)
          next = {
            ...next,
            consistencyData: [
              ...next.consistencyData.slice(0, 34),
              Number(todayRatio.toFixed(2)),
            ],
          }
          return next
        })
      },

      saveScheduleTemplate(name, dateKey) {
        const cleanName = name.trim().slice(0, 60)
        if (!cleanName) return
        markEdit()
        setState((prev) => {
          const dayItems = prev.scheduleItems
            .filter((s) => s.date === dateKey)
            .sort((a, b) => a.time.localeCompare(b.time))
            .slice(0, 40)
            .map((s) => ({ time: s.time, title: s.title, subtitle: s.subtitle }))
          if (dayItems.length === 0) return prev
          const tpl: ScheduleTemplate = {
            id: createId('tpl'),
            name: cleanName,
            items: dayItems,
          }
          queueMicrotask(() => notify('Template saved', `"${cleanName}" is ready to reuse.`, 'sage'))
          return {
            ...prev,
            scheduleTemplates: [...prev.scheduleTemplates, tpl].slice(-30),
          }
        })
      },

      applyScheduleTemplate(templateId, dateKey) {
        markEdit()
        setState((prev) => {
          const tpl = prev.scheduleTemplates.find((t) => t.id === templateId)
          if (!tpl) return prev
          const existingKeys = new Set(
            prev.scheduleItems
              .filter((s) => s.date === dateKey)
              .map((s) => `${s.time}|${s.title.toLowerCase()}`),
          )
          const added: ScheduleItem[] = []
          for (const it of tpl.items) {
            const key = `${it.time}|${it.title.toLowerCase()}`
            if (existingKeys.has(key)) continue
            added.push({
              id: createId('sch'),
              date: dateKey,
              time: it.time,
              title: it.title,
              subtitle: it.subtitle,
              completed: false,
            })
          }
          if (added.length === 0) return prev
          queueMicrotask(() =>
            notify('Template applied', `Added ${added.length} items from "${tpl.name}".`, 'sage'),
          )
          return {
            ...prev,
            scheduleItems: [...prev.scheduleItems, ...added].slice(-500),
          }
        })
      },

      removeScheduleTemplate(templateId) {
        markEdit()
        setState((prev) => ({
          ...prev,
          scheduleTemplates: prev.scheduleTemplates.filter((t) => t.id !== templateId),
        }))
      },

      toggleRestDay(dateKey) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return
        markEdit()
        setState((prev) => {
          const active = prev.restDays.includes(dateKey)
          const nextRestDays = active
            ? prev.restDays.filter((d) => d !== dateKey)
            : [...prev.restDays, dateKey].sort().slice(-365)
          queueMicrotask(() =>
            notify(
              active ? 'Rest day removed' : 'Rest day active',
              active ? 'Back to your normal rhythm.' : 'Your habit streaks are gently protected today.',
              'lavender',
            ),
          )
          return { ...prev, restDays: nextRestDays }
        })
      },

      setWeeklyPriorities(weekStartKey, items) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStartKey)) return
        markEdit()
        const clean = items.slice(0, 3).map((s) => s.trim().slice(0, 100))
        setState((prev) => ({
          ...prev,
          weeklyPriorities: {
            ...prev.weeklyPriorities,
            [weekStartKey]: clean,
          },
        }))
      },

      recordFocusSession(dateKey, minutes) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Number.isFinite(minutes) || minutes <= 0) {
          return
        }
        markEdit()
        const safeMin = Math.min(240, Math.round(minutes))
        setState((prev) => {
          const cur = prev.focusHistory[dateKey] ?? { sessions: 0, minutes: 0 }
          return {
            ...prev,
            focusHistory: {
              ...prev.focusHistory,
              [dateKey]: {
                sessions: Math.min(200, cur.sessions + 1),
                minutes: Math.min(1440, cur.minutes + safeMin),
              },
            },
          }
        })
      },

      addHabit({ label, icon, category, xpReward = 15, emoji, stackAfter, timeSlot }) {
        const clean = label.trim().slice(0, 60)
        if (!clean) return
        markEdit()
        const newHabit: Habit = {
          id: createId('habit'),
          label: clean,
          icon,
          category,
          completed: false,
          completedDates: [],
          streak: 0,
          xpReward: Math.min(100, Math.max(5, Math.round(xpReward))),
          emoji: emoji?.trim().slice(0, 8) || undefined,
          stackAfter: stackAfter?.trim().slice(0, 80) || undefined,
          timeSlot: timeSlot && /^\d{2}:\d{2}$/.test(timeSlot) ? timeSlot : undefined,
        }
        setState((prev) => ({
          ...prev,
          habits: [...prev.habits, newHabit].slice(0, 60),
          dailyQuestBonusClaimed: false,
        }))
        notify('Habit added', `${clean} is now part of your daily rhythm.`, 'sage')
      },

      removeHabit(id) {
        markEdit()
        setState((prev) => {
          const removed = prev.habits.find((h) => h.id === id)
          if (!removed) return prev
          queueMicrotask(() =>
            notify('Habit removed', `"${removed.label}" deleted.`, 'neutral', {
              onUndo: () => {
                markEdit()
                setState((cur) => ({ ...cur, habits: [...cur.habits, removed].slice(0, 60) }))
              },
            }),
          )
          return {
            ...prev,
            habits: prev.habits.filter((h) => h.id !== id),
          }
        })
      },

      // Reminders
      addReminder({ title, note, dueDate, recurrence }) {
        const clean = title.trim().slice(0, 120)
        if (!clean) return
        markEdit()
        const item: ReminderItem = {
          id: createId('rem'),
          title: clean,
          note: note?.trim().slice(0, 200) || undefined,
          dueDate: dueDate?.trim() || undefined,
          recurrence: recurrence && recurrence !== 'none' ? recurrence : undefined,
          completed: false,
        }
        setState((prev) => ({
          ...prev,
          reminders: [item, ...prev.reminders].slice(0, 200),
        }))
      },

      toggleReminder(id) {
        markEdit()
        setState((prev) => {
          const target = prev.reminders.find((r) => r.id === id)
          if (!target) return prev
          triggerHaptic('light', prev.settings.hapticsEnabled)
          const rule = target.recurrence ?? 'none'
          if (!target.completed && rule !== 'none') {
            const baseDate = target.dueDate ?? prev.lastActiveDate
            const nextDate = nextOccurrenceDate(baseDate, rule)
            if (nextDate) {
              queueMicrotask(() =>
                notify('Reminder rescheduled', `Next "${target.title}" set for ${nextDate}.`, 'sage'),
              )
              return {
                ...prev,
                reminders: prev.reminders.map((r) =>
                  r.id === id ? { ...r, dueDate: nextDate, snoozedUntil: undefined, completed: false } : r,
                ),
              }
            }
          }
          return {
            ...prev,
            reminders: prev.reminders.map((r) =>
              r.id === id ? { ...r, completed: !r.completed, snoozedUntil: undefined } : r,
            ),
          }
        })
      },

      snoozeReminder(id, mode) {
        markEdit()
        const now = new Date()
        let snoozedUntil: string
        let dueDateUpdate: string | undefined
        let label = '10 minutes'
        if (mode === '10m') {
          snoozedUntil = new Date(now.getTime() + 10 * 60_000).toISOString()
        } else if (mode === 'tonight') {
          const tonight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 19, 30, 0)
          snoozedUntil = tonight.toISOString()
          label = 'tonight (19:30)'
        } else {
          dueDateUpdate = addDaysToIso(getLocalDateKey(), 1)
          snoozedUntil = dueDateUpdate
          label = 'tomorrow'
        }
        setState((prev) => {
          const target = prev.reminders.find((r) => r.id === id)
          if (!target) return prev
          queueMicrotask(() =>
            notify('Snoozed', `"${target.title}" tucked away until ${label}.`, 'lavender'),
          )
          return {
            ...prev,
            reminders: prev.reminders.map((r) =>
              r.id === id
                ? { ...r, snoozedUntil, dueDate: dueDateUpdate ?? r.dueDate }
                : r,
            ),
          }
        })
      },

      removeReminder(id) {
        markEdit()
        setState((prev) => {
          const removed = prev.reminders.find((r) => r.id === id)
          if (!removed) return prev
          queueMicrotask(() =>
            notify('Reminder deleted', `"${removed.title}" removed.`, 'neutral', {
              onUndo: () => {
                markEdit()
                setState((cur) => ({ ...cur, reminders: [removed, ...cur.reminders].slice(0, 200) }))
              },
            }),
          )
          return {
            ...prev,
            reminders: prev.reminders.filter((r) => r.id !== id),
          }
        })
      },

      // Calendar events
      addCalendarEvent({ date, title, time, category, recurrence }) {
        const clean = title.trim().slice(0, 120)
        if (!clean) return
        markEdit()
        const ev: CalendarEvent = {
          id: createId('cal'),
          date,
          title: clean,
          time: time && /^\d{2}:\d{2}$/.test(time) ? time : undefined,
          category: category?.trim().slice(0, 40) || undefined,
          recurrence: recurrence && recurrence !== 'none' ? recurrence : undefined,
        }
        setState((prev) => ({
          ...prev,
          calendarEvents: [...prev.calendarEvents, ev].slice(-500),
        }))
      },

      removeCalendarEvent(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          calendarEvents: prev.calendarEvents.filter((ev) => ev.id !== id),
        }))
      },

      setDayFocus(dateKey, text) {
        markEdit()
        const clean = text.trim().slice(0, 140)
        setState((prev) => {
          const nextFocus = { ...prev.dayFocus }
          if (clean) {
            nextFocus[dateKey] = clean
          } else {
            delete nextFocus[dateKey]
          }
          return { ...prev, dayFocus: nextFocus }
        })
      },

      // Hydration, Mood, Energy (per date)
      setHydration(glasses, dateKey) {
        markEdit()
        setState((prev) => {
          const targetDate = dateKey ?? prev.lastActiveDate
          const isToday = targetDate === prev.lastActiveDate
          const current = prev.hydrationHistory[targetDate] ?? (isToday ? prev.hydration : 0)
          const clamped = Math.min(40, Math.max(0, Math.round(glasses)))
          if (clamped === current) return prev
          const delta = clamped - current
          let next: SanctuaryState = {
            ...prev,
            hydration: isToday ? clamped : prev.hydration,
            hydrationHistory: { ...prev.hydrationHistory, [targetDate]: clamped },
          }
          if (isToday && delta > 0) {
            next = applyXp(next, 5 * delta, 'hydration', `Logged ${clamped} of ${prev.hydrationTarget} glasses`)
          }
          if (isToday && clamped >= prev.hydrationTarget && !prev.hydrationGoalClaimed) {
            next = { ...next, hydrationGoalClaimed: true }
            next = applyXp(next, 20, 'bonus', 'Daily hydration goal reached')
            queueMicrotask(() => notify('Hydration goal reached', '+20 bonus XP earned.', 'lavender'))
          }
          return next
        })
      },

      setHydrationTarget(target) {
        markEdit()
        const safe = Math.min(20, Math.max(4, Math.round(target)))
        setState((prev) => ({
          ...prev,
          hydrationTarget: safe,
        }))
      },

      setMood(mood, dateKey) {
        markEdit()
        setState((prev) => {
          const targetDate = dateKey ?? prev.lastActiveDate
          const isToday = targetDate === prev.lastActiveDate
          const withoutDate = prev.moodHistory.filter((m) => m.date !== targetDate)
          let next: SanctuaryState = {
            ...prev,
            mood: isToday ? mood : prev.mood,
            moodHistory: [...withoutDate, { date: targetDate, mood }]
              .sort((a, b) => a.date.localeCompare(b.date))
              .slice(-365),
          }
          if (isToday && !prev.moodCheckInClaimed) {
            next = { ...next, moodCheckInClaimed: true }
            next = applyXp(next, 10, 'mood', `Checked in feeling ${mood}`)
          }
          return next
        })
      },

      setEnergy(value, dateKey) {
        markEdit()
        setState((prev) => {
          const targetDate = dateKey ?? prev.lastActiveDate
          const withoutDate = prev.energyHistory.filter((e) => e.date !== targetDate)
          return {
            ...prev,
            energyHistory: [...withoutDate, { date: targetDate, value }]
              .sort((a, b) => a.date.localeCompare(b.date))
              .slice(-365),
          }
        })
      },

      // Groceries
      addGrocery({ label, quantity, category, expiryDate, inPantry }) {
        const clean = label.trim().slice(0, 80)
        if (!clean) return
        markEdit()
        const safeExpiry =
          expiryDate && /^\d{4}-\d{2}-\d{2}$/.test(expiryDate) ? expiryDate : undefined
        const item: GroceryItem = {
          id: createId('groc'),
          label: clean,
          quantity: quantity?.trim().slice(0, 40) || undefined,
          category,
          checked: Boolean(inPantry),
          inPantry: Boolean(inPantry),
          expiryDate: safeExpiry,
        }
        setState((prev) => ({
          ...prev,
          groceries: [...prev.groceries, item].slice(0, 200),
        }))
      },

      moveGroceryToPantry(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          groceries: prev.groceries.map((g) =>
            g.id === id ? { ...g, checked: false, inPantry: true } : g,
          ),
        }))
        notify('Moved to Pantry', 'Freshness tracking stays active.', 'sage')
      },

      restockGroceryFromPantry(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          groceries: prev.groceries.map((g) =>
            g.id === id ? { ...g, checked: false, inPantry: false } : g,
          ),
        }))
        notify('Added to Shopping list', 'Ready for your next kitchen run.', 'neutral')
      },

      toggleGrocery(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          groceries: prev.groceries.map((g) => (g.id === id ? { ...g, checked: !g.checked } : g)),
        }))
      },

      removeGrocery(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          groceries: prev.groceries.filter((g) => g.id !== id),
        }))
      },

      clearCheckedGroceries() {
        markEdit()
        setState((prev) => ({
          ...prev,
          groceries: prev.groceries.filter((g) => !g.checked),
        }))
      },

      // Skin & Hair
      renameSkinHairDay(weekday, label) {
        const clean = label.trim().slice(0, 40)
        if (!clean) return
        markEdit()
        setState((prev) => ({
          ...prev,
          skinHair: {
            ...prev.skinHair,
            dayLabels: { ...prev.skinHair.dayLabels, [weekday]: clean },
          },
        }))
      },

      addRoutineStep(group, { title, note }) {
        const clean = title.trim().slice(0, 80)
        if (!clean) return
        markEdit()
        const step: RoutineStep = {
          id: createId('step'),
          title: clean,
          note: note?.trim().slice(0, 200) || undefined,
          completedDates: [],
        }
        setState((prev) => ({
          ...prev,
          skinHair: {
            ...prev.skinHair,
            [group]: [...prev.skinHair[group], step].slice(0, 60),
          },
        }))
      },

      toggleRoutineStepForDate(group, id, dateKey) {
        markEdit()
        setState((prev) => {
          const target = prev.skinHair[group].find((s) => s.id === id)
          if (!target) return prev
          const wasDone = target.completedDates.includes(dateKey)
          let next: SanctuaryState = {
            ...prev,
            skinHair: {
              ...prev.skinHair,
              [group]: prev.skinHair[group].map((s) =>
                s.id === id
                  ? { ...s, completedDates: toggleDateInList(s.completedDates, dateKey) }
                  : s,
              ),
            },
          }
          if (!wasDone) next = applyXp(next, 5, 'skincare', `Completed ${target.title}`)
          return next
        })
      },

      removeRoutineStep(group, id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          skinHair: {
            ...prev.skinHair,
            [group]: prev.skinHair[group].filter((s) => s.id !== id),
          },
        }))
      },

      addSkinHairProduct({
        name,
        category,
        note,
        expiryDate,
        openedDate,
        paoMonths,
        scheduleTime,
        dosePerDay,
        stockCount,
        refillThreshold,
      }) {
        const clean = name.trim().slice(0, 80)
        if (!clean) return
        markEdit()
        const safeExpiry =
          expiryDate && /^\d{4}-\d{2}-\d{2}$/.test(expiryDate) ? expiryDate : undefined
        const safeOpened =
          openedDate && /^\d{4}-\d{2}-\d{2}$/.test(openedDate) ? openedDate : undefined
        const safePao =
          typeof paoMonths === 'number' && Number.isFinite(paoMonths) && paoMonths > 0
            ? Math.min(60, Math.round(paoMonths))
            : undefined
        const prod: SkinHairProduct = {
          id: createId('prod'),
          name: clean,
          category: category.trim().slice(0, 40) || 'Skincare',
          note: note?.trim().slice(0, 200) || undefined,
          expiryDate: safeExpiry,
          openedDate: safeOpened,
          paoMonths: safePao,
          scheduleTime:
            scheduleTime && /^\d{2}:\d{2}$/.test(scheduleTime) ? scheduleTime : undefined,
          dosePerDay:
            typeof dosePerDay === 'number' && Number.isFinite(dosePerDay) && dosePerDay > 0
              ? Math.min(12, Math.round(dosePerDay))
              : undefined,
          stockCount:
            typeof stockCount === 'number' && Number.isFinite(stockCount) && stockCount >= 0
              ? Math.min(1000, Math.round(stockCount))
              : undefined,
          refillThreshold:
            typeof refillThreshold === 'number' &&
            Number.isFinite(refillThreshold) &&
            refillThreshold > 0
              ? Math.min(200, Math.round(refillThreshold))
              : undefined,
          doseLog: {},
        }
        setState((prev) => ({
          ...prev,
          skinHair: {
            ...prev.skinHair,
            products: [...prev.skinHair.products, prod].slice(0, 200),
          },
        }))
      },

      logProductDose(id, dateKey) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return
        markEdit()
        setState((prev) => ({
          ...prev,
          skinHair: {
            ...prev.skinHair,
            products: prev.skinHair.products.map((p) => {
              if (p.id !== id) return p
              const log = { ...(p.doseLog ?? {}) }
              log[dateKey] = Math.min(24, (log[dateKey] ?? 0) + 1)
              const nextStock =
                typeof p.stockCount === 'number' ? Math.max(0, p.stockCount - 1) : undefined
              if (
                typeof nextStock === 'number' &&
                nextStock <= (p.refillThreshold ?? 5)
              ) {
                queueMicrotask(() =>
                  notify(
                    nextStock === 0 ? 'Out of stock' : 'Refill soon',
                    `${p.name}: ${nextStock} left.`,
                    'peach',
                  ),
                )
              }
              return { ...p, doseLog: log, stockCount: nextStock }
            }),
          },
        }))
      },

      restockProduct(id, quantity) {
        if (!Number.isFinite(quantity) || quantity <= 0) return
        markEdit()
        const add = Math.min(500, Math.round(quantity))
        setState((prev) => ({
          ...prev,
          skinHair: {
            ...prev.skinHair,
            products: prev.skinHair.products.map((p) =>
              p.id === id
                ? { ...p, stockCount: Math.min(1000, (p.stockCount ?? 0) + add) }
                : p,
            ),
          },
        }))
        notify('Stock updated', `Added ${add} units.`, 'sage')
      },

      removeSkinHairProduct(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          skinHair: {
            ...prev.skinHair,
            products: prev.skinHair.products.filter((p) => p.id !== id),
          },
        }))
      },

      // Money (₹ INR)
      setMonthlyIncomeInr(amount) {
        if (!Number.isFinite(amount) || amount < 0) return
        markEdit()
        const safe = Math.min(100_000_000, Math.round(amount))
        setState((prev) => ({
          ...prev,
          money: { ...prev.money, monthlyIncomeInr: safe },
        }))
      },

      addRecurringBill({ title, category, amountInr, dueDay }) {
        const clean = title.trim().slice(0, 100)
        if (!clean || !Number.isFinite(amountInr) || amountInr <= 0) return
        markEdit()
        const bill: RecurringBill = {
          id: createId('bill'),
          title: clean,
          category,
          amountInr: Math.min(100_000_000, Number(amountInr.toFixed(2))),
          dueDay: Math.max(1, Math.min(31, Math.round(dueDay))),
          paidMonths: [],
        }
        setState((prev) => ({
          ...prev,
          money: { ...prev.money, bills: [...prev.money.bills, bill].slice(0, 100) },
        }))
      },

      toggleBillPaidForMonth(id, yearMonth) {
        markEdit()
        setState((prev) => ({
          ...prev,
          money: {
            ...prev.money,
            bills: prev.money.bills.map((b) =>
              b.id === id
                ? {
                    ...b,
                    paidMonths: b.paidMonths.includes(yearMonth)
                      ? b.paidMonths.filter((m) => m !== yearMonth)
                      : [...b.paidMonths, yearMonth].sort().slice(-120),
                  }
                : b,
            ),
          },
        }))
      },

      removeRecurringBill(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          money: { ...prev.money, bills: prev.money.bills.filter((b) => b.id !== id) },
        }))
      },

      addFinanceEntry({ label, amount, kind, category, date }) {
        const cleanLabel = label.trim().slice(0, 100)
        if (!cleanLabel || !Number.isFinite(amount) || amount <= 0) return
        markEdit()
        const entryDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getLocalDateKey()
        const entry: FinanceEntry = {
          id: createId('fin'),
          date: entryDate,
          label: cleanLabel,
          amount: Math.min(100_000_000, Number(amount.toFixed(2))),
          kind,
          category: category.trim().slice(0, 40) || 'Other',
        }
        setState((prev) => {
          let next: SanctuaryState = { ...prev, finance: [entry, ...prev.finance].slice(0, 500) }
          if (kind === 'saving') {
            next = applyXp(next, 15, 'finance', `Saved toward ${cleanLabel}`)
          }
          return next
        })
        notify(
          kind === 'saving' ? 'Saving logged' : 'Expense added',
          kind === 'saving' ? '+15 XP for mindful saving.' : `${cleanLabel} recorded.`,
          kind === 'saving' ? 'sage' : 'neutral',
        )
      },

      removeFinanceEntry(id) {
        markEdit()
        setState((prev) => ({ ...prev, finance: prev.finance.filter((f) => f.id !== id) }))
      },

      incrementNoSpendStreak() {
        markEdit()
        setState((prev) => {
          const next: SanctuaryState = { ...prev, noSpendStreak: prev.noSpendStreak + 1 }
          return applyXp(next, 15, 'finance', 'Logged a no-spend day')
        })
        notify('No-spend day logged', '+15 XP earned.', 'sage')
      },

      setSavingsTarget(amountInr) {
        if (!Number.isFinite(amountInr) || amountInr < 1) return
        markEdit()
        const safe = Math.min(100_000_000, Math.round(amountInr))
        setState((prev) => ({ ...prev, savingsTarget: safe }))
      },

      // Rules
      addRule({ title, detail, category }) {
        const clean = title.trim().slice(0, 140)
        if (!clean) return
        markEdit()
        const rule: LifeRule = {
          id: createId('rule'),
          title: clean,
          detail: detail?.trim().slice(0, 400) || undefined,
          category: category.trim().slice(0, 40) || 'Daily',
          pinned: false,
        }
        setState((prev) => ({ ...prev, rules: [rule, ...prev.rules].slice(0, 100) }))
      },

      toggleRulePinned(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          rules: prev.rules.map((r) => (r.id === id ? { ...r, pinned: !r.pinned } : r)),
        }))
      },

      removeRule(id) {
        markEdit()
        setState((prev) => ({ ...prev, rules: prev.rules.filter((r) => r.id !== id) }))
      },

      // Legacy wellness / notebook
      setWorkoutSets(sets) {
        markEdit()
        setState((prev) => {
          const clamped = Math.min(prev.workout.totalSets, Math.max(0, Math.round(sets)))
          const delta = clamped - prev.workout.completedSets
          if (delta === 0) return prev
          let next: SanctuaryState = {
            ...prev,
            workout: { ...prev.workout, completedSets: clamped },
          }
          if (clamped === prev.workout.totalSets && !prev.workoutGoalClaimed) {
            next = { ...next, workoutGoalClaimed: true }
            next = applyXp(next, 35, 'workout', `Finished ${prev.workout.title}`)
            queueMicrotask(() => notify('Workout complete', '+35 XP earned for moving your body.', 'peach'))
          } else if (delta > 0) {
            next = applyXp(next, 5, 'workout', `Completed set ${clamped} of ${prev.workout.totalSets}`)
          }
          return next
        })
      },

      setWorkoutMode(mode) {
        markEdit()
        setState((prev) => ({
          ...prev,
          workout: { ...prev.workout, mode },
        }))
      },

      setWorkoutSteps(steps) {
        markEdit()
        setState((prev) => {
          const clamped = Math.min(100_000, Math.max(0, Math.round(steps)))
          if (clamped === prev.workout.steps) return prev
          let next: SanctuaryState = {
            ...prev,
            workout: { ...prev.workout, steps: clamped },
          }
          if (clamped >= prev.workout.stepTarget && !prev.workoutGoalClaimed) {
            next = { ...next, workoutGoalClaimed: true }
            next = applyXp(next, 35, 'workout', `Reached ${prev.workout.stepTarget.toLocaleString('en-IN')} daily steps`)
            queueMicrotask(() => notify('Step goal reached', '+35 XP earned for completing your walk.', 'peach'))
          }
          return next
        })
      },

      setWorkoutStepTarget(target) {
        markEdit()
        setState((prev) => ({
          ...prev,
          workout: {
            ...prev.workout,
            stepTarget: Math.min(50_000, Math.max(500, Math.round(target))),
          },
        }))
      },

      toggleMeditationDone() {
        markEdit()
        setState((prev) => {
          const completing = !prev.meditation.completedToday
          let next: SanctuaryState = {
            ...prev,
            meditation: {
              ...prev.meditation,
              completedToday: completing,
              totalSessions: completing
                ? prev.meditation.totalSessions + 1
                : Math.max(0, prev.meditation.totalSessions - 1),
            },
          }
          next = applyXp(
            next,
            completing ? 20 : -20,
            'meditation',
            `Completed ${prev.meditation.durationMinutes} min meditation`,
          )
          return next
        })
      },

      completeBreathingSession(minutes) {
        markEdit()
        const xp = Math.max(10, Math.round(minutes) * 8)
        setState((prev) => {
          const next: SanctuaryState = { ...prev, breathingSessions: prev.breathingSessions + 1 }
          return applyXp(next, xp, 'breathing', `${minutes} min breathing session`)
        })
        notify('Session complete', `Mind settled. +${xp} XP added to your forest.`, 'sage')
      },

      toggleSkincare(id) {
        markEdit()
        setState((prev) => {
          const target = prev.skincare.find((r) => r.id === id)
          if (!target) return prev
          const completing = !target.done
          let next: SanctuaryState = {
            ...prev,
            skincare: prev.skincare.map((r) => (r.id === id ? { ...r, done: completing } : r)),
          }
          next = applyXp(next, completing ? 10 : -10, 'skincare', `${target.label} skincare routine`)
          return next
        })
      },

      setLastNightSleep(hours) {
        markEdit()
        const safe = Math.min(16, Math.max(0, Number(hours.toFixed(2))))
        setState((prev) => {
          const nextWeek = [...prev.sleep.weekHours]
          nextWeek[6] = safe
          return { ...prev, sleep: { ...prev.sleep, lastNightHours: safe, weekHours: nextWeek } }
        })
      },

      updateBookProgress(id, currentPage, minutesDelta = 0) {
        markEdit()
        setState((prev) => {
          const book = prev.bookshelf.find((b) => b.id === id)
          if (!book) return prev
          const clampedPage = Math.min(book.totalPages, Math.max(0, Math.round(currentPage)))
          const progress = Math.round((clampedPage / book.totalPages) * 100)
          const completed = clampedPage >= book.totalPages
          const justFinished = completed && !book.completed

          let next: SanctuaryState = {
            ...prev,
            activeBookId: id,
            bookshelf: prev.bookshelf.map((b) =>
              b.id === id
                ? {
                    ...b,
                    currentPage: clampedPage,
                    progress,
                    completed,
                    minutesToday: Math.max(0, (b.minutesToday ?? 0) + minutesDelta),
                  }
                : b,
            ),
          }

          if (justFinished) {
            next = applyXp(next, 60, 'reading', `Finished reading ${book.title}`)
            queueMicrotask(() => notify('Book finished', `Completed "${book.title}". +60 XP!`, 'sage'))
          } else if (clampedPage > book.currentPage) {
            next = applyXp(next, 10, 'reading', `Read to p. ${clampedPage} of ${book.title}`)
          }
          return next
        })
      },

      updateBookNotes(id, notes) {
        markEdit()
        const clean = notes.slice(0, 4000)
        setState((prev) => ({
          ...prev,
          bookshelf: prev.bookshelf.map((b) => (b.id === id ? { ...b, notes: clean } : b)),
        }))
      },

      setActiveBook(id) {
        markEdit()
        setState((prev) =>
          prev.bookshelf.some((b) => b.id === id) ? { ...prev, activeBookId: id } : prev,
        )
      },

      addBook({ title, author, totalPages, coverColor, coverUrl, notes }) {
        const cleanTitle = title.trim().slice(0, 120)
        if (!cleanTitle) return
        markEdit()
        const id = createId('book')
        const entry: BookEntry = {
          id,
          title: cleanTitle,
          author: author.trim().slice(0, 100) || 'Unknown Author',
          totalPages: Math.min(5000, Math.max(10, Math.round(totalPages))),
          currentPage: 0,
          progress: 0,
          completed: false,
          coverColor,
          coverUrl: sanitizeImageUrl(coverUrl),
          notes: notes?.trim().slice(0, 4000) || undefined,
          minutesToday: 0,
        }
        setState((prev) => ({
          ...prev,
          bookshelf: [...prev.bookshelf, entry].slice(0, 200),
          activeBookId: id,
        }))
        notify('Book added', `"${cleanTitle}" is on your shelf.`, 'neutral')
      },

      removeBook(id) {
        markEdit()
        setState((prev) => {
          const remaining = prev.bookshelf.filter((b) => b.id !== id)
          return {
            ...prev,
            bookshelf: remaining,
            activeBookId:
              prev.activeBookId === id ? (remaining[0]?.id ?? '') : prev.activeBookId,
          }
        })
      },

      addGoal({ title, category, progress = 0, targetDate, note }) {
        const clean = title.trim().slice(0, 120)
        if (!clean) return
        markEdit()
        const goal: GoalEntry = {
          id: createId('goal'),
          title: clean,
          category,
          progress: Math.min(100, Math.max(0, Math.round(progress))),
          targetDate: targetDate?.trim().slice(0, 20) || undefined,
          note: note?.trim().slice(0, 500) || undefined,
        }
        setState((prev) => ({ ...prev, goals: [goal, ...prev.goals].slice(0, 100) }))
        notify('Goal created', `Added "${clean}".`, 'peach')
      },

      updateGoalProgress(id, progress) {
        markEdit()
        setState((prev) => {
          const target = prev.goals.find((g) => g.id === id)
          if (!target) return prev
          const clamped = Math.min(100, Math.max(0, Math.round(progress)))
          let next: SanctuaryState = {
            ...prev,
            goals: prev.goals.map((g) => (g.id === id ? { ...g, progress: clamped } : g)),
          }
          if (clamped === 100 && target.progress < 100) {
            next = applyXp(next, 50, 'goal', `Completed goal: ${target.title}`)
            queueMicrotask(() => notify('Goal achieved', `"${target.title}" reached 100%! +50 XP`, 'peach'))
          }
          return next
        })
      },

      removeGoal(id) {
        markEdit()
        setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }))
      },

      addJournalEntry({ title, content, mood, gratitude }) {
        const cleanContent = content.trim().slice(0, 10000)
        if (!cleanContent) return
        markEdit()
        const entry: JournalEntry = {
          id: createId('journal'),
          date: getLocalDateKey(),
          title: title.trim().slice(0, 140) || 'Daily Reflection',
          content: cleanContent,
          mood,
          gratitude: gratitude.map((g) => g.trim().slice(0, 200)).filter(Boolean).slice(0, 5),
          createdAt: new Date().toISOString(),
        }
        setState((prev) => {
          const next: SanctuaryState = {
            ...prev,
            journal: [entry, ...prev.journal].slice(0, 200),
          }
          return applyXp(next, 25, 'journal', `Journaled: ${entry.title}`)
        })
        notify('Entry saved', 'Your reflection is stored privately. +25 XP', 'lavender')
      },

      removeJournalEntry(id) {
        markEdit()
        setState((prev) => ({ ...prev, journal: prev.journal.filter((j) => j.id !== id) }))
      },

      addVisionItem({ label, note, colorFrom, colorTo, imageUrl }) {
        const cleanLabel = label.trim().slice(0, 80)
        if (!cleanLabel) return
        markEdit()
        const safeUrl = imageUrl ? sanitizeImageUrl(imageUrl) : undefined
        const item: VisionItem = {
          id: createId('vision'),
          label: cleanLabel,
          note: note?.trim().slice(0, 400) || undefined,
          colorFrom,
          colorTo,
          imageUrl: safeUrl,
        }
        setState((prev) => ({ ...prev, visionItems: [...prev.visionItems, item].slice(0, 60) }))
        notify('Vision added', `"${cleanLabel}" pinned to your board.`, 'peach')
      },

      removeVisionItem(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          visionItems: prev.visionItems.filter((v) => v.id !== id),
        }))
      },

      updateSettings(patch) {
        markEdit()
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            ...patch,
            name:
              typeof patch.name === 'string'
                ? patch.name.trim().slice(0, 40)
                : prev.settings.name,
            dailyIntention:
              typeof patch.dailyIntention === 'string'
                ? patch.dailyIntention.trim().slice(0, 140) || prev.settings.dailyIntention
                : prev.settings.dailyIntention,
            moodNote:
              typeof patch.moodNote === 'string'
                ? patch.moodNote.slice(0, 180)
                : prev.settings.moodNote,
          },
        }))
      },

      exportBackupJson() {
        return JSON.stringify(stateRef.current, null, 2)
      },

      importBackupJson(jsonText) {
        if (getUtf8ByteLength(jsonText) > MAX_IMPORT_BYTES) {
          return { ok: false, error: 'Backup file is too large (max 1 MB).' }
        }
        try {
          const parsed: unknown = JSON.parse(jsonText)
          if (isNewerSchemaVersion(parsed)) {
            return {
              ok: false,
              error: 'This backup was created by a newer version of Sthir. Refresh first.',
            }
          }
          if (!isLikelySanctuaryBackup(parsed)) {
            return { ok: false, error: 'This file does not look like a valid Sthir backup.' }
          }
          const validated = validateSanctuaryState(parsed, createEmptyState())
          if (!validated) {
            return { ok: false, error: 'This file does not look like a valid Sthir backup.' }
          }
          // Preserve a second local safety slot before replacing state
          try {
            const slotKey = userId ? `sanctuary:last_good:${userId}` : 'sanctuary:last_good:guest'
            window.localStorage.setItem(slotKey, JSON.stringify(stateRef.current))
          } catch {
            // Ignore quota errors on secondary slot
          }
          markEdit()
          setState(rolloverIfNewDay(validated))
          notify('Backup restored', 'Your Sthir data has been loaded safely.', 'sage')
          return { ok: true }
        } catch {
          return { ok: false, error: 'Could not read JSON. Check the file and try again.' }
        }
      },

      applyCloudState(nextState, updatedAt) {
        const validated = validateSanctuaryState(nextState, createEmptyState())
        if (!validated) return
        try {
          const slotKey = userId ? `sanctuary:last_good:${userId}` : 'sanctuary:last_good:guest'
          window.localStorage.setItem(slotKey, JSON.stringify(stateRef.current))
        } catch {
          // Ignore quota errors on secondary slot
        }
        if (updatedAt) serverUpdatedAtRef.current = updatedAt
        hasLocalEditsRef.current = false
        setDirtyFlag(false)
        setState(rolloverIfNewDay(validated))
        setSyncStatus({
          phase: 'synced',
          lastSyncedAt: updatedAt ?? new Date().toISOString(),
          pendingChanges: false,
        })
      },

      syncNow(force = false) {
        return performPush(force)
      },

      async resolveConflictUseCloud() {
        if (!userId) return { ok: false, error: 'Sign in first.' }
        const res = await pullSnapshotFromCloud(userId)
        if (!res.ok) return { ok: false, error: res.error }
        if (!res.data) {
          serverUpdatedAtRef.current = null
          setSyncStatus({ phase: 'pending', pendingChanges: true })
          return { ok: true }
        }
        serverUpdatedAtRef.current = res.data.updatedAt
        hasLocalEditsRef.current = false
        setDirtyFlag(false)
        setState(rolloverIfNewDay(res.data.state))
        setSyncStatus({
          phase: 'synced',
          lastSyncedAt: res.data.updatedAt,
          pendingChanges: false,
        })
        notify('Cloud copy loaded', 'Updated this device from your latest cloud snapshot.', 'lavender')
        return { ok: true }
      },

      clearLocalCache() {
        // Safety gate: never wipe unsynced edits on sign-out.
        if (dirtyRef.current) {
          notify(
            'Unsynced changes kept',
            'Your local edits have not reached the cloud yet, so they stay saved on this device.',
            'peach',
          )
          return
        }
        storage.remove()
        if (userId) {
          try {
            window.localStorage.removeItem(`sanctuary:dirty:${userId}`)
          } catch {
            // Ignore storage removal errors
          }
        }
      },

      resetToSeed() {
        markEdit()
        const fresh = createEmptyState()
        setState(fresh)
        notify('Data cleared', 'Sthir is fresh and empty.', 'neutral')
      },

      toggleSavedQuote(text) {
        const clean = text.trim().slice(0, 220)
        if (!clean) return
        markEdit()
        const existed = stateRef.current.savedQuotes.includes(clean)
        setState((prev) => {
          const exists = prev.savedQuotes.includes(clean)
          const next = exists
            ? prev.savedQuotes.filter((q) => q !== clean)
            : [clean, ...prev.savedQuotes].slice(0, 50)
          return { ...prev, savedQuotes: next }
        })
        notify(existed ? 'Removed from favourites' : 'Quote saved', undefined, 'lavender')
      },

      completeTinyQuest(dateKey) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return
        markEdit()
        setState((prev) => {
          if (prev.tinyQuestDoneDates.includes(dateKey)) return prev
          triggerHaptic('success', prev.settings.hapticsEnabled)
          const next = applyXp(
            {
              ...prev,
              tinyQuestDoneDates: [...prev.tinyQuestDoneDates, dateKey].slice(-365),
            },
            15,
            'bonus',
            'Completed daily tiny quest',
          )
          queueMicrotask(() =>
            notify('Tiny quest complete', 'A bonus pebble settled onto your Cairn (+15 XP).', 'sage'),
          )
          return next
        })
      },

      recordRoulettePrompt(dateKey, prompt) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return
        markEdit()
        setState((prev) => ({
          ...prev,
          rouletteHistory: { ...prev.rouletteHistory, [dateKey]: prompt.trim().slice(0, 180) },
        }))
      },

      recordPomodoroPlant(minutes, status) {
        if (!Number.isFinite(minutes) || minutes <= 0) return
        markEdit()
        setState((prev) => ({
          ...prev,
          pomodoroGarden: [
            ...prev.pomodoroGarden,
            {
              id: createId('plant'),
              date: getLocalDateKey(),
              minutes: Math.min(240, Math.round(minutes)),
              status,
            },
          ].slice(-200),
        }))
      },

      addBodyMetric(input) {
        markEdit()
        setState((prev) => ({
          ...prev,
          bodyMetrics: [
            ...prev.bodyMetrics.filter((b) => b.date !== input.date),
            { id: createId('bm'), ...input },
          ]
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(-180),
        }))
        notify('Body check-in saved', 'Logged to your private wellness trend.', 'sage')
      },

      removeBodyMetric(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          bodyMetrics: prev.bodyMetrics.filter((b) => b.id !== id),
        }))
      },

      addMealLog({ date, slot, note, protein }) {
        const clean = note.trim().slice(0, 120)
        if (!clean) return
        markEdit()
        setState((prev) => ({
          ...prev,
          mealLogs: [
            { id: createId('meal'), date, slot, note: clean, protein },
            ...prev.mealLogs,
          ].slice(0, 300),
        }))
      },

      removeMealLog(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          mealLogs: prev.mealLogs.filter((m) => m.id !== id),
        }))
      },

      addDetoxSession(minutes) {
        if (!Number.isFinite(minutes) || minutes <= 0) return
        markEdit()
        setState((prev) => {
          triggerHaptic('success', prev.settings.hapticsEnabled)
          const next = applyXp(
            {
              ...prev,
              detoxSessions: [
                ...prev.detoxSessions,
                { id: createId('detox'), date: getLocalDateKey(), minutes: Math.min(1440, Math.round(minutes)) },
              ].slice(-200),
            },
            20,
            'meditation',
            `Digital detox (${Math.round(minutes)}m)`,
          )
          return next
        })
        notify('Detox session logged', `${Math.round(minutes)} quiet phone-free minutes.`, 'lavender')
      },

      updateTripMode(patch) {
        markEdit()
        setState((prev) => ({
          ...prev,
          tripMode: { ...prev.tripMode, ...patch },
        }))
      },

      addTripPackingItem(label) {
        const clean = label.trim().slice(0, 80)
        if (!clean) return
        markEdit()
        setState((prev) => ({
          ...prev,
          tripMode: {
            ...prev.tripMode,
            packing: [...prev.tripMode.packing, { id: createId('pack'), label: clean, packed: false }].slice(0, 80),
          },
        }))
      },

      toggleTripPackingItem(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          tripMode: {
            ...prev.tripMode,
            packing: prev.tripMode.packing.map((p) => (p.id === id ? { ...p, packed: !p.packed } : p)),
          },
        }))
      },

      removeTripPackingItem(id) {
        markEdit()
        setState((prev) => ({
          ...prev,
          tripMode: {
            ...prev.tripMode,
            packing: prev.tripMode.packing.filter((p) => p.id !== id),
          },
        }))
      },

      logCycleEntry(entry) {
        markEdit()
        setState((prev) => ({
          ...prev,
          cycleLogs: [
            ...prev.cycleLogs.filter((c) => c.date !== entry.date),
            entry,
          ]
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(-365),
        }))
        notify('Cycle note saved', 'Stored privately on your account.', 'lavender')
      },

      dismissToast,
      dismissLevelUp,
      notify,
    }),
    [applyXp, dismissLevelUp, dismissToast, markEdit, notify, performPush, setDirtyFlag, storage, userId],
  )

  const meta = useMemo<SanctuaryMeta>(
    () => ({
      levelInfo: getLevelInfo(state.xp),
      todayProgress: calculateTodayProgress(state),
      lifeBalance: calculateLifeBalance(state),
      achievements: evaluateAchievements(state),
      activeBook: state.bookshelf.find((b) => b.id === state.activeBookId) ?? state.bookshelf[0],
      timeContext: resolveTimeContext(
        state.settings.skyMode === 'auto' &&
          getThemeDefinition(state.settings.theme).mode === 'dark'
          ? 'dusk'
          : state.settings.skyMode,
      ),
      toasts,
      levelUpEvent,
      syncStatus,
    }),
    [levelUpEvent, state, syncStatus, toasts],
  )

  const value = useMemo<SanctuaryContextValue>(
    () => ({ state, actions, meta }),
    [actions, meta, state],
  )

  return <SanctuaryContext value={value}>{children}</SanctuaryContext>
}

// oxlint-disable-next-line react/only-export-components
export function useSanctuary(): SanctuaryContextValue {
  const ctx = use(SanctuaryContext)
  if (!ctx) {
    throw new Error('useSanctuary must be used within a SanctuaryProvider')
  }
  return ctx
}
