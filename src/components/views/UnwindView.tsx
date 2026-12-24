import {
  Bookmark,
  Check,
  Cloud,
  CloudRain,
  CloudSun,
  Dices,
  RotateCcw,
  Sparkles,
  Sun,
  Trees,
  Volume2,
  Waves,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { useToday } from '@/hooks/useToday'
import {
  addDaysToIso,
  getDailyQuote,
  getDailyTinyQuest,
  REFLECTION_ROULETTE_PROMPTS,
} from '@/lib/delight'
import { formatShortDate } from '@/lib/format'
import {
  playGentleChime,
  playZenNote,
  startAmbientSoundscape,
  type AmbientSoundscapeMode,
} from '@/lib/sound'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { MoodOption } from '@/types'
import { PageHeader } from './PageHeader'

interface Ripple {
  id: number
  x: number
  y: number
  hue: string
}

const RIPPLE_COLORS = ['#38bdf8', '#818cf8', '#34d399', '#fbbf24', '#f472b6']

const SOUNDSCAPES: {
  id: Exclude<AmbientSoundscapeMode, 'off'>
  label: string
  icon: typeof CloudRain
}[] = [
  { id: 'rain', label: 'Rain', icon: CloudRain },
  { id: 'ocean', label: 'Ocean', icon: Waves },
  { id: 'forest', label: 'Forest', icon: Trees },
  { id: 'warm', label: 'Warm', icon: Volume2 },
]

const MEMORY_SYMBOLS = ['✦', '☾', '☀', '❀', '◈', '❖']

function createShuffledDeck(): { id: number; symbol: string }[] {
  const pairs = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS]
  for (let i = pairs.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = pairs[i]
    pairs[i] = pairs[j] ?? tmp
    pairs[j] = tmp ?? ''
  }
  return pairs.map((symbol, id) => ({ id, symbol }))
}

const SWATCHES = [
  { name: 'Sky', hex: '#38bdf8' },
  { name: 'Mint', hex: '#34d399' },
  { name: 'Amber', hex: '#fbbf24' },
  { name: 'Iris', hex: '#818cf8' },
] as const

function MoodSkyIcon({ mood }: { mood?: MoodOption }) {
  if (mood === 'great') return <Sun size={18} className="text-amber-500" />
  if (mood === 'good') return <CloudSun size={18} className="text-sky-500" />
  if (mood === 'okay') return <Cloud size={18} className="text-slate-400" />
  if (mood === 'low' || mood === 'rough') return <CloudRain size={18} className="text-indigo-400" />
  return <span className="h-1.5 w-1.5 rounded-full bg-cream-300" />
}

/**
 * Dedicated Apple-crafted "Unwind" sanctuary for boredom relief & 30-second resets:
 * Zen Ripple Pad, Ambient Soundscape Studio, Memory Tiles, Colour Match,
 * Gratitude Jar, Reflection Roulette, Daily Quote, Tiny Quest, and Mood Weather.
 */
export function UnwindView() {
  const { state, actions } = useSanctuary()
  const todayKey = useToday()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)

  // 1. Zen Ripple Pad
  const [ripples, setRipples] = useState<Ripple[]>([])
  const rippleIdRef = useRef(0)

  const handlePondTap = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const id = ++rippleIdRef.current
    const hue = RIPPLE_COLORS[id % RIPPLE_COLORS.length] ?? '#38bdf8'
    setRipples((prev) => [...prev.slice(-8), { id, x, y, hue }])
    const noteIdx = Math.floor((x / Math.max(1, rect.width)) * 9)
    playZenNote(noteIdx)
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id))
    }, 1350)
  }

  // 2. Ambient Soundscape Studio
  const [activeSound, setActiveSound] = useState<AmbientSoundscapeMode>('off')
  useEffect(() => {
    if (activeSound === 'off') return
    return startAmbientSoundscape(activeSound)
  }, [activeSound])

  // 3. Memory Tile Micro-Game
  const [deck, setDeck] = useState(() => createShuffledDeck())
  const [flipped, setFlipped] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [moves, setMoves] = useState(0)

  const flipCard = (idx: number) => {
    if (flipped.length === 2 || flipped.includes(idx) || matched.includes(idx)) return
    playGentleChime('tick')
    const nextFlipped = [...flipped, idx]
    setFlipped(nextFlipped)
    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1)
      const [a, b] = nextFlipped
      if (a !== undefined && b !== undefined && deck[a]?.symbol === deck[b]?.symbol) {
        setMatched((prev) => {
          const updated = [...prev, a, b]
          if (updated.length === deck.length) {
            playGentleChime('complete')
          }
          return updated
        })
        setFlipped([])
      } else {
        window.setTimeout(() => setFlipped([]), 620)
      }
    }
  }

  const resetMemory = () => {
    setDeck(createShuffledDeck())
    setFlipped([])
    setMatched([])
    setMoves(0)
  }

  // 4. Colour Match Micro-Game
  const [targetIdx, setTargetIdx] = useState(() => Math.floor(Math.random() * SWATCHES.length))
  const [streak, setStreak] = useState(0)
  const targetSwatch = SWATCHES[targetIdx] ?? SWATCHES[0]

  const pickSwatch = (idx: number) => {
    if (idx === targetIdx) {
      playZenNote(streak)
      setStreak((s) => s + 1)
      setTargetIdx((idx + 1 + Math.floor(Math.random() * 3)) % SWATCHES.length)
    } else {
      setStreak(0)
    }
  }

  // 5. Gratitude Jar
  const [jarMemory, setJarMemory] = useState<{ date: string; text: string } | null>(null)
  const [shaking, setShaking] = useState(false)
  const jarEntries = useMemo(() => {
    const out: { date: string; text: string }[] = []
    for (const j of state.journal) {
      if (j.content.trim()) out.push({ date: j.date, text: j.content.trim() })
      for (const g of j.gratitude) {
        if (g.trim()) out.push({ date: j.date, text: g.trim() })
      }
    }
    return out
  }, [state.journal])

  const shakeJar = () => {
    if (jarEntries.length === 0) return
    setShaking(true)
    playGentleChime('jar')
    window.setTimeout(() => {
      const pick = jarEntries[Math.floor(Math.random() * jarEntries.length)]
      if (pick) setJarMemory(pick)
      setShaking(false)
    }, 280)
  }

  // 6. Reflection Roulette
  const todayRoulette = state.rouletteHistory[todayKey]
  const spinRoulette = () => {
    playGentleChime('roulette')
    const pick =
      REFLECTION_ROULETTE_PROMPTS[Math.floor(Math.random() * REFLECTION_ROULETTE_PROMPTS.length)] ??
      REFLECTION_ROULETTE_PROMPTS[0]
    actions.recordRoulettePrompt(todayKey, pick)
  }

  // 7. Quote + Tiny Quest + Mood Weather
  const dailyQuote = useMemo(() => getDailyQuote(todayKey), [todayKey])
  const tinyQuest = useMemo(() => getDailyTinyQuest(todayKey), [todayKey])
  const tinyQuestDone = state.tinyQuestDoneDates.includes(todayKey)
  const last7Days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const date = addDaysToIso(todayKey, i - 6)
        const mood = state.moodHistory.find((m) => m.date === date)?.mood
        return { date, label: date.slice(8, 10), mood }
      }),
    [state.moodHistory, todayKey],
  )

  return (
    <div ref={rootRef} className="space-y-5">
      <div data-motion="reveal">
        <PageHeader title="Unwind" />
      </div>

      {/* Row 1: Zen Ripple Pad (7 cols) + Ambient Soundscape Studio (5 cols) */}
      <div data-motion="stagger" className="grid grid-cols-12 gap-5">
        <Card className="col-span-12 flex flex-col gap-3 p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <CardTitle>Zen ripple pad</CardTitle>
            <span className="text-[11px] font-medium text-[var(--ink-muted)]">Tap for chimes</span>
          </div>
          <div
            onClick={handlePondTap}
            role="button"
            tabIndex={0}
            aria-label="Interactive zen ripple pond. Click anywhere for glowing ripples and pentatonic chimes."
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                const id = ++rippleIdRef.current
                setRipples((prev) => [...prev.slice(-8), { id, x: 180, y: 90, hue: '#38bdf8' }])
                playZenNote(id)
                window.setTimeout(() => setRipples((prev) => prev.filter((r) => r.id !== id)), 1350)
              }
            }}
            className="mat-inset relative h-48 w-full overflow-hidden rounded-3xl cursor-crosshair select-none"
          >
            {ripples.length === 0 ? (
              <div className="pointer-events-none flex h-full items-center justify-center">
                <span className="h-3 w-3 rounded-full bg-[var(--accent-main)]/40 animate-ping" />
              </div>
            ) : null}
            {ripples.map((r) => (
              <span
                key={r.id}
                className="zen-ripple-ring pointer-events-none absolute h-16 w-16 rounded-full border-2"
                style={{
                  left: r.x,
                  top: r.y,
                  borderColor: r.hue,
                  boxShadow: `0 0 24px ${r.hue}66`,
                }}
              />
            ))}
          </div>
        </Card>

        <Card className="col-span-12 flex flex-col justify-between gap-4 p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <CardTitle>Soundscapes</CardTitle>
            {activeSound !== 'off' ? (
              <button
                type="button"
                onClick={() => setActiveSound('off')}
                className="rounded-full bg-cream-200/75 px-2.5 py-1 text-[11px] font-medium text-brown-700 cursor-pointer"
              >
                Mute
              </button>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {SOUNDSCAPES.map(({ id, label, icon: Icon }) => {
              const active = activeSound === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveSound(active ? 'off' : id)}
                  className={cn(
                    'flex h-20 flex-col items-center justify-center gap-2 rounded-2xl border transition-all duration-200 active:scale-95 cursor-pointer',
                    active
                      ? 'pill-active shadow-soft'
                      : 'mat-inset border-transparent text-brown-600 hover:text-brown-700',
                  )}
                >
                  <Icon size={20} className={active ? 'animate-pulse' : undefined} />
                  <span className="text-xs font-medium">{label}</span>
                </button>
              )
            })}
          </div>
        </Card>
      </div>

      {/* Row 2: Memory Tiles (6 cols) + Calm Colour Match (6 cols) */}
      <div data-motion="stagger" className="grid grid-cols-12 gap-5">
        <Card className="col-span-12 space-y-4 p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CardTitle>Memory tiles</CardTitle>
              <span className="font-metric text-xs text-[var(--ink-muted)]">{moves} moves</span>
            </div>
            <button
              type="button"
              onClick={resetMemory}
              aria-label="New memory board"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-200/70 text-brown-600 hover:text-brown-700 cursor-pointer"
            >
              <RotateCcw size={13} />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {deck.map((card, idx) => {
              const isOpen = flipped.includes(idx) || matched.includes(idx)
              const isMatched = matched.includes(idx)
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => flipCard(idx)}
                  aria-label={isOpen ? card.symbol : 'Hidden tile'}
                  className={cn(
                    'flex h-14 items-center justify-center rounded-2xl text-xl font-medium transition-all duration-300 cursor-pointer',
                    isMatched
                      ? 'bg-emerald-500/18 text-emerald-600 dark:text-emerald-300 scale-95'
                      : isOpen
                        ? 'pill-active shadow-soft scale-100'
                        : 'mat-inset text-transparent hover:scale-[1.03] active:scale-95',
                  )}
                >
                  {isOpen ? card.symbol : '·'}
                </button>
              )
            })}
          </div>
        </Card>

        <Card className="col-span-12 flex flex-col justify-between gap-4 p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <CardTitle>Colour match</CardTitle>
            <span className="font-metric rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-deep)]">
              {streak} streak
            </span>
          </div>

          <div className="py-3 text-center">
            <p className="text-xs uppercase tracking-widest text-[var(--ink-muted)]">Tap</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-brown-700">
              {targetSwatch.name}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {SWATCHES.map((s, idx) => (
              <button
                key={s.name}
                type="button"
                onClick={() => pickSwatch(idx)}
                aria-label={s.name}
                className="h-14 rounded-2xl border-2 border-white/60 shadow-soft transition-transform hover:scale-105 active:scale-90 cursor-pointer"
                style={{ backgroundColor: s.hex }}
              />
            ))}
          </div>
        </Card>
      </div>

      {/* Row 3: Gratitude Jar (5) + Reflection Roulette (4) + Mood Weather (3) */}
      <div data-motion="stagger" className="grid grid-cols-12 gap-5">
        <Card className="col-span-12 flex flex-col justify-between gap-4 p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Gratitude jar</CardTitle>
              <p className="mt-0.5 font-metric text-xs text-[var(--ink-muted)]">
                {jarEntries.length} notes
              </p>
            </div>
            <svg
              viewBox="0 0 44 52"
              className={`h-12 w-10 shrink-0 transition-transform duration-200 ${shaking ? 'rotate-12 scale-110' : ''}`}
              aria-hidden="true"
            >
              <rect x="12" y="3" width="20" height="5" rx="2.5" fill="var(--accent-mid)" opacity="0.7" />
              <rect
                x="7"
                y="10"
                width="30"
                height="38"
                rx="10"
                fill="var(--mat-inset-bg)"
                stroke="var(--glass-border)"
                strokeWidth="2"
              />
              {Array.from({ length: Math.min(9, jarEntries.length) }, (_, idx) => (
                <circle
                  key={idx}
                  cx={14 + (idx % 3) * 8}
                  cy={41 - Math.floor(idx / 3) * 8}
                  r="3.4"
                  fill={idx % 2 === 0 ? 'var(--accent-main)' : '#fbbf24'}
                  opacity="0.88"
                />
              ))}
            </svg>
          </div>

          {jarMemory ? (
            <div className="rounded-2xl bg-[var(--accent-soft)] p-3.5 text-xs text-brown-700">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-deep)]">
                {formatShortDate(jarMemory.date)}
              </p>
              <p className="font-journal mt-1 italic">“{jarMemory.text}”</p>
            </div>
          ) : null}

          <Button size="sm" variant="soft" disabled={jarEntries.length === 0} onClick={shakeJar}>
            <Sparkles size={13} /> Shake jar
          </Button>
        </Card>

        <Card className="col-span-12 flex flex-col justify-between gap-4 p-6 lg:col-span-4">
          <div className="flex items-center justify-between">
            <CardTitle>Roulette</CardTitle>
            <span className="icon-well">
              <Dices size={15} />
            </span>
          </div>
          {todayRoulette ? (
            <p className="font-journal text-sm italic text-brown-700">“{todayRoulette}”</p>
          ) : null}
          <Button size="sm" variant="soft" onClick={spinRoulette}>
            <Dices size={13} /> Spin
          </Button>
        </Card>

        <Card className="col-span-12 flex flex-col justify-between gap-4 p-6 lg:col-span-3">
          <CardTitle>Mood sky</CardTitle>
          <div className="grid grid-cols-7 gap-1">
            {last7Days.map((d) => (
              <div key={d.date} className="flex flex-col items-center gap-1.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cream-200/55">
                  <MoodSkyIcon mood={d.mood} />
                </div>
                <span className="font-metric text-[9.5px] text-[var(--ink-muted)]">{d.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Row 4: Daily Quote (7) + 2-Min Tiny Quest (5) */}
      <div data-motion="stagger" className="grid grid-cols-12 gap-5">
        <Card className="col-span-12 flex flex-col justify-between gap-3 p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {dailyQuote.tag}
            </span>
            <button
              type="button"
              onClick={() => actions.toggleSavedQuote(`${dailyQuote.text} — ${dailyQuote.author}`)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer',
                state.savedQuotes.includes(`${dailyQuote.text} — ${dailyQuote.author}`)
                  ? 'pill-active'
                  : 'bg-cream-200/70 text-[var(--ink-muted)]',
              )}
            >
              <Bookmark size={11} />
              {state.savedQuotes.includes(`${dailyQuote.text} — ${dailyQuote.author}`) ? 'Saved' : 'Save'}
            </button>
          </div>
          <p className="font-journal text-base italic leading-relaxed text-brown-700">
            “{dailyQuote.text}”
          </p>
          <span className="text-xs text-[var(--ink-muted)]">— {dailyQuote.author}</span>
        </Card>

        <Card className="col-span-12 flex flex-col justify-between gap-3 p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <CardTitle>Tiny quest</CardTitle>
            <span className="font-metric text-xs text-[var(--ink-muted)]">{tinyQuest.duration}</span>
          </div>
          <p className="text-sm font-medium text-brown-700">{tinyQuest.label}</p>
          <Button
            size="sm"
            variant={tinyQuestDone ? 'soft' : 'primary'}
            disabled={tinyQuestDone}
            onClick={() => actions.completeTinyQuest(todayKey)}
          >
            {tinyQuestDone ? (
              <>
                <Check size={13} /> Done
              </>
            ) : (
              'Complete (+15 XP)'
            )}
          </Button>
        </Card>
      </div>
    </div>
  )
}
