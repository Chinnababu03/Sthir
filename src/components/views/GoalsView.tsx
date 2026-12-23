import { Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { LifeCategory } from '@/types'
import { PageHeader } from './PageHeader'

const categories: (LifeCategory | 'All')[] = ['All', 'Body', 'Mind', 'Relationships', 'Growth', 'Finance']

export function GoalsView() {
  const { state, actions } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [filter, setFilter] = useState<LifeCategory | 'All'>('All')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<LifeCategory>('Growth')
  const [targetDate, setTargetDate] = useState('')
  const [note, setNote] = useState('')

  const visible =
    filter === 'All' ? state.goals : state.goals.filter((g) => g.category === filter)

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    actions.addGoal({ title, category, targetDate, note })
    setTitle('')
    setTargetDate('')
    setNote('')
  }

  return (
    <div ref={rootRef}>
      <div data-motion="reveal">
      <PageHeader
        title="Goals"
        subtitle="Longer horizons held softly, updated a little at a time."
      />
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={
              filter === cat
                ? 'rounded-xl bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-deep)] cursor-pointer'
                : 'rounded-xl bg-cream-50 px-3.5 py-1.5 text-xs text-brown-600 shadow-soft hover:bg-cream-200 cursor-pointer'
            }
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 space-y-4 lg:col-span-8">
          {visible.map((goal) => (
            <Card key={goal.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block rounded-full bg-peach-100 px-2.5 py-0.5 text-[11px] font-medium text-brown-700">
                    {goal.category}
                  </span>
                  <CardTitle className="mt-2">{goal.title}</CardTitle>
                  {goal.note ? <CardSubtitle className="mt-1">{goal.note}</CardSubtitle> : null}
                </div>
                <button
                  type="button"
                  aria-label={`Delete goal ${goal.title}`}
                  onClick={() => actions.removeGoal(goal.id)}
                  className="rounded-xl p-2 text-brown-400 hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs text-brown-600">
                  <span>{goal.targetDate ? `Target: ${goal.targetDate}` : 'Open horizon'}</span>
                  <span className="font-medium tabular-nums">{goal.progress}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={goal.progress}
                  aria-label={`Progress for ${goal.title}`}
                  onChange={(e) => actions.updateGoalProgress(goal.id, Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--accent-main)]"
                />
              </div>
            </Card>
          ))}
          {visible.length === 0 ? (
            <Card>
              <p className="text-sm text-brown-500/80">No goals in this area yet. Add one on the right.</p>
            </Card>
          ) : null}
        </div>

        <Card className="col-span-12 h-fit lg:col-span-4">
          <CardTitle>New goal</CardTitle>
          <CardSubtitle>Keep it meaningful and gentle.</CardSubtitle>
          <form onSubmit={handleAdd} className="mt-4 space-y-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Goal title"
              maxLength={120}
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as LifeCategory)}
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            >
              {categories.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note or milestone..."
              maxLength={500}
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <Button type="submit" className="w-full">
              <Plus size={15} /> Add goal
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
