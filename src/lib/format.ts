import type { WeekdayIndex } from '@/types'

export const INDIAN_LOCALE = 'en-IN'
export const DEFAULT_CURRENCY = 'INR'

const inrWholeFormatter = new Intl.NumberFormat(INDIAN_LOCALE, {
  style: 'currency',
  currency: DEFAULT_CURRENCY,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const inrDecimalFormatter = new Intl.NumberFormat(INDIAN_LOCALE, {
  style: 'currency',
  currency: DEFAULT_CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const heroDateFormatter = new Intl.DateTimeFormat(INDIAN_LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const shortDateFormatter = new Intl.DateTimeFormat(INDIAN_LOCALE, {
  day: 'numeric',
  month: 'short',
})

const fullDateFormatter = new Intl.DateTimeFormat(INDIAN_LOCALE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const monthYearFormatter = new Intl.DateTimeFormat(INDIAN_LOCALE, {
  month: 'long',
  year: 'numeric',
})

const weekdayDateFormatter = new Intl.DateTimeFormat(INDIAN_LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
})

const weekdayLongFormatter = new Intl.DateTimeFormat(INDIAN_LOCALE, {
  weekday: 'long',
})

/** Safely parses a YYYY-MM-DD local date key without UTC off-by-one shifts. */
export function parseIsoDateSafe(raw: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
  if (match) {
    const y = Number(match[1])
    const m = Number(match[2])
    const d = Number(match[3])
    const date = new Date(y, m - 1, d)
    if (date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d) {
      return date
    }
    return null
  }
  const parsed = new Date(raw)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

/** Converts a Date into a local YYYY-MM-DD key. */
export function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Formats a Date as local YYYY-MM (used for recurring monthly bills). */
export function formatYearMonthKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

/** Shifts a YYYY-MM-DD date key by `deltaDays` safely in local time. */
export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const base = parseIsoDateSafe(dateKey) ?? new Date()
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays)
  return toDateKey(next)
}

/** Returns Monday-first weekday index (0 = Mon ... 6 = Sun). */
export function getMondayWeekdayIndex(date: Date): WeekdayIndex {
  return ((date.getDay() + 6) % 7) as WeekdayIndex
}

/** Returns the 7 local YYYY-MM-DD keys (Mon..Sun) containing `dateKey`. */
export function getWeekRange(dateKey: string): {
  startKey: string
  endKey: string
  days: string[]
} {
  const base = parseIsoDateSafe(dateKey) ?? new Date()
  const offset = getMondayWeekdayIndex(base)
  const monday = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset)
  const days = Array.from({ length: 7 }, (_, i) =>
    toDateKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)),
  )
  return {
    startKey: days[0]!,
    endKey: days[6]!,
    days,
  }
}

/** Formats a 24h `HH:mm` string into friendly 12h notation (`06:00 am`). */
export function formatTime12h(time24: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time24)
  if (!match) return time24
  const hour24 = Number(match[1])
  const minute = match[2]!
  const suffix = hour24 >= 12 ? 'pm' : 'am'
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12
  return `${hour12}:${minute} ${suffix}`
}

/** Formats day number as English ordinal (`1st`, `2nd`, `3rd`, `11th`, `22nd`). */
export function formatOrdinalDay(day: number): string {
  const n = Math.max(1, Math.min(31, Math.round(day)))
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  switch (n % 10) {
    case 1:
      return `${n}st`
    case 2:
      return `${n}nd`
    case 3:
      return `${n}rd`
    default:
      return `${n}th`
  }
}

/** Formats a numeric amount in Indian Rupees (e.g. ₹1,50,000 or ₹1,250.50). */
export function formatINR(amount: number, options?: { showDecimals?: boolean }): string {
  const safe = Number.isFinite(amount) ? amount : 0
  if (options?.showDecimals) {
    return inrDecimalFormatter.format(safe)
  }
  return Number.isInteger(safe) ? inrWholeFormatter.format(safe) : inrDecimalFormatter.format(safe)
}

/** Formats hero greeting date in Indian style (e.g. Tuesday, 22 December). */
export function formatHeroDate(date = new Date()): string {
  return heroDateFormatter.format(date)
}

/** Formats weekday name only (e.g. Tuesday). */
export function formatWeekdayName(date: Date | string): string {
  const d = typeof date === 'string' ? parseIsoDateSafe(date) : date
  if (!d || Number.isNaN(d.getTime())) return ''
  return weekdayLongFormatter.format(d)
}

/** Formats short day/month in Indian style (e.g. 22 Dec) safely without UTC shift. */
export function formatShortDate(date: Date | string): string {
  const d = typeof date === 'string' ? parseIsoDateSafe(date) : date
  if (!d || Number.isNaN(d.getTime())) return ''
  return shortDateFormatter.format(d)
}

/** Formats numeric DD/MM/YYYY date in Indian notation. */
export function formatFullDate(date: Date | string): string {
  const d = typeof date === 'string' ? parseIsoDateSafe(date) : date
  if (!d || Number.isNaN(d.getTime())) return ''
  return fullDateFormatter.format(d)
}

/** Formats month & year (e.g. December 2026). */
export function formatMonthYear(date: Date): string {
  return monthYearFormatter.format(date)
}

/** Formats weekday with day & month (e.g. Tuesday, 22 Dec). */
export function formatWeekdayDate(date: Date): string {
  return weekdayDateFormatter.format(date)
}

/** Formats an Indian-grouped integer without currency symbol (e.g. 1,50,000). */
export function formatIndianNumber(value: number): string {
  return new Intl.NumberFormat(INDIAN_LOCALE).format(Number.isFinite(value) ? value : 0)
}
