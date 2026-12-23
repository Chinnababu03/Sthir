import { Check, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { GROCERY_CATEGORIES } from '@/lib/validation'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { GroceryCategory } from '@/types'
import { PageHeader } from './PageHeader'

const filterTabs: ('All' | GroceryCategory)[] = ['All', ...GROCERY_CATEGORIES]

export function GroceriesView() {
  const { state, actions } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [filter, setFilter] = useState<'All' | GroceryCategory>('All')
  const [label, setLabel] = useState('')
  const [quantity, setQuantity] = useState('')
  const [category, setCategory] = useState<GroceryCategory>('Vegetables & Fruits')

  const visible =
    filter === 'All' ? state.groceries : state.groceries.filter((g) => g.category === filter)
  const checkedCount = state.groceries.filter((g) => g.checked).length

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!label.trim()) return
    actions.addGrocery({ label, quantity, category })
    setLabel('')
    setQuantity('')
  }

  return (
    <div ref={rootRef} className="space-y-4">
      <div data-motion="reveal">
      <PageHeader
        title="Groceries"
        subtitle="Keep your kitchen list calm and sorted by aisle."
        action={
          checkedCount > 0 ? (
            <button
              type="button"
              onClick={actions.clearCheckedGroceries}
              aria-label={`Clear ${checkedCount} checked items`}
              title="Clear checked items"
              className="glass-chrome inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-brown-700 transition-colors hover:bg-cream-50 cursor-pointer"
            >
              <Trash2 size={14} />
              <span className="font-metric">{checkedCount}</span>
            </button>
          ) : undefined
        }
      />
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Grocery categories">
        {filterTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={filter === tab}
            onClick={() => setFilter(tab)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              filter === tab
                ? 'pill-active shadow-soft'
                : 'glass-chrome text-brown-600 hover:text-brown-700',
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        <Card className="lg:col-span-8">
          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--ink-muted)]">
              Your grocery list is empty. Add your next kitchen run on the right.
            </p>
          ) : (
            <div className="divide-y divide-cream-300/60">
              {visible.map((item) => (
                <div key={item.id} className="group flex items-center gap-3 py-3">
                  <button
                    type="button"
                    aria-pressed={item.checked}
                    aria-label={`Mark ${item.label} ${item.checked ? 'unchecked' : 'checked'}`}
                    onClick={() => actions.toggleGrocery(item.id)}
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer',
                      item.checked
                        ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-fg)]'
                        : 'border-cream-300 bg-cream-50/70',
                    )}
                  >
                    {item.checked ? <Check size={11} strokeWidth={3} /> : null}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-sm font-medium',
                        item.checked ? 'line-through text-[var(--ink-muted)]' : 'text-brown-700',
                      )}
                    >
                      {item.label}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      {item.category}
                      {item.quantity ? ` · ${item.quantity}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.label}`}
                    onClick={() => actions.removeGrocery(item.id)}
                    className="rounded-lg p-1.5 text-[var(--ink-muted)] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="h-fit lg:col-span-4">
          <h2 className="font-serif text-lg font-medium text-brown-700">Add item</h2>
          <form onSubmit={handleAdd} className="mt-4 space-y-3">
            <input
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Coriander, Paneer, Oats"
              maxLength={80}
              className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
            />
            <input
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Quantity (e.g. 500 g, 2 packs)"
              maxLength={40}
              className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GroceryCategory)}
              className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
            >
              {GROCERY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <Button type="submit" className="w-full pill-active hover:opacity-90">
              <Plus size={15} /> Add to list
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
