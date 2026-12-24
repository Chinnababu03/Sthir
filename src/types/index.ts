export type RouteId =
  | 'today'
  | 'wellness'
  | 'calendar'
  | 'groceries'
  | 'skin-hair'
  | 'notebook'
  | 'money'
  | 'growth'
  | 'unwind'
  | 'settings'

export type VantaEffectId = 'fog' | 'clouds' | 'waves' | 'off'

export type NotebookTab = 'journal' | 'books' | 'goals'

export type GrowthTab = 'rules' | 'forest' | 'history'

export type MoodOption = 'great' | 'good' | 'okay' | 'low' | 'rough'

export type EnergyLevel = 1 | 2 | 3 | 4 | 5

/** Monday-first weekday index: 0 = Mon, 1 = Tue, ..., 6 = Sun. */
export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type LifeCategory = 'Body' | 'Mind' | 'Relationships' | 'Growth' | 'Finance'

export type HabitIcon =
  | 'droplets'
  | 'dumbbell'
  | 'flower-2'
  | 'book-open'
  | 'sparkles'
  | 'piggy-bank'
  | 'phone'
  | 'sun'
  | 'heart'
  | 'pen-tool'
  | 'music'
  | 'footprints'

export type SkyMode = 'auto' | 'sunrise' | 'midday' | 'dusk'

export type AccentPalette = 'sage' | 'lavender' | 'peach' | 'blue' | 'teal' | 'orange' | 'pink'

export type WallpaperPreset = 'aurora' | 'dune' | 'ocean' | 'forest'

export type GreetingTone = 'gentle' | 'cheerful' | 'minimal'

export type CairnSkin = 'classic' | 'jade' | 'amber' | 'moonstone'

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export interface BodyMetricEntry {
  id: string
  date: string // YYYY-MM-DD
  weightKg?: number
  waistCm?: number
  restingHr?: number
}

export interface MealLogEntry {
  id: string
  date: string // YYYY-MM-DD
  slot: MealSlot
  note: string
  protein: boolean
}

export interface PomodoroPlant {
  id: string
  date: string // YYYY-MM-DD
  minutes: number
  status: 'bloomed' | 'wilted'
}

export interface DetoxSession {
  id: string
  date: string // YYYY-MM-DD
  minutes: number
}

export interface TripPackingItem {
  id: string
  label: string
  packed: boolean
}

export interface TripModeState {
  active: boolean
  title: string
  startDate?: string
  endDate?: string
  packing: TripPackingItem[]
}

export interface CycleLogEntry {
  date: string // YYYY-MM-DD
  flow?: 'light' | 'medium' | 'heavy'
  symptoms: string[]
  note?: string
}

export type AppearanceMode = 'light' | 'dark' | 'auto'

export type ThemeId =
  | 'pearl'
  | 'meadow'
  | 'monsoon'
  | 'sandalwood'
  | 'lotus'
  | 'twilight'
  | 'forest'

export type FontStyle = 'studio' | 'atelier' | 'clean'

export type SurfaceStyle = 'frost' | 'paper'

export type GroceryCategory =
  | 'Vegetables & Fruits'
  | 'Dairy & Fresh'
  | 'Staples & Pulses'
  | 'Household'
  | 'Snacks'

export type MoneyCategory =
  | 'Groceries'
  | 'Rent'
  | 'Petrol & Travel'
  | 'Bills & EMI'
  | 'Fun & Eating Out'
  | 'Clothes'
  | 'Other'

export interface Habit {
  id: string
  label: string
  icon: HabitIcon
  category: LifeCategory
  completed: boolean
  completedDates: string[]
  streak: number
  xpReward: number
  /** Optional custom emoji override for habit icon. */
  emoji?: string
  /** Optional habit stacking trigger (e.g. "After morning skincare"). */
  stackAfter?: string
  /** Optional 24h HH:mm time slot so habit auto-appears in Today's schedule. */
  timeSlot?: string
}

export interface ScheduleItem {
  id: string
  date: string // YYYY-MM-DD
  time: string // 24h HH:mm for reliable sorting
  title: string
  subtitle?: string
  completed: boolean
}

export interface TrackerItem {
  id: string
  label: string
  note?: string
  completedDates: string[]
}

export type RecurrenceRule = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'

export interface ReminderItem {
  id: string
  title: string
  note?: string
  dueDate?: string // YYYY-MM-DD
  snoozedUntil?: string // ISO timestamp or YYYY-MM-DD
  recurrence?: RecurrenceRule
  recurrenceEnd?: string // YYYY-MM-DD
  skipDates?: string[]
  completed: boolean
}

export interface CalendarEvent {
  id: string
  date: string // YYYY-MM-DD
  title: string
  time?: string // 24h HH:mm
  category?: string
  recurrence?: RecurrenceRule
  recurrenceEnd?: string // YYYY-MM-DD
  skipDates?: string[]
}

export interface ScheduleTemplate {
  id: string
  name: string
  items: { time: string; title: string; subtitle?: string }[]
}

export interface GroceryItem {
  id: string
  label: string
  quantity?: string
  category: GroceryCategory
  checked: boolean
  expiryDate?: string // YYYY-MM-DD
  inPantry?: boolean
}

export interface RoutineStep {
  id: string
  title: string
  note?: string
  completedDates: string[]
}

export interface SkinHairProduct {
  id: string
  name: string
  category: string
  note?: string
  expiryDate?: string // YYYY-MM-DD
  openedDate?: string // YYYY-MM-DD
  paoMonths?: number // Period After Opening (e.g. 3, 6, 12, 24)
  // Medicine & supplement schedule, dosing, and refill tracking
  scheduleTime?: string // HH:mm
  dosePerDay?: number
  stockCount?: number
  refillThreshold?: number
  doseLog?: Record<string, number> // YYYY-MM-DD -> doses taken
}

export interface SkinHairState {
  dayLabels: Record<WeekdayIndex, string>
  morningSteps: RoutineStep[]
  nightSteps: RoutineStep[]
  hairSteps: RoutineStep[]
  products: SkinHairProduct[]
}

export interface RecurringBill {
  id: string
  title: string
  category: MoneyCategory
  amountInr: number
  dueDay: number // 1..31
  paidMonths: string[] // YYYY-MM
}

export interface MoneyState {
  monthlyIncomeInr: number
  bills: RecurringBill[]
}

export interface LifeRule {
  id: string
  title: string
  detail?: string
  category: string
  pinned: boolean
}

export interface BookEntry {
  id: string
  title: string
  author: string
  coverColor: string
  coverUrl?: string
  progress: number
  currentPage: number
  totalPages: number
  completed: boolean
  notes?: string
  minutesToday?: number
}

export interface GoalEntry {
  id: string
  title: string
  category: LifeCategory
  progress: number
  targetDate?: string
  note?: string
}

export interface VisionItem {
  id: string
  label: string
  note?: string
  colorFrom: string
  colorTo: string
  imageUrl?: string
}

export interface LifeBalanceArea {
  area: 'Body' | 'Mind' | 'Relationships' | 'Growth'
  value: number
}

export interface JournalEntry {
  id: string
  date: string
  title: string
  content: string
  mood: MoodOption
  gratitude: string[]
  createdAt: string
}

export interface MoodRecord {
  date: string
  mood: MoodOption
}

export interface EnergyRecord {
  date: string
  value: EnergyLevel
}

export interface SkincareRoutine {
  id: 'morning' | 'evening'
  label: string
  done: boolean
  steps: string[]
}

export interface WorkoutState {
  title: string
  durationMinutes: number
  completedSets: number
  totalSets: number
  mode: 'steps' | 'sets'
  steps: number
  stepTarget: number
}

export interface MeditationState {
  title: string
  durationMinutes: number
  completedToday: boolean
  totalSessions: number
}

export interface SleepState {
  targetHours: number
  lastNightHours: number
  weekHours: number[]
}

export interface FinanceEntry {
  id: string
  date: string
  label: string
  amount: number
  kind: 'expense' | 'saving'
  category: string
}

export interface ActivityEvent {
  id: string
  timestamp: string
  source:
    | 'habit'
    | 'hydration'
    | 'workout'
    | 'meditation'
    | 'breathing'
    | 'reading'
    | 'skincare'
    | 'mood'
    | 'goal'
    | 'journal'
    | 'finance'
    | 'schedule'
    | 'tracker'
    | 'bonus'
  label: string
  xp: number
}

export interface Achievement {
  id: string
  title: string
  description: string
  icon: 'sprout' | 'flame' | 'book' | 'droplets' | 'moon' | 'heart' | 'sparkles' | 'trophy'
  unlocked: boolean
  progress: number
  target: number
}

export interface UserSettings {
  name: string
  skyMode: SkyMode
  accent: AccentPalette
  wallpaper: WallpaperPreset
  greetingTone: GreetingTone
  cairnSkin: CairnSkin
  cairnName: string
  weeklyWord: string
  bottleSizeMl: number
  hapticsEnabled: boolean
  cycleTrackingEnabled: boolean
  dailyReadingPageGoal: number
  todayWidgetOrder: string[]
  hiddenTodayWidgets: string[]
  theme: ThemeId
  appearance: AppearanceMode
  fontStyle: FontStyle
  surfaceStyle: SurfaceStyle
  vantaEffect: VantaEffectId
  smoothScroll: boolean
  sidebarCollapsed: boolean
  soundEnabled: boolean
  digestEnabled: boolean
  clearOnSignOut: boolean
  dailyIntention: string
  moodNote: string
}

export interface FocusDayLog {
  sessions: number
  minutes: number
}

export interface SanctuaryState {
  schemaVersion: number
  lastActiveDate: string
  xp: number
  dailyXp: number
  dailyQuestBonusClaimed: boolean
  moodCheckInClaimed: boolean
  hydrationGoalClaimed: boolean
  workoutGoalClaimed: boolean
  habits: Habit[]
  scheduleItems: ScheduleItem[]
  scheduleTemplates: ScheduleTemplate[]
  restDays: string[] // YYYY-MM-DD streak-freeze rest days
  weeklyPriorities: Record<string, string[]> // YYYY-MM-DD (week Monday) -> top 3 priorities
  trackers: TrackerItem[]
  reminders: ReminderItem[]
  calendarEvents: CalendarEvent[]
  groceries: GroceryItem[]
  skinHair: SkinHairState
  money: MoneyState
  rules: LifeRule[]
  dayFocus: Record<string, string>
  focusHistory: Record<string, FocusDayLog>
  hydration: number
  hydrationTarget: number
  hydrationHistory: Record<string, number>
  mood: MoodOption
  moodHistory: MoodRecord[]
  energyHistory: EnergyRecord[]
  sleep: SleepState
  workout: WorkoutState
  meditation: MeditationState
  breathingSessions: number
  skincare: SkincareRoutine[]
  goals: GoalEntry[]
  visionItems: VisionItem[]
  bookshelf: BookEntry[]
  activeBookId: string
  journal: JournalEntry[]
  finance: FinanceEntry[]
  noSpendStreak: number
  savingsTarget: number
  consistencyData: number[]
  activityLog: ActivityEvent[]
  gracePassesUsed: string[] // YYYY-MM-DD dates auto-protected (max 2/week)
  savedQuotes: string[]
  tinyQuestDoneDates: string[] // YYYY-MM-DD
  rouletteHistory: Record<string, string> // YYYY-MM-DD -> prompt
  pomodoroGarden: PomodoroPlant[]
  bodyMetrics: BodyMetricEntry[]
  mealLogs: MealLogEntry[]
  detoxSessions: DetoxSession[]
  tripMode: TripModeState
  cycleLogs: CycleLogEntry[]
  settings: UserSettings
}

export interface ToastMessage {
  id: string
  title: string
  description?: string
  tone: 'sage' | 'lavender' | 'peach' | 'neutral'
  undoLabel?: string
  onUndo?: () => void
}

export interface LevelUpEvent {
  level: number
  rank: string
}
