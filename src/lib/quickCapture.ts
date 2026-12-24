import { addDaysToDateKey } from '@/lib/format'
import type { GroceryCategory, MoneyCategory } from '@/types'

export type ParsedQuickCapture =
  | {
      kind: 'expense'
      amount: number
      label: string
      category: MoneyCategory
      date: string
    }
  | {
      kind: 'grocery'
      label: string
      expiryDate?: string
      category: GroceryCategory
    }
  | {
      kind: 'event'
      title: string
      date: string
      time?: string
    }
  | {
      kind: 'reminder'
      title: string
      dueDate?: string
    }

const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
}

function resolveDateToken(token: string, todayKey: string): string | undefined {
  const lower = token.toLowerCase()
  if (lower === 'today') return todayKey
  if (lower === 'tomorrow' || lower === 'tmrw') return addDaysToDateKey(todayKey, 1)
  if (/^\d{4}-\d{2}-\d{2}$/.test(token)) return token

  const dmMatch = token.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/)
  if (dmMatch) {
    const day = Number(dmMatch[1])
    const month = Number(dmMatch[2])
    const baseYear = Number(todayKey.slice(0, 4))
    let year = dmMatch[3] ? Number(dmMatch[3]) : baseYear
    if (year < 100) year += 2000
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }

  if (lower in WEEKDAYS) {
    const targetDow = WEEKDAYS[lower]!
    const [y, m, d] = todayKey.split('-').map(Number)
    const todayDate = new Date(y!, (m ?? 1) - 1, d ?? 1)
    let delta = targetDow - todayDate.getDay()
    if (delta <= 0) delta += 7
    return addDaysToDateKey(todayKey, delta)
  }
  return undefined
}

function parseTimeToken(raw: string): string | undefined {
  const m = raw.toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/)
  if (m) {
    let hr = Number(m[1])
    const min = Number(m[2] ?? '0')
    if (hr < 1 || hr > 12 || min < 0 || min > 59) return undefined
    if (m[3] === 'pm' && hr !== 12) hr += 12
    if (m[3] === 'am' && hr === 12) hr = 0
    return `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`
  }
  const h24 = raw.match(/^([01]?\d|2[0-3]):([0-5]\d)$/)
  if (h24) return `${String(Number(h24[1])).padStart(2, '0')}:${h24[2]}`
  return undefined
}

/**
 * Lightweight natural one-line parser for Spotlight (`⌘K`) quick capture.
 * Examples:
 * - "₹180 coffee" / "rs 450 fuel" -> local expense
 * - "Paneer exp 29/12" / "Milk exp 2026-12-28" -> grocery with expiry
 * - "Dentist Fri 10am" / "Call mom tomorrow 6:30pm" -> calendar event
 * - "rem Pay wifi bill tomorrow" -> reminder
 */
export function parseQuickCapture(input: string, todayKey: string): ParsedQuickCapture | null {
  const text = input.trim().slice(0, 140)
  if (text.length < 3) return null

  // 1. Expense: "₹180 coffee" or "rs 450 petrol"
  const expenseMatch = text.match(/^(?:₹|rs\.?\s?|inr\s?)(\d+(?:\.\d{1,2})?)\s+(.+)$/i)
  if (expenseMatch) {
    const amount = Number(expenseMatch[1])
    const label = expenseMatch[2]!.trim().slice(0, 80)
    if (Number.isFinite(amount) && amount > 0 && label) {
      const lower = label.toLowerCase()
      const category: MoneyCategory = /petrol|fuel|uber|auto|metro|cab/.test(lower)
        ? 'Petrol & Travel'
        : /coffee|tea|lunch|dinner|snack|swiggy|zomato|food/.test(lower)
          ? 'Fun & Eating Out'
          : /milk|paneer|veg|fruit|grocery|blinkit|zepto/.test(lower)
            ? 'Groceries'
            : /rent/.test(lower)
              ? 'Rent'
              : /bill|emi|wifi|electric/.test(lower)
                ? 'Bills & EMI'
                : 'Other'
      return { kind: 'expense', amount, label, category, date: todayKey }
    }
  }

  // 2. Grocery with expiry: "Paneer exp 29/12" or "Milk exp 2026-12-28"
  const groceryMatch = text.match(/^(.+?)\s+exp(?:iry|ires)?[:\s]+(\S+)$/i)
  if (groceryMatch) {
    const label = groceryMatch[1]!.trim().slice(0, 80)
    const expiryDate = resolveDateToken(groceryMatch[2]!, todayKey)
    if (label && expiryDate) {
      return { kind: 'grocery', label, expiryDate, category: 'Staples & Pulses' }
    }
  }

  // 3. Explicit reminder: "rem Pay wifi bill"
  const remMatch = text.match(/^(?:rem|remind|todo)[:\s]+(.+)$/i)
  if (remMatch) {
    const rest = remMatch[1]!.trim()
    const tokens = rest.split(/\s+/)
    let dueDate: string | undefined
    if (tokens.length > 1) {
      const maybeDate = resolveDateToken(tokens[tokens.length - 1]!, todayKey)
      if (maybeDate) {
        dueDate = maybeDate
        tokens.pop()
      }
    }
    const title = tokens.join(' ').trim().slice(0, 120)
    if (title) return { kind: 'reminder', title, dueDate }
  }

  // 4. Calendar event with time or weekday/date token: "Dentist Fri 10am"
  const words = text.split(/\s+/)
  let time: string | undefined
  let date: string | undefined
  const kept: string[] = []
  for (const w of words) {
    if (!time) {
      const t = parseTimeToken(w)
      if (t) {
        time = t
        continue
      }
    }
    if (!date) {
      const d = resolveDateToken(w, todayKey)
      if (d) {
        date = d
        continue
      }
    }
    kept.push(w)
  }
  if ((time || date) && kept.length > 0) {
    return {
      kind: 'event',
      title: kept.join(' ').slice(0, 120),
      date: date ?? todayKey,
      time,
    }
  }

  return null
}
