import { describe, expect, it } from 'vitest'
import { createEmptyState } from '@/data/sampleData'
import {
  addMonthsToDateKey,
  getExpiryStatus,
  getExpiringAlerts,
  GROCERY_EXPIRY_WARN_DAYS,
  PRODUCT_EXPIRY_WARN_DAYS,
  resolveProductExpiry,
} from '@/lib/expiry'

describe('expiry status, PAO & alerts', () => {
  it('classifies expired, expiring-soon, and safe dates accurately', () => {
    expect(getExpiryStatus(undefined, '2026-12-24', GROCERY_EXPIRY_WARN_DAYS)).toBeNull()

    expect(getExpiryStatus('2026-12-20', '2026-12-24', GROCERY_EXPIRY_WARN_DAYS)).toMatchObject({
      daysLeft: -4,
      tone: 'expired',
      label: 'Expired 4d ago',
    })

    expect(getExpiryStatus('2026-12-23', '2026-12-24', GROCERY_EXPIRY_WARN_DAYS)?.label).toBe(
      'Expired yesterday',
    )

    expect(getExpiryStatus('2026-12-24', '2026-12-24', GROCERY_EXPIRY_WARN_DAYS)).toMatchObject({
      daysLeft: 0,
      tone: 'soon',
      label: 'Expires today',
    })

    expect(getExpiryStatus('2026-12-29', '2026-12-24', GROCERY_EXPIRY_WARN_DAYS)).toMatchObject({
      daysLeft: 5,
      tone: 'soon',
      label: '5d left',
    })

    expect(getExpiryStatus('2027-01-10', '2026-12-24', GROCERY_EXPIRY_WARN_DAYS)?.tone).toBe('safe')
    expect(getExpiryStatus('2027-01-10', '2026-12-24', PRODUCT_EXPIRY_WARN_DAYS)?.tone).toBe('soon')
  })

  it('picks the earliest date between printed expiry and PAO after opening', () => {
    expect(addMonthsToDateKey('2026-07-01', 6)).toBe('2027-01-01')
    expect(
      resolveProductExpiry({
        expiryDate: '2028-05-01',
        openedDate: '2026-07-01',
        paoMonths: 6,
      }),
    ).toEqual({ date: '2027-01-01', source: 'pao' })

    expect(
      resolveProductExpiry({
        expiryDate: '2026-12-28',
        openedDate: '2026-12-01',
        paoMonths: 12,
      }),
    ).toEqual({ date: '2026-12-28', source: 'printed' })
  })

  it('collects unchecked groceries, pantry items, and PAO products sorted by urgency', () => {
    const state = createEmptyState()
    state.groceries = [
      { id: '1', label: 'Paneer', category: 'Dairy & Fresh', checked: false, expiryDate: '2026-12-26' },
      { id: '2', label: 'Milk', category: 'Dairy & Fresh', checked: true, expiryDate: '2026-12-20' },
      { id: '3', label: 'Curd', category: 'Dairy & Fresh', checked: true, inPantry: true, expiryDate: '2026-12-25' },
      { id: '4', label: 'Rice', category: 'Staples & Pulses', checked: false, expiryDate: '2027-06-01' },
    ]
    state.skinHair.products = [
      { id: 'p1', name: 'Vitamin C Serum', category: 'Skincare', openedDate: '2026-06-20', paoMonths: 6 },
      { id: 'p2', name: 'Sunscreen SPF 50', category: 'Sunscreen', expiryDate: '2027-01-15' },
      { id: 'p3', name: 'Body Lotion', category: 'Body', expiryDate: '2028-01-01' },
    ]

    const alerts = getExpiringAlerts(state, '2026-12-24')
    expect(alerts.map((a) => a.name)).toEqual([
      'Vitamin C Serum',
      'Curd',
      'Paneer',
      'Sunscreen SPF 50',
    ])
    expect(alerts[0]?.source).toBe('pao')
    expect(alerts[1]?.name).toBe('Curd')
  })
})
