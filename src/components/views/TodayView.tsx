import gsap from 'gsap'
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplet,
  Flame,
  LayoutTemplate,
  Pencil,
  Play,
  Plus,
  Snowflake,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { CairnIllustration } from '@/components/illustrations/CairnIllustration'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { InkCheckbox } from '@/components/ui/ink-checkbox'
import { Modal } from '@/components/ui/modal'
import { ProgressRing } from '@/components/ui/progress-ring'
import { WaterGlass } from '@/components/ui/water-glass'
import { FocusTimerCard } from '@/components/widgets/FocusTimerCard'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { useToday } from '@/hooks/useToday'
import {
  formatGreetingByTone,
  getSeasonalGreeting,
} from '@/lib/delight'
import { getExpiringAlerts } from '@/lib/expiry'
import { getRefillAlerts } from '@/lib/recurrence'

const WeeklyReviewModal = lazy(() =>
  import('@/components/widgets/WeeklyReviewModal').then((m) => ({ default: m.WeeklyReviewModal })),
)
const MonthlyReviewModal = lazy(() =>
  import('@/components/widgets/MonthlyReviewModal').then((m) => ({
    default: m.MonthlyReviewModal,
  })),
)
const OneThingModal = lazy(() =>
  import('@/components/widgets/OneThingModal').then((m) => ({ default: m.OneThingModal })),
)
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
import { calculateDayPillars, type PillarStatus } from '@/lib/gamification'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { EnergyLevel, MoodOption, RecurrenceRule, RouteId } from '@/types'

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
  const todayKey = useToday()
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
  const [remRecurrence, setRemRecurrence] = useState<RecurrenceRule>('none')

  const [habitOpen, setHabitOpen] = useState(false)
  const [oneThingOpen, setOneThingOpen] = useState(false)
  const [moodWash, setMoodWash] = useState<MoodOption | null>(null)
  const moodWashTimerRef = useRef<number | null>(null)

  const triggerMoodWash = (m: MoodOption) => {
    setMoodWash(m)
    if (moodWashTimerRef.current) window.clearTimeout(moodWashTimerRef.current)
    moodWashTimerRef.current = window.setTimeout(() => setMoodWash(null), 3600)
  }

  useEffect(() => {
    return () => {
      if (moodWashTimerRef.current) window.clearTimeout(moodWashTimerRef.current)
    }
  }, [])
  const [habLabel, setHabLabel] = useState('')

  const [editingFocus, setEditingFocus] = useState(false)
  const [focusDraft, setFocusDraft] = useState('')
  const [reflectionDraft, setReflectionDraft] = useState('')
  const [highlightedPillar, setHighlightedPillar] = useState<PillarStatus['id'] | null>(null)
  const [templateOpen, setTemplateOpen] = useState(false)
  const [tplName, setTplName] = useState('')
  const [reviewOpen, setReviewOpen] = useState(false)
  const [monthlyOpen, setMonthlyOpen] = useState(false)
  const [isEvening] = useState(() => {
    const now = new Date()
    return now.getHours() > 19 || (now.getHours() === 19 && now.getMinutes() >= 30)
  })

  const week = useMemo(() => getWeekRange(selectedDate), [selectedDate])
  const daySummary = useMemo(
    () => calculateDayPillars(state, selectedDate),
    [state, selectedDate],
  )
  const expiringAlerts = useMemo(
    () => getExpiringAlerts(state, todayKey),
    [state, todayKey],
  )
  const refillAlerts = useMemo(
    () => getRefillAlerts(state.skinHair.products),
    [state.skinHair.products],
  )
  const weekDaysMeta = useMemo(
    () =>
      week.days.map((dateKey, idx) => ({
        dateKey,
        weekdayLabel: SHORT_WEEKDAYS[idx] ?? '',
        summary: calculateDayPillars(state, dateKey),
        dayNum: parseIsoDateSafe(dateKey)?.getDate() ?? '',
        hasSchedule: state.scheduleItems.some((s) => s.date === dateKey),
        hasEvent: state.calendarEvents.some((ev) => ev.date === dateKey),
      })),
    [state, week.days],
  )
  const dayName = formatWeekdayName(selectedDate)
  const isToday = selectedDate === todayKey
  const isRestDay = state.restDays.includes(selectedDate)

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
  const headline = formatGreetingByTone(
    meta.timeContext.greeting,
    state.settings.name,
    state.settings.greetingTone ?? 'gentle',
  )
  const seasonalBanner = useMemo(() => getSeasonalGreeting(selectedDate), [selectedDate])

  // 7-day rolling average progress (progress that survives a single rough day)
  const sevenDayAvgPct = useMemo(() => {
    const recent = state.consistencyData.slice(-7)
    if (recent.length === 0) return 0
    const avg = recent.reduce((acc, v) => acc + v, 0) / recent.length
    return Math.round(avg * 100)
  }, [state.consistencyData])

  // Rare hidden crown stone unlocked on 7+ day streak or day 7 of month
  const rareStone = useMemo(() => {
    const maxStreak = state.habits.reduce((m, h) => Math.max(m, h.streak), 0)
    if (maxStreak >= 30) return 'moon' as const
    if (maxStreak >= 14) return 'amber' as const
    if (maxStreak >= 7 || selectedDate.endsWith('-07')) return 'jade' as const
    return null
  }, [selectedDate, state.habits])

  // Smart 3 PM gentle water nudge (only if afternoon and <50% water target)
  const [nowHour] = useState(() => new Date().getHours())
  const showWaterNudge =
    isToday && nowHour >= 15 && nowHour < 20 && waterCount < Math.ceil(state.hydrationTarget * 0.5)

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
    actions.addReminder({
      title: remTitle,
      dueDate: remDue || undefined,
      recurrence: remRecurrence,
    })
    setRemTitle('')
    setRemDue('')
    setRemRecurrence('none')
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
            <p className="mb-1.5 flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--ink-muted)]">
              <span>{dayName}, {formatFullDate(selectedDate)}</span>
              {isToday ? (
                <span className="status-accent rounded-full px-2 py-0.5 text-[10.5px] font-medium">
                  Today
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => actions.toggleRestDay(selectedDate)}
                aria-pressed={isRestDay}
                title={isRestDay ? 'Rest day active — streaks protected' : 'Mark as a rest day to freeze streaks'}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer',
                  isRestDay
                    ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
                    : 'bg-cream-200/75 text-[var(--ink-muted)] hover:text-brown-700',
                )}
              >
                <Snowflake size={11} />
                <span>{isRestDay ? 'Rest day' : 'Freeze streaks'}</span>
              </button>
              <button
                type="button"
                onClick={() => setReviewOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-cream-200/75 px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--ink-muted)] transition-colors hover:text-brown-700 cursor-pointer"
              >
                <Sparkles size={11} />
                <span>Weekly</span>
              </button>
              <button
                type="button"
                onClick={() => setMonthlyOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-cream-200/75 px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--ink-muted)] transition-colors hover:text-brown-700 cursor-pointer"
              >
                <Calendar size={11} />
                <span>Monthly</span>
              </button>
              <button
                type="button"
                onClick={() => setOneThingOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--pill-active-bg)] border border-[var(--pill-active-border)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--pill-active-fg)] transition-transform active:scale-95 cursor-pointer"
              >
                <Play size={10} />
                <span>Start my day</span>
              </button>
              {state.settings.weeklyWord ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-cream-200/75 px-2.5 py-0.5 text-[10.5px] font-medium text-brown-700">
                  Theme: {state.settings.weeklyWord}
                </span>
              ) : null}
            </p>
            <h1 className="font-serif text-3xl font-medium tracking-tight text-brown-700 sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              {headline}
            </h1>
            {seasonalBanner ? (
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                <span aria-hidden="true">{seasonalBanner.glyph}</span> {seasonalBanner.label} · {seasonalBanner.line}
              </p>
            ) : null}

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

          {/* Mood colour wash subtle overlay */}
          {moodWash ? (
            <div
              aria-hidden="true"
              className="mood-wash-overlay pointer-events-none absolute inset-0 rounded-[inherit]"
              style={{
                background:
                  moodWash === 'great'
                    ? 'radial-gradient(circle at 25% 30%, rgba(48, 209, 88, 0.2), transparent 65%)'
                    : moodWash === 'good'
                      ? 'radial-gradient(circle at 25% 30%, rgba(10, 132, 255, 0.2), transparent 65%)'
                      : moodWash === 'okay'
                        ? 'radial-gradient(circle at 25% 30%, rgba(90, 200, 250, 0.16), transparent 65%)'
                        : moodWash === 'low'
                          ? 'radial-gradient(circle at 25% 30%, rgba(175, 130, 255, 0.2), transparent 65%)'
                          : 'radial-gradient(circle at 25% 30%, rgba(255, 159, 10, 0.18), transparent 65%)',
              }}
            />
          ) : null}

          {/* Center Cairn Illustration (parallax wrapper separate from float SVG) */}
          <div ref={cairnParallaxRef} className="mx-auto md:mx-0">
            <CairnIllustration
              pillars={daySummary.pillars}
              highlightedPillar={highlightedPillar}
              skin={state.settings.cairnSkin ?? 'classic'}
              rareStone={rareStone}
              onRareTap={() =>
                actions.notify(
                  'Rare stone shimmer',
                  `A ${rareStone} stone rests atop ${state.settings.cairnName || 'your Cairn'} for steady consistency.`,
                  'lavender',
                )
              }
            />
          </div>

          {/* Right Completion % + 7-day average ring & 4-pillar interactive dot legend */}
          <div className="flex w-full items-center justify-between gap-6 md:w-auto md:flex-col md:items-start md:gap-2.5">
            <div className="flex items-center gap-3.5" aria-live="polite">
              <div>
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
              {/* 7-day average ring so one rough day never tanks the picture */}
              <div
                title={`7-day rhythm average: ${sevenDayAvgPct}%`}
                className="relative flex h-12 w-12 shrink-0 items-center justify-center"
              >
                <ProgressRing
                  value={sevenDayAvgPct / 100}
                  size={48}
                  strokeWidth={4}
                  trackColor="color-mix(in srgb, var(--color-brown-400) 18%, transparent)"
                  strokeColor="var(--accent-mid)"
                  label={`7-day average ${sevenDayAvgPct}%`}
                />
                <div className="absolute text-center leading-none">
                  <span className="font-metric block text-[10px] font-semibold text-brown-700">
                    {sevenDayAvgPct}%
                  </span>
                  <span className="text-[8px] text-[var(--ink-muted)]">7d</span>
                </div>
              </div>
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
          {weekDaysMeta.map(({ dateKey, weekdayLabel, summary, dayNum, hasSchedule, hasEvent }) => {
            const selected = dateKey === selectedDate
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
                  {weekdayLabel}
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

      {/* Proactive Expiry & Refill Alert Banner */}
      {expiringAlerts.length > 0 || refillAlerts.length > 0 ? (
        <div
          role="status"
          className="glass-chrome flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3"
        >
          <div className="flex min-w-0 items-center gap-2.5 text-xs text-brown-700">
            <AlertTriangle size={15} className="shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="truncate">
              {expiringAlerts.length > 0 ? (
                <>
                  <strong className="font-semibold">
                    {expiringAlerts.length} {expiringAlerts.length === 1 ? 'item' : 'items'}
                  </strong>{' '}
                  expiring:{' '}
                  {expiringAlerts
                    .slice(0, 2)
                    .map((a) => `${a.name} (${a.label})`)
                    .join(', ')}
                </>
              ) : null}
              {expiringAlerts.length > 0 && refillAlerts.length > 0 ? ' · ' : null}
              {refillAlerts.length > 0 ? (
                <>
                  <strong className="font-semibold">{refillAlerts.length} refill</strong>:{' '}
                  {refillAlerts
                    .slice(0, 2)
                    .map((r) => `${r.name} (${r.stockCount} left)`)
                    .join(', ')}
                </>
              ) : null}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {expiringAlerts.some((a) => a.kind === 'grocery') ? (
              <button
                type="button"
                onClick={() => onNavigate('groceries')}
                className="rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-500/30 dark:text-amber-200 cursor-pointer"
              >
                Groceries
              </button>
            ) : null}
            {expiringAlerts.some((a) => a.kind === 'product') || refillAlerts.length > 0 ? (
              <button
                type="button"
                onClick={() => onNavigate('skin-hair')}
                className="rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-500/30 dark:text-amber-200 cursor-pointer"
              >
                Care &amp; Meds
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Row 1: Balanced 3-Column Bento Grid (Schedule | Check-ins | Focus + Quick Note) */}
      <div data-motion="stagger" className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12 lg:gap-5">
        {/* Column 1: Schedule timeline */}
        <Card className="lg:col-span-5 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-medium text-brown-700">
              {dayName} schedule
            </h2>
            <div className="flex items-center gap-1.5">
              <span className="font-metric text-xs font-medium text-[var(--ink-muted)] mr-1">
                {daySchedule.filter((s) => s.completed).length}/{daySchedule.length}
              </span>
              <button
                type="button"
                aria-label="Schedule templates"
                title="Schedule templates"
                onClick={() => setTemplateOpen(true)}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-cream-300/70 bg-cream-50/60 text-brown-600 hover:text-brown-700 cursor-pointer"
              >
                <LayoutTemplate size={13} />
              </button>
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

          {/* Water glass */}
          <div className="border-t border-cream-300/60 pt-4">
            {/* Animated liquid WaterGlass + 3 PM gentle nudge */}
            <WaterGlass
              glasses={waterCount}
              target={state.hydrationTarget}
              bottleSizeMl={state.settings.bottleSizeMl ?? 250}
              onChange={(next) => actions.setHydration(next, selectedDate)}
            />
            {showWaterNudge ? (
              <p className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-sky-500/10 px-2.5 py-1.5 text-[11px] text-sky-700 dark:text-sky-300">
                <Droplet size={12} className="shrink-0" />
                Mid-afternoon check: a glass of water right now resets focus.
              </p>
            ) : null}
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
                    onClick={() => {
                      actions.setMood(m.id, selectedDate)
                      triggerMoodWash(m.id)
                    }}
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

          {/* Scheduled medicines & supplements quick dose check */}
          {state.skinHair.products.some(
            (p) =>
              (p.category === 'Medicine' || p.category === 'Supplement') &&
              (p.dosePerDay || p.scheduleTime),
          ) ? (
            <div className="border-t border-cream-300/60 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-brown-700">Medicines &amp; doses</span>
                <button
                  type="button"
                  onClick={() => onNavigate('skin-hair')}
                  className="text-[11px] font-medium text-[var(--accent-deep)] hover:underline cursor-pointer"
                >
                  Shelf
                </button>
              </div>
              <div className="mt-2 space-y-1.5">
                {state.skinHair.products
                  .filter(
                    (p) =>
                      (p.category === 'Medicine' || p.category === 'Supplement') &&
                      (p.dosePerDay || p.scheduleTime),
                  )
                  .slice(0, 4)
                  .map((med) => {
                    const taken = med.doseLog?.[selectedDate] ?? 0
                    const goal = med.dosePerDay ?? 1
                    const done = taken >= goal
                    return (
                      <div
                        key={med.id}
                        className="mat-inset flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5"
                      >
                        <div className="min-w-0">
                          <p
                            className={cn(
                              'truncate text-xs font-medium',
                              done ? 'line-through text-[var(--ink-muted)]' : 'text-brown-700',
                            )}
                          >
                            {med.name}
                          </p>
                          {med.scheduleTime ? (
                            <p className="font-metric text-[10px] text-[var(--ink-muted)]">
                              {formatTime12h(med.scheduleTime)}
                            </p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => actions.logProductDose(med.id, selectedDate)}
                          className={cn(
                            'font-metric shrink-0 rounded-lg px-2 py-1 text-[10.5px] font-medium transition-colors cursor-pointer',
                            done
                              ? 'status-accent'
                              : 'bg-cream-200/80 text-brown-700 hover:bg-[var(--accent-soft)]',
                          )}
                        >
                          {taken}/{goal}
                        </button>
                      </div>
                    )
                  })}
              </div>
            </div>
          ) : null}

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

        {/* Column 3: Prominent Focus Timer + Quick Reflection Note */}
        <div className="flex flex-col gap-4 lg:col-span-3 lg:gap-5">
          <FocusTimerCard />

          {/* Moved up Quick Note / automatic Evening wind-down after 19:30 */}
          <Card className={cn('flex-1 p-5', isEvening && isToday && 'ring-1 ring-[var(--accent-main)]/40')}>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!reflectionDraft.trim()) return
                actions.addJournalEntry({
                  title: isEvening && isToday
                    ? `Evening wind-down · ${formatShortDate(selectedDate)}`
                    : `Check-in · ${formatShortDate(selectedDate)}`,
                  content: reflectionDraft.trim(),
                  mood: activeMood ?? 'okay',
                  gratitude: [],
                })
                setReflectionDraft('')
              }}
              className="flex h-full flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-lg font-medium text-brown-700">
                  {isEvening && isToday ? 'Evening wind-down' : 'Quick note'}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('notebook')}
                  className="text-[11px] font-medium text-[var(--accent-deep)] hover:underline cursor-pointer"
                >
                  Notebook
                </button>
              </div>
              {isEvening && isToday ? (
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Today closed at <span className="font-metric font-semibold text-brown-700">{daySummary.percent}%</span>. One calm line before rest.
                </p>
              ) : null}
              <textarea
                rows={3}
                value={reflectionDraft}
                onChange={(e) => setReflectionDraft(e.target.value)}
                placeholder="One quiet line worth keeping today…"
                aria-label="Quick journal reflection"
                maxLength={320}
                className="font-journal flex-1 resize-none rounded-xl border border-cream-300/75 bg-cream-50/65 px-3 py-2 text-xs leading-relaxed text-brown-700 placeholder:text-[var(--ink-muted)]"
              />
              <Button
                type="submit"
                size="sm"
                disabled={!reflectionDraft.trim()}
                className="w-full rounded-xl"
              >
                Save to Journal
              </Button>
            </form>
          </Card>
        </div>
      </div>

      {/* Row 2: Equal 3-column rhythm strip (Coming up | Reminders | Habits) */}
      <div data-motion="stagger" className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-5">
          {/* Coming up */}
          <Card className="p-5">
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
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--accent-main)]" />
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
          <Card className="p-5">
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
                      {rem.dueDate || (rem.recurrence && rem.recurrence !== 'none') ? (
                        <p className="font-metric text-[10px] text-[var(--ink-muted)]">
                          {rem.dueDate ? `Due ${formatFullDate(rem.dueDate)}` : ''}
                          {rem.dueDate && rem.recurrence && rem.recurrence !== 'none' ? ' · ' : ''}
                          {rem.recurrence && rem.recurrence !== 'none'
                            ? `Repeats ${rem.recurrence}`
                            : ''}
                        </p>
                      ) : null}
                    </div>
                    {!rem.completed && (
                      <div className="flex shrink-0 items-center gap-1 opacity-80 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => actions.snoozeReminder(rem.id, '10m')}
                          title="Snooze 10 min"
                          className="rounded-md bg-cream-200/80 px-1.5 py-0.5 text-[10px] font-medium text-brown-600 hover:bg-cream-200 cursor-pointer"
                        >
                          10m
                        </button>
                        <button
                          type="button"
                          onClick={() => actions.snoozeReminder(rem.id, 'tomorrow')}
                          title="Snooze to tomorrow"
                          className="rounded-md bg-cream-200/80 px-1.5 py-0.5 text-[10px] font-medium text-brown-600 hover:bg-cream-200 cursor-pointer"
                        >
                          <Clock size={10} />
                        </button>
                      </div>
                    )}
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
          <Card className="p-5">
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
                      <InkCheckbox
                        checked={done}
                        onChange={() => actions.toggleHabit(h.id, selectedDate)}
                        label={h.emoji ? `${h.emoji} ${h.label}` : h.label}
                        className="min-w-0 flex-1 text-sm font-medium"
                      />
                      {h.streak > 0 ? (
                        <span
                          title={`${h.streak}-day streak`}
                          className="font-metric inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-deep)]"
                        >
                          <Flame size={10} />
                          {h.streak}d
                        </span>
                      ) : null}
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

      {oneThingOpen ? (
        <Suspense fallback={null}>
          <OneThingModal open={oneThingOpen} onClose={() => setOneThingOpen(false)} />
        </Suspense>
      ) : null}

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
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={remDue}
              onChange={(e) => setRemDue(e.target.value)}
              className="w-full rounded-xl border border-cream-300 bg-cream-50/80 px-3 py-2.5 text-sm"
            />
            <select
              value={remRecurrence}
              onChange={(e) => setRemRecurrence(e.target.value as RecurrenceRule)}
              aria-label="Reminder repeat"
              className="w-full rounded-xl border border-cream-300 bg-cream-50/80 px-3 py-2.5 text-sm"
            >
              <option value="none">One-time</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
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

      <Modal
        open={templateOpen}
        onClose={() => setTemplateOpen(false)}
        title="Schedule templates"
        subtitle={`Reuse your favourite day flow on ${dayName}, ${formatShortDate(selectedDate)}.`}
      >
        <div className="space-y-4">
          {state.scheduleTemplates.length === 0 ? (
            <p className="rounded-xl bg-cream-200/50 p-3 text-xs text-[var(--ink-muted)]">
              No saved templates yet. Add a few schedule items for a day, then save it below.
            </p>
          ) : (
            <div className="space-y-2">
              {state.scheduleTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-cream-300/60 bg-cream-50/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-brown-700">{tpl.name}</p>
                    <p className="text-[11px] text-[var(--ink-muted)]">{tpl.items.length} blocks</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="soft"
                      onClick={() => {
                        actions.applyScheduleTemplate(tpl.id, selectedDate)
                        setTemplateOpen(false)
                      }}
                    >
                      Apply
                    </Button>
                    <button
                      type="button"
                      aria-label={`Delete template ${tpl.name}`}
                      onClick={() => actions.removeScheduleTemplate(tpl.id)}
                      className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!tplName.trim() || daySchedule.length === 0) return
              actions.saveScheduleTemplate(tplName, selectedDate)
              setTplName('')
            }}
            className="space-y-2.5 border-t border-cream-300/55 pt-3"
          >
            <p className="text-xs font-medium text-brown-700">
              Save {dayName}&apos;s schedule ({daySchedule.length} items) as template
            </p>
            <div className="flex gap-2">
              <input
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="e.g. Weekday flow"
                maxLength={60}
                disabled={daySchedule.length === 0}
                className="h-10 flex-1 rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700 disabled:opacity-50"
              />
              <Button
                type="submit"
                size="sm"
                disabled={daySchedule.length === 0 || !tplName.trim()}
                className="h-10 rounded-xl"
              >
                Save
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      <Suspense fallback={null}>
        {reviewOpen ? (
          <WeeklyReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} />
        ) : null}
        {monthlyOpen ? (
          <MonthlyReviewModal open={monthlyOpen} onClose={() => setMonthlyOpen(false)} />
        ) : null}
      </Suspense>
    </div>
  )
}
