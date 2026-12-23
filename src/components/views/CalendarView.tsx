import { CalendarCheck, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import {
  formatFullDate,
  formatMonthYear,
  formatTime12h,
  formatWeekdayDate,
  getMondayWeekdayIndex,
  toDateKey,
} from '@/lib/format'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function CalendarView() {
  const { state, actions } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [today] = useState(() => new Date())
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [modalDate, setModalDate] = useState<string | null>(null)
  const [evTitle, setEvTitle] = useState('')
  const [evTime, setEvTime] = useState('')

  const monthDate = new Date(viewYear, viewMonth, 1)
  const monthLabel = formatMonthYear(monthDate)
  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`
  const firstDayOffset = getMondayWeekdayIndex(monthDate)
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const todayKey = toDateKey(today)

  const cells: (number | null)[] = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  const monthEvents = state.calendarEvents
    .filter((ev) => ev.date.startsWith(monthPrefix))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''))

  function shiftMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  function jumpThisMonth() {
    setViewYear(today.getFullYear())
    setViewMonth(today.getMonth())
  }

  function handleAddEvent(e: FormEvent) {
    e.preventDefault()
    if (!modalDate || !evTitle.trim()) return
    actions.addCalendarEvent({
      date: modalDate,
      title: evTitle,
      time: evTime || undefined,
    })
    setEvTitle('')
    setEvTime('')
  }

  const modalEvents = modalDate
    ? state.calendarEvents
        .filter((ev) => ev.date === modalDate)
        .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
    : []

  const modalMood = modalDate
    ? state.moodHistory.find((m) => m.date === modalDate)?.mood
    : undefined

  return (
    <div
      ref={rootRef}
      className="space-y-4 sm:space-y-5"
    >
      {/* Header matching reference Calendar */}
      <div className="flex flex-wrap items-center gap-3 px-1">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => shiftMonth(-1)}
          className="glass-chrome flex h-8 w-8 items-center justify-center rounded-full text-brown-600 hover:text-brown-700 cursor-pointer"
        >
          <ChevronLeft size={15} />
        </button>
        <h1 className="font-serif text-2xl font-medium text-brown-700 sm:text-3xl">
          {monthLabel}
        </h1>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => shiftMonth(1)}
          className="glass-chrome flex h-8 w-8 items-center justify-center rounded-full text-brown-600 hover:text-brown-700 cursor-pointer"
        >
          <ChevronRight size={15} />
        </button>
        <button
          type="button"
          onClick={jumpThisMonth}
          aria-label="Jump to this month"
          title="This month"
          className="glass-chrome flex h-8 w-8 items-center justify-center rounded-full text-brown-700 cursor-pointer hover:bg-cream-50"
        >
          <CalendarCheck size={15} />
        </button>
      </div>

      {/* Full Monthly Grid */}
      <Card className="p-3 sm:p-5">
        <div className="grid grid-cols-7 gap-1.5 pb-2 text-center text-xs font-medium text-[var(--ink-muted)] sm:gap-2">
          {weekdays.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {cells.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} className="min-h-16 sm:min-h-24" />
            const dateKey = toDateKey(new Date(viewYear, viewMonth, day))
            const isToday = dateKey === todayKey
            const dayEvents = state.calendarEvents.filter((ev) => ev.date === dateKey)
            const hasJournal = state.journal.some((j) => j.date === dateKey)
            const hasMood = state.moodHistory.some((m) => m.date === dateKey)

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => setModalDate(dateKey)}
                className={cn(
                  'flex min-h-16 flex-col items-start gap-1 rounded-2xl border p-1.5 text-left transition-all cursor-pointer sm:min-h-24 sm:p-2.5',
                  isToday
                    ? 'border-[var(--accent-mid)] bg-cream-50/85 shadow-soft'
                    : 'border-cream-300/60 bg-cream-50/45 hover:bg-cream-50/80',
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={cn(
                      'font-metric inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                      isToday ? 'pill-active' : 'text-brown-700',
                    )}
                  >
                    {day}
                  </span>
                  <div className="flex gap-1">
                    {hasMood ? <span className="h-1.5 w-1.5 rounded-full bg-sage-400" /> : null}
                    {hasJournal ? <span className="h-1.5 w-1.5 rounded-full bg-lavender-400" /> : null}
                  </div>
                </div>

                <div className="w-full space-y-1">
                  {dayEvents.slice(0, 2).map((ev) => (
                    <span
                      key={ev.id}
                      className="block truncate rounded-lg bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-deep)]"
                    >
                      {ev.title}
                    </span>
                  ))}
                  {dayEvents.length > 2 ? (
                    <span className="block px-1 text-[10px] text-[var(--ink-muted)]">
                      +{dayEvents.length - 2} more
                    </span>
                  ) : null}
                </div>
              </button>
            )
          })}
        </div>
      </Card>

      {/* This month's highlights */}
      <Card>
        <h2 className="font-serif text-lg font-medium text-brown-700">This month&apos;s highlights</h2>
        {monthEvents.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            No events yet in {monthLabel}. Click any day above to add one.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {monthEvents.slice(0, 9).map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-cream-300/60 bg-cream-50/60 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-brown-700">{ev.title}</p>
                  <p className="font-metric text-[11px] text-[var(--ink-muted)]">
                    {formatFullDate(ev.date)}
                    {ev.time ? ` · ${formatTime12h(ev.time)}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${ev.title}`}
                  onClick={() => actions.removeCalendarEvent(ev.id)}
                  className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Day Detail Modal */}
      <Modal
        open={Boolean(modalDate)}
        onClose={() => setModalDate(null)}
        title={
          modalDate
            ? formatWeekdayDate(
                new Date(
                  Number(modalDate.slice(0, 4)),
                  Number(modalDate.slice(5, 7)) - 1,
                  Number(modalDate.slice(8, 10)),
                ),
              )
            : ''
        }
        subtitle={modalDate ? formatFullDate(modalDate) : undefined}
      >
        <div className="space-y-4">
          {modalMood ? (
            <p className="text-xs text-[var(--ink-muted)]">
              Mood check-in: <span className="font-medium capitalize text-brown-700">{modalMood}</span>
            </p>
          ) : null}

          <div className="space-y-2">
            {modalEvents.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">No events scheduled for this day.</p>
            ) : (
              modalEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-cream-300/60 bg-cream-50/70 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-medium text-brown-700">{ev.title}</p>
                    {ev.time ? (
                      <p className="font-metric text-xs text-[var(--ink-muted)]">
                        {formatTime12h(ev.time)}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${ev.title}`}
                    onClick={() => actions.removeCalendarEvent(ev.id)}
                    className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddEvent} className="space-y-2.5 border-t border-cream-300/60 pt-4">
            <input
              required
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              placeholder="Add an event (e.g. Dentist at 10 am)"
              maxLength={120}
              className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="time"
                value={evTime}
                onChange={(e) => setEvTime(e.target.value)}
                aria-label="Event time"
                className="flex-1 rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2 text-sm"
              />
              <Button type="submit" size="sm">
                <Plus size={14} /> Add
              </Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  )
}
