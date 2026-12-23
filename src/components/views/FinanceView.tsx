import { Pencil, PiggyBank, Plus, Trash2, X } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { formatFullDate, formatINR } from '@/lib/format'
import { useSanctuary } from '@/store/SanctuaryContext'
import { PageHeader } from './PageHeader'

export function FinanceView() {
  const { state, actions } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [kind, setKind] = useState<'saving' | 'expense'>('saving')
  const [category, setCategory] = useState('Savings')
  const [editingTarget, setEditingTarget] = useState(false)
  const [targetInput, setTargetInput] = useState(String(state.savingsTarget))

  const totalSaved = state.finance
    .filter((f) => f.kind === 'saving')
    .reduce((sum, f) => sum + f.amount, 0)
  const totalSpent = state.finance
    .filter((f) => f.kind === 'expense')
    .reduce((sum, f) => sum + f.amount, 0)
  const pct = Math.min(100, Math.round((totalSaved / Math.max(1, state.savingsTarget)) * 100))

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const parsed = Number(amount)
    if (!label.trim() || !Number.isFinite(parsed) || parsed <= 0) return
    actions.addFinanceEntry({ label, amount: parsed, kind, category })
    setLabel('')
    setAmount('')
  }

  function handleSaveTarget(e: FormEvent) {
    e.preventDefault()
    const parsed = Number(targetInput)
    if (Number.isFinite(parsed) && parsed >= 1) {
      actions.setSavingsTarget(parsed)
      actions.notify('Target updated', `Savings goal set to ${formatINR(parsed)}.`, 'sage')
    }
    setEditingTarget(false)
  }

  return (
    <div ref={rootRef}>
      <div data-motion="reveal">
      <PageHeader
        title="Mindful Finance"
        subtitle="Track rupees gently — no spreadsheets, no guilt."
        action={
          <Button variant="soft" onClick={actions.incrementNoSpendStreak}>
            <PiggyBank size={15} /> Log no-spend day ({state.noSpendStreak}d)
          </Button>
        }
      />
      </div>

      <div className="grid grid-cols-12 gap-5">
        <Card className="col-span-12 sm:col-span-6 lg:col-span-4">
          <div className="flex items-start justify-between gap-2">
            <CardSubtitle>Saved so far</CardSubtitle>
            <button
              type="button"
              onClick={() => {
                setTargetInput(String(state.savingsTarget))
                setEditingTarget((v) => !v)
              }}
              aria-label={editingTarget ? 'Cancel editing goal' : 'Edit savings goal'}
              title={editingTarget ? 'Cancel' : 'Edit goal'}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--accent-deep)] transition-colors hover:bg-cream-200/70 cursor-pointer"
            >
              {editingTarget ? <X size={14} /> : <Pencil size={13} />}
            </button>
          </div>
          <p className="font-metric mt-1 text-3xl font-semibold text-brown-700">{formatINR(totalSaved)}</p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-cream-200">
            <div className="h-full rounded-full bg-[var(--accent-main)]" style={{ width: `${pct}%` }} />
          </div>
          {editingTarget ? (
            <form onSubmit={handleSaveTarget} className="mt-2.5 flex gap-2">
              <input
                type="number"
                min={1}
                step={100}
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                aria-label="Savings target in rupees"
                className="w-full rounded-xl border border-cream-300 bg-cream-100 px-2.5 py-1 text-xs"
              />
              <Button type="submit" size="sm">
                Save
              </Button>
            </form>
          ) : (
            <p className="mt-1.5 text-xs text-brown-500/80">
              {pct}% of {formatINR(state.savingsTarget)} target
            </p>
          )}
        </Card>

        <Card className="col-span-12 sm:col-span-6 lg:col-span-4">
          <CardSubtitle>Mindful spending logged</CardSubtitle>
          <p className="font-metric mt-1 text-3xl font-semibold text-brown-700">{formatINR(totalSpent)}</p>
          <p className="mt-3 text-xs text-brown-500/80">
            {state.finance.filter((f) => f.kind === 'expense').length} recent entries
          </p>
        </Card>

        <Card className="col-span-12 lg:col-span-4">
          <CardSubtitle>No-spend streak</CardSubtitle>
          <p className="font-metric mt-1 text-3xl font-semibold text-brown-700">{state.noSpendStreak} days</p>
          <p className="mt-3 text-xs text-brown-500/80">Every quiet day builds freedom.</p>
        </Card>

        <Card className="col-span-12 lg:col-span-7">
          <CardTitle>Recent ledger</CardTitle>
          <div className="mt-4 divide-y divide-cream-300/60">
            {state.finance.length === 0 ? (
              <p className="py-8 text-center text-sm text-brown-500/80">
                No entries yet. Log your first saving or expense in rupees on the right.
              </p>
            ) : null}
            {state.finance.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-brown-700">{entry.label}</p>
                  <p className="text-xs text-brown-500/75">
                    {formatFullDate(entry.date)} · {entry.category}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`font-metric text-sm font-semibold ${
                      entry.kind === 'saving' ? 'text-[var(--accent-deep)]' : 'text-brown-600'
                    }`}
                  >
                    {entry.kind === 'saving' ? '+' : '-'}
                    {formatINR(entry.amount)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${entry.label}`}
                    onClick={() => actions.removeFinanceEntry(entry.id)}
                    className="rounded-lg p-1.5 text-brown-400 hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="col-span-12 h-fit lg:col-span-5">
          <CardTitle>Add entry</CardTitle>
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <input
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Emergency fund or Groceries"
              maxLength={100}
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as 'saving' | 'expense')}
                className="rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
              >
                <option value="saving">Saving (+15 XP)</option>
                <option value="expense">Expense</option>
              </select>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Amount (₹)"
                className="rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
              />
            </div>
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category (e.g. SIP, Travel, Food)"
              maxLength={40}
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <Button type="submit" className="w-full">
              <Plus size={15} /> Save entry
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
