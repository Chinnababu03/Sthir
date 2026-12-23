import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { MoodOption } from '@/types'

const moods: { id: MoodOption; label: string; color: string; dot: string }[] = [
  { id: 'great', label: 'Great', color: 'bg-sage-100 border-sage-300', dot: 'bg-sage-500' },
  { id: 'good', label: 'Good', color: 'bg-peach-100 border-peach-300', dot: 'bg-peach-400' },
  { id: 'okay', label: 'Okay', color: 'bg-cream-200 border-cream-300', dot: 'bg-brown-400' },
  { id: 'low', label: 'Low', color: 'bg-lavender-100 border-lavender-300', dot: 'bg-lavender-400' },
  { id: 'rough', label: 'Rough', color: 'bg-pink-100 border-pink-300', dot: 'bg-pink-300' },
]

const moodEmojis: Record<MoodOption, string> = {
  great: '😄',
  good: '🙂',
  okay: '😐',
  low: '😔',
  rough: '😣',
}

export function MoodWidget() {
  const { state, actions } = useSanctuary()
  const recent = state.moodHistory.slice(-7)

  return (
    <Card className="col-span-12 sm:col-span-6 lg:col-span-4">
      <CardTitle>How are you feeling?</CardTitle>
      <CardSubtitle>Check in gently with yourself</CardSubtitle>

      <div className="mt-5 flex justify-between gap-1" role="radiogroup" aria-label="Daily mood">
        {moods.map((mood) => {
          const active = state.mood === mood.id
          return (
            <button
              key={mood.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={`Feeling ${mood.label}`}
              onClick={() => actions.setMood(mood.id)}
              className={cn(
                'flex flex-1 flex-col items-center gap-1.5 rounded-2xl border px-1.5 py-2.5 transition-all cursor-pointer',
                active
                  ? `scale-105 ${mood.color}`
                  : 'border-transparent hover:bg-cream-200/60',
              )}
            >
              <span className="text-2xl leading-none" aria-hidden="true">
                {moodEmojis[mood.id]}
              </span>
              <span className="text-[11px] font-medium text-brown-600">{mood.label}</span>
            </button>
          )
        })}
      </div>

      {/* Micro-reflection note (inspired by Day One & Nitya) */}
      <input
        type="text"
        value={state.settings.moodNote}
        onChange={(e) => actions.updateSettings({ moodNote: e.target.value })}
        placeholder="One line on what shaped today..."
        maxLength={180}
        aria-label="Daily mood micro-reflection"
        className="font-journal italic mt-4 w-full rounded-2xl border border-cream-300/80 bg-cream-100/75 px-3 py-2 text-sm text-brown-700 placeholder:text-brown-400/75"
      />

      {/* Tiny 7-day mood pulse */}
      <div className="mt-3 flex items-center justify-between border-t border-cream-300/60 pt-3">
        <span className="text-[11px] text-brown-500/80">Last 7 check-ins</span>
        <div className="flex items-center gap-1.5">
          {recent.map((record) => {
            const dotClass = moods.find((m) => m.id === record.mood)?.dot ?? 'bg-cream-300'
            return (
              <span
                key={record.date}
                title={`${record.date}: ${record.mood}`}
                className={cn('h-2.5 w-2.5 rounded-full', dotClass)}
              />
            )
          })}
        </div>
      </div>
    </Card>
  )
}
