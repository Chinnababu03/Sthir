import { describe, expect, it } from 'vitest'
import { createEmptyState } from '@/data/sampleData'
import { validateSanctuaryState } from '@/lib/validation'

describe('focusHistory, restDays, templates & weeklyPriorities validation', () => {
  it('validates and clamps focusHistory entries inside SanctuaryState backups', () => {
    const empty = createEmptyState()
    const parsed = validateSanctuaryState(
      {
        ...empty,
        focusHistory: {
          '2026-12-24': { sessions: 3, minutes: 75 },
          'bad-date': { sessions: 2, minutes: 50 },
          '2026-12-25': { sessions: 999, minutes: 9999 },
          '2026-12-26': { sessions: 0, minutes: 0 },
          __proto__: { sessions: 1, minutes: 25 },
        },
        restDays: ['2026-12-24', 'bad', '2026-12-24'],
        weeklyPriorities: {
          '2026-12-21': ['Ship sync fix', 'Walk 10k', 'Sleep 8h', 'Ignored 4th'],
          bad: ['nope'],
        },
      },
      empty,
    )

    expect(parsed?.focusHistory).toEqual({
      '2026-12-24': { sessions: 3, minutes: 75 },
      '2026-12-25': { sessions: 200, minutes: 1440 },
    })
    expect(parsed?.restDays).toEqual(['2026-12-24'])
    expect(parsed?.weeklyPriorities).toEqual({
      '2026-12-21': ['Ship sync fix', 'Walk 10k', 'Sleep 8h'],
    })
  })
})
