import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { getMondayWeekdayIndex, getWeekRange } from '@/lib/format'
import { getLocalDateKey } from '@/lib/gamification'
import { cn } from '@/lib/utils'
import { useSanctuary, type RoutineGroup } from '@/store/SanctuaryContext'
import type { WeekdayIndex } from '@/types'

const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const GROUPS: { key: RoutineGroup; title: string; dot: string }[] = [
  { key: 'morningSteps', title: 'Morning skin', dot: '#e5a87a' },
  { key: 'nightSteps', title: 'Night skin', dot: '#b2a3d4' },
  { key: 'hairSteps', title: 'Hair', dot: '#92b38b' },
]

export function SkinHairView() {
  const { state, actions } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [subTab, setSubTab] = useState<'routine' | 'products'>('routine')
  const [today] = useState(() => new Date())
  const [selectedWeekday, setSelectedWeekday] = useState<WeekdayIndex>(() =>
    getMondayWeekdayIndex(today),
  )
  const [renaming, setRenaming] = useState(false)
  const [labelDraft, setLabelDraft] = useState('')

  const [stepModalGroup, setStepModalGroup] = useState<RoutineGroup | null>(null)
  const [stepTitle, setStepTitle] = useState('')
  const [stepNote, setStepNote] = useState('')

  const [prodName, setProdName] = useState('')
  const [prodCat, setProdCat] = useState('Skincare')
  const [prodNote, setProdNote] = useState('')

  const week = getWeekRange(getLocalDateKey(today))
  const selectedDateKey = week.days[selectedWeekday] ?? getLocalDateKey(today)

  function handleSaveDayLabel(e: FormEvent) {
    e.preventDefault()
    actions.renameSkinHairDay(selectedWeekday, labelDraft)
    setRenaming(false)
  }

  function handleAddStep(e: FormEvent) {
    e.preventDefault()
    if (!stepModalGroup || !stepTitle.trim()) return
    actions.addRoutineStep(stepModalGroup, { title: stepTitle, note: stepNote })
    setStepTitle('')
    setStepNote('')
    setStepModalGroup(null)
  }

  function handleAddProduct(e: FormEvent) {
    e.preventDefault()
    if (!prodName.trim()) return
    actions.addSkinHairProduct({ name: prodName, category: prodCat, note: prodNote })
    setProdName('')
    setProdNote('')
  }

  return (
    <div ref={rootRef} className="space-y-4 sm:space-y-5">
      {/* Sub-toggle: Routine | Products (N) */}
      <div className="flex justify-center" data-motion="reveal">
        <div
          role="tablist"
          aria-label="Skin and hair view"
          className="glass-chrome inline-flex gap-1 rounded-full p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'routine'}
            onClick={() => setSubTab('routine')}
            className={cn(
              'rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors',
              subTab === 'routine' ? 'pill-active shadow-soft' : 'text-brown-600',
            )}
          >
            Routine
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'products'}
            onClick={() => setSubTab('products')}
            className={cn(
              'rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors',
              subTab === 'products' ? 'pill-active shadow-soft' : 'text-brown-600',
            )}
          >
            Products{' '}
            <span className="font-metric opacity-80">{state.skinHair.products.length}</span>
          </button>
        </div>
      </div>

      {subTab === 'routine' ? (
        <>
          {/* Day heading + editable focus label */}
          <div className="flex flex-wrap items-center gap-3 px-1">
            <h1 className="font-serif text-2xl font-medium text-brown-700 sm:text-3xl">
              {WEEKDAY_NAMES[selectedWeekday]}
            </h1>
            {renaming ? (
              <form onSubmit={handleSaveDayLabel} className="flex items-center gap-2">
                <input
                  autoFocus
                  value={labelDraft}
                  onChange={(e) => setLabelDraft(e.target.value)}
                  maxLength={40}
                  className="rounded-full border border-cream-300 bg-cream-50/85 px-3 py-1 text-xs"
                />
                <Button type="submit" size="sm">
                  Save
                </Button>
              </form>
            ) : (
              <>
                <span className="text-sm text-[var(--ink-muted)]">
                  {state.skinHair.dayLabels[selectedWeekday]}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLabelDraft(state.skinHair.dayLabels[selectedWeekday])
                    setRenaming(true)
                  }}
                  aria-label="Rename day"
                  title="Rename day"
                  className="glass-chrome flex h-7 w-7 items-center justify-center rounded-full text-brown-700 cursor-pointer hover:bg-cream-50"
                >
                  <Pencil size={13} />
                </button>
              </>
            )}
          </div>

          {/* 7-day weekly focus strip (Monday-first: 0 = Mon .. 6 = Sun) */}
          <div
            role="radiogroup"
            aria-label="Weekday routine focus"
            className="grid grid-cols-7 gap-2"
          >
            {([0, 1, 2, 3, 4, 5, 6] as WeekdayIndex[]).map((idx) => {
              const active = selectedWeekday === idx
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedWeekday(idx)}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-2xl px-2 py-2.5 text-center transition-all cursor-pointer sm:rounded-3xl sm:py-3',
                    active ? 'pill-active shadow-soft-lg' : 'glass-card hover:-translate-y-0.5',
                  )}
                >
                  <span className="text-xs font-semibold">{WEEKDAY_SHORT[idx]}</span>
                  <span
                    className={cn(
                      'mt-0.5 hidden truncate max-w-full text-[10px] sm:block',
                      active ? 'opacity-85' : 'text-[var(--ink-muted)]',
                    )}
                  >
                    {state.skinHair.dayLabels[idx]}
                  </span>
                </button>
              )
            })}
          </div>

          {/* 3-Column Routine Checklists */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
            {GROUPS.map((group) => {
              const steps = state.skinHair[group.key]
              const doneCount = steps.filter((s) =>
                s.completedDates.includes(selectedDateKey),
              ).length
              return (
                <Card key={group.key} className="flex flex-col">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 font-serif text-lg font-medium text-brown-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: group.dot }}
                      />
                      {group.title}
                    </h2>
                    <span className="font-metric text-xs text-[var(--ink-muted)]">
                      {doneCount}/{steps.length}
                    </span>
                  </div>

                  <div className="mt-4 flex-1 space-y-2.5">
                    {steps.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-cream-300/80 bg-cream-50/40 px-3 py-6 text-center text-xs text-[var(--ink-muted)]">
                        No steps yet. Tap + Add step below.
                      </p>
                    ) : (
                      steps.map((step) => {
                        const done = step.completedDates.includes(selectedDateKey)
                        return (
                          <div
                            key={step.id}
                            className="group flex items-start gap-2.5 rounded-2xl border border-cream-300/60 bg-cream-50/60 px-3 py-2.5"
                          >
                            <button
                              type="button"
                              aria-pressed={done}
                              aria-label={`Mark ${step.title} ${done ? 'incomplete' : 'done'}`}
                              onClick={() =>
                                actions.toggleRoutineStepForDate(group.key, step.id, selectedDateKey)
                              }
                              className={cn(
                                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer',
                                done
                                  ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-fg)]'
                                  : 'border-cream-300 bg-cream-50',
                              )}
                            >
                              {done ? <Check size={11} strokeWidth={3} /> : null}
                            </button>
                            <div className="min-w-0 flex-1">
                              <p
                                className={cn(
                                  'text-sm font-medium',
                                  done ? 'line-through text-[var(--ink-muted)]' : 'text-brown-700',
                                )}
                              >
                                {step.title}
                              </p>
                              {step.note ? (
                                <p className="text-[11px] text-[var(--ink-muted)]">{step.note}</p>
                              ) : null}
                            </div>
                            <button
                              type="button"
                              aria-label={`Delete ${step.title}`}
                              onClick={() => actions.removeRoutineStep(group.key, step.id)}
                              className="rounded-lg p-1 text-[var(--ink-muted)] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        )
                      })
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setStepModalGroup(group.key)}
                    className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-cream-300 py-2 text-xs font-medium text-brown-600 hover:bg-cream-50/70 cursor-pointer"
                  >
                    <Plus size={13} /> Add step
                  </button>
                </Card>
              )
            })}
          </div>
        </>
      ) : (
        /* Products inventory shelf */
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          <Card className="lg:col-span-8">
            <h2 className="font-serif text-lg font-medium text-brown-700">Your product shelf</h2>
            {state.skinHair.products.length === 0 ? (
              <p className="py-10 text-center text-sm text-[var(--ink-muted)]">
                No products logged yet. Track what works gently for you on the right.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {state.skinHair.products.map((prod) => (
                  <div
                    key={prod.id}
                    className="group flex items-start justify-between gap-2 rounded-2xl border border-cream-300/60 bg-cream-50/60 p-3.5"
                  >
                    <div>
                      <span className="inline-block rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-deep)]">
                        {prod.category}
                      </span>
                      <p className="mt-1.5 text-sm font-medium text-brown-700">{prod.name}</p>
                      {prod.note ? (
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{prod.note}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${prod.name}`}
                      onClick={() => actions.removeSkinHairProduct(prod.id)}
                      className="rounded-lg p-1 text-[var(--ink-muted)] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="h-fit lg:col-span-4">
            <h2 className="font-serif text-lg font-medium text-brown-700">Add product</h2>
            <form onSubmit={handleAddProduct} className="mt-4 space-y-3">
              <input
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="e.g. Gentle Gel Cleanser"
                maxLength={80}
                className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
              />
              <select
                value={prodCat}
                onChange={(e) => setProdCat(e.target.value)}
                className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
              >
                <option value="Skincare">Skincare</option>
                <option value="Sunscreen">Sunscreen</option>
                <option value="Haircare">Haircare</option>
                <option value="Body">Body</option>
              </select>
              <input
                value={prodNote}
                onChange={(e) => setProdNote(e.target.value)}
                placeholder="Short note (optional)"
                maxLength={200}
                className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
              />
              <Button type="submit" className="w-full pill-active hover:opacity-90">
                <Plus size={15} /> Save product
              </Button>
            </form>
          </Card>
        </div>
      )}

      <Modal
        open={Boolean(stepModalGroup)}
        onClose={() => setStepModalGroup(null)}
        title="Add routine step"
      >
        <form onSubmit={handleAddStep} className="space-y-3">
          <input
            required
            value={stepTitle}
            onChange={(e) => setStepTitle(e.target.value)}
            placeholder="e.g. Vitamin C serum"
            maxLength={80}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <input
            value={stepNote}
            onChange={(e) => setStepNote(e.target.value)}
            placeholder="Short note (e.g. Pat on damp skin)"
            maxLength={200}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => setStepModalGroup(null)}>
              Cancel
            </Button>
            <Button type="submit">Save step</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
