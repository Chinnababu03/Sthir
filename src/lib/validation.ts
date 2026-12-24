import type {
  AccentPalette,
  ActivityEvent,
  AppearanceMode,
  BodyMetricEntry,
  BookEntry,
  CairnSkin,
  CalendarEvent,
  CycleLogEntry,
  DetoxSession,
  EnergyLevel,
  EnergyRecord,
  FinanceEntry,
  FocusDayLog,
  FontStyle,
  GoalEntry,
  GreetingTone,
  GroceryCategory,
  GroceryItem,
  Habit,
  HabitIcon,
  JournalEntry,
  LifeCategory,
  LifeRule,
  MealLogEntry,
  MealSlot,
  MoneyCategory,
  MoodOption,
  MoodRecord,
  PomodoroPlant,
  RecurrenceRule,
  RecurringBill,
  ReminderItem,
  RoutineStep,
  SanctuaryState,
  ScheduleItem,
  ScheduleTemplate,
  SkincareRoutine,
  SkinHairProduct,
  SkyMode,
  SurfaceStyle,
  ThemeId,
  TrackerItem,
  TripModeState,
  VantaEffectId,
  VisionItem,
  WallpaperPreset,
  WeekdayIndex,
} from '@/types'

export const SCHEMA_VERSION = 3
export const MAX_IMPORT_BYTES = 1_000_000 // 1 MB UTF-8 cap for backup imports

export const GROCERY_CATEGORIES: readonly GroceryCategory[] = [
  'Vegetables & Fruits',
  'Dairy & Fresh',
  'Staples & Pulses',
  'Household',
  'Snacks',
] as const

export const MONEY_CATEGORIES: readonly MoneyCategory[] = [
  'Groceries',
  'Rent',
  'Petrol & Travel',
  'Bills & EMI',
  'Fun & Eating Out',
  'Clothes',
  'Other',
] as const

const VALID_MOODS = new Set<MoodOption>(['great', 'good', 'okay', 'low', 'rough'])
const VALID_CATEGORIES = new Set<LifeCategory>([
  'Body',
  'Mind',
  'Relationships',
  'Growth',
  'Finance',
])
const VALID_HABIT_ICONS = new Set<HabitIcon>([
  'droplets',
  'dumbbell',
  'flower-2',
  'book-open',
  'sparkles',
  'piggy-bank',
  'phone',
  'sun',
  'heart',
  'pen-tool',
  'music',
  'footprints',
])
const VALID_SKY_MODES = new Set<SkyMode>(['auto', 'sunrise', 'midday', 'dusk'])
const VALID_ACCENTS = new Set<AccentPalette>(['sage', 'lavender', 'peach', 'blue', 'teal', 'orange', 'pink'])
const VALID_WALLPAPERS = new Set<WallpaperPreset>(['aurora', 'dune', 'ocean', 'forest'])
const VALID_GREETING_TONES = new Set<GreetingTone>(['gentle', 'cheerful', 'minimal'])
const VALID_CAIRN_SKINS = new Set<CairnSkin>(['classic', 'jade', 'amber', 'moonstone'])
const VALID_MEAL_SLOTS = new Set<MealSlot>(['breakfast', 'lunch', 'dinner', 'snack'])
const VALID_THEMES = new Set<ThemeId>([
  'pearl',
  'meadow',
  'monsoon',
  'sandalwood',
  'lotus',
  'twilight',
  'forest',
])
const VALID_APPEARANCES = new Set<AppearanceMode>(['light', 'dark', 'auto'])
const VALID_FONT_STYLES = new Set<FontStyle>(['studio', 'atelier', 'clean'])
const VALID_SURFACES = new Set<SurfaceStyle>(['frost', 'paper'])
const VALID_VANTA_EFFECTS = new Set<VantaEffectId>(['fog', 'clouds', 'waves', 'off'])
const VALID_GROCERY_CATS = new Set<GroceryCategory>(GROCERY_CATEGORIES)
const VALID_MONEY_CATS = new Set<MoneyCategory>(MONEY_CATEGORIES)
const VALID_RECURRENCES = new Set<RecurrenceRule>(['none', 'daily', 'weekly', 'monthly', 'yearly'])
const VALID_SOURCES = new Set<ActivityEvent['source']>([
  'habit',
  'hydration',
  'workout',
  'meditation',
  'breathing',
  'reading',
  'skincare',
  'mood',
  'goal',
  'journal',
  'finance',
  'schedule',
  'tracker',
  'bonus',
])

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const YEAR_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/
const TIME_24H_RE = /^([01]\d|2[0-3]):[0-5]\d$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function safeString(value: unknown, fallback: string, maxLength = 240): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed.slice(0, maxLength) : fallback
}

function safeOptionalString(value: unknown, maxLength = 2000): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed.slice(0, maxLength) : undefined
}

function safeNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

function safeInt(value: unknown, fallback: number, min: number, max: number): number {
  return Math.round(safeNumber(value, fallback, min, max))
}

function safeHexColor(value: unknown, fallback: string): string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value) ? value : fallback
}

function safeDateString(value: unknown, fallback: string): string {
  return typeof value === 'string' && ISO_DATE_RE.test(value) ? value : fallback
}

function safeDateList(value: unknown, maxItems = 365): string[] {
  if (!Array.isArray(value)) return []
  const unique = new Set<string>()
  for (const item of value) {
    if (typeof item === 'string' && ISO_DATE_RE.test(item)) {
      unique.add(item)
    }
  }
  return Array.from(unique).sort().slice(-maxItems)
}

function safeYearMonthList(value: unknown, maxItems = 120): string[] {
  if (!Array.isArray(value)) return []
  const unique = new Set<string>()
  for (const item of value) {
    if (typeof item === 'string' && YEAR_MONTH_RE.test(item)) {
      unique.add(item)
    }
  }
  return Array.from(unique).sort().slice(-maxItems)
}

function safeEnergyLevel(value: unknown): EnergyLevel | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null
  if (value >= 1 && value <= 5) return value as EnergyLevel
  return null
}

function safeDateRecordString(raw: unknown, maxKeys = 365, maxLen = 140): Record<string, string> {
  const out: Record<string, string> = {}
  if (!isRecord(raw)) return out
  const entries = Object.entries(raw)
    .filter(([k, v]) => !FORBIDDEN_KEYS.has(k) && ISO_DATE_RE.test(k) && typeof v === 'string')
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-maxKeys)
  for (const [k, v] of entries) {
    const clean = (v as string).trim().slice(0, maxLen)
    if (clean) out[k] = clean
  }
  return out
}

function safeDateRecordNumber(raw: unknown, maxKeys = 365, maxVal = 20): Record<string, number> {
  const out: Record<string, number> = {}
  if (!isRecord(raw)) return out
  const entries = Object.entries(raw)
    .filter(([k, v]) => !FORBIDDEN_KEYS.has(k) && ISO_DATE_RE.test(k) && typeof v === 'number')
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-maxKeys)
  for (const [k, v] of entries) {
    out[k] = safeInt(v, 0, 0, maxVal)
  }
  return out
}

function safeRoutineSteps(raw: unknown): RoutineStep[] {
  if (!Array.isArray(raw)) return []
  return raw
    .slice(0, 60)
    .filter(isRecord)
    .map((s, i) => ({
      id: safeString(s.id, `step-${i}`, 64),
      title: safeString(s.title, 'Step', 80),
      note: safeOptionalString(s.note, 200),
      completedDates: safeDateList(s.completedDates, 365),
    }))
}

/** Measures exact UTF-8 byte length (accurate for ₹, emoji, and Indic scripts). */
export function getUtf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length
}

/** Returns true if an untrusted payload declares a schema newer than this client supports. */
export function isNewerSchemaVersion(raw: unknown): boolean {
  return (
    isRecord(raw) &&
    typeof raw.schemaVersion === 'number' &&
    Number.isFinite(raw.schemaVersion) &&
    raw.schemaVersion > SCHEMA_VERSION
  )
}

/**
 * Validates optional user-supplied image URLs strictly to https origins without embedded credentials.
 * Rejects http:, javascript:, data:, vbscript:, file:, and malformed URLs to prevent XSS & mixed content.
 */
export function sanitizeImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 1000) return undefined
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:') return undefined
    if (parsed.username || parsed.password) return undefined
    if (parsed.href.length > 1000) return undefined
    return parsed.href
  } catch {
    return undefined
  }
}

/**
 * Checks whether an untrusted JSON object actually looks like a Sthir/Sanctuary backup
 * before allowing import (prevents `{}` or unrelated JSON files from wiping local/cloud state).
 */
export function isLikelySanctuaryBackup(raw: unknown): boolean {
  if (!isRecord(raw)) return false
  const hasSchemaVersion = typeof raw.schemaVersion === 'number' && Number.isFinite(raw.schemaVersion)
  const recognizedKeys = [
    'habits',
    'goals',
    'books',
    'journal',
    'finance',
    'scheduleItems',
    'skinHair',
    'money',
    'settings',
  ]
  const matches = recognizedKeys.filter((k) => k in raw).length
  return hasSchemaVersion && matches >= 2
}

/** Clamps a numeric value safely into [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

/**
 * Validates and rebuilds a SanctuaryState from untrusted JSON using explicit
 * field allowlisting (prevents prototype pollution and corrupted localStorage).
 * Cleanly migrates v1/v2 snapshots into v3 without losing user data.
 */
export function validateSanctuaryState(
  raw: unknown,
  fallback: SanctuaryState,
): SanctuaryState | null {
  if (!isRecord(raw)) return null

  const lastActiveDate = safeDateString(raw.lastActiveDate, fallback.lastActiveDate)

  const habits: Habit[] = Array.isArray(raw.habits)
    ? raw.habits
        .slice(0, 60)
        .filter(isRecord)
        .map((h, i) => {
          const completed = Boolean(h.completed)
          const parsedDates = Array.isArray(h.completedDates)
            ? safeDateList(h.completedDates, 365)
            : completed
              ? [lastActiveDate]
              : []
          return {
            id: safeString(h.id, `habit-${i}`, 64),
            label: safeString(h.label, 'Habit', 60),
            icon: VALID_HABIT_ICONS.has(h.icon as HabitIcon) ? (h.icon as HabitIcon) : 'sparkles',
            category: VALID_CATEGORIES.has(h.category as LifeCategory)
              ? (h.category as LifeCategory)
              : 'Growth',
            completed: completed || parsedDates.includes(lastActiveDate),
            completedDates: parsedDates,
            streak: safeInt(h.streak, 0, 0, 10000),
            xpReward: safeInt(h.xpReward, 15, 1, 200),
            emoji: safeOptionalString(h.emoji, 8),
            stackAfter: safeOptionalString(h.stackAfter, 80),
            timeSlot: typeof h.timeSlot === 'string' && TIME_24H_RE.test(h.timeSlot) ? h.timeSlot : undefined,
          }
        })
    : fallback.habits

  const scheduleItems: ScheduleItem[] = Array.isArray(raw.scheduleItems)
    ? raw.scheduleItems
        .slice(0, 500)
        .filter(isRecord)
        .map((s, i) => ({
          id: safeString(s.id, `sch-${i}`, 64),
          date: safeDateString(s.date, lastActiveDate),
          time:
            typeof s.time === 'string' && TIME_24H_RE.test(s.time) ? s.time : '09:00',
          title: safeString(s.title, 'Scheduled item', 120),
          subtitle: safeOptionalString(s.subtitle, 200),
          completed: Boolean(s.completed),
        }))
    : fallback.scheduleItems

  const trackers: TrackerItem[] = Array.isArray(raw.trackers)
    ? raw.trackers
        .slice(0, 60)
        .filter(isRecord)
        .map((t, i) => ({
          id: safeString(t.id, `trk-${i}`, 64),
          label: safeString(t.label, 'Tracker', 80),
          note: safeOptionalString(t.note, 140),
          completedDates: safeDateList(t.completedDates, 365),
        }))
    : fallback.trackers

  const reminders: ReminderItem[] = Array.isArray(raw.reminders)
    ? raw.reminders
        .slice(0, 200)
        .filter(isRecord)
        .map((r, i) => ({
          id: safeString(r.id, `rem-${i}`, 64),
          title: safeString(r.title, 'Reminder', 120),
          note: safeOptionalString(r.note, 200),
          dueDate:
            typeof r.dueDate === 'string' && ISO_DATE_RE.test(r.dueDate)
              ? r.dueDate
              : undefined,
          snoozedUntil: safeOptionalString(r.snoozedUntil, 40),
          recurrence: VALID_RECURRENCES.has(r.recurrence as RecurrenceRule)
            ? (r.recurrence as RecurrenceRule)
            : undefined,
          recurrenceEnd:
            typeof r.recurrenceEnd === 'string' && ISO_DATE_RE.test(r.recurrenceEnd)
              ? r.recurrenceEnd
              : undefined,
          skipDates: Array.isArray(r.skipDates) ? safeDateList(r.skipDates, 120) : undefined,
          completed: Boolean(r.completed),
        }))
    : fallback.reminders

  const calendarEvents: CalendarEvent[] = Array.isArray(raw.calendarEvents)
    ? raw.calendarEvents
        .slice(0, 500)
        .filter(isRecord)
        .map((ev, i) => ({
          id: safeString(ev.id, `cal-${i}`, 64),
          date: safeDateString(ev.date, lastActiveDate),
          title: safeString(ev.title, 'Event', 120),
          time:
            typeof ev.time === 'string' && TIME_24H_RE.test(ev.time) ? ev.time : undefined,
          category: safeOptionalString(ev.category, 40),
          recurrence: VALID_RECURRENCES.has(ev.recurrence as RecurrenceRule)
            ? (ev.recurrence as RecurrenceRule)
            : undefined,
          recurrenceEnd:
            typeof ev.recurrenceEnd === 'string' && ISO_DATE_RE.test(ev.recurrenceEnd)
              ? ev.recurrenceEnd
              : undefined,
          skipDates: Array.isArray(ev.skipDates) ? safeDateList(ev.skipDates, 120) : undefined,
        }))
    : fallback.calendarEvents

  const groceries: GroceryItem[] = Array.isArray(raw.groceries)
    ? raw.groceries
        .slice(0, 200)
        .filter(isRecord)
        .map((g, i) => ({
          id: safeString(g.id, `groc-${i}`, 64),
          label: safeString(g.label, 'Item', 80),
          quantity: safeOptionalString(g.quantity, 40),
          category: VALID_GROCERY_CATS.has(g.category as GroceryCategory)
            ? (g.category as GroceryCategory)
            : g.category === 'Pantry & Staples'
              ? 'Staples & Pulses'
              : 'Staples & Pulses',
          checked: Boolean(g.checked),
          expiryDate:
            typeof g.expiryDate === 'string' && ISO_DATE_RE.test(g.expiryDate)
              ? g.expiryDate
              : undefined,
          inPantry: typeof g.inPantry === 'boolean' ? g.inPantry : undefined,
        }))
    : fallback.groceries

  const rawSkin = isRecord(raw.skinHair) ? raw.skinHair : null
  const dayLabels: Record<WeekdayIndex, string> = { ...fallback.skinHair.dayLabels }
  if (rawSkin && isRecord(rawSkin.dayLabels)) {
    for (const idx of [0, 1, 2, 3, 4, 5, 6] as WeekdayIndex[]) {
      const val = rawSkin.dayLabels[String(idx)]
      if (typeof val === 'string' && val.trim()) {
        dayLabels[idx] = val.trim().slice(0, 40)
      }
    }
  }
  const products: SkinHairProduct[] =
    rawSkin && Array.isArray(rawSkin.products)
      ? rawSkin.products
          .slice(0, 200)
          .filter(isRecord)
          .map((p, i) => ({
            id: safeString(p.id, `prod-${i}`, 64),
            name: safeString(p.name, 'Product', 80),
            category: safeString(p.category, 'Skincare', 40),
            note: safeOptionalString(p.note, 200),
            expiryDate:
              typeof p.expiryDate === 'string' && ISO_DATE_RE.test(p.expiryDate)
                ? p.expiryDate
                : undefined,
            openedDate:
              typeof p.openedDate === 'string' && ISO_DATE_RE.test(p.openedDate)
                ? p.openedDate
                : undefined,
            paoMonths:
              typeof p.paoMonths === 'number' && Number.isFinite(p.paoMonths)
                ? safeInt(p.paoMonths, 6, 1, 60)
                : undefined,
            scheduleTime:
              typeof p.scheduleTime === 'string' && TIME_24H_RE.test(p.scheduleTime)
                ? p.scheduleTime
                : undefined,
            dosePerDay:
              typeof p.dosePerDay === 'number' && Number.isFinite(p.dosePerDay)
                ? safeInt(p.dosePerDay, 1, 1, 12)
                : undefined,
            stockCount:
              typeof p.stockCount === 'number' && Number.isFinite(p.stockCount)
                ? safeInt(p.stockCount, 0, 0, 1000)
                : undefined,
            refillThreshold:
              typeof p.refillThreshold === 'number' && Number.isFinite(p.refillThreshold)
                ? safeInt(p.refillThreshold, 5, 1, 200)
                : undefined,
            doseLog: isRecord(p.doseLog) ? safeDateRecordNumber(p.doseLog, 365, 24) : undefined,
          }))
      : fallback.skinHair.products

  const skinHair = {
    dayLabels,
    morningSteps: rawSkin ? safeRoutineSteps(rawSkin.morningSteps) : fallback.skinHair.morningSteps,
    nightSteps: rawSkin ? safeRoutineSteps(rawSkin.nightSteps) : fallback.skinHair.nightSteps,
    hairSteps: rawSkin ? safeRoutineSteps(rawSkin.hairSteps) : fallback.skinHair.hairSteps,
    products,
  }

  const rawMoney = isRecord(raw.money) ? raw.money : null
  const bills: RecurringBill[] =
    rawMoney && Array.isArray(rawMoney.bills)
      ? rawMoney.bills
          .slice(0, 100)
          .filter(isRecord)
          .map((b, i) => ({
            id: safeString(b.id, `bill-${i}`, 64),
            title: safeString(b.title, 'Bill', 100),
            category: VALID_MONEY_CATS.has(b.category as MoneyCategory)
              ? (b.category as MoneyCategory)
              : 'Bills & EMI',
            amountInr: safeNumber(b.amountInr, 0, 0, 100_000_000),
            dueDay: safeInt(b.dueDay, 1, 1, 31),
            paidMonths: safeYearMonthList(b.paidMonths, 120),
          }))
      : fallback.money.bills
  const money = {
    monthlyIncomeInr: rawMoney
      ? safeNumber(rawMoney.monthlyIncomeInr, 0, 0, 100_000_000)
      : fallback.money.monthlyIncomeInr,
    bills,
  }

  const rules: LifeRule[] = Array.isArray(raw.rules)
    ? raw.rules
        .slice(0, 100)
        .filter(isRecord)
        .map((r, i) => ({
          id: safeString(r.id, `rule-${i}`, 64),
          title: safeString(r.title, 'Guiding rule', 140),
          detail: safeOptionalString(r.detail, 400),
          category: safeString(r.category, 'Daily', 40),
          pinned: Boolean(r.pinned),
        }))
    : fallback.rules

  const dayFocus = safeDateRecordString(raw.dayFocus, 365, 140)
  const focusHistory: Record<string, FocusDayLog> = {}
  if (isRecord(raw.focusHistory)) {
    const entries = Object.entries(raw.focusHistory).slice(-365)
    for (const [k, v] of entries) {
      if (FORBIDDEN_KEYS.has(k) || !ISO_DATE_RE.test(k) || !isRecord(v)) continue
      const sessions = safeInt(v.sessions, 0, 0, 200)
      const minutes = safeInt(v.minutes, 0, 0, 1440)
      if (sessions > 0 || minutes > 0) {
        focusHistory[k] = { sessions, minutes }
      }
    }
  }
  const hydrationHistory = safeDateRecordNumber(raw.hydrationHistory, 365, 40)

  const bookshelf: BookEntry[] = Array.isArray(raw.bookshelf)
    ? raw.bookshelf
        .slice(0, 200)
        .filter(isRecord)
        .map((b, i) => {
          const totalPages = safeInt(b.totalPages, 200, 1, 10000)
          const currentPage = safeInt(b.currentPage, 0, 0, totalPages)
          const completed = Boolean(b.completed) || currentPage >= totalPages
          return {
            id: safeString(b.id, `book-${i}`, 64),
            title: safeString(b.title, 'Untitled Book', 120),
            author: safeString(b.author, 'Unknown Author', 100),
            coverColor: safeHexColor(b.coverColor, '#9caf88'),
            coverUrl: sanitizeImageUrl(b.coverUrl),
            totalPages,
            currentPage: completed ? totalPages : currentPage,
            progress: completed ? 100 : Math.round((currentPage / totalPages) * 100),
            completed,
            notes: safeOptionalString(b.notes, 4000),
            minutesToday: safeInt(b.minutesToday, 0, 0, 1440),
          }
        })
    : fallback.bookshelf

  const goals: GoalEntry[] = Array.isArray(raw.goals)
    ? raw.goals
        .slice(0, 100)
        .filter(isRecord)
        .map((g, i) => ({
          id: safeString(g.id, `goal-${i}`, 64),
          title: safeString(g.title, 'Personal Goal', 120),
          category: VALID_CATEGORIES.has(g.category as LifeCategory)
            ? (g.category as LifeCategory)
            : 'Growth',
          progress: safeInt(g.progress, 0, 0, 100),
          targetDate: safeOptionalString(g.targetDate, 20),
          note: safeOptionalString(g.note, 500),
        }))
    : fallback.goals

  const visionItems: VisionItem[] = Array.isArray(raw.visionItems)
    ? raw.visionItems
        .slice(0, 60)
        .filter(isRecord)
        .map((v, i) => ({
          id: safeString(v.id, `vision-${i}`, 64),
          label: safeString(v.label, 'Intention', 80),
          note: safeOptionalString(v.note, 400),
          colorFrom: safeHexColor(v.colorFrom, '#d3e0c4'),
          colorTo: safeHexColor(v.colorTo, '#9caf88'),
          imageUrl: sanitizeImageUrl(v.imageUrl),
        }))
    : fallback.visionItems

  const journal: JournalEntry[] = Array.isArray(raw.journal)
    ? raw.journal
        .slice(0, 200)
        .filter(isRecord)
        .map((j, i) => ({
          id: safeString(j.id, `journal-${i}`, 64),
          date: safeDateString(j.date, lastActiveDate),
          title: safeString(j.title, 'Daily Reflection', 140),
          content: typeof j.content === 'string' ? j.content.slice(0, 10000) : '',
          mood: VALID_MOODS.has(j.mood as MoodOption) ? (j.mood as MoodOption) : 'good',
          gratitude: Array.isArray(j.gratitude)
            ? j.gratitude
                .slice(0, 10)
                .filter((item): item is string => typeof item === 'string')
                .map((item) => item.trim().slice(0, 200))
                .filter(Boolean)
            : [],
          createdAt: safeString(j.createdAt, new Date().toISOString(), 40),
        }))
    : fallback.journal

  const moodHistory: MoodRecord[] = Array.isArray(raw.moodHistory)
    ? raw.moodHistory
        .slice(-365)
        .filter(isRecord)
        .map((m) => ({
          date: safeDateString(m.date, lastActiveDate),
          mood: VALID_MOODS.has(m.mood as MoodOption) ? (m.mood as MoodOption) : 'good',
        }))
    : fallback.moodHistory

  const energyHistory: EnergyRecord[] = Array.isArray(raw.energyHistory)
    ? raw.energyHistory
        .slice(-365)
        .filter(isRecord)
        .map((e) => {
          const val = safeEnergyLevel(e.value)
          return val ? { date: safeDateString(e.date, lastActiveDate), value: val } : null
        })
        .filter((item): item is EnergyRecord => item !== null)
    : fallback.energyHistory

  const finance: FinanceEntry[] = Array.isArray(raw.finance)
    ? raw.finance
        .slice(0, 500)
        .filter(isRecord)
        .map((f, i) => ({
          id: safeString(f.id, `fin-${i}`, 64),
          date: safeDateString(f.date, lastActiveDate),
          label: safeString(f.label, 'Entry', 100),
          amount: safeNumber(f.amount, 0, 0, 100_000_000),
          kind: f.kind === 'saving' ? 'saving' : 'expense',
          category: safeString(f.category, 'Other', 40),
        }))
    : fallback.finance

  const activityLog: ActivityEvent[] = Array.isArray(raw.activityLog)
    ? raw.activityLog
        .slice(0, 200)
        .filter(isRecord)
        .map((a, i) => ({
          id: safeString(a.id, `evt-${i}`, 64),
          timestamp: safeString(a.timestamp, new Date().toISOString(), 40),
          source: VALID_SOURCES.has(a.source as ActivityEvent['source'])
            ? (a.source as ActivityEvent['source'])
            : 'bonus',
          label: safeString(a.label, 'Activity', 140),
          xp: safeInt(a.xp, 0, 0, 500),
        }))
    : fallback.activityLog

  const skincare: SkincareRoutine[] = Array.isArray(raw.skincare)
    ? raw.skincare
        .slice(0, 2)
        .filter(isRecord)
        .map((s, i) => ({
          id: s.id === 'evening' ? 'evening' : i === 1 ? 'evening' : 'morning',
          label: safeString(s.label, i === 0 ? 'Morning' : 'Evening', 40),
          done: Boolean(s.done),
          steps: Array.isArray(s.steps)
            ? s.steps
                .slice(0, 12)
                .filter((st): st is string => typeof st === 'string')
                .map((st) => st.trim().slice(0, 60))
                .filter(Boolean)
            : [],
        }))
    : fallback.skincare

  const rawSleep = isRecord(raw.sleep) ? raw.sleep : null
  const sleep = rawSleep
    ? {
        targetHours: safeNumber(rawSleep.targetHours, fallback.sleep.targetHours, 4, 12),
        lastNightHours: safeNumber(rawSleep.lastNightHours, fallback.sleep.lastNightHours, 0, 16),
        weekHours:
          Array.isArray(rawSleep.weekHours) && rawSleep.weekHours.length === 7
            ? rawSleep.weekHours.map((h, i) =>
                safeNumber(h, fallback.sleep.weekHours[i] ?? 0, 0, 16),
              )
            : fallback.sleep.weekHours,
      }
    : fallback.sleep

  const rawWorkout = isRecord(raw.workout) ? raw.workout : null
  const totalSets = rawWorkout ? safeInt(rawWorkout.totalSets, 4, 1, 20) : fallback.workout.totalSets
  const workout = rawWorkout
    ? {
        title: safeString(rawWorkout.title, fallback.workout.title, 80),
        durationMinutes: safeInt(rawWorkout.durationMinutes, 30, 5, 300),
        totalSets,
        completedSets: safeInt(rawWorkout.completedSets, 0, 0, totalSets),
        mode: rawWorkout.mode === 'sets' ? ('sets' as const) : ('steps' as const),
        steps: safeInt(rawWorkout.steps, 0, 0, 100_000),
        stepTarget: safeInt(rawWorkout.stepTarget, 10_000, 500, 50_000),
      }
    : fallback.workout

  const rawMeditation = isRecord(raw.meditation) ? raw.meditation : null
  const meditation = rawMeditation
    ? {
        title: safeString(rawMeditation.title, fallback.meditation.title, 80),
        durationMinutes: safeInt(rawMeditation.durationMinutes, 10, 1, 180),
        completedToday: Boolean(rawMeditation.completedToday),
        totalSessions: safeInt(rawMeditation.totalSessions, 0, 0, 100000),
      }
    : fallback.meditation

  const rawSettings = isRecord(raw.settings) ? raw.settings : null
  const settings = rawSettings
    ? {
        name: typeof rawSettings.name === 'string' ? rawSettings.name.trim().slice(0, 40) : '',
        skyMode: VALID_SKY_MODES.has(rawSettings.skyMode as SkyMode)
          ? (rawSettings.skyMode as SkyMode)
          : fallback.settings.skyMode,
        accent: VALID_ACCENTS.has(rawSettings.accent as AccentPalette)
          ? (rawSettings.accent as AccentPalette)
          : fallback.settings.accent,
        wallpaper: VALID_WALLPAPERS.has(rawSettings.wallpaper as WallpaperPreset)
          ? (rawSettings.wallpaper as WallpaperPreset)
          : fallback.settings.wallpaper,
        greetingTone: VALID_GREETING_TONES.has(rawSettings.greetingTone as GreetingTone)
          ? (rawSettings.greetingTone as GreetingTone)
          : fallback.settings.greetingTone,
        cairnSkin: VALID_CAIRN_SKINS.has(rawSettings.cairnSkin as CairnSkin)
          ? (rawSettings.cairnSkin as CairnSkin)
          : fallback.settings.cairnSkin,
        cairnName: safeString(rawSettings.cairnName, fallback.settings.cairnName, 32),
        weeklyWord: typeof rawSettings.weeklyWord === 'string' ? rawSettings.weeklyWord.trim().slice(0, 28) : fallback.settings.weeklyWord,
        bottleSizeMl: safeInt(rawSettings.bottleSizeMl, fallback.settings.bottleSizeMl, 100, 2000),
        hapticsEnabled:
          typeof rawSettings.hapticsEnabled === 'boolean'
            ? rawSettings.hapticsEnabled
            : fallback.settings.hapticsEnabled,
        cycleTrackingEnabled:
          typeof rawSettings.cycleTrackingEnabled === 'boolean'
            ? rawSettings.cycleTrackingEnabled
            : fallback.settings.cycleTrackingEnabled,
        dailyReadingPageGoal: safeInt(rawSettings.dailyReadingPageGoal, fallback.settings.dailyReadingPageGoal, 1, 500),
        todayWidgetOrder: Array.isArray(rawSettings.todayWidgetOrder)
          ? rawSettings.todayWidgetOrder.filter((s): s is string => typeof s === 'string').slice(0, 12)
          : fallback.settings.todayWidgetOrder,
        hiddenTodayWidgets: Array.isArray(rawSettings.hiddenTodayWidgets)
          ? rawSettings.hiddenTodayWidgets.filter((s): s is string => typeof s === 'string').slice(0, 12)
          : fallback.settings.hiddenTodayWidgets,
        theme: VALID_THEMES.has(rawSettings.theme as ThemeId)
          ? (rawSettings.theme as ThemeId)
          : fallback.settings.theme,
        appearance: VALID_APPEARANCES.has(rawSettings.appearance as AppearanceMode)
          ? (rawSettings.appearance as AppearanceMode)
          : rawSettings.theme === 'twilight' || rawSettings.theme === 'forest'
            ? 'dark'
            : rawSettings.theme === 'pearl'
              ? 'light'
              : fallback.settings.appearance,
        fontStyle:
          rawSettings.fontStyle === 'editorial'
            ? 'studio'
            : VALID_FONT_STYLES.has(rawSettings.fontStyle as FontStyle)
              ? (rawSettings.fontStyle as FontStyle)
              : fallback.settings.fontStyle,
        surfaceStyle: VALID_SURFACES.has(rawSettings.surfaceStyle as SurfaceStyle)
          ? (rawSettings.surfaceStyle as SurfaceStyle)
          : fallback.settings.surfaceStyle,
        vantaEffect: VALID_VANTA_EFFECTS.has(rawSettings.vantaEffect as VantaEffectId)
          ? (rawSettings.vantaEffect as VantaEffectId)
          : fallback.settings.vantaEffect,
        smoothScroll:
          typeof rawSettings.smoothScroll === 'boolean'
            ? rawSettings.smoothScroll
            : fallback.settings.smoothScroll,
        sidebarCollapsed:
          typeof rawSettings.sidebarCollapsed === 'boolean'
            ? rawSettings.sidebarCollapsed
            : fallback.settings.sidebarCollapsed,
        soundEnabled: Boolean(rawSettings.soundEnabled),
        digestEnabled:
          typeof rawSettings.digestEnabled === 'boolean'
            ? rawSettings.digestEnabled
            : fallback.settings.digestEnabled,
        clearOnSignOut:
          typeof rawSettings.clearOnSignOut === 'boolean'
            ? rawSettings.clearOnSignOut
            : fallback.settings.clearOnSignOut,
        dailyIntention: safeString(
          rawSettings.dailyIntention,
          fallback.settings.dailyIntention,
          140,
        ),
        moodNote:
          typeof rawSettings.moodNote === 'string'
            ? rawSettings.moodNote.trim().slice(0, 180)
            : fallback.settings.moodNote,
      }
    : fallback.settings

  const consistencyData =
    Array.isArray(raw.consistencyData) && raw.consistencyData.length === 35
      ? raw.consistencyData.map((v, i) => safeNumber(v, fallback.consistencyData[i] ?? 0, 0, 1))
      : fallback.consistencyData

  const activeBookIdCandidate = safeString(raw.activeBookId, fallback.activeBookId, 64)
  const activeBookId = bookshelf.some((b) => b.id === activeBookIdCandidate)
    ? activeBookIdCandidate
    : (bookshelf.find((b) => !b.completed)?.id ?? bookshelf[0]?.id ?? '')

  const hydration = safeInt(raw.hydration, fallback.hydration, 0, 40)
  if (!(lastActiveDate in hydrationHistory) && hydration > 0) {
    hydrationHistory[lastActiveDate] = hydration
  }

  const scheduleTemplates: ScheduleTemplate[] = Array.isArray(raw.scheduleTemplates)
    ? raw.scheduleTemplates
        .slice(0, 30)
        .filter(isRecord)
        .map((tpl, i) => ({
          id: safeString(tpl.id, `tpl-${i}`, 64),
          name: safeString(tpl.name, 'Template', 60),
          items: Array.isArray(tpl.items)
            ? tpl.items
                .slice(0, 40)
                .filter(isRecord)
                .map((it) => ({
                  time:
                    typeof it.time === 'string' && TIME_24H_RE.test(it.time) ? it.time : '09:00',
                  title: safeString(it.title, 'Scheduled item', 120),
                  subtitle: safeOptionalString(it.subtitle, 200),
                }))
            : [],
        }))
    : fallback.scheduleTemplates

  const restDays = safeDateList(raw.restDays, 365)

  const weeklyPriorities: Record<string, string[]> = {}
  if (isRecord(raw.weeklyPriorities)) {
    const entries = Object.entries(raw.weeklyPriorities).slice(-52)
    for (const [k, v] of entries) {
      if (FORBIDDEN_KEYS.has(k) || !ISO_DATE_RE.test(k) || !Array.isArray(v)) continue
      weeklyPriorities[k] = v
        .slice(0, 3)
        .filter((s): s is string => typeof s === 'string')
        .map((s) => s.trim().slice(0, 100))
    }
  }

  const gracePassesUsed = safeDateList(raw.gracePassesUsed, 60)

  const savedQuotes = Array.isArray(raw.savedQuotes)
    ? raw.savedQuotes.filter((s): s is string => typeof s === 'string').map((s) => s.trim().slice(0, 220)).filter(Boolean).slice(0, 50)
    : fallback.savedQuotes

  const tinyQuestDoneDates = safeDateList(raw.tinyQuestDoneDates, 365)

  const rouletteHistory: Record<string, string> = {}
  if (isRecord(raw.rouletteHistory)) {
    for (const [k, v] of Object.entries(raw.rouletteHistory).slice(-90)) {
      if (FORBIDDEN_KEYS.has(k) || !ISO_DATE_RE.test(k) || typeof v !== 'string') continue
      rouletteHistory[k] = v.trim().slice(0, 180)
    }
  }

  const pomodoroGarden: PomodoroPlant[] = Array.isArray(raw.pomodoroGarden)
    ? raw.pomodoroGarden
        .slice(-200)
        .filter(isRecord)
        .map((p, i) => ({
          id: safeString(p.id, `plant-${i}`, 64),
          date: safeDateString(p.date, lastActiveDate),
          minutes: safeInt(p.minutes, 25, 1, 240),
          status: p.status === 'wilted' ? 'wilted' : 'bloomed',
        }))
    : fallback.pomodoroGarden

  const bodyMetrics: BodyMetricEntry[] = Array.isArray(raw.bodyMetrics)
    ? raw.bodyMetrics
        .slice(-180)
        .filter(isRecord)
        .map((b, i) => ({
          id: safeString(b.id, `bm-${i}`, 64),
          date: safeDateString(b.date, lastActiveDate),
          weightKg: typeof b.weightKg === 'number' && Number.isFinite(b.weightKg) ? clamp(b.weightKg, 20, 300) : undefined,
          waistCm: typeof b.waistCm === 'number' && Number.isFinite(b.waistCm) ? clamp(b.waistCm, 40, 220) : undefined,
          restingHr: typeof b.restingHr === 'number' && Number.isFinite(b.restingHr) ? safeInt(b.restingHr, 65, 30, 180) : undefined,
        }))
    : fallback.bodyMetrics

  const mealLogs: MealLogEntry[] = Array.isArray(raw.mealLogs)
    ? raw.mealLogs
        .slice(-300)
        .filter(isRecord)
        .map((m, i) => ({
          id: safeString(m.id, `meal-${i}`, 64),
          date: safeDateString(m.date, lastActiveDate),
          slot: VALID_MEAL_SLOTS.has(m.slot as MealSlot) ? (m.slot as MealSlot) : 'lunch',
          note: safeString(m.note, 'Meal', 120),
          protein: Boolean(m.protein),
        }))
    : fallback.mealLogs

  const detoxSessions: DetoxSession[] = Array.isArray(raw.detoxSessions)
    ? raw.detoxSessions
        .slice(-200)
        .filter(isRecord)
        .map((d, i) => ({
          id: safeString(d.id, `detox-${i}`, 64),
          date: safeDateString(d.date, lastActiveDate),
          minutes: safeInt(d.minutes, 30, 1, 1440),
        }))
    : fallback.detoxSessions

  const rawTrip = isRecord(raw.tripMode) ? raw.tripMode : null
  const tripMode: TripModeState = rawTrip
    ? {
        active: Boolean(rawTrip.active),
        title: typeof rawTrip.title === 'string' ? rawTrip.title.trim().slice(0, 60) : '',
        startDate: typeof rawTrip.startDate === 'string' && ISO_DATE_RE.test(rawTrip.startDate) ? rawTrip.startDate : undefined,
        endDate: typeof rawTrip.endDate === 'string' && ISO_DATE_RE.test(rawTrip.endDate) ? rawTrip.endDate : undefined,
        packing: Array.isArray(rawTrip.packing)
          ? rawTrip.packing
              .slice(0, 80)
              .filter(isRecord)
              .map((it, i) => ({
                id: safeString(it.id, `pack-${i}`, 64),
                label: safeString(it.label, 'Item', 80),
                packed: Boolean(it.packed),
              }))
          : [],
      }
    : fallback.tripMode

  const cycleLogs: CycleLogEntry[] = Array.isArray(raw.cycleLogs)
    ? raw.cycleLogs
        .slice(-365)
        .filter(isRecord)
        .map((c) => ({
          date: safeDateString(c.date, lastActiveDate),
          flow: c.flow === 'light' || c.flow === 'medium' || c.flow === 'heavy' ? c.flow : undefined,
          symptoms: Array.isArray(c.symptoms)
            ? c.symptoms.filter((s): s is string => typeof s === 'string').map((s) => s.trim().slice(0, 32)).slice(0, 10)
            : [],
          note: safeOptionalString(c.note, 160),
        }))
    : fallback.cycleLogs

  return {
    schemaVersion: SCHEMA_VERSION,
    lastActiveDate,
    xp: safeInt(raw.xp, fallback.xp, 0, 1_000_000),
    dailyXp: safeInt(raw.dailyXp, fallback.dailyXp, 0, 50_000),
    dailyQuestBonusClaimed: Boolean(raw.dailyQuestBonusClaimed),
    moodCheckInClaimed: Boolean(raw.moodCheckInClaimed),
    hydrationGoalClaimed: Boolean(raw.hydrationGoalClaimed),
    workoutGoalClaimed: Boolean(raw.workoutGoalClaimed),
    habits,
    scheduleItems,
    scheduleTemplates,
    restDays,
    weeklyPriorities,
    trackers,
    reminders,
    calendarEvents,
    groceries,
    skinHair,
    money,
    rules,
    dayFocus,
    focusHistory,
    hydration,
    hydrationTarget:
      raw.hydrationTarget === 8 && rawSettings?.bottleSizeMl === undefined
        ? 14
        : safeInt(raw.hydrationTarget, fallback.hydrationTarget, 1, 20),
    hydrationHistory,
    mood: VALID_MOODS.has(raw.mood as MoodOption) ? (raw.mood as MoodOption) : fallback.mood,
    moodHistory,
    energyHistory,
    sleep,
    workout,
    meditation,
    breathingSessions: safeInt(raw.breathingSessions, fallback.breathingSessions, 0, 100000),
    skincare,
    goals,
    visionItems,
    bookshelf,
    activeBookId,
    journal,
    finance,
    noSpendStreak: safeInt(raw.noSpendStreak, fallback.noSpendStreak, 0, 10000),
    savingsTarget: safeNumber(raw.savingsTarget, fallback.savingsTarget, 1, 100_000_000),
    consistencyData,
    activityLog,
    gracePassesUsed,
    savedQuotes,
    tinyQuestDoneDates,
    rouletteHistory,
    pomodoroGarden,
    bodyMetrics,
    mealLogs,
    detoxSessions,
    tripMode,
    cycleLogs,
    settings,
  }
}
