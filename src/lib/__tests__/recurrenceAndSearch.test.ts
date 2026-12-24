import { describe, expect, it } from 'vitest'
import { createEmptyState } from '@/data/sampleData'
import { msUntilNextMidnight } from '@/hooks/useToday'
import { searchSavedRecords } from '@/lib/globalSearch'
import {
  expandEventsForMonth,
  getRefillAlerts,
  getRefillEtaDays,
  nextOccurrenceDate,
} from '@/lib/recurrence'

describe('recurrence & refill ETA', () => {
  it('advances dates with month-end clamping, skipDates, and recurrenceEnd', () => {
    expect(nextOccurrenceDate('2026-12-24', 'daily')).toBe('2026-12-25')
    expect(nextOccurrenceDate('2026-12-24', 'weekly')).toBe('2026-12-31')
    expect(nextOccurrenceDate('2026-01-31', 'monthly')).toBe('2026-02-28')
    expect(nextOccurrenceDate('2026-12-15', 'monthly')).toBe('2027-01-15')
    expect(nextOccurrenceDate('2024-02-29', 'yearly')).toBe('2025-02-28')
    expect(nextOccurrenceDate('2026-12-24', 'none')).toBeUndefined()

    expect(
      nextOccurrenceDate('2026-12-24', 'daily', { skipDates: ['2026-12-25'] }),
    ).toBe('2026-12-26')
    expect(
      nextOccurrenceDate('2026-12-24', 'weekly', { recurrenceEnd: '2026-12-28' }),
    ).toBeUndefined()
  })

  it('expands monthly, yearly, and weekly events inside a month while honoring skipDates & recurrenceEnd', () => {
    const events = [
      { id: 'bill', date: '2026-10-05', title: 'Wi-Fi bill', recurrence: 'monthly' as const },
      { id: 'bday', date: '2000-12-10', title: 'Birthday', recurrence: 'yearly' as const },
      { id: 'once', date: '2026-12-02', title: 'Dentist' },
      {
        id: 'yoga',
        date: '2026-12-01',
        title: 'Yoga',
        recurrence: 'weekly' as const,
        recurrenceEnd: '2026-12-22',
        skipDates: ['2026-12-08'],
      },
    ]
    const out = expandEventsForMonth(events, 2026, 11)
    expect(out.filter((e) => e.id === 'bill').map((e) => e.date)).toEqual(['2026-12-05'])
    expect(out.filter((e) => e.id === 'bday').map((e) => e.date)).toEqual(['2026-12-10'])
    expect(out.filter((e) => e.id === 'once')).toHaveLength(1)
    expect(out.filter((e) => e.id === 'yoga').map((e) => e.date)).toEqual([
      '2026-12-01',
      '2026-12-15',
      '2026-12-22',
    ])
    expect(expandEventsForMonth(events, 2026, 8).some((e) => e.id === 'bill')).toBe(false)
  })

  it('computes refill alerts and ETA days for medicines/supplements', () => {
    expect(getRefillEtaDays(10, 2)).toBe(5)
    expect(getRefillEtaDays(0, 1)).toBe(0)
    expect(getRefillEtaDays(undefined, 2)).toBeNull()

    const alerts = getRefillAlerts([
      { id: 'a', name: 'Vit D', category: 'Supplement', stockCount: 4, refillThreshold: 5, dosePerDay: 2 },
      { id: 'b', name: 'Cleanser', category: 'Skincare', stockCount: 0 },
      { id: 'c', name: 'Metformin', category: 'Medicine', stockCount: 0, dosePerDay: 1 },
      { id: 'd', name: 'Omega', category: 'Supplement', stockCount: 40, refillThreshold: 5 },
    ])
    expect(alerts.map((a) => a.id)).toEqual(['a', 'c'])
    expect(alerts[0]?.etaDays).toBe(2)
    expect(alerts[1]?.outOfStock).toBe(true)
  })

  it('computes positive milliseconds until local midnight', () => {
    const ms = msUntilNextMidnight(new Date(2026, 11, 24, 23, 59, 0))
    expect(ms).toBeGreaterThanOrEqual(59_000)
    expect(ms).toBeLessThanOrEqual(62_000)
  })
})

describe('ranked global search', () => {
  it('ranks exact title matches above body matches', () => {
    const state = createEmptyState()
    state.journal = [
      {
        id: 'j1',
        date: '2026-12-24',
        title: 'Dinner notes',
        content: 'Had fresh paneer curry tonight.',
        mood: 'good',
        gratitude: [],
        createdAt: '2026-12-24T12:00:00Z',
      },
    ]
    state.groceries = [
      { id: 'g1', label: 'Paneer', category: 'Dairy & Fresh', checked: false },
    ]
    state.calendarEvents = [{ id: 'e1', date: '2026-12-25', title: 'Paneer party' }]
    state.skinHair.products = [{ id: 'p1', name: 'Sunscreen', category: 'Sunscreen' }]

    const hits = searchSavedRecords(state, 'paneer')
    expect(hits.map((h) => h.label)).toEqual(['Paneer', 'Paneer party', 'Dinner notes'])
    expect(searchSavedRecords(state, 'p')).toEqual([])
    expect(searchSavedRecords(state, 'sun')[0]?.route).toBe('skin-hair')
  })
})
