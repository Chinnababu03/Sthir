import { Cloud, CloudRain, CloudSun, Dices, Sparkles, Sun } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useToday } from '@/hooks/useToday'
import { addDaysToIso, REFLECTION_ROULETTE_PROMPTS } from '@/lib/delight'
import { formatShortDate } from '@/lib/format'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { MoodOption } from '@/types'

function MoodWeatherIcon({ mood }: { mood?: MoodOption }) {
  if (mood === 'great') return <Sun size={18} className="text-amber-500" />
  if (mood === 'good') return <CloudSun size={18} className="text-sky-500" />
  if (mood === 'okay') return <Cloud size={18} className="text-slate-400" />
  if (mood === 'low' || mood === 'rough') return <CloudRain size={18} className="text-indigo-400" />
  return <span className="h-2 w-2 rounded-full bg-cream-300" />
}

/**
 * Notebook Anti-Boredom & Memory Strip:
 * - Gratitude Jar (tap Shake Jar to draw a random past note)
 * - Reflection Roulette (once-a-day prompt spinner)
 * - Mood Weather (7-day mood sky strip)
 */
export function NotebookExtras() {
  const { state, actions } = useSanctuary()
  const todayKey = useToday()
  const [jarMemory, setJarMemory] = useState<{ date: string; text: string } | null>(null)
  const [shaking, setShaking] = useState(false)

  const todayRoulette = state.rouletteHistory[todayKey]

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

  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDaysToIso(todayKey, i - 6)
      const mood = state.moodHistory.find((m) => m.date === date)?.mood
      return { date, label: formatShortDate(date).slice(0, 5), mood }
    })
  }, [state.moodHistory, todayKey])

  function shakeJar() {
    if (jarEntries.length === 0) return
    setShaking(true)
    window.setTimeout(() => {
      const pick = jarEntries[Math.floor(Math.random() * jarEntries.length)]
      if (pick) setJarMemory(pick)
      setShaking(false)
    }, 260)
  }

  function spinRoulette() {
    const pick =
      REFLECTION_ROULETTE_PROMPTS[Math.floor(Math.random() * REFLECTION_ROULETTE_PROMPTS.length)] ??
      REFLECTION_ROULETTE_PROMPTS[0]
    actions.recordRoulettePrompt(todayKey, pick)
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Gratitude Jar */}
      <Card className="flex flex-col justify-between gap-3 p-5 lg:col-span-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>Gratitude jar</CardTitle>
            <CardSubtitle>
              {jarEntries.length} saved {jarEntries.length === 1 ? 'note' : 'notes'} inside
            </CardSubtitle>
          </div>
          {/* Minimal SVG Glass Jar with pebbles */}
          <svg
            viewBox="0 0 44 52"
            className={`h-11 w-10 shrink-0 transition-transform duration-200 ${shaking ? 'rotate-12 scale-105' : ''}`}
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
            {Array.from({ length: Math.min(8, jarEntries.length) }, (_, idx) => (
              <circle
                key={idx}
                cx={14 + (idx % 3) * 8}
                cy={41 - Math.floor(idx / 3) * 8}
                r="3.3"
                fill={idx % 2 === 0 ? 'var(--accent-main)' : '#ff9f0a'}
                opacity="0.82"
              />
            ))}
          </svg>
        </div>

        {jarMemory ? (
          <div className="rounded-2xl bg-[var(--accent-soft)] p-3 text-xs text-brown-700">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-deep)]">
              {formatShortDate(jarMemory.date)}
            </p>
            <p className="font-journal mt-1 italic">“{jarMemory.text}”</p>
          </div>
        ) : null}

        <div>
          <Button size="sm" variant="soft" disabled={jarEntries.length === 0} onClick={shakeJar}>
            <Sparkles size={13} /> Shake jar
          </Button>
        </div>
      </Card>

      {/* Reflection Roulette */}
      <Card className="flex flex-col justify-between gap-3 p-5 lg:col-span-4">
        <div className="flex items-center justify-between">
          <CardTitle>Reflection roulette</CardTitle>
          <span className="icon-well">
            <Dices size={15} />
          </span>
        </div>
        {todayRoulette ? (
          <p className="font-journal text-sm italic text-brown-700">“{todayRoulette}”</p>
        ) : null}
        <div>
          <Button size="sm" variant="soft" onClick={spinRoulette}>
            <Dices size={13} /> {todayRoulette ? 'Spin another' : 'Spin prompt'}
          </Button>
        </div>
      </Card>

      {/* Mood Weather 7-day Sky */}
      <Card className="flex flex-col justify-between gap-3 p-5 lg:col-span-3">
        <div>
          <CardTitle>Mood weather</CardTitle>
          <CardSubtitle>Last 7 days</CardSubtitle>
        </div>
        <div className="grid grid-cols-7 gap-1 pt-1">
          {last7Days.map((d) => (
            <div key={d.date} className="flex flex-col items-center gap-1.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cream-200/55">
                <MoodWeatherIcon mood={d.mood} />
              </div>
              <span className="font-metric text-[9.5px] text-[var(--ink-muted)]">{d.label}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
