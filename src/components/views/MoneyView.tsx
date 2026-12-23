import gsap from 'gsap'
import { Check, ChevronLeft, ChevronRight, PiggyBank, Plus, Trash2 } from 'lucide-react'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { computeLocalMoneyKpis } from '@/lib/finoraKpis'
import { prefersReducedMotion } from '@/lib/motion'
import {
  addDaysToDateKey,
  formatFullDate,
  formatINR,
  formatMonthYear,
  formatOrdinalDay,
  formatShortDate,
  formatYearMonthKey,
  getWeekRange,
} from '@/lib/format'
import { getLocalDateKey } from '@/lib/gamification'
import { MONEY_CATEGORIES } from '@/lib/validation'
import { cn } from '@/lib/utils'
import { useAuth } from '@/store/AuthContext'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { MoneyCategory } from '@/types'
import { FinoraKpiBoard } from './FinoraKpiBoard'
import { CashflowPaceBar } from './CashflowPaceBar'

const WeeklySpendingChart = lazy(() =>
  import('./WeeklySpendingChart').then((m) => ({ default: m.WeeklySpendingChart })),
)

const CATEGORY_COLORS: Record<MoneyCategory, string> = {
  Groceries: '#5c9164',
  Rent: '#3b82b6',
  'Petrol & Travel': '#d98a4e',
  'Bills & EMI': '#8565b8',
  'Fun & Eating Out': '#d9a441',
  Clothes: '#cf6f94',
  Other: '#7b808c',
}

export function MoneyView() {
  const { state, actions } = useSanctuary()
  const { user } = useAuth()
  const [source, setSource] = useState<'finora' | 'local'>(() => (user ? 'finora' : 'local'))
  const rootRef = useRef<HTMLDivElement | null>(null)
  const balanceRef = useRef<HTMLParagraphElement | null>(null)
  const prevBalanceRef = useRef(0)
  const categoryBarRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [today] = useState(() => new Date())
  const todayKey = getLocalDateKey(today)

  const [mode, setMode] = useState<'month' | 'week'>('month')
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [weekAnchor, setWeekAnchor] = useState(todayKey)

  // Quick Spending logger state
  const [amountInput, setAmountInput] = useState('')
  const [labelInput, setLabelInput] = useState('')
  const [dateInput, setDateInput] = useState(todayKey)
  const [kindInput, setKindInput] = useState<'expense' | 'saving'>('expense')
  const [catInput, setCatInput] = useState<MoneyCategory>('Groceries')

  // Income edit modal
  const [incomeModal, setIncomeModal] = useState(false)
  const [incomeDraft, setIncomeDraft] = useState(String(state.money.monthlyIncomeInr || ''))

  // Bill modal
  const [billModal, setBillModal] = useState(false)
  const [billTitle, setBillTitle] = useState('')
  const [billCat, setBillCat] = useState<MoneyCategory>('Bills & EMI')
  const [billAmount, setBillAmount] = useState('')
  const [billDue, setBillDue] = useState('5')

  // Merged Savings Target & No-spend streak (from classic Finance)
  const [targetModal, setTargetModal] = useState(false)
  const [targetDraft, setTargetDraft] = useState(String(state.savingsTarget))
  const allTimeSaved = state.finance
    .filter((f) => f.kind === 'saving')
    .reduce((sum, f) => sum + f.amount, 0)
  const savingsGoalPct = Math.min(
    100,
    Math.round((allTimeSaved / Math.max(1, state.savingsTarget)) * 100),
  )

  const monthDate = new Date(viewYear, viewMonth, 1)
  const yearMonthKey = formatYearMonthKey(monthDate)
  const monthLabel = formatMonthYear(monthDate)
  const weekRange = getWeekRange(weekAnchor)

  // Entries strictly filtered to active window
  const monthEntries = state.finance.filter((f) => f.date.startsWith(yearMonthKey))
  const weekEntries = state.finance.filter(
    (f) => f.date >= weekRange.startKey && f.date <= weekRange.endKey,
  )
  const scopedEntries = mode === 'month' ? monthEntries : weekEntries

  const monthExpenses = monthEntries
    .filter((f) => f.kind === 'expense')
    .reduce((sum, f) => sum + f.amount, 0)
  const monthSavings = monthEntries
    .filter((f) => f.kind === 'saving')
    .reduce((sum, f) => sum + f.amount, 0)

  const paidBills = state.money.bills.filter((b) => b.paidMonths.includes(yearMonthKey))
  const paidBillsTotal = paidBills.reduce((sum, b) => sum + b.amountInr, 0)
  const allBillsTotal = state.money.bills.reduce((sum, b) => sum + b.amountInr, 0)

  // Non-double-counting formula: checking a bill toggles paidMonths only (no duplicate FinanceEntry).
  const monthOutflow = monthExpenses + paidBillsTotal
  const income = state.money.monthlyIncomeInr
  const leftThisMonth = income - monthOutflow
  const localKpis = computeLocalMoneyKpis(
    {
      month: yearMonthKey,
      income,
      monthOutflow,
      allBillsTotal,
      totalSaved: allTimeSaved,
    },
    today,
  )
  const billsRemaining = Math.max(0, allBillsTotal - paidBillsTotal)
  const billsLoadTone =
    localKpis.billsLoadPct === null
      ? 'bg-cream-200/80 text-[var(--ink-muted)]'
      : localKpis.billsLoadPct > 45
        ? 'status-danger'
        : localKpis.billsLoadPct >= 30
          ? 'status-warn'
          : 'status-accent'
  const runwayTone =
    localKpis.emergencyRunwayMonths === null
      ? 'bg-cream-200/80 text-[var(--ink-muted)]'
      : localKpis.emergencyRunwayMonths >= 6
        ? 'status-accent'
        : localKpis.emergencyRunwayMonths >= 3
          ? 'status-warn'
          : 'status-danger'
  const weekExpensesTotal = weekEntries
    .filter((f) => f.kind === 'expense')
    .reduce((sum, f) => sum + f.amount, 0)

  // Category totals (month expenses + paid bills combined)
  const categoryTotals: Record<MoneyCategory, number> = {
    Groceries: 0,
    Rent: 0,
    'Petrol & Travel': 0,
    'Bills & EMI': 0,
    'Fun & Eating Out': 0,
    Clothes: 0,
    Other: 0,
  }
  for (const entry of scopedEntries) {
    if (entry.kind !== 'expense') continue
    const key = MONEY_CATEGORIES.includes(entry.category as MoneyCategory)
      ? (entry.category as MoneyCategory)
      : 'Other'
    categoryTotals[key] += entry.amount
  }
  if (mode === 'month') {
    for (const bill of paidBills) {
      categoryTotals[bill.category] += bill.amountInr
    }
  }

  const barScaleDenom = Math.max(
    mode === 'month' ? income : weekExpensesTotal,
    mode === 'month' ? monthOutflow : weekExpensesTotal,
    1,
  )

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const weeklyBuckets = [
    { week: 'W1', start: 1, end: 7 },
    { week: 'W2', start: 8, end: 14 },
    { week: 'W3', start: 15, end: 21 },
    { week: 'W4', start: 22, end: 28 },
    { week: 'W5', start: 29, end: daysInMonth },
  ]
    .filter((b) => b.start <= daysInMonth)
    .map((bucket) => ({
      week: bucket.week,
      amount: monthEntries
        .filter((e) => {
          if (e.kind !== 'expense') return false
          const day = Number(e.date.slice(8, 10))
          return day >= bucket.start && day <= bucket.end
        })
        .reduce((sum, e) => sum + e.amount, 0),
    }))

  function shiftPeriod(delta: number) {
    if (mode === 'month') {
      const next = new Date(viewYear, viewMonth + delta, 1)
      setViewYear(next.getFullYear())
      setViewMonth(next.getMonth())
    } else {
      setWeekAnchor((cur) => addDaysToDateKey(cur, delta * 7))
    }
  }

  function handleAddExpense(e: FormEvent) {
    e.preventDefault()
    const amt = Number(amountInput)
    if (!Number.isFinite(amt) || amt <= 0) return
    actions.addFinanceEntry({
      label: labelInput.trim() || catInput,
      amount: amt,
      kind: kindInput,
      category: catInput,
      date: dateInput,
    })
    setAmountInput('')
    setLabelInput('')
  }

  function handleSaveIncome(e: FormEvent) {
    e.preventDefault()
    const amt = Number(incomeDraft)
    if (Number.isFinite(amt) && amt >= 0) {
      actions.setMonthlyIncomeInr(amt)
    }
    setIncomeModal(false)
  }

  function handleAddBill(e: FormEvent) {
    e.preventDefault()
    const amt = Number(billAmount)
    if (!billTitle.trim() || !Number.isFinite(amt) || amt <= 0) return
    actions.addRecurringBill({
      title: billTitle,
      category: billCat,
      amountInr: amt,
      dueDay: Number(billDue) || 1,
    })
    setBillTitle('')
    setBillAmount('')
    setBillModal(false)
  }

  const maxCatValue = Math.max(...Object.values(categoryTotals), 1)
  const activeHeroAmount = mode === 'month' ? leftThisMonth : weekExpensesTotal

  useEffect(() => {
    const el = balanceRef.current
    if (!el) return
    if (prefersReducedMotion()) {
      el.textContent = formatINR(activeHeroAmount)
      prevBalanceRef.current = activeHeroAmount
      return
    }
    const counter = { val: prevBalanceRef.current }
    const tween = gsap.to(counter, {
      val: activeHeroAmount,
      duration: 0.55,
      ease: 'power2.out',
      onUpdate: () => {
        prevBalanceRef.current = counter.val
        el.textContent = formatINR(Math.round(counter.val))
      },
      onComplete: () => {
        el.textContent = formatINR(activeHeroAmount)
        prevBalanceRef.current = activeHeroAmount
      },
    })
    return () => {
      tween.kill()
    }
  }, [activeHeroAmount, mode, income])

  useLayoutEffect(() => {
    const bar = categoryBarRef.current
    if (!bar || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        bar,
        { scaleX: 0, transformOrigin: 'left center' },
        { scaleX: 1, duration: 0.65, ease: 'power2.out', clearProps: 'transform' },
      )
    })
    return () => ctx.revert()
  }, [mode, yearMonthKey, weekAnchor])

  return (
    <div
      ref={rootRef}
      className="space-y-4 sm:space-y-5"
    >
      {/* Header controls: Source toggle + Month | Week + Period stepper */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1" data-motion="reveal">
        <div className="flex flex-wrap items-center gap-3">
          {source === 'local' ? (
            <div
              role="tablist"
              aria-label="Money timeframe"
              className="glass-chrome inline-flex gap-1 rounded-full p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'month'}
                onClick={() => setMode('month')}
                className={cn(
                  'rounded-full px-3.5 py-1 text-xs font-medium cursor-pointer',
                  mode === 'month' ? 'pill-active' : 'text-brown-600',
                )}
              >
                Month
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'week'}
                onClick={() => setMode('week')}
                className={cn(
                  'rounded-full px-3.5 py-1 text-xs font-medium cursor-pointer',
                  mode === 'week' ? 'pill-active' : 'text-brown-600',
                )}
              >
                Week
              </button>
            </div>
          ) : null}

          <button
            type="button"
            aria-label="Previous period"
            onClick={() => shiftPeriod(-1)}
            className="glass-chrome flex h-8 w-8 items-center justify-center rounded-full text-brown-600 cursor-pointer"
          >
            <ChevronLeft size={15} />
          </button>
          <h1 className="font-serif text-2xl font-medium text-brown-700 sm:text-3xl">
            {source === 'finora' || mode === 'month'
              ? monthLabel
              : `${formatShortDate(weekRange.startKey)} – ${formatShortDate(weekRange.endKey)}`}
          </h1>
          <button
            type="button"
            aria-label="Next period"
            onClick={() => shiftPeriod(1)}
            className="glass-chrome flex h-8 w-8 items-center justify-center rounded-full text-brown-600 cursor-pointer"
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Money data source"
          className="glass-chrome inline-flex gap-1 rounded-full p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={source === 'finora'}
            onClick={() => {
              setMode('month')
              setSource('finora')
            }}
            className={cn(
              'rounded-full px-3.5 py-1 text-xs font-medium cursor-pointer',
              source === 'finora' ? 'pill-active' : 'text-brown-600',
            )}
          >
            Finora KPIs
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={source === 'local'}
            onClick={() => setSource('local')}
            className={cn(
              'rounded-full px-3.5 py-1 text-xs font-medium cursor-pointer',
              source === 'local' ? 'pill-active' : 'text-brown-600',
            )}
          >
            Local Tracker
          </button>
        </div>
      </div>

      {source === 'finora' ? (
        <FinoraKpiBoard
          yearMonthKey={yearMonthKey}
          monthDate={monthDate}
          signedIn={Boolean(user)}
          onSwitchToLocal={() => setSource('local')}
        />
      ) : (
        <>
      {/* Top Overview Card with giant ₹ balance & segmented category bar */}
      <div data-motion="reveal">
        <Card className="p-6 sm:p-7">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              {mode === 'month' ? 'Left this month' : 'Spent this week'}
            </p>
            {mode === 'month' ? (
              income === 0 ? (
                <div className="mt-1">
                  <p className="font-metric text-3xl font-semibold text-brown-700">₹0</p>
                  <button
                    type="button"
                    onClick={() => {
                      setIncomeDraft('')
                      setIncomeModal(true)
                    }}
                    className="mt-1 text-xs font-medium text-[var(--accent-deep)] underline underline-offset-4 cursor-pointer"
                  >
                    Set monthly income
                  </button>
                </div>
              ) : (
                <>
                  <p
                    ref={balanceRef}
                    className={cn(
                      'font-metric mt-1 text-4xl font-semibold sm:text-5xl',
                      leftThisMonth < 0 ? 'text-rose-700 dark:text-rose-300' : 'text-brown-700',
                    )}
                  >
                    {formatINR(leftThisMonth)}
                  </p>
                  <p className="font-metric mt-1.5 text-xs text-[var(--ink-muted)]">
                    {leftThisMonth < 0
                      ? `Over by ${formatINR(Math.abs(leftThisMonth))} · `
                      : ''}
                    Income {formatINR(income)} − spent {formatINR(monthOutflow)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                    {localKpis.savingsRatePct !== null ? (
                      <span className="font-metric text-[var(--ink-muted)]">
                        Savings rate:{' '}
                        <span className="font-semibold text-[var(--accent-deep)]">
                          {localKpis.savingsRatePct.toFixed(1)}%
                        </span>
                      </span>
                    ) : null}
                    {localKpis.dailySafeSpend !== null ? (
                      <span
                        className={cn(
                          'font-metric rounded-full px-2.5 py-0.5 font-medium',
                          localKpis.dailySafeSpend >= 0 ? 'status-accent' : 'status-danger',
                        )}
                      >
                        {localKpis.dailySafeSpend >= 0
                          ? `${formatINR(localKpis.dailySafeSpend)}/day safe`
                          : `${formatINR(Math.abs(localKpis.dailySafeSpend))}/day over`}{' '}
                        ({localKpis.daysLeftInMonth}d left)
                      </span>
                    ) : null}
                  </div>
                  <CashflowPaceBar
                    yearMonthKey={yearMonthKey}
                    income={income}
                    spent={monthOutflow}
                  />
                </>
              )
            ) : (
              <>
                <p
                  ref={balanceRef}
                  className="font-metric mt-1 text-4xl font-semibold text-brown-700 sm:text-5xl"
                >
                  {formatINR(weekExpensesTotal)}
                </p>
                <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                  Switch to Month for full budget &amp; bills
                </p>
              </>
            )}
          </div>

          <div className="space-y-4 lg:col-span-8">
            {/* Summary Bucket Tiles */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => {
                  setIncomeDraft(String(income || ''))
                  setIncomeModal(true)
                }}
                className="rounded-2xl border border-cream-300/70 bg-cream-50/60 p-3 text-left transition-colors hover:bg-cream-50 cursor-pointer"
              >
                <p className="text-[11px] text-[var(--ink-muted)]">Income</p>
                <p className="font-metric mt-0.5 text-base font-semibold text-brown-700">
                  {formatINR(income)}
                </p>
              </button>
              <div className="rounded-2xl border border-cream-300/70 bg-cream-50/60 p-3">
                <p className="text-[11px] text-[var(--ink-muted)]">Savings</p>
                <p className="font-metric mt-0.5 text-base font-semibold text-[var(--accent-deep)]">
                  {formatINR(monthSavings)}
                </p>
              </div>
              <div className="rounded-2xl border border-cream-300/70 bg-cream-50/60 p-3">
                <p className="text-[11px] text-[var(--ink-muted)]">Bills</p>
                <p className="font-metric mt-0.5 text-base font-semibold text-brown-700">
                  {formatINR(allBillsTotal)}
                </p>
              </div>
              <div className="rounded-2xl border border-cream-300/70 bg-cream-50/60 p-3">
                <p className="text-[11px] text-[var(--ink-muted)]">Spending</p>
                <p className="font-metric mt-0.5 text-base font-semibold text-brown-700">
                  {formatINR(mode === 'month' ? monthExpenses : weekExpensesTotal)}
                </p>
              </div>
            </div>

            {/* Single Segmented Horizontal Category Bar */}
            <div>
              <div ref={categoryBarRef} className="flex h-4 w-full overflow-hidden rounded-full bg-cream-200/80">
                {MONEY_CATEGORIES.map((cat) => {
                  const val = categoryTotals[cat]
                  if (val <= 0) return null
                  const widthPct = Math.min(100, (val / barScaleDenom) * 100)
                  return (
                    <div
                      key={cat}
                      title={`${cat}: ${formatINR(val)}`}
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: CATEGORY_COLORS[cat],
                      }}
                    />
                  )
                })}
                {mode === 'month' && leftThisMonth > 0 ? (
                  <div
                    title={`Left: ${formatINR(leftThisMonth)}`}
                    style={{
                      width: `${Math.min(100, (leftThisMonth / barScaleDenom) * 100)}%`,
                      backgroundColor: 'rgba(130,136,150,0.22)',
                    }}
                  />
                ) : null}
              </div>

              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-brown-600">
                {MONEY_CATEGORIES.filter((cat) => categoryTotals[cat] > 0).map((cat) => (
                  <span key={cat} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                    />
                    {cat}{' '}
                    <span className="font-metric font-medium">{formatINR(categoryTotals[cat])}</span>
                  </span>
                ))}
                {mode === 'month' && income > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-[var(--ink-muted)]">
                    <span className="h-2 w-2 rounded-full bg-cream-300" />
                    Left{' '}
                    <span className="font-metric font-medium">
                      {formatINR(Math.max(0, leftThisMonth))}
                    </span>
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Merged Savings Target & No-spend streak */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-cream-300/60 pt-4">
          <div className="min-w-[200px] flex-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-brown-700">
                Savings target · <span className="font-metric">{formatINR(allTimeSaved)}</span> of{' '}
                <button
                  type="button"
                  onClick={() => {
                    setTargetDraft(String(state.savingsTarget))
                    setTargetModal(true)
                  }}
                  className="font-metric font-semibold text-[var(--accent-deep)] underline underline-offset-2 cursor-pointer"
                >
                  {formatINR(state.savingsTarget)}
                </button>
              </span>
              <span className="font-metric text-[var(--ink-muted)]">{savingsGoalPct}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-cream-200">
              <div
                className="h-full rounded-full bg-[var(--accent-main)] transition-[width] duration-500 ease-out"
                style={{ width: `${savingsGoalPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {localKpis.billsLoadPct !== null ? (
              <span className={cn('font-metric rounded-full px-2.5 py-0.5 text-[11px] font-medium', billsLoadTone)}>
                Bills {localKpis.billsLoadPct.toFixed(1)}% of income
              </span>
            ) : null}
            {localKpis.emergencyRunwayMonths !== null ? (
              <span className={cn('font-metric rounded-full px-2.5 py-0.5 text-[11px] font-medium', runwayTone)}>
                {localKpis.emergencyRunwayMonths.toFixed(1)} mo runway
              </span>
            ) : null}
            {state.money.bills.length > 0 ? (
              <span className="font-metric rounded-full bg-cream-200/80 px-2.5 py-0.5 text-[11px] text-[var(--ink-muted)]">
                {paidBills.length}/{state.money.bills.length} bills paid · {formatINR(billsRemaining)} due
              </span>
            ) : null}
            <Button variant="soft" size="sm" onClick={actions.incrementNoSpendStreak}>
              <PiggyBank size={14} /> No-spend day ({state.noSpendStreak}d)
            </Button>
          </div>
        </div>
      </Card>
      </div>

      {/* 3-Column Money Grid */}
      <div data-motion="stagger" className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        {/* Left: Quick Spending Logger + Entries */}
        <Card className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-medium text-brown-700">Spending</h2>
            <span className="font-metric text-xs text-[var(--ink-muted)]">
              {formatINR(mode === 'month' ? monthExpenses : weekExpensesTotal)}
            </span>
          </div>

          <form onSubmit={handleAddExpense} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="₹0"
                aria-label="Amount in rupees"
                className="font-metric rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2 text-sm font-semibold"
              />
              <input
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                placeholder="What for (optional)"
                maxLength={100}
                className="rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                aria-label="Entry date"
                className="rounded-2xl border border-cream-300 bg-cream-50/80 px-3 py-2 text-xs"
              />
              <select
                value={kindInput}
                onChange={(e) => setKindInput(e.target.value as 'expense' | 'saving')}
                aria-label="Entry type"
                className="rounded-2xl border border-cream-300 bg-cream-50/80 px-3 py-2 text-xs"
              >
                <option value="expense">Expense</option>
                <option value="saving">Saving (+15 XP)</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {MONEY_CATEGORIES.map((cat) => {
                const active = catInput === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCatInput(cat)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                      active
                        ? 'pill-active shadow-soft'
                        : 'border border-cream-300/70 bg-cream-50/60 text-brown-600 hover:bg-cream-50',
                    )}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                    />
                    {cat}
                  </button>
                )
              })}
            </div>

            <Button type="submit" className="w-full pill-active hover:opacity-90 rounded-full">
              Add {kindInput === 'saving' ? 'saving' : 'expense'}
            </Button>
          </form>

          <div className="divide-y divide-cream-300/60 border-t border-cream-300/60 pt-2">
            {scopedEntries.length === 0 ? (
              <p className="py-4 text-center text-xs text-[var(--ink-muted)]">
                No entries in this {mode} yet.
              </p>
            ) : (
              scopedEntries.slice(0, 12).map((entry) => (
                <div key={entry.id} className="group flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-brown-700">{entry.label}</p>
                    <p className="font-metric text-[10px] text-[var(--ink-muted)]">
                      {formatFullDate(entry.date)} · {entry.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'font-metric text-xs font-semibold',
                        entry.kind === 'saving' ? 'text-[var(--accent-deep)]' : 'text-brown-700',
                      )}
                    >
                      {entry.kind === 'saving' ? '+' : ''}
                      {formatINR(entry.amount)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${entry.label}`}
                      onClick={() => actions.removeFinanceEntry(entry.id)}
                      className="rounded p-1 text-[var(--ink-muted)] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Middle: Monthly Bills */}
        <Card className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-medium text-brown-700">Monthly bills</h2>
            <div className="flex items-center gap-2">
              <span className="font-metric text-xs text-[var(--ink-muted)]">
                {paidBills.length}/{state.money.bills.length} paid · {formatINR(allBillsTotal)}
              </span>
              <button
                type="button"
                aria-label="Add monthly bill"
                onClick={() => setBillModal(true)}
                className="pill-active flex h-6 w-6 items-center justify-center rounded-full shadow-soft cursor-pointer"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>

          <div className="divide-y divide-cream-300/60">
            {state.money.bills.length === 0 ? (
              <p className="py-10 text-center text-xs text-[var(--ink-muted)]">
                Add recurring bills like rent, electricity, Wi-Fi, or SIP/EMI. Checking a bill updates this month without double-counting.
              </p>
            ) : (
              state.money.bills
                .slice()
                .sort((a, b) => a.dueDay - b.dueDay)
                .map((bill) => {
                  const paid = bill.paidMonths.includes(yearMonthKey)
                  return (
                    <div key={bill.id} className="group flex items-center gap-2.5 py-2.5">
                      <button
                        type="button"
                        aria-pressed={paid}
                        aria-label={`Mark ${bill.title} ${paid ? 'unpaid' : 'paid'}`}
                        onClick={() => actions.toggleBillPaidForMonth(bill.id, yearMonthKey)}
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer',
                          paid
                            ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-fg)]'
                            : 'border-cream-300 bg-cream-50',
                        )}
                      >
                        {paid ? <Check size={11} strokeWidth={3} /> : null}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            'truncate text-sm font-medium',
                            paid ? 'line-through text-[var(--ink-muted)]' : 'text-brown-700',
                          )}
                        >
                          {bill.title}
                        </p>
                        <p className="text-[11px] text-[var(--ink-muted)]">
                          {bill.category} · Due {formatOrdinalDay(bill.dueDay)}
                        </p>
                      </div>
                      <span className="font-metric text-xs font-semibold text-brown-700">
                        {formatINR(bill.amountInr)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete bill ${bill.title}`}
                        onClick={() => actions.removeRecurringBill(bill.id)}
                        className="rounded p-1 text-[var(--ink-muted)] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )
                })
            )}
          </div>
        </Card>

        {/* Right: Where it went + Spending by week */}
        <div className="flex flex-col gap-4 lg:col-span-4 lg:gap-5">
          <Card>
            <h2 className="font-serif text-lg font-medium text-brown-700">Where it went</h2>
            <div className="mt-3 space-y-2.5">
              {MONEY_CATEGORIES.map((cat) => {
                const val = categoryTotals[cat]
                const pct = Math.round((val / maxCatValue) * 100)
                return (
                  <div key={cat}>
                    <div className="flex justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-brown-700">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                        />
                        {cat}
                      </span>
                      <span className="font-metric font-medium text-[var(--ink-muted)]">
                        {formatINR(val)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-cream-200/80">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${val > 0 ? Math.max(4, pct) : 0}%`,
                          backgroundColor: CATEGORY_COLORS[cat],
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>

          <Card>
            <h2 className="font-serif text-lg font-medium text-brown-700">Spending by week</h2>
            <p className="text-xs text-[var(--ink-muted)]">{monthLabel}</p>
            <div className="mt-2">
              {monthExpenses === 0 ? (
                <p className="py-10 text-center text-xs text-[var(--ink-muted)]">
                  Add an expense to see weekly trends.
                </p>
              ) : (
                <Suspense
                  fallback={<div className="h-44 w-full animate-pulse rounded-2xl bg-cream-200/60" />}
                >
                  <WeeklySpendingChart data={weeklyBuckets} />
                </Suspense>
              )}
            </div>
          </Card>
        </div>
      </div>
        </>
      )}

      {/* Income Modal */}
      <Modal open={incomeModal} onClose={() => setIncomeModal(false)} title="Monthly income (₹)">
        <form onSubmit={handleSaveIncome} className="space-y-3">
          <input
            type="number"
            min={0}
            step={100}
            required
            value={incomeDraft}
            onChange={(e) => setIncomeDraft(e.target.value)}
            placeholder="e.g. 85000"
            className="font-metric w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-base font-semibold"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIncomeModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save income</Button>
          </div>
        </form>
      </Modal>

      {/* Add Bill Modal */}
      <Modal open={billModal} onClose={() => setBillModal(false)} title="Add recurring monthly bill">
        <form onSubmit={handleAddBill} className="space-y-3">
          <input
            required
            value={billTitle}
            onChange={(e) => setBillTitle(e.target.value)}
            placeholder="e.g. Rent, Wi-Fi, Electricity, SIP"
            maxLength={100}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              type="number"
              min="1"
              step="0.01"
              value={billAmount}
              onChange={(e) => setBillAmount(e.target.value)}
              placeholder="Amount (₹)"
              className="font-metric rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
            />
            <input
              type="number"
              min={1}
              max={31}
              value={billDue}
              onChange={(e) => setBillDue(e.target.value)}
              placeholder="Due day (1–31)"
              aria-label="Due day of month"
              className="font-metric rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
            />
          </div>
          <select
            value={billCat}
            onChange={(e) => setBillCat(e.target.value as MoneyCategory)}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          >
            {MONEY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setBillModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save bill</Button>
          </div>
        </form>
      </Modal>

      {/* Savings Target Modal */}
      <Modal open={targetModal} onClose={() => setTargetModal(false)} title="Savings target (₹)">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const amt = Number(targetDraft)
            if (Number.isFinite(amt) && amt >= 1) {
              actions.setSavingsTarget(amt)
              actions.notify('Target updated', `Savings goal set to ${formatINR(amt)}.`, 'sage')
            }
            setTargetModal(false)
          }}
          className="space-y-3"
        >
          <input
            type="number"
            min={1}
            step={500}
            required
            value={targetDraft}
            onChange={(e) => setTargetDraft(e.target.value)}
            placeholder="e.g. 50000"
            className="font-metric w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-base font-semibold"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setTargetModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save target</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
