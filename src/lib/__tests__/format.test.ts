import { describe, expect, it } from 'vitest'
import {
  addDaysToDateKey,
  formatFullDate,
  formatHeroDate,
  formatIndianNumber,
  formatINR,
  formatMonthYear,
  formatOrdinalDay,
  formatShortDate,
  formatTime12h,
  formatYearMonthKey,
  getMondayWeekdayIndex,
  getWeekRange,
} from '@/lib/format'

describe('Indian locale & INR formatters', () => {
  it('formats INR with Indian lakh/crore grouping', () => {
    expect(formatINR(500)).toBe('₹500')
    expect(formatINR(50000)).toBe('₹50,000')
    expect(formatINR(150000)).toBe('₹1,50,000')
    expect(formatINR(12500000)).toBe('₹1,25,00,000')
    expect(formatINR(1250.5)).toBe('₹1,250.50')
    expect(formatINR(0)).toBe('₹0')
  })

  it('formats Indian numbers without currency symbol', () => {
    expect(formatIndianNumber(150000)).toBe('1,50,000')
  })

  it('formats dates in DD/MM/YYYY and en-IN editorial styles without UTC shift', () => {
    const sample = new Date(2026, 11, 21) // 21 Dec 2026 (Monday)
    expect(formatFullDate('2026-12-21')).toBe('21/12/2026')
    expect(formatFullDate(sample)).toBe('21/12/2026')
    expect(formatShortDate('2026-12-21')).toContain('21')
    expect(formatShortDate('2026-12-21')).toContain('Dec')
    expect(formatShortDate(sample)).toContain('21')
    expect(formatMonthYear(sample)).toBe('December 2026')
    expect(formatYearMonthKey(sample)).toBe('2026-12')
    expect(formatHeroDate(sample)).toContain('21')
    expect(formatHeroDate(sample)).toContain('December')
  })

  it('computes Monday-first week ranges, date shifts, ordinals, and 12h times', () => {
    // 2026-12-22 is a Tuesday -> index 1
    expect(getMondayWeekdayIndex(new Date(2026, 11, 22))).toBe(1)
    expect(getMondayWeekdayIndex(new Date(2026, 11, 27))).toBe(6) // Sunday
    const week = getWeekRange('2026-12-22')
    expect(week.startKey).toBe('2026-12-21')
    expect(week.endKey).toBe('2026-12-27')
    expect(week.days).toHaveLength(7)

    expect(addDaysToDateKey('2026-12-31', 1)).toBe('2027-01-01')
    expect(formatTime12h('06:00')).toBe('6:00 am')
    expect(formatTime12h('12:30')).toBe('12:30 pm')
    expect(formatTime12h('17:20')).toBe('5:20 pm')
    expect(formatTime12h('00:05')).toBe('12:05 am')

    expect(formatOrdinalDay(1)).toBe('1st')
    expect(formatOrdinalDay(2)).toBe('2nd')
    expect(formatOrdinalDay(3)).toBe('3rd')
    expect(formatOrdinalDay(11)).toBe('11th')
    expect(formatOrdinalDay(22)).toBe('22nd')
  })

  it('handles invalid inputs safely', () => {
    expect(formatINR(Number.NaN)).toBe('₹0')
    expect(formatFullDate('not-a-date')).toBe('')
    expect(formatShortDate('not-a-date')).toBe('')
  })
})
