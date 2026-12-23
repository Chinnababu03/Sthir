import { Feather, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { formatFullDate } from '@/lib/format'
import { useAuth } from '@/store/AuthContext'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { MoodOption } from '@/types'
import { PageHeader } from './PageHeader'

const moodLabels: MoodOption[] = ['great', 'good', 'okay', 'low', 'rough']

export function JournalView() {
  const { state, actions } = useSanctuary()
  const { user } = useAuth()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [mood, setMood] = useState<MoodOption>(state.mood)
  const [gratitude, setGratitude] = useState('')
  const [query, setQuery] = useState('')

  const filtered = state.journal.filter((entry) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      entry.title.toLowerCase().includes(q) ||
      entry.content.toLowerCase().includes(q) ||
      entry.gratitude.some((g) => g.toLowerCase().includes(q))
    )
  })

  function handleSave(e: FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    actions.addJournalEntry({
      title,
      content,
      mood,
      gratitude: gratitude
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    })
    setTitle('')
    setContent('')
    setGratitude('')
  }

  return (
    <div ref={rootRef}>
      <div data-motion="reveal">
      <PageHeader
        title="Journal"
        subtitle={
          user
            ? 'A private place to untangle thoughts. Synced privately to your account (not end-to-end encrypted).'
            : 'A private place to untangle thoughts. Stored locally on this device.'
        }
      />
      </div>

      <div className="grid grid-cols-12 gap-5">
        <Card className="col-span-12 h-fit lg:col-span-5">
          <CardTitle>Write today's page</CardTitle>
          <CardSubtitle>+25 XP for showing up on paper</CardSubtitle>

          <form onSubmit={handleSave} className="mt-4 space-y-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (optional)"
              maxLength={140}
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Entry mood">
              {moodLabels.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={mood === m}
                  onClick={() => setMood(m)}
                  className={
                    mood === m
                      ? 'rounded-xl bg-lavender-200 px-3 py-1 text-xs font-medium capitalize text-lavender-900 cursor-pointer'
                      : 'rounded-xl bg-cream-200/70 px-3 py-1 text-xs capitalize text-brown-600 cursor-pointer'
                  }
                >
                  {m}
                </button>
              ))}
            </div>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What felt grounding today? What are you ready to set down?"
              maxLength={10000}
              className="font-journal w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-[15px] leading-relaxed"
            />
            <input
              value={gratitude}
              onChange={(e) => setGratitude(e.target.value)}
              placeholder="Gratitude items, comma-separated"
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <Button type="submit" className="w-full">
              <Feather size={15} /> Save reflection
            </Button>
          </form>
        </Card>

        <div className="col-span-12 space-y-4 lg:col-span-7">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search past entries..."
            aria-label="Search journal entries"
            className="w-full rounded-2xl border border-cream-300 bg-cream-50 px-4 py-2.5 text-sm shadow-soft"
          />

          {filtered.length === 0 ? (
            <Card>
              <p className="text-sm text-brown-500/80">
                {state.journal.length === 0
                  ? 'No journal entries yet. Write your first quiet note on the left.'
                  : 'No entries match your search.'}
              </p>
            </Card>
          ) : null}
          {filtered.map((entry) => (
            <Card key={entry.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-brown-500/80">
                    {formatFullDate(entry.date)} · <span className="capitalize">{entry.mood}</span>
                  </p>
                  <CardTitle className="mt-1">{entry.title}</CardTitle>
                </div>
                <button
                  type="button"
                  aria-label={`Delete entry ${entry.title}`}
                  onClick={() => actions.removeJournalEntry(entry.id)}
                  className="rounded-xl p-2 text-brown-400 hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <p className="font-journal mt-3 whitespace-pre-line text-[15.5px] leading-relaxed text-brown-600">
                {entry.content}
              </p>
              {entry.gratitude.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {entry.gratitude.map((g, i) => (
                    <span
                      key={i}
                      className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] text-[var(--accent-deep)]"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
