import { AlertTriangle, Check, ClipboardPaste, PackagePlus, Plus, RotateCcw, Share2, Trash2 } from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { SegmentedPill } from '@/components/ui/segmented-pill'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { useToday } from '@/hooks/useToday'
import {
  decodeSharedGroceries,
  encodeSharedGroceries,
  parseReceiptText,
  suggestGroceryDefaults,
} from '@/lib/delight'
import { getExpiryStatus, GROCERY_EXPIRY_WARN_DAYS } from '@/lib/expiry'
import { formatFullDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { GROCERY_CATEGORIES } from '@/lib/validation'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { GroceryCategory } from '@/types'
import { PageHeader } from './PageHeader'

const filterTabs: ('All' | GroceryCategory)[] = ['All', ...GROCERY_CATEGORIES]

export function GroceriesView() {
  const { state, actions } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const todayKey = useToday()
  const [tab, setTab] = useState<'list' | 'pantry'>('list')
  const [filter, setFilter] = useState<'All' | GroceryCategory>('All')
  const [label, setLabel] = useState('')
  const [quantity, setQuantity] = useState('')
  const [category, setCategory] = useState<GroceryCategory>('Vegetables & Fruits')
  const [expiryDate, setExpiryDate] = useState('')
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [receiptText, setReceiptText] = useState('')

  const expirySuggestion = useMemo(
    () => suggestGroceryDefaults(label, todayKey),
    [label, todayKey],
  )

  // Read-only shared grocery list when opened via #/groceries?shared=...
  const sharedItems = useMemo(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash : ''
    const idx = hash.indexOf('?shared=')
    if (idx === -1) return null
    return decodeSharedGroceries(hash.slice(idx + 8))
  }, [])

  const parsedReceipt = useMemo(
    () => (receiptText.trim() ? parseReceiptText(receiptText, todayKey) : []),
    [receiptText, todayKey],
  )

  function handleImportReceipt() {
    if (parsedReceipt.length === 0) return
    for (const it of parsedReceipt) {
      actions.addGrocery({
        label: it.label,
        quantity: it.quantity,
        category: it.category,
        expiryDate: it.expiryDate,
        inPantry: true,
      })
    }
    actions.notify('Pantry updated', `Added ${parsedReceipt.length} items with expiry defaults.`, 'sage')
    setReceiptText('')
    setReceiptOpen(false)
    setTab('pantry')
  }

  function handleShareList() {
    const token = encodeSharedGroceries(state.groceries)
    const url = `${window.location.origin}/#/groceries?shared=${token}`
    void navigator.clipboard?.writeText(url).then(() => {
      actions.notify('Read-only link copied', 'Share with household — view-only, nothing leaves your device.', 'sage')
    })
  }

  const scoped = useMemo(
    () => state.groceries.filter((g) => (tab === 'pantry' ? Boolean(g.inPantry) : !g.inPantry)),
    [state.groceries, tab],
  )

  const visible = useMemo(() => {
    const base = filter === 'All' ? scoped : scoped.filter((g) => g.category === filter)
    return [...base].sort((a, b) => {
      if (tab === 'list' && a.checked !== b.checked) return a.checked ? 1 : -1
      return (a.expiryDate ?? '9999-99-99').localeCompare(b.expiryDate ?? '9999-99-99')
    })
  }, [scoped, filter, tab])

  const expiringItems = useMemo(
    () =>
      state.groceries
        .filter((g) => (g.inPantry || !g.checked) && g.expiryDate)
        .map((g) => ({
          item: g,
          status: getExpiryStatus(g.expiryDate, todayKey, GROCERY_EXPIRY_WARN_DAYS),
        }))
        .filter((x) => x.status && x.status.tone !== 'safe'),
    [state.groceries, todayKey],
  )

  const shoppingCount = state.groceries.filter((g) => !g.inPantry).length
  const pantryCount = state.groceries.filter((g) => g.inPantry).length
  const checkedCount = state.groceries.filter((g) => !g.inPantry && g.checked).length

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!label.trim()) return
    actions.addGrocery({
      label,
      quantity,
      category,
      expiryDate: expiryDate || undefined,
      inPantry: tab === 'pantry',
    })
    setLabel('')
    setQuantity('')
    setExpiryDate('')
  }

  return (
    <div ref={rootRef} className="space-y-4">
      <div data-motion="reveal">
        <PageHeader
          title="Groceries & Pantry"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedPill
                ariaLabel="Grocery or pantry view"
                size="sm"
                value={tab}
                onChange={setTab}
                options={[
                  { id: 'list', label: `Shopping (${shoppingCount})` },
                  { id: 'pantry', label: `Pantry (${pantryCount})` },
                ]}
              />
              <button
                type="button"
                onClick={() => setReceiptOpen(true)}
                className="glass-chrome inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-brown-700 hover:bg-cream-50 cursor-pointer"
              >
                <ClipboardPaste size={13} />
                <span>Paste receipt</span>
              </button>
              {shoppingCount > 0 ? (
                <button
                  type="button"
                  onClick={handleShareList}
                  title="Copy read-only share link for household"
                  className="glass-chrome inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-brown-700 hover:bg-cream-50 cursor-pointer"
                >
                  <Share2 size={13} />
                  <span className="hidden sm:inline">Share list</span>
                </button>
              ) : null}
              {tab === 'list' && checkedCount > 0 ? (
                <button
                  type="button"
                  onClick={actions.clearCheckedGroceries}
                  aria-label={`Clear ${checkedCount} checked items`}
                  className="glass-chrome inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-brown-700 hover:bg-cream-50 cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Clear ({checkedCount})</span>
                </button>
              ) : null}
            </div>
          }
        />
      </div>

      {/* Read-only shared household list banner */}
      {sharedItems && sharedItems.length > 0 ? (
        <Card className="space-y-2 border border-[var(--pill-active-border)] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-brown-700">
              Shared grocery list (read-only · {sharedItems.length} items)
            </p>
            <Button
              size="sm"
              variant="soft"
              onClick={() => {
                window.location.hash = '#/groceries'
                window.location.reload()
              }}
            >
              Close shared view
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {sharedItems.map((it, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-xl bg-cream-200/50 px-3 py-1.5 text-xs">
                <span className={it.checked ? 'line-through text-[var(--ink-muted)]' : 'text-brown-700'}>
                  {it.label} {it.quantity ? `· ${it.quantity}` : ''}
                </span>
                <span className="text-[10px] text-[var(--ink-muted)]">{it.category}</span>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* Proactive Expiry Alert Banner */}
      {expiringItems.length > 0 ? (
        <div
          role="status"
          className="glass-chrome flex items-center gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-brown-700"
        >
          <AlertTriangle size={15} className="shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            <strong className="font-semibold">
              {expiringItems.length} {expiringItems.length === 1 ? 'item' : 'items'}
            </strong>{' '}
            expired or expiring within {GROCERY_EXPIRY_WARN_DAYS} days:{' '}
            {expiringItems
              .slice(0, 3)
              .map((x) => `${x.item.label} (${x.status?.label})`)
              .join(', ')}
            {expiringItems.length > 3 ? ` +${expiringItems.length - 3} more` : ''}
          </span>
        </div>
      ) : null}

      {/* Roomy, clean category filter chips with live counts */}
      <div role="tablist" aria-label="Grocery categories" className="flex flex-wrap gap-2">
        {filterTabs.map((cat) => {
          const active = filter === cat
          const count = cat === 'All' ? scoped.length : scoped.filter((g) => g.category === cat).length
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(cat)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-all cursor-pointer',
                active
                  ? 'pill-active shadow-soft'
                  : 'border border-cream-300/60 bg-cream-50/55 text-brown-600 hover:bg-cream-50 hover:text-brown-700',
              )}
            >
              <span>{cat}</span>
              {count > 0 ? (
                <span
                  className={cn(
                    'font-metric rounded-full px-1.5 text-[10px]',
                    active ? 'bg-white/20 text-current' : 'bg-cream-200/80 text-[var(--ink-muted)]',
                  )}
                >
                  {count}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        <Card className="rounded-2xl p-6 lg:col-span-8">
          {visible.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--ink-muted)]">
              {tab === 'pantry'
                ? 'Your pantry is empty. Move bought groceries here to track expiry dates.'
                : 'Your grocery list is empty. Add your next kitchen run on the right.'}
            </p>
          ) : (
            <div className="divide-y divide-cream-300/55">
              {visible.map((item) => {
                const status =
                  tab === 'pantry' || !item.checked
                    ? getExpiryStatus(item.expiryDate, todayKey, GROCERY_EXPIRY_WARN_DAYS)
                    : null
                return (
                  <div key={item.id} className="group flex items-center gap-3 py-3">
                    {tab === 'list' ? (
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
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={cn(
                            'text-sm font-medium',
                            tab === 'list' && item.checked
                              ? 'line-through text-[var(--ink-muted)]'
                              : 'text-brown-700',
                          )}
                        >
                          {item.label}
                        </p>
                        {status ? (
                          <span
                            title={`Expires ${formatFullDate(item.expiryDate!)}`}
                            className={cn(
                              'font-metric rounded-full px-2 py-0.5 text-[10.5px] font-medium',
                              status.tone === 'expired'
                                ? 'status-danger'
                                : status.tone === 'soon'
                                  ? 'status-warn'
                                  : 'bg-cream-200/80 text-[var(--ink-muted)]',
                            )}
                          >
                            {status.tone === 'safe'
                              ? `Exp ${formatFullDate(item.expiryDate!)}`
                              : status.label}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {item.category}
                        {item.quantity ? ` · ${item.quantity}` : ''}
                      </p>
                    </div>

                    {tab === 'list' ? (
                      <button
                        type="button"
                        onClick={() => actions.moveGroceryToPantry(item.id)}
                        title="Move to Pantry"
                        aria-label={`Move ${item.label} to Pantry`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-medium text-[var(--accent-deep)] hover:opacity-85 cursor-pointer"
                      >
                        <PackagePlus size={12} />
                        <span className="hidden sm:inline">Pantry</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => actions.restockGroceryFromPantry(item.id)}
                        title="Restock on shopping list"
                        aria-label={`Restock ${item.label}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-medium text-[var(--accent-deep)] hover:opacity-85 cursor-pointer"
                      >
                        <RotateCcw size={12} />
                        <span className="hidden sm:inline">Restock</span>
                      </button>
                    )}

                    <button
                      type="button"
                      aria-label={`Remove ${item.label}`}
                      onClick={() => actions.removeGrocery(item.id)}
                      className="rounded-lg p-1.5 text-[var(--ink-muted)] opacity-70 hover:bg-pink-100 hover:text-brown-700 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Card className="h-fit rounded-2xl p-6 lg:col-span-4">
          <h2 className="font-serif text-lg font-medium text-brown-700">
            {tab === 'pantry' ? 'Add to pantry' : 'Add item'}
          </h2>
          <form onSubmit={handleAdd} className="mt-4 space-y-3">
            <input
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Coriander, Paneer, Oats"
              maxLength={80}
              className="h-10 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
            />
            {expirySuggestion && !expiryDate ? (
              <button
                type="button"
                onClick={() => {
                  setExpiryDate(expirySuggestion.expiryDate)
                  setCategory(expirySuggestion.category)
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-medium text-[var(--accent-deep)] hover:opacity-85 cursor-pointer"
              >
                Use {expirySuggestion.days}d default ({formatFullDate(expirySuggestion.expiryDate)})
              </button>
            ) : null}
            <input
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Quantity (e.g. 500 g, 2 packs)"
              maxLength={40}
              className="h-10 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GroceryCategory)}
              aria-label="Grocery category"
              className="h-10 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
            >
              {GROCERY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
              Expiration date (optional)
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
              />
            </label>
            <Button type="submit" className="h-10 w-full rounded-xl pill-active hover:opacity-90">
              <Plus size={15} /> {tab === 'pantry' ? 'Save to pantry' : 'Add to list'}
            </Button>
          </form>
        </Card>
      </div>

      {/* Paste Receipt Text -> Pantry Parser Modal */}
      <Modal
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        title="Pantry from receipt text"
        subtitle="Paste a Blinkit, Zepto, Instamart, or WhatsApp grocery list — we detect quantities and default expiries."
      >
        <div className="space-y-3">
          <textarea
            rows={5}
            value={receiptText}
            onChange={(e) => setReceiptText(e.target.value)}
            placeholder={'Amul Milk 1L ₹68\nFresh Paneer 200g ₹95\nCoriander bunch ₹20'}
            className="w-full rounded-2xl border border-cream-300/80 bg-cream-50/80 p-3 text-xs text-brown-700"
          />
          {parsedReceipt.length > 0 ? (
            <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl bg-cream-200/45 p-2.5 text-xs">
              {parsedReceipt.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-brown-700">
                    {p.label} {p.quantity ? `(${p.quantity})` : ''}
                  </span>
                  <span className="shrink-0 text-[10.5px] text-[var(--ink-muted)]">
                    {p.expiryDate ? `exp ${p.expiryDate}` : p.category}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setReceiptOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" disabled={parsedReceipt.length === 0} onClick={handleImportReceipt}>
              Add {parsedReceipt.length} to Pantry
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
