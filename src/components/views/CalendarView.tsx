import { CalendarCheck, ChevronLeft, ChevronRight, Download, Plus, Repeat, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { useToday } from '@/hooks/useToday'
import { exportEventsToIcs, parseIcsEvents } from '@/lib/ics'
import { expandEventsForMonth } from '@/lib/recurrence'
import {
  formatFullDate,
  formatMonthYear,
  formatShortDate,
  formatTime12h,
  formatWeekdayDate,
  getMondayWeekdayIndex,
  parseIsoDateSafe,
  toDateKey,
} from '@/lib/format'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { RecurrenceRule } from '@/types'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function CalendarView() {
  const { state, actions } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const todayKey = useToday()
  const [viewYear, setViewYear] = useState(() => Number(todayKey.slice(0, 4)))
  const [viewMonth, setViewMonth] = useState(() => Number(todayKey.slice(5, 7)) - 1)
  const [selectedDate, setSelectedDate] = useState(todayKey)
  const [evTitle, setEvTitle] = useState('')
  const [evTime, setEvTime] = useState('')
  const [evRecurrence, setEvRecurrence] = useState<RecurrenceRule>('none')
  const icsInputRef = useRef<HTMLInputElement | null>(null)

  function handleExportIcs() {
    const ics = exportEventsToIcs(state.calendarEvents)
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sthir-calendar-${monthPrefix}.ics`
    a.click()
    URL.revokeObjectURL(url)
    actions.notify('Calendar exported', 'Import into Apple or Google Calendar anytime.', 'sage')
  }

  async function handleImportIcs(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || file.size > 500_000) return
    const text = await file.text()
    const events = parseIcsEvents(text)
    for (const ev of events) {
      actions.addCalendarEvent(ev)
    }
    actions.notify(
      events.length > 0 ? 'Calendar imported' : 'No events found',
      events.length > 0 ? `Added ${events.length} events from .ics file.` : 'File had no readable VEVENT rows.',
      events.length > 0 ? 'sage' : 'neutral',
    )
  }

  const monthDate = new Date(viewYear, viewMonth, 1)
  const monthLabel = formatMonthYear(monthDate)
  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`
  const firstDayOffset = getMondayWeekdayIndex(monthDate)
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()

  const cells: (number | null)[] = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  const monthEvents = expandEventsForMonth(state.calendarEvents, viewYear, viewMonth)
  const selectedEvents = monthEvents.filter((ev) => ev.date === selectedDate)

  const selectedMood = state.moodHistory.find((m) => m.date === selectedDate)?.mood
  const selectedJournals = state.journal.filter((j) => j.date === selectedDate)
  const selectedDateObj = parseIsoDateSafe(selectedDate)

  function shiftMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  function jumpToday() {
    setViewYear(Number(todayKey.slice(0, 4)))
    setViewMonth(Number(todayKey.slice(5, 7)) - 1)
    setSelectedDate(todayKey)
  }

  function handleAddEvent(e: FormEvent) {
    e.preventDefault()
    if (!evTitle.trim()) return
    actions.addCalendarEvent({
      date: selectedDate,
      title: evTitle,
      time: evTime || undefined,
      recurrence: evRecurrence,
    })
    setEvTitle('')
    setEvTime('')
    setEvRecurrence('none')
  }

  return (
    <div ref={rootRef} className="space-y-4 sm:space-y-5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => shiftMonth(-1)}
            className="glass-chrome flex h-8 w-8 items-center justify-center rounded-xl text-brown-600 transition-colors hover:text-brown-700 cursor-pointer"
          >
            <ChevronLeft size={15} />
          </button>
          <h1 className="min-w-[175px] text-center font-serif text-2xl font-medium text-brown-700 sm:text-3xl">
            {monthLabel}
          </h1>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => shiftMonth(1)}
            className="glass-chrome flex h-8 w-8 items-center justify-center rounded-xl text-brown-600 transition-colors hover:text-brown-700 cursor-pointer"
          >
            <ChevronRight size={15} />
          </button>
          <button
            type="button"
            onClick={jumpToday}
            aria-label="Jump to today"
            title="Jump to today"
            className="glass-chrome inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-brown-700 transition-colors hover:bg-cream-50 cursor-pointer"
          >
            <CalendarCheck size={14} />
            <span>Today</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={icsInputRef}
            type="file"
            accept=".ics,text/calendar"
            onChange={(e) => void handleImportIcs(e)}
            className="sr-only"
            aria-label="Import ICS calendar file"
          />
          <button
            type="button"
            onClick={() => icsInputRef.current?.click()}
            className="glass-chrome inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-brown-700 hover:bg-cream-50 cursor-pointer"
          >
            <Upload size={13} /> Import .ics
          </button>
          <button
            type="button"
            disabled={state.calendarEvents.length === 0}
            onClick={handleExportIcs}
            className="glass-chrome inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-brown-700 hover:bg-cream-50 disabled:opacity-45 cursor-pointer"
          >
            <Download size={13} /> Export .ics
          </button>
          <span className="font-metric rounded-full bg-cream-200/75 px-3 py-1 text-xs font-medium text-[var(--ink-muted)]">
            {monthEvents.length} {monthEvents.length === 1 ? 'event' : 'events'} in {monthLabel.split(' ')[0]}
          </span>
        </div>
      </div>

      {/* Airy Split Layout: Month Grid (8 cols) + Selected Day Panel (4 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        <Card className="rounded-2xl p-4 sm:p-5 lg:col-span-8">
          <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {weekdays.map((d, idx) => (
              <div key={d} className={cn('py-1', idx >= 5 && 'opacity-70')}>
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {cells.map((day, idx) => {
              const isWeekend = idx % 7 >= 5
              if (!day) {
                return <div key={`empty-${idx}`} className="aspect-square min-h-[54px] sm:aspect-auto sm:min-h-[78px]" />
              }
              const dateKey = toDateKey(new Date(viewYear, viewMonth, day))
              const isToday = dateKey === todayKey
              const isSelected = dateKey === selectedDate
              const dayEvents = monthEvents.filter((ev) => ev.date === dateKey)
              const hasJournal = state.journal.some((j) => j.date === dateKey)
              const hasMood = state.moodHistory.some((m) => m.date === dateKey)

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDate(dateKey)}
                  aria-pressed={isSelected}
                  aria-label={`${formatFullDate(dateKey)}, ${dayEvents.length} events`}
                  className={cn(
                    'group flex aspect-square min-h-[54px] flex-col items-start justify-between rounded-xl border p-1.5 text-left transition-all duration-150 cursor-pointer sm:aspect-auto sm:min-h-[78px] sm:p-2',
                    isSelected
                      ? 'border-[var(--accent-main)] bg-[var(--accent-soft)]/55 shadow-soft ring-1 ring-[var(--accent-main)]/35'
                      : isToday
                        ? 'border-[var(--accent-main)]/45 bg-cream-50/75 hover:bg-[var(--accent-soft)]/30'
                        : isWeekend
                          ? 'border-cream-300/35 bg-cream-200/30 hover:border-cream-300/80 hover:bg-cream-50/60'
                          : 'border-cream-300/45 bg-cream-50/40 hover:border-cream-300/90 hover:bg-cream-50/75',
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className={cn(
                        'font-metric inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                        isToday
                          ? 'bg-[var(--accent-main)] text-[var(--accent-fg)]'
                          : isSelected
                            ? 'text-[var(--accent-deep)]'
                            : isWeekend
                              ? 'text-[var(--ink-muted)]'
                              : 'text-brown-700',
                      )}
                    >
                      {day}
                    </span>
                    <div className="flex items-center gap-1">
                      {hasMood ? <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="Mood logged" /> : null}
                      {hasJournal ? <span className="h-1.5 w-1.5 rounded-full bg-sky-500" title="Journal entry" /> : null}
                    </div>
                  </div>

                  <div className="w-full space-y-0.5">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <span
                        key={ev.instanceKey}
                        className="hidden items-center gap-1 truncate rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-deep)] sm:flex"
                      >
                        {ev.recurrence && ev.recurrence !== 'none' ? (
                          <Repeat size={9} className="shrink-0 opacity-80" />
                        ) : null}
                        <span className="truncate">{ev.title}</span>
                      </span>
                    ))}
                    {dayEvents.length > 0 ? (
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent-main)] sm:hidden" />
                    ) : null}
                    {dayEvents.length > 2 ? (
                      <span className="hidden px-1 text-[10px] text-[var(--ink-muted)] sm:block">
                        +{dayEvents.length - 2}
                      </span>
                    ) : null}
                  </div>
                </button>
              )
            })}
          </div>
        </Card>

        {/* Right: Persistent Selected Day Agenda & Quick Add */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Card className="space-y-4 rounded-2xl p-5">
            <div className="border-b border-cream-300/55 pb-3">
              <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                {selectedDate === todayKey ? 'Today' : formatFullDate(selectedDate)}
              </p>
              <h2 className="mt-0.5 font-serif text-xl font-medium text-brown-700">
                {selectedDateObj ? formatWeekdayDate(selectedDateObj) : formatFullDate(selectedDate)}
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedMood ? (
                  <span className="status-accent rounded-full px-2.5 py-0.5 text-[10.5px] font-medium capitalize">
                    Mood: {selectedMood}
                  </span>
                ) : null}
                {selectedJournals.length > 0 ? (
                  <span className="rounded-full bg-cream-200/80 px-2.5 py-0.5 text-[10.5px] font-medium text-brown-600">
                    {selectedJournals.length} journal {selectedJournals.length === 1 ? 'note' : 'notes'}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              {selectedEvents.length === 0 ? (
                <p className="py-3 text-xs text-[var(--ink-muted)]">
                  Nothing planned on this day yet.
                </p>
              ) : (
                selectedEvents.map((ev) => (
                  <div
                    key={ev.instanceKey}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-cream-300/55 bg-cream-50/55 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-brown-700">{ev.title}</p>
                      <p className="font-metric text-[11px] text-[var(--ink-muted)]">
                        {ev.time ? formatTime12h(ev.time) : 'All day'}
                        {ev.recurrence && ev.recurrence !== 'none'
                          ? ` · Repeats ${ev.recurrence}`
                          : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${ev.title}`}
                      onClick={() => actions.removeCalendarEvent(ev.id)}
                      className="rounded-lg p-1 text-[var(--ink-muted)] opacity-70 hover:bg-pink-100 hover:text-brown-700 lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddEvent} className="space-y-2.5 border-t border-cream-300/55 pt-3.5">
              <input
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Add an event for this day…"
                maxLength={120}
                className="h-10 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="time"
                  value={evTime}
                  onChange={(e) => setEvTime(e.target.value)}
                  aria-label="Event time"
                  className="h-10 rounded-xl border border-cream-300/80 bg-cream-50/75 px-3 text-xs text-brown-700"
                />
                <select
                  value={evRecurrence}
                  onChange={(e) => setEvRecurrence(e.target.value as RecurrenceRule)}
                  aria-label="Event repeat"
                  className="h-10 rounded-xl border border-cream-300/80 bg-cream-50/75 px-2.5 text-xs text-brown-700"
                >
                  <option value="none">One-time</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly (bills)</option>
                  <option value="yearly">Yearly (birthday)</option>
                </select>
              </div>
              <Button type="submit" size="sm" className="h-10 w-full rounded-xl px-4">
                <Plus size={14} /> Add event
              </Button>
            </form>
          </Card>

          <Card className="space-y-3 rounded-2xl p-5">
            <h2 className="font-serif text-base font-medium text-brown-700">Month highlights</h2>
            {monthEvents.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">
                Events you add for {monthLabel} appear here.
              </p>
            ) : (
              <div className="space-y-2">
                {monthEvents.slice(0, 6).map((ev) => (
                  <button
                    key={ev.instanceKey}
                    type="button"
                    onClick={() => setSelectedDate(ev.date)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-cream-300/50 bg-cream-50/45 px-3 py-2 text-left transition-colors hover:bg-cream-50/80 cursor-pointer"
                  >
                    <span className="truncate text-xs font-medium text-brown-700">{ev.title}</span>
                    <span className="font-metric shrink-0 text-[10.5px] text-[var(--ink-muted)]">
                      {formatShortDate(ev.date)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
