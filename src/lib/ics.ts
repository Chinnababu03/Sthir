import type { CalendarEvent } from '@/types'

function escapeIcsText(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replaceAll('\r', '')
    .replaceAll('\n', '\\n')
}

function unescapeIcsText(value: string): string {
  return value
    .replaceAll('\\n', ' ')
    .replaceAll('\\,', ',')
    .replaceAll('\\;', ';')
    .replaceAll('\\\\', '\\')
    .trim()
}

/** Exports Sthir calendar events into a standard RFC 5545 `.ics` file for Apple/Google Calendar. */
export function exportEventsToIcs(events: CalendarEvent[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sthir//Calm Life Planner//EN',
    'CALSCALE:GREGORIAN',
  ]

  for (const ev of events) {
    const compactDate = ev.date.replaceAll('-', '')
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${escapeIcsText(ev.id)}@sthir.app`)
    if (ev.time && /^\d{2}:\d{2}$/.test(ev.time)) {
      const hhmm = ev.time.replace(':', '')
      lines.push(`DTSTART:${compactDate}T${hhmm}00`)
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compactDate}`)
    }
    lines.push(`SUMMARY:${escapeIcsText(ev.title)}`)
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export interface ImportedIcsEvent {
  date: string
  title: string
  time?: string
}

/** Safely parses VEVENT blocks from an untrusted `.ics` file into validated event inputs. */
export function parseIcsEvents(content: string): ImportedIcsEvent[] {
  const safe = content.slice(0, 500_000).replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '')
  const blocks = safe.split('BEGIN:VEVENT').slice(1, 201)
  const results: ImportedIcsEvent[] = []

  for (const block of blocks) {
    const endIdx = block.indexOf('END:VEVENT')
    const body = endIdx >= 0 ? block.slice(0, endIdx) : block
    const lines = body.split(/\r?\n/)

    let title = ''
    let date = ''
    let time: string | undefined

    for (const line of lines) {
      if (line.startsWith('SUMMARY:') || line.startsWith('SUMMARY;')) {
        const colon = line.indexOf(':')
        if (colon >= 0) title = unescapeIcsText(line.slice(colon + 1)).slice(0, 120)
      } else if (line.startsWith('DTSTART')) {
        const colon = line.indexOf(':')
        if (colon < 0) continue
        const rawVal = line.slice(colon + 1).trim()
        const dateMatch = rawVal.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/)
        if (dateMatch) {
          const y = dateMatch[1]
          const m = dateMatch[2]
          const d = dateMatch[3]
          const mNum = Number(m)
          const dNum = Number(d)
          if (mNum >= 1 && mNum <= 12 && dNum >= 1 && dNum <= 31) {
            date = `${y}-${m}-${d}`
            if (dateMatch[4] && dateMatch[5]) {
              const hr = Number(dateMatch[4])
              const mn = Number(dateMatch[5])
              if (hr <= 23 && mn <= 59) {
                time = `${dateMatch[4]}:${dateMatch[5]}`
              }
            }
          }
        }
      }
    }

    if (title && date) {
      results.push({ title, date, time })
    }
  }

  return results
}
