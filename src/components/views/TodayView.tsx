import gsap from 'gsap'
import {
  Calendar,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { CairnIllustration } from '@/components/illustrations/CairnIllustration'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { ProgressRing } from '@/components/ui/progress-ring'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { prefersReducedMotion } from '@/lib/motion'
import {
  addDaysToDateKey,
  formatFullDate,
  formatShortDate,
  formatTime12h,
  formatWeekdayName,
  getWeekRange,
  parseIsoDateSafe,
} from '@/lib/format'
import { calculateDayPillars, getLocalDateKey, type PillarStatus } from '@/lib/gamification'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { EnergyLevel, MoodOption, RouteId } from '@/types'

const MOOD_OPTIONS: { id: MoodOption; label: string }[] = [
  { id: 'rough', label: 'Heavy' },
  { id: 'low', label: 'Low' },
  { id: 'okay', label: 'Okay' },
  { id: 'good', label: 'Good' },
  { id: 'great', label: 'Bright' },
]

const ENERGY_LEVELS: EnergyLevel[] = [1, 2, 3, 4, 5]

const SHORT_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

interface TodayViewProps {
  onNavigate: (route: RouteId) => void
}

export function TodayView({ onNavigate }: TodayViewProps) {
  const { state, actions, meta } = useSanctuary()
  const [todayKey] = useState(() => getLocalDateKey())
  const [selectedDate, setSelectedDate] = useState(todayKey)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const heroCardRef = useRef<HTMLDivElement | null>(null)
  const cairnParallaxRef = useRef<HTMLDivElement | null>(null)
  const percentRef = useRef<HTMLParagraphElement | null>(null)
  const prevPercentRef = useRef(0)
  useRouteMotion(rootRef)

  // Inline modal states
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [schTime, setSchTime] = useState('09:00')
  const [schTitle, setSchTitle] = useState('')
  const [schSubtitle, setSchSubtitle] = useState('')

  const [trackerOpen, setTrackerOpen] = useState(false)
  const [trkLabel, setTrkLabel] = useState('')
  const [trkNote, setTrkNote] = useState('')

  const [reminderOpen, setReminderOpen] = useState(false)
  const [remTitle, setRemTitle] = useState('')
  const [remDue, setRemDue] = useState('')

  const [habitOpen, setHabitOpen] = useState(false)
  const [habLabel, setHabLabel] = useState('')

  const [editingFocus, setEditingFocus] = useState(false)
  const [focusDraft, setFocusDraft] = useState('')
  const [reflectionDraft, setReflectionDraft] = useState('')
  const [highlightedPillar, setHighlightedPillar] = useState<PillarStatus['id'] | null>(null)

  const week = getWeekRange(selectedDate)
  const daySummary = calculateDayPillars(state, selectedDate)
  const dayName = formatWeekdayName(selectedDate)
  const isToday = selectedDate === todayKey

  const daySchedule = state.scheduleItems
    .filter((item) => item.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time))

  const waterCount = state.hydrationHistory[selectedDate] ?? (isToday ? state.hydration : 0)
  const activeMood =
    state.moodHistory.find((m) => m.date === selectedDate)?.mood ??
    (isToday ? state.mood : undefined)
  const activeEnergy = state.energyHistory.find((e) => e.date === selectedDate)?.value ?? null

  const morningDone = state.skinHair.morningSteps.filter((s) =>
    s.completedDates.includes(selectedDate),
  ).length
  const nightDone = state.skinHair.nightSteps.filter((s) =>
    s.completedDates.includes(selectedDate),
  ).length
  const morningTotal = state.skinHair.morningSteps.length
  const nightTotal = state.skinHair.nightSteps.length

  const upcomingEvents = state.calendarEvents
    .filter((ev) => ev.date >= todayKey)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''))
    .slice(0, 3)

  const sortedReminders = [...state.reminders].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1
    return (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999')
  })

  const focusText =
    state.dayFocus[selectedDate] ?? (isToday ? state.settings.dailyIntention : '')
  const headline = state.settings.name.trim()
    ? `${meta.timeContext.greeting}, ${state.settings.name.trim()}`
    : meta.timeContext.greeting

  // Scoped Cairn hero stone drop-in settle (never touches size="sm" sidebar/mobile logo)
  useLayoutEffect(() => {
    const hero = heroCardRef.current
    if (!hero || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      const stones = hero.querySelectorAll<SVGGElement>('[data-cairn="hero"] [data-cairn-stone]')
      if (stones.length > 0) {
        gsap.fromTo(
          stones,
          { scale: 0.92, y: -8, transformOrigin: 'center center' },
          {
            scale: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.08,
            ease: 'back.out(1.25)',
            clearProps: 'transform',
          },
        )
      }
      const cairnSvg = hero.querySelector<SVGSVGElement>('[data-cairn="hero"]')
      if (cairnSvg) {
        gsap.to(cairnSvg, {
          y: -6,
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })
      }
    }, hero)
    return () => ctx.revert()
  }, [])

  // Desktop-only subtle pointer parallax on wrapper div (keeps inner SVG float tween conflict-free)
  useEffect(() => {
    const hero = heroCardRef.current
    const wrap = cairnParallaxRef.current
    if (!hero || !wrap || prefersReducedMotion()) return
    const finePointer =
      typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches
    if (!finePointer) return

    const xTo = gsap.quickTo(wrap, 'x', { duration: 0.6, ease: 'power2.out' })
    const yTo = gsap.quickTo(wrap, 'y', { duration: 0.6, ease: 'power2.out' })
    let rect = hero.getBoundingClientRect()
    let rafId = 0
    let lastX = 0
    let lastY = 0

    const onEnter = () => {
      rect = hero.getBoundingClientRect()
    }
    const onMove = (e: PointerEvent) => {
      lastX = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5
      lastY = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5
      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          xTo(lastX * 12)
          yTo(lastY * 10)
          rafId = 0
        })
      }
    }
    const onLeave = () => {
      xTo(0)
      yTo(0)
    }
    hero.addEventListener('pointerenter', onEnter)
    hero.addEventListener('pointermove', onMove)
    hero.addEventListener('pointerleave', onLeave)
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      hero.removeEventListener('pointerenter', onEnter)
      hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  // Smooth hero completion % count-up tween (updates ref inside onUpdate so rapid clicks never jump back)
  useEffect(() => {
    const el = percentRef.current
    if (!el) return
    const target = daySummary.percent
    if (prefersReducedMotion()) {
      el.textContent = `${target}%`
      prevPercentRef.current = target
      return
    }
    const counter = { val: prevPercentRef.current }
    const tween = gsap.to(counter, {
      val: target,
      duration: 0.55,
      ease: 'power2.out',
      onUpdate: () => {
        prevPercentRef.current = counter.val
        el.textContent = `${Math.round(counter.val)}%`
      },
      onComplete: () => {
        prevPercentRef.current = target
      },
    })
    return () => {
      tween.kill()
    }
  }, [daySummary.percent])

  function handleAddSchedule(e: FormEvent) {
    e.preventDefault()
    if (!schTitle.trim()) return
    actions.addScheduleItem({
      date: selectedDate,
      time: schTime,
      title: schTitle,
      subtitle: schSubtitle,
    })
    setSchTitle('')
    setSchSubtitle('')
    setScheduleOpen(false)
  }

  function handleAddTracker(e: FormEvent) {
    e.preventDefault()
    if (!trkLabel.trim()) return
    actions.addTracker({ label: trkLabel, note: trkNote })
    setTrkLabel('')
    setTrkNote('')
    setTrackerOpen(false)
  }

  function handleAddReminder(e: FormEvent) {
    e.preventDefault()
    if (!remTitle.trim()) return
    actions.addReminder({ title: remTitle, dueDate: remDue || undefined })
    setRemTitle('')
    setRemDue('')
    setReminderOpen(false)
  }

  function handleAddHabit(e: FormEvent) {
    e.preventDefault()
    if (!habLabel.trim()) return
    actions.addHabit({ label: habLabel, icon: 'sun', category: 'Growth' })
    setHabLabel('')
    setHabitOpen(false)
  }

  function handleSaveFocus(e: FormEvent) {
    e.preventDefault()
    actions.setDayFocus(selectedDate, focusDraft)
    setEditingFocus(false)
  }

  return (
    <div ref={rootRef} className="space-y-4 sm:space-y-5">
      {/* Hero Card with Frosted Stacked Stones Cairn & Live % */}
      <div ref={heroCardRef} data-motion="reveal">
        <Card className="p-6 sm:p-8 lg:px-10 lg:py-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <p className="mb-1.5 flex items-center gap-2 text-xs font-medium text-[var(--ink-muted)]">
              <span>{dayName}, {formatFullDate(selectedDate)}</span>
              {isToday ? (
                <span className="status-accent rounded-full px-2 py-0.5 text-[10.5px] font-medium">
                  Today
                </span>
              ) : null}
            </p>
            <h1 className="font-serif text-3xl font-medium tracking-tight text-brown-700 sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              {headline}
            </h1>

            {editingFocus ? (
              <form onSubmit={handleSaveFocus} className="mt-3 flex max-w-md items-center gap-2">
                <input
                  autoFocus
                  value={focusDraft}
                  onChange={(e) => setFocusDraft(e.target.value)}
                  placeholder="Today's gentle focus..."
                  maxLength={140}
                  className="flex-1 rounded-xl border border-cream-300 bg-cream-50/80 px-3 py-1.5 text-sm text-brown-700"
                />
                <Button type="submit" size="sm">
                  Save
                </Button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFocusDraft(state.dayFocus[selectedDate] ?? '')
                  setEditingFocus(true)
                }}
                aria-label="Edit focus note"
                className="font-journal group mt-2.5 inline-flex max-w-md items-center gap-1.5 text-left text-[15px] text-[var(--ink-muted)] transition-colors hover:text-brown-700 cursor-pointer"
              >
                <span className={focusText ? 'italic' : ''}>
                  {focusText || 'Tap to set today’s gentle focus'}
                </span>
                <Pencil
                  size={12}
                  className="shrink-0 opacity-50 transition-opacity group-hover:opacity-100"
                />
              </button>
            )}
          </div>

          {/* Center Cairn Illustration (parallax wrapper separate from float SVG) */}
          <div ref={cairnParallaxRef} className="mx-auto md:mx-0">
            <CairnIllustration
              pillars={daySummary.pillars}
              highlightedPillar={highlightedPillar}
            />
          </div>

          {/* Right Completion % & 4-pillar interactive dot legend */}
          <div className="flex w-full items-center justify-between gap-6 md:w-auto md:flex-col md:items-start md:gap-2.5">
            <div aria-live="polite">
              <p
                ref={percentRef}
                className="font-metric text-4xl font-semibold leading-none text-brown-700 sm:text-5xl"
              >
                {daySummary.percent}%
              </p>
              <p className="mt-1.5 text-xs font-medium text-[var(--ink-muted)]">
                {daySummary.done} of {daySummary.total} done
              </p>
            </div>
            <ul className="w-full min-w-[152px] space-y-0.5 text-xs text-brown-600 md:w-auto">
              {daySummary.pillars.map((pillar) => {
                const isActive = highlightedPillar === pillar.id
                return (
                  <li key={pillar.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setHighlightedPillar(pillar.id)}
                      onMouseLeave={() => setHighlightedPillar(null)}
                      onFocus={() => setHighlightedPillar(pillar.id)}
                      onBlur={() => setHighlightedPillar(null)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-1.5 py-0.5 -mx-1.5 text-left transition-colors cursor-default',
                        isActive ? 'bg-cream-200/70 text-brown-700' : 'hover:text-brown-700',
                      )}
                    >
                      <span
                        className={cn(
                          'h-2 w-2 shrink-0 rounded-full transition-transform',
                          isActive && 'scale-125',
                        )}
                        style={{ backgroundColor: pillar.color }}
                      />
                      <span className="whitespace-nowrap">{pillar.label}</span>
                      <span className="font-metric ml-auto pl-3 text-[11px] text-[var(--ink-muted)] whitespace-nowrap">
                        {pillar.done}/{pillar.total}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </Card>
      </div>

      {/* Week Range Header & Monday-First 7-Day Selector Strip */}
      <div className="space-y-2.5" data-motion="reveal">
        <div className="flex items-center gap-2 px-1">
          <button
            type="button"
            aria-label="Previous week"
            onClick={() => setSelectedDate((d) => addDaysToDateKey(d, -7))}
            className="glass-chrome flex h-7 w-7 items-center justify-center rounded-full text-brown-600 hover:text-brown-700 cursor-pointer"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="font-metric text-xs font-semibold text-brown-700">
            {formatShortDate(week.startKey)} – {formatShortDate(week.endKey)}
          </span>
          <button
            type="button"
            aria-label="Next week"
            onClick={() => setSelectedDate((d) => addDaysToDateKey(d, 7))}
            className="glass-chrome flex h-7 w-7 items-center justify-center rounded-full text-brown-600 hover:text-brown-700 cursor-pointer"
          >
            <ChevronRight size={14} />
          </button>
          {!isToday ? (
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              aria-label="Jump to today"
              title="Jump to today"
              className="glass-chrome ml-1 flex h-7 w-7 items-center justify-center rounded-full text-brown-700 hover:bg-cream-50 cursor-pointer"
            >
              <CalendarCheck size={14} />
            </button>
          ) : null}
        </div>

        <div
          role="radiogroup"
          aria-label="Choose day of week"
          className="grid grid-cols-7 gap-2"
        >
          {week.days.map((dateKey, idx) => {
            const selected = dateKey === selectedDate
            const summary = calculateDayPillars(state, dateKey)
            const dayNum = parseIsoDateSafe(dateKey)?.getDate() ?? ''
            const hasSchedule = state.scheduleItems.some((s) => s.date === dateKey)
            const hasEvent = state.calendarEvents.some((ev) => ev.date === dateKey)
            return (
              <button
                key={dateKey}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${formatWeekdayName(dateKey)}, ${formatShortDate(dateKey)}, ${summary.done} of ${summary.total} done`}
                onClick={() => setSelectedDate(dateKey)}
                className={cn(
                  'flex flex-col items-center gap-1.5 rounded-2xl px-1.5 py-2.5 transition-all cursor-pointer sm:rounded-3xl sm:py-3',
                  selected
                    ? 'pill-active shadow-soft-lg'
                    : 'glass-card hover:-translate-y-0.5 text-brown-700',
                )}
              >
                <span
                  className={cn(
                    'text-[11px] font-medium',
                    selected ? 'opacity-90' : 'text-[var(--ink-muted)]',
                  )}
                >
                  {SHORT_WEEKDAYS[idx]}
                </span>
                <div className="relative flex h-8 w-8 items-center justify-center sm:h-9 sm:w-9">
                  <ProgressRing
                    value={summary.ratio}
                    size={34}
                    strokeWidth={2.5}
                    trackColor={
                      selected
                        ? 'color-mix(in srgb, var(--pill-active-fg) 26%, transparent)'
                        : 'color-mix(in srgb, var(--color-brown-400) 20%, transparent)'
                    }
                    strokeColor={selected ? 'currentColor' : 'var(--accent-main)'}
                    label={`${summary.percent}% complete`}
                  />
                  <span className="font-metric absolute text-xs font-semibold">{dayNum}</span>
                </div>
                <span className="flex h-1.5 items-center gap-1" aria-hidden="true">
                  {hasSchedule ? (
                    <span
                      className={cn(
                        'h-1 w-1 rounded-full',
                        selected ? 'bg-current opacity-85' : 'bg-[var(--accent-main)]',
                      )}
                    />
                  ) : null}
                  {hasEvent ? (
                    <span
                      className={cn(
                        'h-1 w-1 rounded-full',
                        selected ? 'bg-current opacity-85' : 'bg-amber-500',
                      )}
                    />
                  ) : null}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Main 3-Column Bento Grid matching reference screenshots */}
      <div data-motion="stagger" className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        {/* Column 1: Schedule timeline */}
        <Card className="lg:col-span-5 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-medium text-brown-700">
              {dayName} schedule
            </h2>
            <div className="flex items-center gap-2">
              <span className="font-metric text-xs font-medium text-[var(--ink-muted)]">
                {daySchedule.filter((s) => s.completed).length}/{daySchedule.length}
              </span>
              <button
                type="button"
                aria-label="Add scheduled item"
                onClick={() => setScheduleOpen(true)}
                className="pill-active flex h-7 w-7 items-center justify-center rounded-full shadow-soft cursor-pointer"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <div className="mt-4 flex-1 divide-y divide-cream-300/60">
            {daySchedule.length === 0 ? (
              <p className="py-10 text-center text-sm text-[var(--ink-muted)]">
                Nothing scheduled for {formatShortDate(selectedDate)} yet. Tap <span className="font-semibold">+</span> to plan your flow.
              </p>
            ) : (
              daySchedule.map((item) => (
                <div key={item.id} className="group flex items-start gap-3 py-3">
                  <button
                    type="button"
                    aria-pressed={item.completed}
                    aria-label={`Mark ${item.title} ${item.completed ? 'incomplete' : 'complete'}`}
                    onClick={() => actions.toggleScheduleItem(item.id)}
                    className={cn(
                      'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer',
                      item.completed
                        ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-fg)]'
                        : 'border-cream-300 bg-cream-50/70 hover:border-[var(--accent-main)]',
                    )}
                  >
                    {item.completed ? <Check size={12} strokeWidth={3} /> : null}
                  </button>
                  <span className="font-metric w-16 shrink-0 pt-0.5 text-xs font-medium text-[var(--ink-muted)]">
                    {formatTime12h(item.time)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-sm font-medium',
                        item.completed ? 'line-through text-[var(--ink-muted)]' : 'text-brown-700',
                      )}
                    >
                      {item.title}
                    </p>
                    {item.subtitle ? (
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{item.subtitle}</p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => actions.removeScheduleItem(item.id)}
                    className="rounded-lg p-1 text-[var(--ink-muted)] opacity-70 transition-opacity hover:bg-pink-100 hover:text-brown-700 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Column 2: Trackers, Water, Mood, Energy, Skin & Hair mini */}
        <Card className="lg:col-span-4 space-y-5">
          {/* Trackers */}
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-brown-700">Trackers</h2>
              <div className="flex items-center gap-2">
                <span className="font-metric text-xs font-medium text-[var(--ink-muted)]">
                  {state.trackers.filter((t) => t.completedDates.includes(selectedDate)).length}/
                  {state.trackers.length}
                </span>
                <button
                  type="button"
                  aria-label="Add tracker"
                  onClick={() => setTrackerOpen(true)}
                  className="pill-active flex h-6 w-6 items-center justify-center rounded-full shadow-soft cursor-pointer"
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>

            <div className="mt-2.5 divide-y divide-cream-300/60">
              {state.trackers.length === 0 ? (
                <p className="py-3 text-xs text-[var(--ink-muted)]">
                  Add daily check-ins like reading, vitamins, or pranayama.
                </p>
              ) : (
                state.trackers.map((t) => {
                  const done = t.completedDates.includes(selectedDate)
                  return (
                    <div key={t.id} className="group flex items-center gap-2.5 py-2">
                      <button
                        type="button"
                        aria-pressed={done}
                        aria-label={`Mark ${t.label} ${done ? 'incomplete' : 'complete'}`}
                        onClick={() => actions.toggleTrackerForDate(t.id, selectedDate)}
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer',
                          done
                            ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-fg)]'
                            : 'border-cream-300 bg-cream-50/70',
                        )}
                      >
                        {done ? <Check size={11} strokeWidth={3} /> : null}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className={cn('text-sm font-medium', done ? 'line-through text-[var(--ink-muted)]' : 'text-brown-700')}>
                          {t.label}
                        </p>
                        {t.note ? <p className="text-[11px] text-[var(--ink-muted)]">{t.note}</p> : null}
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove tracker ${t.label}`}
                        onClick={() => actions.removeTracker(t.id)}
                        className="rounded-lg p-1 text-[var(--ink-muted)] opacity-70 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Water droplets */}
          <div className="border-t border-cream-300/60 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-brown-700">Water</span>
              <span className="font-metric text-xs text-[var(--ink-muted)]" aria-live="polite">
                {waterCount} of {state.hydrationTarget} glasses
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Water glasses">
              {Array.from({ length: state.hydrationTarget }, (_, idx) => {
                const filled = idx < waterCount
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-pressed={filled}
                    aria-label={`Glass ${idx + 1} of ${state.hydrationTarget}`}
                    onClick={() =>
                      actions.setHydration(idx + 1 === waterCount ? idx : idx + 1, selectedDate)
                    }
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer',
                      filled
                        ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                        : 'bg-cream-200/70 text-[var(--ink-muted)] hover:bg-cream-200',
                    )}
                  >
                    <Droplet size={15} fill={filled ? 'currentColor' : 'none'} />
                  </button>
                )
              })}
            </div>
          </div>

          {/* Mood 5-pill selector */}
          <div className="border-t border-cream-300/60 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-brown-700">Mood</span>
              <span className="text-xs text-[var(--ink-muted)]">
                {MOOD_OPTIONS.find((m) => m.id === activeMood)?.label ?? 'Unset'}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Daily mood"
              className="mt-2.5 grid grid-cols-5 gap-1"
            >
              {MOOD_OPTIONS.map((m) => {
                const active = activeMood === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => actions.setMood(m.id, selectedDate)}
                    className={cn(
                      'rounded-full py-1.5 text-[11px] font-medium transition-colors cursor-pointer',
                      active
                        ? 'pill-active shadow-soft'
                        : 'bg-cream-200/70 text-brown-600 hover:bg-cream-200',
                    )}
                  >
                    {m.label}
                  </button>
                )
              })}
            </div>
            <input
              type="text"
              value={state.settings.moodNote}
              onChange={(e) => actions.updateSettings({ moodNote: e.target.value })}
              placeholder="One line on what shaped today..."
              maxLength={180}
              aria-label="Mood micro-reflection"
              className="font-journal italic mt-2.5 w-full rounded-xl border border-cream-300/80 bg-cream-50/60 px-3 py-1.5 text-xs text-brown-700 placeholder:text-[var(--ink-muted)]"
            />
          </div>

          {/* Energy 1-5 pill selector */}
          <div className="border-t border-cream-300/60 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-brown-700">Energy</span>
              <span className="font-metric text-xs text-[var(--ink-muted)]">
                {activeEnergy ? `${activeEnergy} of 5` : 'Unset'}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Daily energy level"
              className="mt-2.5 grid grid-cols-5 gap-1.5"
            >
              {ENERGY_LEVELS.map((lvl) => {
                const active = activeEnergy === lvl
                return (
                  <button
                    key={lvl}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={`Energy level ${lvl} of 5`}
                    onClick={() => actions.setEnergy(lvl, selectedDate)}
                    className={cn(
                      'font-metric rounded-full py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      active
                        ? 'pill-active shadow-soft'
                        : 'bg-cream-200/70 text-brown-600 hover:bg-cream-200',
                    )}
                  >
                    {lvl}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Skin & hair preview */}
          <div className="border-t border-cream-300/60 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-serif text-base font-medium text-brown-700">Skin &amp; hair</p>
                <p className="font-metric text-xs text-[var(--ink-muted)]">
                  AM {morningDone}/{morningTotal} · PM {nightDone}/{nightTotal}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('skin-hair')}
                aria-label="Edit skin and hair routine"
                title="Edit routine"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-200/70 text-brown-700 transition-colors hover:bg-cream-200 cursor-pointer"
              >
                <Pencil size={14} />
              </button>
            </div>
          </div>
        </Card>

        {/* Column 3: Coming up, Reminders, Habits */}
        <div className="flex flex-col gap-4 lg:col-span-3 lg:gap-5">
          {/* Coming up */}
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-brown-700">Coming up</h2>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                aria-label="Open calendar"
                title="Open calendar"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-cream-200/70 hover:text-brown-700 cursor-pointer"
              >
                <Calendar size={14} />
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">No upcoming events yet.</p>
              ) : (
                upcomingEvents.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-sage-400" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-brown-700">{ev.title}</p>
                      <p className="font-metric text-[11px] text-[var(--ink-muted)]">
                        {formatShortDate(ev.date)}
                        {ev.time ? ` · ${formatTime12h(ev.time)}` : ''}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Reminders */}
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-brown-700">Reminders</h2>
              <button
                type="button"
                aria-label="Add reminder"
                onClick={() => setReminderOpen(true)}
                className="pill-active flex h-6 w-6 items-center justify-center rounded-full shadow-soft cursor-pointer"
              >
                <Plus size={13} />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {sortedReminders.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">Clear mind — no reminders yet.</p>
              ) : (
                sortedReminders.map((rem) => (
                  <div key={rem.id} className="group flex items-start gap-2">
                    <button
                      type="button"
                      aria-pressed={rem.completed}
                      aria-label={`Mark ${rem.title} ${rem.completed ? 'active' : 'done'}`}
                      onClick={() => actions.toggleReminder(rem.id)}
                      className={cn(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer',
                        rem.completed
                          ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-fg)]'
                          : 'border-cream-300 bg-cream-50/70',
                      )}
                    >
                      {rem.completed ? <Check size={10} strokeWidth={3} /> : null}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-xs font-medium', rem.completed ? 'line-through text-[var(--ink-muted)]' : 'text-brown-700')}>
                        {rem.title}
                      </p>
                      {rem.dueDate ? (
                        <p className="font-metric text-[10px] text-[var(--ink-muted)]">
                          Due {formatFullDate(rem.dueDate)}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${rem.title}`}
                      onClick={() => actions.removeReminder(rem.id)}
                      className="rounded p-0.5 text-[var(--ink-muted)] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Habits */}
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-brown-700">Habits</h2>
              <button
                type="button"
                aria-label="Add habit"
                onClick={() => setHabitOpen(true)}
                className="pill-active flex h-6 w-6 items-center justify-center rounded-full shadow-soft cursor-pointer"
              >
                <Plus size={13} />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {state.habits.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">Tap + to add a daily habit.</p>
              ) : (
                state.habits.map((h) => {
                  const done = h.completedDates.includes(selectedDate)
                  return (
                    <div key={h.id} className="group flex items-center gap-2.5">
                      <button
                        type="button"
                        aria-pressed={done}
                        aria-label={`Mark ${h.label} ${done ? 'incomplete' : 'complete'}`}
                        onClick={() => actions.toggleHabit(h.id, selectedDate)}
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer',
                          done
                            ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-fg)]'
                            : 'border-cream-300 bg-cream-50/70',
                        )}
                      >
                        {done ? <Check size={11} strokeWidth={3} /> : null}
                      </button>
                      <span
                        className={cn(
                          'min-w-0 flex-1 truncate text-sm',
                          done ? 'line-through text-[var(--ink-muted)]' : 'font-medium text-brown-700',
                        )}
                      >
                        {h.label}
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete habit ${h.label}`}
                        onClick={() => actions.removeHabit(h.id)}
                        className="rounded p-0.5 text-[var(--ink-muted)] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Calm Evening Wind-Down / Reflection Bridge to Journal */}
      <Card className="p-5 sm:px-7 sm:py-6" data-motion="reveal">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!reflectionDraft.trim()) return
            actions.addJournalEntry({
              title: `Evening check-in · ${formatShortDate(selectedDate)}`,
              content: reflectionDraft.trim(),
              mood: activeMood ?? 'okay',
              gratitude: [],
            })
            setReflectionDraft('')
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4"
        >
          <div className="min-w-0 sm:w-56 sm:shrink-0">
            <h2 className="font-serif text-lg font-medium text-brown-700">Evening wind-down</h2>
            <p className="font-journal italic text-xs text-[var(--ink-muted)]">
              One quiet line worth keeping.
            </p>
          </div>
          <input
            type="text"
            value={reflectionDraft}
            onChange={(e) => setReflectionDraft(e.target.value)}
            placeholder="What felt steady or grateful today?"
            aria-label="Evening reflection"
            maxLength={320}
            className="font-journal min-w-0 flex-1 rounded-2xl border border-cream-300/80 bg-cream-50/70 px-4 py-2.5 text-sm text-brown-700 placeholder:text-[var(--ink-muted)]"
          />
          <div className="flex shrink-0 items-center gap-2">
            <Button type="submit" size="sm" disabled={!reflectionDraft.trim()}>
              Save to Journal
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onNavigate('notebook')}
            >
              Open Notebook
            </Button>
          </div>
        </form>
      </Card>

      {/* Inline Add Modals */}
      <Modal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title={`Add to ${dayName} schedule`}
        subtitle={formatFullDate(selectedDate)}
      >
        <form onSubmit={handleAddSchedule} className="space-y-3">
          <input
            type="time"
            required
            value={schTime}
            onChange={(e) => setSchTime(e.target.value)}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <input
            required
            value={schTitle}
            onChange={(e) => setSchTitle(e.target.value)}
            placeholder="e.g. Morning walk & sunlight"
            maxLength={120}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <input
            value={schSubtitle}
            onChange={(e) => setSchSubtitle(e.target.value)}
            placeholder="Optional short note"
            maxLength={200}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => setScheduleOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add item</Button>
          </div>
        </form>
      </Modal>

      <Modal open={trackerOpen} onClose={() => setTrackerOpen(false)} title="New daily tracker">
        <form onSubmit={handleAddTracker} className="space-y-3">
          <input
            required
            value={trkLabel}
            onChange={(e) => setTrkLabel(e.target.value)}
            placeholder="e.g. Vitamin D, Pranayama, Read 20 pages"
            maxLength={80}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <input
            value={trkNote}
            onChange={(e) => setTrkNote(e.target.value)}
            placeholder="Optional note"
            maxLength={140}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => setTrackerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save tracker</Button>
          </div>
        </form>
      </Modal>

      <Modal open={reminderOpen} onClose={() => setReminderOpen(false)} title="New reminder">
        <form onSubmit={handleAddReminder} className="space-y-3">
          <input
            required
            value={remTitle}
            onChange={(e) => setRemTitle(e.target.value)}
            placeholder="e.g. Call dentist to reschedule"
            maxLength={120}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <input
            type="date"
            value={remDue}
            onChange={(e) => setRemDue(e.target.value)}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => setReminderOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save reminder</Button>
          </div>
        </form>
      </Modal>

      <Modal open={habitOpen} onClose={() => setHabitOpen(false)} title="New habit">
        <form onSubmit={handleAddHabit} className="space-y-3">
          <input
            required
            value={habLabel}
            onChange={(e) => setHabLabel(e.target.value)}
            placeholder="e.g. Phone away by 10 pm"
            maxLength={60}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => setHabitOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add habit</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
