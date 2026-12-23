import gsap from 'gsap'
import {
  CreditCard,
  ExternalLink,
  Landmark,
  RefreshCw,
  ShieldCheck,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import {
  autoLinkFinoraByEmail,
  computeFinoraDerivedMetrics,
  fetchFinoraKpis,
  type FinoraAutoLinkResult,
  type FinoraKpiPayload,
} from '@/lib/finoraKpis'
import { formatFullDate, formatINR, formatMonthYear } from '@/lib/format'
import { prefersReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { sanitizeImageUrl } from '@/lib/validation'
import { CashflowPaceBar } from './CashflowPaceBar'

const DEFAULT_FINORA_URL = 'https://finora-tech-in.vercel.app/'
const SAFE_FINORA_URL = sanitizeImageUrl(import.meta.env.VITE_FINORA_URL || DEFAULT_FINORA_URL)

const CAT_COLORS = [
  '#5c9164',
  '#3b82b6',
  '#d98a4e',
  '#8565b8',
  '#d9a441',
  '#cf6f94',
  '#7b808c',
]

interface FinoraKpiBoardProps {
  yearMonthKey: string
  monthDate: Date
  signedIn: boolean
  onSwitchToLocal: () => void
  onLinkStatus?: (linked: boolean) => void
}

export function FinoraKpiBoard({
  yearMonthKey,
  monthDate,
  signedIn,
  onSwitchToLocal,
  onLinkStatus,
}: FinoraKpiBoardProps) {
  const [loading, setLoading] = useState(signedIn)
  const [error, setError] = useState('')
  const [payload, setPayload] = useState<FinoraKpiPayload | null>(null)
  const [linkStatus, setLinkStatus] = useState<FinoraAutoLinkResult['status'] | null>(null)
  const autoTriedRef = useRef(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const leftHeroRef = useRef<HTMLParagraphElement | null>(null)
  const prevLeftRef = useRef(0)

  const leftThisMonthTarget = payload?.linked ? payload.cashflow.leftThisMonth : null

  useEffect(() => {
    const el = leftHeroRef.current
    if (!el || leftThisMonthTarget === null) return
    if (prefersReducedMotion()) {
      el.textContent = formatINR(leftThisMonthTarget)
      prevLeftRef.current = leftThisMonthTarget
      return
    }
    const counter = { val: prevLeftRef.current }
    const tween = gsap.to(counter, {
      val: leftThisMonthTarget,
      duration: 0.65,
      ease: 'power2.out',
      onUpdate: () => {
        prevLeftRef.current = counter.val
        el.textContent = formatINR(counter.val)
      },
      onComplete: () => {
        el.textContent = formatINR(leftThisMonthTarget)
        prevLeftRef.current = leftThisMonthTarget
      },
    })
    return () => {
      tween.kill()
    }
  }, [leftThisMonthTarget])

  const load = useCallback(async (attemptAutoLink = false) => {
    if (!signedIn) {
      setPayload({ linked: false })
      setLoading(false)
      onLinkStatus?.(false)
      return
    }
    setLoading(true)
    setError('')
    let res = await fetchFinoraKpis(yearMonthKey)
    if (res.ok && res.data && !res.data.linked && attemptAutoLink) {
      const linkRes = await autoLinkFinoraByEmail()
      setLinkStatus(linkRes.status)
      if (linkRes.linked) {
        res = await fetchFinoraKpis(yearMonthKey)
      }
    }
    setLoading(false)
    if (!res.ok) {
      setError(res.error ?? 'Could not load Finora KPIs.')
      setPayload(null)
      return
    }
    setPayload(res.data ?? { linked: false })
    onLinkStatus?.(res.data?.linked === true)
  }, [signedIn, yearMonthKey, onLinkStatus])

  useEffect(() => {
    if (!signedIn) return
    let cancelled = false
    async function run() {
      let res = await fetchFinoraKpis(yearMonthKey)
      if (cancelled) return
      if (res.ok && res.data && !res.data.linked && !autoTriedRef.current) {
        autoTriedRef.current = true
        const linkRes = await autoLinkFinoraByEmail()
        if (cancelled) return
        setLinkStatus(linkRes.status)
        if (linkRes.linked) {
          res = await fetchFinoraKpis(yearMonthKey)
          if (cancelled) return
        }
      }
      if (!res.ok) {
        setError(res.error ?? 'Could not load Finora KPIs.')
        setPayload(null)
        setLoading(false)
        return
      }
      setError('')
      setPayload(res.data ?? { linked: false })
      setLoading(false)
      onLinkStatus?.(res.data?.linked === true)
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [signedIn, yearMonthKey, onLinkStatus])

  useRouteMotion(rootRef, [payload?.linked, yearMonthKey])

  if (!signedIn) {
    return (
      <Card className="p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-deep)]">
            <Landmark size={18} />
          </div>
          <div>
            <h2 className="font-serif text-xl text-brown-700">Connect Finora KPIs</h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Sign in with your account to view your read-only Finora KPI board, or use the built-in Local Tracker right here without an account.
            </p>
          </div>
        </div>
        <Button onClick={onSwitchToLocal}>Open Local Tracker</Button>
      </Card>
    )
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        <div className="glass-card h-36 animate-pulse rounded-3xl sm:col-span-2 lg:col-span-3" />
        <div className="glass-card h-36 animate-pulse rounded-3xl" />
        <div className="glass-card h-36 animate-pulse rounded-3xl" />
        <div className="glass-card h-36 animate-pulse rounded-3xl" />
      </div>
    )
  }

  if (error) {
    return (
      <Card className="p-6 text-center space-y-3">
        <p className="text-sm font-medium text-brown-700">Finora KPI summary unavailable</p>
        <p className="text-xs text-[var(--ink-muted)]">{error}</p>
        <div className="flex justify-center gap-2">
          <Button variant="soft" size="sm" onClick={() => void load()}>
            <RefreshCw size={14} /> Retry
          </Button>
          <Button variant="subtle" size="sm" onClick={onSwitchToLocal}>
            Use Local Tracker
          </Button>
        </div>
      </Card>
    )
  }

  if (!payload || !payload.linked) {
    const statusMessage =
      linkStatus === 'finora_not_found'
        ? 'No confirmed Finora account matched your verified email yet. Create one using the same email or Google account, then click Check & link now.'
        : linkStatus === 'email_unverified'
          ? 'Please verify your email address in your account first so Sthir can link Finora safely.'
          : linkStatus === 'conflict'
            ? 'This Finora profile is already linked to another Sthir account.'
            : 'Sign in or create a Finora account using the exact same verified email or Google account — Sthir will link and load your KPIs automatically.'
    return (
      <Card className="p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-deep)]">
            <Landmark size={18} />
          </div>
          <div>
            <h2 className="font-serif text-xl text-brown-700">Connect your Finora account</h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--ink-muted)]">
              {statusMessage}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {SAFE_FINORA_URL ? (
            <a
              href={SAFE_FINORA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-2xl bg-[var(--accent-main)] px-4 py-2.5 text-sm font-medium text-[var(--accent-fg)] shadow-soft transition-colors hover:bg-[var(--accent-deep)]"
            >
              Open Finora <ExternalLink size={14} />
            </a>
          ) : null}
          <Button variant={SAFE_FINORA_URL ? 'soft' : 'primary'} onClick={() => void load(true)}>
            <RefreshCw size={14} /> Check &amp; link now
          </Button>
          <Button variant="subtle" onClick={onSwitchToLocal}>
            Open Local Tracker
          </Button>
        </div>
        {!SAFE_FINORA_URL ? (
          <p className="text-[11px] text-[var(--ink-muted)]">
            Tip: Set <code className="font-mono">VITE_FINORA_URL</code> in your environment to show a direct launch link to Finora.
          </p>
        ) : null}
      </Card>
    )
  }

  const { cashflow, netWorth, bills, investments, debt, cards, policies, goals, categories } =
    payload
  const derived = computeFinoraDerivedMetrics(payload)
  const emiTone =
    derived.emiLoadPct === null
      ? 'bg-cream-200/80 text-[var(--ink-muted)]'
      : derived.emiLoadPct > 45
        ? 'status-danger'
        : derived.emiLoadPct >= 30
          ? 'status-warn'
          : 'status-accent'
  const runwayTone =
    derived.emergencyRunwayMonths === null
      ? 'bg-cream-200/80 text-[var(--ink-muted)]'
      : derived.emergencyRunwayMonths >= 6
        ? 'status-accent'
        : derived.emergencyRunwayMonths >= 3
          ? 'status-warn'
          : 'status-danger'
  const billsActiveTotal = bills.paidCount + bills.pendingCount
  const billsPct =
    billsActiveTotal > 0
      ? Math.min(
          bills.pendingCount > 0 || bills.remainingAmount > 0 ? 99 : 100,
          Math.round((bills.paidCount / billsActiveTotal) * 100),
        )
      : 0
  const goalsPct =
    goals.goalsTarget > 0
      ? Math.min(100, Math.round((Math.max(0, goals.goalsSaved) / goals.goalsTarget) * 100))
      : 0
  const totalCatSpent = Math.max(
    categories.reduce((sum, c) => sum + c.spent, 0),
    1,
  )
  const cardStrokeColor =
    cards.utilizationPct >= 50
      ? '#cf566a'
      : cards.utilizationPct >= 30
        ? '#d9a441'
        : 'var(--accent-main)'
  const clampedCardPct = Math.min(100, Math.max(0, cards.utilizationPct))
  const gaugeRadius = 52
  const gaugeArcLength = Math.PI * gaugeRadius
  const gaugeOffset = gaugeArcLength * (1 - clampedCardPct / 100)
  const netWorthTotal = Math.max(0, netWorth.totalAssets) + Math.max(0, netWorth.totalLiabilities)
  const assetsSharePct =
    netWorthTotal > 0 ? Math.round((Math.max(0, netWorth.totalAssets) / netWorthTotal) * 100) : 0

  return (
    <div ref={rootRef} className="space-y-4 sm:space-y-5">
      {/* Status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1" data-motion="reveal">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-medium text-[var(--accent-deep)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-main)]" />
          Live Finora KPIs · Read-only · {formatMonthYear(monthDate)}
        </span>
        <button
          type="button"
          onClick={() => void load(true)}
          aria-label="Refresh Finora KPIs"
          title="Refresh"
          className="glass-chrome flex h-8 w-8 items-center justify-center rounded-full text-brown-600 transition-colors hover:bg-cream-50 hover:text-brown-700 cursor-pointer"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {/* 1. Hero Cashflow & Savings Rate */}
      <div data-motion="reveal">
        <Card className="p-6 sm:p-7">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[var(--ink-muted)]">Left this month</p>
              <p
                ref={leftHeroRef}
                className={cn(
                  'font-metric mt-1 text-4xl font-semibold sm:text-5xl',
                  cashflow.leftThisMonth < 0 ? 'text-rose-700 dark:text-rose-300' : 'text-brown-700',
                )}
              >
                {formatINR(cashflow.leftThisMonth)}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-metric text-[var(--ink-muted)]">
                  Savings rate:{' '}
                  <span className="font-semibold text-[var(--accent-deep)]">
                    {cashflow.savingsRatePct.toFixed(1)}%
                  </span>
                </span>
                {derived.dailySafeSpend !== null ? (
                  <span
                    className={cn(
                      'font-metric rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                      derived.dailySafeSpend >= 0 ? 'status-accent' : 'status-danger',
                    )}
                  >
                    {derived.dailySafeSpend >= 0
                      ? `${formatINR(derived.dailySafeSpend)}/day safe`
                      : `${formatINR(Math.abs(derived.dailySafeSpend))}/day over`}{' '}
                    ({derived.daysLeftInMonth}d left)
                  </span>
                ) : null}
              </div>
              <CashflowPaceBar
                yearMonthKey={yearMonthKey}
                income={cashflow.incomeEffective}
                spent={cashflow.debitCardSpend > 0 ? cashflow.debitCardSpend : cashflow.billsPaid}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:col-span-7">
              <div className="rounded-2xl border border-cream-300/70 bg-cream-50/60 p-3">
                <p className="text-[11px] text-[var(--ink-muted)]">Income</p>
                <p className="font-metric mt-0.5 text-base font-semibold text-brown-700">
                  {formatINR(cashflow.incomeEffective)}
                </p>
              </div>
              <div className="rounded-2xl border border-cream-300/70 bg-cream-50/60 p-3">
                <p className="text-[11px] text-[var(--ink-muted)]">Debit / Bank Spend</p>
                <p className="font-metric mt-0.5 text-base font-semibold text-brown-700">
                  {formatINR(cashflow.debitCardSpend)}
                </p>
              </div>
              <div className="rounded-2xl border border-cream-300/70 bg-cream-50/60 p-3">
                <p className="text-[11px] text-[var(--ink-muted)]">Credit Card Spend</p>
                <p className="font-metric mt-0.5 text-base font-semibold text-brown-700">
                  {formatINR(cashflow.creditCardSpend)}
                </p>
              </div>
              <div className="rounded-2xl border border-cream-300/70 bg-cream-50/60 p-3">
                <p className="text-[11px] text-[var(--ink-muted)]">Fixed &amp; Debt Bills</p>
                <p className="font-metric mt-0.5 text-base font-semibold text-brown-700">
                  {formatINR(cashflow.billsPaid)}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* KPI Grid (6 concise overview tiles with aligned frosted ledger footers) */}
      <div data-motion="stagger" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* 2. Net Worth */}
        <Card className="flex flex-col justify-between gap-4 p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-brown-700">Net worth</h2>
              <Landmark size={16} className="text-[var(--accent-main)]" />
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-metric text-3xl font-semibold text-brown-700">
                {formatINR(netWorth.netWorth)}
              </p>
              {derived.emergencyRunwayMonths !== null ? (
                <span className={cn('font-metric rounded-full px-2 py-0.5 text-[10.5px] font-medium', runwayTone)}>
                  {derived.emergencyRunwayMonths.toFixed(1)} mo runway
                </span>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-2 text-[11px] text-[var(--ink-muted)]">
                <div>
                  Assets{' '}
                  <span className="font-metric block text-xs font-semibold text-brown-700">
                    {formatINR(netWorth.totalAssets)}
                  </span>
                </div>
                <div className="text-right">
                  Liabilities{' '}
                  <span className="font-metric block text-xs font-semibold text-brown-700">
                    {formatINR(netWorth.totalLiabilities)}
                  </span>
                </div>
              </div>
              {netWorthTotal > 0 ? (
                <div
                  className="flex h-2 w-full overflow-hidden rounded-full bg-cream-200/80"
                  role="img"
                  aria-label={`Assets ${assetsSharePct}% vs Liabilities ${100 - assetsSharePct}%`}
                >
                  <div
                    className="h-full bg-[var(--accent-main)] transition-[width] duration-500 ease-out"
                    style={{ width: `${assetsSharePct}%` }}
                  />
                  <div
                    className="h-full bg-rose-400/85 transition-[width] duration-500 ease-out"
                    style={{ width: `${100 - assetsSharePct}%` }}
                  />
                </div>
              ) : null}
            </div>
          </div>

          <dl className="space-y-1.5 border-t border-cream-300/45 pt-3 text-[11.5px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Liquid cash</dt>
              <dd className="font-metric font-semibold text-brown-700">{formatINR(netWorth.liquidAssets)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Source</dt>
              <dd className="rounded-full bg-cream-200/75 px-2 py-0.5 text-[10.5px] font-medium text-brown-600">
                {netWorth.source === 'snapshot' && netWorth.snapshotDate
                  ? `Snapshot ${formatFullDate(netWorth.snapshotDate)}`
                  : 'Live rollup'}
              </dd>
            </div>
          </dl>
        </Card>

        {/* 3. Investments */}
        <Card className="flex flex-col justify-between gap-4 p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-brown-700">Investments</h2>
              <TrendingUp size={16} className="text-[var(--accent-main)]" />
            </div>
            <p className="font-metric text-3xl font-semibold text-brown-700">
              {formatINR(investments.currentValue)}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={cn(
                  'font-metric rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                  investments.profitLoss >= 0 ? 'status-accent' : 'status-danger',
                )}
              >
                {investments.profitLoss >= 0 ? '+' : ''}
                {formatINR(investments.profitLoss)} ({investments.profitLossPct.toFixed(1)}%)
              </span>
              <span className="font-metric rounded-full bg-cream-200/75 px-2 py-0.5 text-[10.5px] font-medium text-brown-600">
                XIRR {investments.xirrPct.toFixed(1)}%
              </span>
            </div>
          </div>

          <dl className="space-y-1.5 border-t border-cream-300/45 pt-3 text-[11.5px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Invested</dt>
              <dd className="font-metric font-semibold text-brown-700">{formatINR(investments.totalInvested)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Holdings</dt>
              <dd className="font-metric font-medium text-brown-700">{investments.holdingsCount}</dd>
            </div>
          </dl>
        </Card>

        {/* 4. Monthly Bills */}
        <Card className="flex flex-col justify-between gap-4 p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-brown-700">Monthly bills</h2>
              <Wallet size={16} className="text-[var(--accent-main)]" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-metric text-3xl font-semibold text-brown-700">
                {bills.paidCount}/{billsActiveTotal}
                <span className="ml-1.5 text-sm font-normal text-[var(--ink-muted)]">paid</span>
              </p>
              <span className="font-metric rounded-full bg-cream-200/75 px-2 py-0.5 text-[10.5px] font-medium text-brown-600">
                {billsPct}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-cream-200/80">
              <div
                className="h-full w-full origin-left rounded-full bg-[var(--accent-main)] transition-transform duration-500 ease-out"
                style={{ transform: `scaleX(${billsPct / 100})` }}
              />
            </div>
          </div>

          <dl className="space-y-1.5 border-t border-cream-300/45 pt-3 text-[11.5px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Paid so far</dt>
              <dd className="font-metric font-semibold text-brown-700">{formatINR(bills.paidAmount)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Remaining</dt>
              <dd
                className={cn(
                  'font-metric font-semibold',
                  bills.remainingAmount > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-brown-700',
                )}
              >
                {formatINR(bills.remainingAmount)}
              </dd>
            </div>
            {bills.unpaidCcRefCount > 0 ? (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">CC ref unpaid</dt>
                <dd className="status-danger font-metric rounded-full px-2 py-0.5 text-[10.5px] font-medium">
                  {bills.unpaidCcRefCount} · {formatINR(bills.unpaidCcRefAmount)}
                </dd>
              </div>
            ) : bills.skippedCount > 0 ? (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Skipped</dt>
                <dd className="font-metric font-medium text-[var(--ink-muted)]">{bills.skippedCount}</dd>
              </div>
            ) : null}
          </dl>
        </Card>

        {/* 5. Credit Card Utilization */}
        <Card className="flex flex-col justify-between gap-3 p-5">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-brown-700">Card utilization</h2>
              <CreditCard size={16} className="text-[var(--accent-main)]" />
            </div>
            <div className="relative mx-auto flex w-full max-w-[162px] flex-col items-center pt-1">
              <svg
                viewBox="0 0 132 76"
                className="w-full overflow-visible"
                role="img"
                aria-label={`Credit card utilization ${cards.utilizationPct.toFixed(1)}%`}
              >
                <path
                  d="M 14 66 A 52 52 0 0 1 118 66"
                  fill="none"
                  stroke="rgba(120, 124, 134, 0.22)"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M 14 66 A 52 52 0 0 1 118 66"
                  fill="none"
                  stroke={cardStrokeColor}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={gaugeArcLength}
                  strokeDashoffset={gaugeOffset}
                  style={{ transition: 'stroke-dashoffset 650ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
                {/* Crisp 30% recommended utilization threshold tick */}
                <line
                  x1="39.5"
                  y1="29.6"
                  x2="31.3"
                  y2="18.3"
                  stroke="var(--color-brown-600)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity="0.55"
                >
                  <title>30% recommended threshold</title>
                </line>
              </svg>
              <p className="font-metric -mt-9 text-2xl font-semibold text-brown-700">
                {cards.utilizationPct.toFixed(1)}%
              </p>
              <span className="mt-1 text-[10.5px] font-medium text-[var(--ink-muted)]">
                {clampedCardPct >= 50 ? 'High usage' : clampedCardPct >= 30 ? 'Watch ratio' : 'Healthy ratio'}
              </span>
            </div>
          </div>

          <dl className="space-y-1.5 border-t border-cream-300/45 pt-3 text-[11.5px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Billed (cycle)</dt>
              <dd className="font-metric font-semibold text-brown-700">{formatINR(cards.currentBill)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Unbilled (next)</dt>
              <dd className="font-metric font-medium text-brown-700">{formatINR(cards.unbilledSpend)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Limit ({cards.cardCount} cards)</dt>
              <dd className="font-metric font-medium text-brown-700">{formatINR(cards.totalLimit)}</dd>
            </div>
          </dl>
        </Card>

        {/* 6. Debt & Loans */}
        <Card className="flex flex-col justify-between gap-4 p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-brown-700">Debt &amp; loans</h2>
              <Wallet size={16} className="text-[var(--ink-muted)]" />
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-metric text-3xl font-semibold text-brown-700">
                {formatINR(debt.totalLoanOutstanding + debt.otherLiabilities)}
              </p>
              {derived.emiLoadPct !== null ? (
                <span className={cn('font-metric rounded-full px-2 py-0.5 text-[10.5px] font-medium', emiTone)}>
                  {derived.emiLoadPct.toFixed(1)}% of income
                </span>
              ) : null}
            </div>
          </div>

          <dl className="space-y-1.5 border-t border-cream-300/45 pt-3 text-[11.5px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Monthly EMI</dt>
              <dd className="font-metric font-semibold text-brown-700">{formatINR(debt.monthlyEmiTotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Active loans</dt>
              <dd className="font-metric font-medium text-brown-700">{debt.activeLoansCount}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">EMIs left</dt>
              <dd className="font-metric font-medium text-brown-700">{debt.remainingEmis}</dd>
            </div>
          </dl>
        </Card>

        {/* 7. Savings Policies & Protection */}
        <Card className="flex flex-col justify-between gap-4 p-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-brown-700">Savings &amp; cover</h2>
              <ShieldCheck size={16} className="text-[var(--accent-main)]" />
            </div>
            <p className="font-metric text-3xl font-semibold text-brown-700">
              {formatINR(policies.epfPpfBalance)}
            </p>
            <p className="text-xs text-[var(--ink-muted)]">EPF &amp; PPF balance</p>
          </div>

          <dl className="space-y-1.5 border-t border-cream-300/45 pt-3 text-[11.5px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Insurance cover</dt>
              <dd className="font-metric font-semibold text-brown-700">{formatINR(policies.insuranceCover)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Annual premiums</dt>
              <dd className="font-metric font-medium text-brown-700">{formatINR(policies.annualPremiums)}/yr</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Active policies</dt>
              <dd className="font-metric font-medium text-brown-700">{policies.policyCount}</dd>
            </div>
          </dl>
        </Card>
      </div>

      {/* Bottom Row: Goals/Sinking Funds + Top Spending vs Budget */}
      <div data-motion="stagger" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-medium text-brown-700">Goals &amp; sinking funds</h2>
            <Target size={16} className="text-[var(--accent-main)]" />
          </div>
          <div>
            <div className="flex justify-between text-xs">
              <span className="text-brown-700">Active goals ({goals.activeCount})</span>
              <span className="font-metric font-medium text-[var(--ink-muted)]">{goalsPct}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-cream-200">
              <div
                className="h-full rounded-full bg-[var(--accent-main)] transition-[width] duration-500 ease-out"
                style={{ width: `${goalsPct}%` }}
              />
            </div>
            <p className="font-metric mt-1 text-[11px] text-[var(--ink-muted)]">
              {formatINR(goals.goalsSaved)} saved of {formatINR(goals.goalsTarget)}
            </p>
          </div>
          <div className="border-t border-cream-300/60 pt-3">
            <p className="text-xs text-[var(--ink-muted)]">Annual sinking funds</p>
            <p className="font-metric mt-0.5 text-lg font-semibold text-brown-700">
              {formatINR(goals.sinkingSaved)}{' '}
              <span className="text-xs font-normal text-[var(--ink-muted)]">
                of {formatINR(goals.sinkingTarget)}
              </span>
            </p>
          </div>
        </Card>

        <Card className="space-y-4 p-5 lg:col-span-7">
          <h2 className="font-serif text-lg font-medium text-brown-700">Spending vs budget</h2>
          {categories.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--ink-muted)]">
              No expense transactions recorded for this month in Finora.
            </p>
          ) : (
            <>
              <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-cream-200/80">
                {categories.map((cat, idx) => (
                  <div
                    key={cat.category}
                    title={`${cat.category}: ${formatINR(cat.spent)}`}
                    style={{
                      width: `${Math.min(100, (cat.spent / totalCatSpent) * 100)}%`,
                      backgroundColor: CAT_COLORS[idx % CAT_COLORS.length],
                    }}
                  />
                ))}
              </div>
              <div className="space-y-2.5">
                {categories.map((cat, idx) => {
                  const pct =
                    cat.budgetLimit > 0
                      ? Math.min(100, Math.round((cat.spent / cat.budgetLimit) * 100))
                      : Math.min(100, Math.round((cat.spent / totalCatSpent) * 100))
                  const over = cat.budgetLimit > 0 && cat.spent > cat.budgetLimit
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium text-brown-700">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: CAT_COLORS[idx % CAT_COLORS.length] }}
                          />
                          {cat.category}
                        </span>
                        <span
                          className={cn(
                            'font-metric',
                            over ? 'font-semibold text-rose-700 dark:text-rose-300' : 'text-[var(--ink-muted)]',
                          )}
                        >
                          {formatINR(cat.spent)}
                          {cat.budgetLimit > 0 ? ` / ${formatINR(cat.budgetLimit)}` : ''}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-cream-200">
                        <div
                          className="h-full rounded-full transition-[width] duration-500 ease-out"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: over
                              ? '#cf566a'
                              : CAT_COLORS[idx % CAT_COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
