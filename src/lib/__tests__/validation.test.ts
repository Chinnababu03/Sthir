import { describe, expect, it } from 'vitest'
import { createEmptyState } from '@/data/sampleData'
import {
  getUtf8ByteLength,
  isLikelySanctuaryBackup,
  isNewerSchemaVersion,
  MAX_IMPORT_BYTES,
  sanitizeImageUrl,
  SCHEMA_VERSION,
  validateSanctuaryState,
} from '@/lib/validation'

describe('validation & security guards', () => {
  it('allows only https image URLs without credentials and rejects dangerous schemes', () => {
    expect(sanitizeImageUrl('https://example.com/photo.jpg')).toBe('https://example.com/photo.jpg')
    expect(sanitizeImageUrl('http://example.com/photo.png')).toBeUndefined()
    expect(sanitizeImageUrl('https://user:pass@example.com/photo.png')).toBeUndefined()

    expect(sanitizeImageUrl('javascript:alert(1)')).toBeUndefined()
    expect(sanitizeImageUrl('JAVASCRIPT:alert(1)')).toBeUndefined()
    expect(sanitizeImageUrl('data:text/html,<script>alert(1)</script>')).toBeUndefined()
    expect(sanitizeImageUrl('vbscript:msgbox(1)')).toBeUndefined()
    expect(sanitizeImageUrl('file:///etc/passwd')).toBeUndefined()
    expect(sanitizeImageUrl('not a url')).toBeUndefined()
    expect(sanitizeImageUrl('https://example.com/' + 'a'.repeat(1200))).toBeUndefined()
  })

  it('rejects non-object payloads cleanly', () => {
    const empty = createEmptyState()
    expect(validateSanctuaryState(null, empty)).toBeNull()
    expect(validateSanctuaryState('string', empty)).toBeNull()
    expect(validateSanctuaryState([], empty)).toBeNull()
    expect(validateSanctuaryState(42, empty)).toBeNull()
  })

  it('defends against prototype pollution and invalid fields across v3 maps', () => {
    const empty = createEmptyState()
    const malicious = JSON.parse(
      '{"__proto__":{"polluted":true},"xp":-999,"hydration":999,"mood":"hacked","dayFocus":{"__proto__":"bad","2026-12-22":"Focus"},"hydrationHistory":{"constructor":99,"2026-12-22":5},"skinHair":{"dayLabels":{"prototype":"x","0":"Exfoliate"}},"money":{"bills":[{"id":"b1","label":"Rent","amount":15000,"category":"Rent","dueDay":5,"paidMonths":["2026-12","not-a-month"]}]},"visionItems":[{"id":"v","label":"XSS","imageUrl":"javascript:alert(1)","colorFrom":"red","colorTo":"#000000"}]}',
    ) as unknown

    const validated = validateSanctuaryState(malicious, empty)
    expect(validated).not.toBeNull()
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined()
    expect(validated!.xp).toBe(0)
    expect(validated!.hydration).toBe(40)
    expect(validated!.mood).toBe(empty.mood)
    expect(Object.prototype.hasOwnProperty.call(validated!.dayFocus, '__proto__')).toBe(false)
    expect(validated!.dayFocus['2026-12-22']).toBe('Focus')
    expect(validated!.hydrationHistory['2026-12-22']).toBe(5)
    expect(validated!.skinHair.dayLabels[0]).toBe('Exfoliate')
    expect(validated!.money.bills[0]?.paidMonths).toEqual(['2026-12'])
    expect(validated!.visionItems[0]?.imageUrl).toBeUndefined()
    expect(validated!.visionItems[0]?.colorFrom).toBe('#d3e0c4')
    expect(validated!.visionItems[0]?.colorTo).toBe('#000000')
  })

  it('migrates v2 completed habits to v3 completedDates', () => {
    const empty = createEmptyState()
    const legacyV2 = {
      ...empty,
      schemaVersion: 2,
      lastActiveDate: '2026-12-22',
      habits: [
        { id: 'h1', label: 'Meditate', icon: 'flower-2', category: 'Mind', completed: true, streak: 4, xpReward: 20 },
      ],
    }
    const migrated = validateSanctuaryState(legacyV2, empty)
    expect(migrated?.schemaVersion).toBe(SCHEMA_VERSION)
    expect(migrated?.habits[0]?.completedDates).toEqual(['2026-12-22'])
  })

  it('detects newer schema versions and measures multi-byte UTF-8 payloads', () => {
    expect(isNewerSchemaVersion({ schemaVersion: SCHEMA_VERSION + 1 })).toBe(true)
    expect(isNewerSchemaVersion({ schemaVersion: SCHEMA_VERSION })).toBe(false)
    expect(isNewerSchemaVersion(null)).toBe(false)
    // ₹ is 3 bytes in UTF-8
    expect(getUtf8ByteLength('₹')).toBe(3)
    expect(getUtf8ByteLength('abc')).toBe(3)
  })

  it('rejects unrelated JSON objects as backup imports', () => {
    expect(isLikelySanctuaryBackup({})).toBe(false)
    expect(isLikelySanctuaryBackup({ name: 'package.json', version: '1.0.0' })).toBe(false)
    expect(isLikelySanctuaryBackup(createEmptyState())).toBe(true)
  })

  it('round-trips a clean empty state intact including INR savings target', () => {
    const empty = createEmptyState()
    const parsed = JSON.parse(JSON.stringify(empty)) as unknown
    const result = validateSanctuaryState(parsed, empty)
    expect(result).not.toBeNull()
    expect(result!.habits).toEqual([])
    expect(result!.bookshelf).toEqual([])
    expect(result!.savingsTarget).toBe(50000)
    expect(result!.settings.name).toBe('')
    expect(MAX_IMPORT_BYTES).toBe(1_000_000)
  })
})
