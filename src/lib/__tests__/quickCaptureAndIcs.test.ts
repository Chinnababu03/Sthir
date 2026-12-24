import { describe, expect, it } from 'vitest'
import { exportEventsToIcs, parseIcsEvents } from '@/lib/ics'
import { parseQuickCapture } from '@/lib/quickCapture'

describe('quick capture parser', () => {
  const today = '2026-12-24' // Thursday

  it('parses Indian rupee expenses with smart category hints', () => {
    expect(parseQuickCapture('₹180 coffee', today)).toEqual({
      kind: 'expense',
      amount: 180,
      label: 'coffee',
      category: 'Fun & Eating Out',
      date: today,
    })
    expect(parseQuickCapture('rs 450 petrol', today)).toEqual({
      kind: 'expense',
      amount: 450,
      label: 'petrol',
      category: 'Petrol & Travel',
      date: today,
    })
  })

  it('parses groceries with expiration dates', () => {
    expect(parseQuickCapture('Paneer exp 29/12', today)).toEqual({
      kind: 'grocery',
      label: 'Paneer',
      expiryDate: '2026-12-29',
      category: 'Staples & Pulses',
    })
  })

  it('parses events and reminders', () => {
    expect(parseQuickCapture('Dentist Fri 10am', today)).toEqual({
      kind: 'event',
      title: 'Dentist',
      date: '2026-12-25',
      time: '10:00',
    })
    expect(parseQuickCapture('rem Pay wifi bill tomorrow', today)).toEqual({
      kind: 'reminder',
      title: 'Pay wifi bill',
      dueDate: '2026-12-25',
    })
    expect(parseQuickCapture('hi', today)).toBeNull()
  })
})

describe('ICS calendar export & import', () => {
  it('round-trips calendar events cleanly and ignores malformed blocks', () => {
    const ics = exportEventsToIcs([
      { id: 'ev-1', date: '2026-12-25', title: 'Dinner, with family', time: '20:30' },
      { id: 'ev-2', date: '2026-12-28', title: 'Rest day' },
    ])
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('DTSTART:20261225T203000')
    expect(ics).toContain('DTSTART;VALUE=DATE:20261228')

    const parsed = parseIcsEvents(`${ics}\r\nBEGIN:VEVENT\r\nSUMMARY:Broken\r\nEND:VEVENT`)
    expect(parsed).toEqual([
      { title: 'Dinner, with family', date: '2026-12-25', time: '20:30' },
      { title: 'Rest day', date: '2026-12-28', time: undefined },
    ])
  })
})
