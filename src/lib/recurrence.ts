import { addDaysToDateKey, parseIsoDateSafe, toDateKey } from '@/lib/format'
import type { CalendarEvent, RecurrenceRule } from '@/types'

/**
 * Advances a `YYYY-MM-DD` date key by one recurrence step (safe month/year clamping),
 * respecting optional `recurrenceEnd` and `skipDates`.
 */
export function nextOccurrenceDate(
  dateKey: string,
  rule: RecurrenceRule,
  options?: { recurrenceEnd?: string; skipDates?: string[] },
): string | undefined {
  if (rule === 'none') return undefined
  const skips = new Set(options?.skipDates ?? [])
  const end = options?.recurrenceEnd

  let cursor = dateKey
  for (let attempt = 0; attempt < 366; attempt += 1) {
    let next: string | undefined
    if (rule === 'daily') {
      next = addDaysToDateKey(cursor, 1)
    } else if (rule === 'weekly') {
      next = addDaysToDateKey(cursor, 7)
    } else {
      const base = parseIsoDateSafe(cursor)
      if (!base) return undefined
      if (rule === 'monthly') {
        const nextYear = base.getMonth() === 11 ? base.getFullYear() + 1 : base.getFullYear()
        const nextMonth = (base.getMonth() + 1) % 12
        const maxDay = new Date(nextYear, nextMonth + 1, 0).getDate()
        next = toDateKey(new Date(nextYear, nextMonth, Math.min(base.getDate(), maxDay)))
      } else {
        const nextYear = base.getFullYear() + 1
        const maxDay = new Date(nextYear, base.getMonth() + 1, 0).getDate()
        next = toDateKey(new Date(nextYear, base.getMonth(), Math.min(base.getDate(), maxDay)))
      }
    }

    if (!next) return undefined
    if (end && next > end) return undefined
    if (!skips.has(next)) return next
    cursor = next
  }
  return undefined
}

export interface ExpandedCalendarEvent extends CalendarEvent {
  /** Synthetic key distinguishing recurring instances from the source event ID. */
  instanceKey: string
  isRecurringInstance: boolean
}

/** Expands one-off and recurring calendar events (daily/weekly/monthly/yearly) inside a month. */
export function expandEventsForMonth(
  events: CalendarEvent[],
  year: number,
  monthIndex: number,
): ExpandedCalendarEvent[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const monthStartKey = toDateKey(new Date(year, monthIndex, 1))
  const monthEndKey = toDateKey(new Date(year, monthIndex, daysInMonth))
  const out: ExpandedCalendarEvent[] = []

  for (const ev of events) {
    const rule = ev.recurrence ?? 'none'
    const skips = new Set(ev.skipDates ?? [])
    const end = ev.recurrenceEnd

    if (rule === 'none') {
      if (ev.date >= monthStartKey && ev.date <= monthEndKey && !skips.has(ev.date)) {
        out.push({ ...ev, instanceKey: ev.id, isRecurringInstance: false })
      }
      continue
    }

    const origin = parseIsoDateSafe(ev.date)
    if (!origin) continue
    if (end && end < monthStartKey) continue

    const maybePush = (dKey: string) => {
      if (end && dKey > end) return
      if (skips.has(dKey)) return
      out.push({
        ...ev,
        date: dKey,
        instanceKey: `${ev.id}@${dKey}`,
        isRecurringInstance: dKey !== ev.date,
      })
    }

    if (rule === 'yearly') {
      if (year >= origin.getFullYear() && origin.getMonth() === monthIndex) {
        const day = Math.min(origin.getDate(), daysInMonth)
        maybePush(toDateKey(new Date(year, monthIndex, day)))
      }
      continue
    }

    if (rule === 'monthly') {
      const originYm = origin.getFullYear() * 12 + origin.getMonth()
      const viewYm = year * 12 + monthIndex
      if (viewYm >= originYm) {
        const day = Math.min(origin.getDate(), daysInMonth)
        maybePush(toDateKey(new Date(year, monthIndex, day)))
      }
      continue
    }

    const step = rule === 'daily' ? 1 : 7
    const startMs = parseIsoDateSafe(monthStartKey)!.getTime()
    const originMs = origin.getTime()
    const msPerDay = 86_400_000
    let cursorDay = 1
    if (originMs > startMs) {
      cursorDay = Math.round((originMs - startMs) / msPerDay) + 1
    } else if (rule === 'weekly') {
      const diffDays = Math.round((startMs - originMs) / msPerDay)
      const rem = diffDays % step
      cursorDay = rem === 0 ? 1 : step - rem + 1
    }

    for (let d = cursorDay; d <= daysInMonth; d += step) {
      maybePush(toDateKey(new Date(year, monthIndex, d)))
    }
  }

  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''))
}

/** Estimates days of supply remaining for a medicine or supplement. */
export function getRefillEtaDays(stockCount?: number, dosePerDay?: number): number | null {
  if (typeof stockCount !== 'number' || stockCount < 0) return null
  const rate = typeof dosePerDay === 'number' && dosePerDay > 0 ? dosePerDay : 1
  return Math.floor(stockCount / rate)
}

/** Counts low-stock or out-of-stock medicine/supplement items across the shelf. */
export function getRefillAlerts(
  products: {
    id: string
    name: string
    category: string
    stockCount?: number
    refillThreshold?: number
    dosePerDay?: number
  }[],
) {
  return products
    .filter(
      (p) =>
        (p.category === 'Medicine' || p.category === 'Supplement') &&
        typeof p.stockCount === 'number' &&
        p.stockCount <= (p.refillThreshold ?? 5),
    )
    .map((p) => ({
      id: p.id,
      name: p.name,
      stockCount: p.stockCount!,
      etaDays: getRefillEtaDays(p.stockCount, p.dosePerDay),
      outOfStock: p.stockCount! <= 0,
    }))
}
