import { Award, History, Pin, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { GrowthTab } from '@/types'
import { PageHeader } from './PageHeader'

interface RulesViewProps {
  onSwitchTab?: (tab: GrowthTab) => void
}

export function RulesView({ onSwitchTab }: RulesViewProps) {
  const { state, actions, meta } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [title, setTitle] = useState('')
  const [detail, setDetail] = useState('')
  const [category, setCategory] = useState('Daily')

  const sorted = [...state.rules].sort((a, b) => (a.pinned === b.pinned ? 0 : a.pinned ? -1 : 1))

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    actions.addRule({ title, detail, category })
    setTitle('')
    setDetail('')
  }

  return (
    <div ref={rootRef} className="space-y-5">
      <div data-motion="reveal">
      <PageHeader
        title="Rules & Principles"
        subtitle="Personal boundaries and gentle non-negotiables that protect your peace."
        action={
          onSwitchTab ? (
            <div className="flex gap-2">
              <Button variant="subtle" size="sm" onClick={() => onSwitchTab('forest')}>
                <Award size={14} /> Forest (Lv {meta.levelInfo.level})
              </Button>
              <Button variant="subtle" size="sm" onClick={() => onSwitchTab('history')}>
                <History size={14} /> Activity
              </Button>
            </div>
          ) : undefined
        }
      />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
          {sorted.length === 0 ? (
            <Card className="sm:col-span-2">
              <p className="py-10 text-center text-sm text-[var(--ink-muted)]">
                No personal rules written yet. Add one principle you want to live by on the right.
              </p>
            </Card>
          ) : (
            sorted.map((rule) => (
              <Card key={rule.id} className="group flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-block rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--accent-deep)]">
                      {rule.category}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        aria-pressed={rule.pinned}
                        aria-label={rule.pinned ? 'Unpin rule' : 'Pin rule'}
                        onClick={() => actions.toggleRulePinned(rule.id)}
                        className={cn(
                          'rounded-lg p-1.5 cursor-pointer',
                          rule.pinned
                            ? 'pill-active'
                            : 'text-[var(--ink-muted)] hover:bg-cream-200',
                        )}
                      >
                        <Pin size={12} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${rule.title}`}
                        onClick={() => actions.removeRule(rule.id)}
                        className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <h2 className="mt-2.5 font-serif text-lg font-medium text-brown-700">
                    {rule.title}
                  </h2>
                  {rule.detail ? (
                    <p className="font-journal mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                      {rule.detail}
                    </p>
                  ) : null}
                </div>
              </Card>
            ))
          )}
        </div>

        <Card className="h-fit lg:col-span-4">
          <h2 className="font-serif text-lg font-medium text-brown-700">Add a rule</h2>
          <form onSubmit={handleAdd} className="mt-4 space-y-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. No phone for the first 30 minutes"
              maxLength={140}
              className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
            />
            <textarea
              rows={3}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="Why this rule matters to you..."
              maxLength={400}
              className="font-journal w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
            >
              <option value="Daily">Daily</option>
              <option value="Rest & Sleep">Rest &amp; Sleep</option>
              <option value="Money">Money</option>
              <option value="Mind">Mind</option>
              <option value="Work">Work</option>
            </select>
            <Button type="submit" className="w-full pill-active hover:opacity-90">
              <Plus size={15} /> Save rule
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
