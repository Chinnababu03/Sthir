import { Activity, Check, Flower2, Heart, Pause, Play, Plus, RotateCcw, Smartphone, Trash2, Utensils } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useToday } from '@/hooks/useToday'
import { playGentleChime } from '@/lib/sound'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { MealSlot } from '@/types'

const MEAL_SLOTS: { id: MealSlot; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snack', label: 'Snack' },
]

const CYCLE_SYMPTOMS = ['Cramps', 'Fatigue', 'Headache', 'Calm', 'Bloating', 'Clear'] as const

function MiniSparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = Math.max(0.5, max - min)
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 100
      const y = 26 - ((v - min) / span) * 20
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg viewBox="0 0 100 30" className="h-7 w-20 shrink-0 overflow-visible" aria-hidden="true">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  )
}

const DETOX_STORAGE_KEY = 'sthir:detox_timer'

interface PersistedDetox {
  running: boolean
  startedAt: number | null
  accumulated: number
}

function loadDetoxState(): PersistedDetox {
  try {
    const raw = window.localStorage.getItem(DETOX_STORAGE_KEY)
    if (!raw) return { running: false, startedAt: null, accumulated: 0 }
    const parsed = JSON.parse(raw) as Partial<PersistedDetox>
    return {
      running: Boolean(parsed.running),
      startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : null,
      accumulated: typeof parsed.accumulated === 'number' && parsed.accumulated >= 0 ? parsed.accumulated : 0,
    }
  } catch {
    return { running: false, startedAt: null, accumulated: 0 }
  }
}

function saveDetoxState(next: PersistedDetox) {
  try {
    window.localStorage.setItem(DETOX_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage errors
  }
}

export function WellnessExtras() {
  const { state, actions } = useSanctuary()
  const todayKey = useToday()

  // Collapsible Apple-clean loggers
  const [bodyFormOpen, setBodyFormOpen] = useState(false)
  const [weight, setWeight] = useState('')
  const [waist, setWaist] = useState('')
  const [rhr, setRhr] = useState('')

  const [mealFormOpen, setMealFormOpen] = useState(false)
  const [slot, setSlot] = useState<MealSlot>('lunch')
  const [mealNote, setMealNote] = useState('')
  const [hasProtein, setHasProtein] = useState(true)

  const [detox, setDetox] = useState<PersistedDetox>(() => loadDetoxState())
  const [nowMs, setNowMs] = useState(() => Date.now())

  const [cycleFlow, setCycleFlow] = useState<'light' | 'medium' | 'heavy' | undefined>(undefined)
  const [cycleSymptoms, setCycleSymptoms] = useState<string[]>([])

  useEffect(() => {
    if (!detox.running) return
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [detox.running])

  const detoxRunning = detox.running
  const detoxSeconds =
    detox.accumulated +
    (detox.running && detox.startedAt ? Math.max(0, Math.floor((nowMs - detox.startedAt) / 1000)) : 0)

  const toggleDetox = () => {
    const now = Date.now()
    setNowMs(now)
    setDetox((prev) => {
      const next: PersistedDetox = prev.running
        ? {
            running: false,
            startedAt: null,
            accumulated:
              prev.accumulated +
              (prev.startedAt ? Math.max(0, Math.floor((now - prev.startedAt) / 1000)) : 0),
          }
        : {
            running: true,
            startedAt: now,
            accumulated: prev.accumulated,
          }
      saveDetoxState(next)
      return next
    })
  }

  const resetDetox = () => {
    const cleared: PersistedDetox = { running: false, startedAt: null, accumulated: 0 }
    saveDetoxState(cleared)
    setDetox(cleared)
  }

  const todayMeals = state.mealLogs.filter((m) => m.date === todayKey)
  const proteinCount = todayMeals.filter((m) => m.protein).length

  const weightSeries = state.bodyMetrics.map((b) => b.weightKg).filter((v): v is number => typeof v === 'number')
  const rhrSeries = state.bodyMetrics.map((b) => b.restingHr).filter((v): v is number => typeof v === 'number')
  const latestBody = state.bodyMetrics[state.bodyMetrics.length - 1]

  const detoxDays = new Set(state.detoxSessions.map((d) => d.date)).size
  const detoxTotalMin = state.detoxSessions
    .filter((d) => d.date === todayKey)
    .reduce((acc, d) => acc + d.minutes, 0)

  function handleSaveBody(e: FormEvent) {
    e.preventDefault()
    const w = weight ? Number(weight) : undefined
    const wa = waist ? Number(waist) : undefined
    const hr = rhr ? Number(rhr) : undefined
    if (w === undefined && wa === undefined && hr === undefined) return
    actions.addBodyMetric({ date: todayKey, weightKg: w, waistCm: wa, restingHr: hr })
    if (state.settings.soundEnabled) playGentleChime('tick')
    setWeight('')
    setWaist('')
    setRhr('')
    setBodyFormOpen(false)
  }

  function handleAddMeal(e: FormEvent) {
    e.preventDefault()
    if (!mealNote.trim()) return
    actions.addMealLog({ date: todayKey, slot, note: mealNote, protein: hasProtein })
    if (state.settings.soundEnabled) playGentleChime('tick')
    setMealNote('')
    setMealFormOpen(false)
  }

  function finishDetox() {
    const mins = Math.max(1, Math.round(detoxSeconds / 60))
    if (detoxSeconds >= 60) {
      actions.addDetoxSession(mins)
      if (state.settings.soundEnabled) playGentleChime('complete')
    }
    resetDetox()
  }

  const mm = String(Math.floor(detoxSeconds / 60)).padStart(2, '0')
  const ss = String(detoxSeconds % 60).padStart(2, '0')

  return (
    <>
      {/* Body Metrics — Clean Apple Health Tile */}
      <Card className="col-span-12 flex flex-col justify-between gap-4 p-6 lg:col-span-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="icon-well">
              <Activity size={14} />
            </span>
            <CardTitle>Body</CardTitle>
          </div>
          <button
            type="button"
            onClick={() => setBodyFormOpen((v) => !v)}
            className="pill-active inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium cursor-pointer"
          >
            <Plus size={12} /> {bodyFormOpen ? 'Close' : 'Log'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="mat-inset rounded-2xl p-3">
            <p className="text-[10.5px] text-[var(--ink-muted)]">Weight</p>
            <p className="font-metric mt-1 text-lg font-semibold text-brown-700">
              {latestBody?.weightKg ? `${latestBody.weightKg}` : '—'}
              {latestBody?.weightKg ? <span className="text-[10px] font-normal"> kg</span> : null}
            </p>
            <MiniSparkline values={weightSeries.slice(-10)} color="var(--accent-main)" />
          </div>
          <div className="mat-inset rounded-2xl p-3">
            <p className="text-[10.5px] text-[var(--ink-muted)]">Waist</p>
            <p className="font-metric mt-1 text-lg font-semibold text-brown-700">
              {latestBody?.waistCm ? `${latestBody.waistCm}` : '—'}
              {latestBody?.waistCm ? <span className="text-[10px] font-normal"> cm</span> : null}
            </p>
          </div>
          <div className="mat-inset rounded-2xl p-3">
            <p className="text-[10.5px] text-[var(--ink-muted)]">RHR</p>
            <p className="font-metric mt-1 text-lg font-semibold text-brown-700">
              {latestBody?.restingHr ? `${latestBody.restingHr}` : '—'}
              {latestBody?.restingHr ? <span className="text-[10px] font-normal"> bpm</span> : null}
            </p>
            <MiniSparkline values={rhrSeries.slice(-10)} color="#ff375f" />
          </div>
        </div>

        {bodyFormOpen ? (
          <form onSubmit={handleSaveBody} className="grid grid-cols-3 gap-1.5">
            <input
              type="number"
              step="0.1"
              min={25}
              max={250}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="kg"
              aria-label="Weight in kg"
              className="h-9 rounded-xl border border-cream-300/80 bg-cream-50/75 px-2.5 text-xs text-brown-700"
            />
            <input
              type="number"
              step="0.5"
              min={45}
              max={200}
              value={waist}
              onChange={(e) => setWaist(e.target.value)}
              placeholder="cm"
              aria-label="Waist in cm"
              className="h-9 rounded-xl border border-cream-300/80 bg-cream-50/75 px-2.5 text-xs text-brown-700"
            />
            <input
              type="number"
              min={35}
              max={160}
              value={rhr}
              onChange={(e) => setRhr(e.target.value)}
              placeholder="bpm"
              aria-label="Resting heart rate"
              className="h-9 rounded-xl border border-cream-300/80 bg-cream-50/75 px-2.5 text-xs text-brown-700"
            />
            <Button type="submit" size="sm" className="col-span-3">
              Save
            </Button>
          </form>
        ) : null}
      </Card>

      {/* Meals & Protein — Clean Apple Health Tile */}
      <Card className="col-span-12 flex flex-col justify-between gap-4 p-6 lg:col-span-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="icon-well">
              <Utensils size={14} />
            </span>
            <div>
              <CardTitle>Meals</CardTitle>
              {todayMeals.length > 0 ? (
                <CardSubtitle>{proteinCount}/{todayMeals.length} protein</CardSubtitle>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMealFormOpen((v) => !v)}
            className="pill-active inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium cursor-pointer"
          >
            <Plus size={12} /> {mealFormOpen ? 'Close' : 'Add'}
          </button>
        </div>

        {/* 4 slot status pills */}
        <div className="grid grid-cols-4 gap-1.5">
          {MEAL_SLOTS.map((s) => {
            const logged = todayMeals.some((m) => m.slot === s.id)
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSlot(s.id)
                  setMealFormOpen(true)
                }}
                className={cn(
                  'rounded-2xl py-2.5 text-[11px] font-medium transition-colors cursor-pointer',
                  logged
                    ? 'bg-emerald-500/16 text-emerald-700 dark:text-emerald-300'
                    : 'mat-inset text-[var(--ink-muted)] hover:text-brown-700',
                )}
              >
                {s.label}
              </button>
            )
          })}
        </div>

        {mealFormOpen ? (
          <form onSubmit={handleAddMeal} className="space-y-2">
            <input
              autoFocus
              value={mealNote}
              onChange={(e) => setMealNote(e.target.value)}
              placeholder={`What did you have for ${slot}?`}
              maxLength={120}
              className="h-9 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3 text-xs text-brown-700"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setHasProtein((v) => !v)}
                aria-pressed={hasProtein}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer',
                  hasProtein
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-cream-300 bg-cream-50/60 text-[var(--ink-muted)]',
                )}
              >
                <Check size={12} /> Protein
              </button>
              <Button type="submit" size="sm" className="px-4">
                Add meal
              </Button>
            </div>
          </form>
        ) : todayMeals.length > 0 ? (
          <div className="max-h-24 space-y-1.5 overflow-y-auto">
            {todayMeals.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2 rounded-xl bg-cream-200/45 px-3 py-1.5 text-xs">
                <span className="truncate text-brown-700">{m.note}</span>
                <div className="flex shrink-0 items-center gap-1.5">
                  {m.protein && (
                    <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                      P
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label="Remove meal"
                    onClick={() => actions.removeMealLog(m.id)}
                    className="text-[var(--ink-muted)] hover:text-brown-700 cursor-pointer"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </Card>

      {/* Digital Detox — Clean Apple Screen-Time Tile */}
      <Card className="col-span-12 flex flex-col justify-between gap-4 p-6 lg:col-span-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="icon-well">
              <Smartphone size={14} />
            </span>
            <CardTitle>Detox</CardTitle>
          </div>
          <span className="font-metric text-[11px] font-medium text-[var(--ink-muted)]">
            {detoxDays}d · {detoxTotalMin}m
          </span>
        </div>

        <p className="font-metric text-center text-4xl font-semibold tracking-tight text-brown-700">
          {mm}:{ss}
        </p>

        <div className="flex items-center gap-2">
          <Button className="flex-1" size="sm" onClick={toggleDetox}>
            {detoxRunning ? <Pause size={13} /> : <Play size={13} />}
            {detoxRunning ? 'Pause' : detoxSeconds > 0 ? 'Resume' : 'Start'}
          </Button>
          {detoxSeconds >= 60 ? (
            <Button variant="soft" size="sm" onClick={finishDetox}>
              Save
            </Button>
          ) : null}
          {detoxSeconds > 0 ? (
            <button
              type="button"
              onClick={resetDetox}
              aria-label="Reset detox timer"
              title="Reset"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cream-300/70 bg-cream-50/60 text-brown-600 hover:bg-cream-200/70 hover:text-brown-700 cursor-pointer"
            >
              <RotateCcw size={13} />
            </button>
          ) : null}
        </div>
      </Card>

      {/* Optional Cycle & Symptom Log (off by default) */}
      {state.settings.cycleTrackingEnabled ? (
        <Card className="col-span-12 space-y-3 p-6">
          <div className="flex items-center justify-between">
            <CardTitle>Cycle</CardTitle>
            <span className="icon-well">
              <Flower2 size={15} />
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['light', 'medium', 'heavy'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setCycleFlow((cur) => (cur === f ? undefined : f))}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium capitalize cursor-pointer',
                  cycleFlow === f ? 'pill-active' : 'bg-cream-200/70 text-brown-600',
                )}
              >
                {f}
              </button>
            ))}
            {CYCLE_SYMPTOMS.map((sym) => {
              const active = cycleSymptoms.includes(sym)
              return (
                <button
                  key={sym}
                  type="button"
                  onClick={() =>
                    setCycleSymptoms((prev) =>
                      prev.includes(sym) ? prev.filter((x) => x !== sym) : [...prev, sym],
                    )
                  }
                  className={cn(
                    'rounded-full px-2.5 py-1 text-xs cursor-pointer',
                    active ? 'bg-pink-500/20 text-pink-700 dark:text-pink-300 font-medium' : 'bg-cream-200/55 text-[var(--ink-muted)]',
                  )}
                >
                  {sym}
                </button>
              )
            })}
            <Button
              size="sm"
              className="ml-auto"
              onClick={() => actions.logCycleEntry({ date: todayKey, flow: cycleFlow, symptoms: cycleSymptoms })}
            >
              <Heart size={13} /> Save
            </Button>
          </div>
        </Card>
      ) : null}
    </>
  )
}
