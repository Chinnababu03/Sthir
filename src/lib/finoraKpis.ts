import { getSupabaseClient } from './supabase'

const YEAR_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/

export interface FinoraCategorySpend {
  category: string
  spent: number
  budgetLimit: number
}

export interface FinoraKpiSnapshot {
  linked: true
  month: string
  cashflow: {
    incomeExpected: number
    incomeReceived: number
    incomeEffective: number
    txExpenses: number
    creditCardSpend: number
    debitCardSpend: number
    billsPaid: number
    leftThisMonth: number
    savingsRatePct: number
  }
  netWorth: {
    source: 'snapshot' | 'live'
    snapshotDate: string | null
    totalAssets: number
    totalLiabilities: number
    netWorth: number
    liquidAssets: number
  }
  bills: {
    totalCount: number
    paidCount: number
    skippedCount: number
    pendingCount: number
    totalAmount: number
    paidAmount: number
    remainingAmount: number
    unpaidCcRefAmount: number
    unpaidCcRefCount: number
  }
  investments: {
    asOfDate: string | null
    totalInvested: number
    currentValue: number
    profitLoss: number
    profitLossPct: number
    xirrPct: number
    holdingsCount: number
  }
  debt: {
    activeLoansCount: number
    totalLoanOutstanding: number
    otherLiabilities: number
    monthlyEmiTotal: number
    remainingEmis: number
  }
  cards: {
    cardCount: number
    totalLimit: number
    currentBill: number
    unbilledSpend: number
    estimateOutstanding: number
    monthSpend: number
    totalOutstanding: number
    utilizationPct: number
  }
  policies: {
    policyCount: number
    epfPpfBalance: number
    insuranceCover: number
    annualPremiums: number
  }
  goals: {
    activeCount: number
    goalsTarget: number
    goalsSaved: number
    sinkingTarget: number
    sinkingSaved: number
  }
  categories: FinoraCategorySpend[]
}

export type FinoraKpiPayload = { linked: false } | FinoraKpiSnapshot

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

function num(val: unknown, fallback = 0): number {
  const n = typeof val === 'number' ? val : typeof val === 'string' ? Number(val) : NaN
  return Number.isFinite(n) ? n : fallback
}

function intNonNeg(val: unknown): number {
  return Math.max(0, Math.round(num(val, 0)))
}

function optDate(val: unknown): string | null {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : null
}

/** Validates a strict `YYYY-MM` period string before calling Postgres RPC. */
export function isValidYearMonth(raw: string): boolean {
  return YEAR_MONTH_RE.test(raw)
}

/** Validates and normalizes the read-only JSON payload returned by `sanctuary.get_finora_kpis`. */
export function validateFinoraKpiResponse(raw: unknown): FinoraKpiPayload | null {
  if (!isRecord(raw)) return null
  if (raw.linked !== true) return { linked: false }

  const month = typeof raw.month === 'string' && isValidYearMonth(raw.month) ? raw.month : ''
  if (!month) return null

  const cf = isRecord(raw.cashflow) ? raw.cashflow : {}
  const nw = isRecord(raw.netWorth) ? raw.netWorth : {}
  const bl = isRecord(raw.bills) ? raw.bills : {}
  const inv = isRecord(raw.investments) ? raw.investments : {}
  const dt = isRecord(raw.debt) ? raw.debt : {}
  const cd = isRecord(raw.cards) ? raw.cards : {}
  const pl = isRecord(raw.policies) ? raw.policies : {}
  const gl = isRecord(raw.goals) ? raw.goals : {}

  const categories: FinoraCategorySpend[] = Array.isArray(raw.categories)
    ? raw.categories
        .slice(0, 10)
        .filter(isRecord)
        .map((c) => ({
          category: typeof c.category === 'string' ? c.category.trim().slice(0, 60) || 'Other' : 'Other',
          spent: Math.max(0, num(c.spent)),
          budgetLimit: Math.max(0, num(c.budgetLimit)),
        }))
    : []

  const utilRaw = num(cd.utilizationPct)

  return {
    linked: true,
    month,
    cashflow: {
      incomeExpected: Math.max(0, num(cf.incomeExpected)),
      incomeReceived: Math.max(0, num(cf.incomeReceived)),
      incomeEffective: Math.max(0, num(cf.incomeEffective)),
      txExpenses: Math.max(0, num(cf.txExpenses)),
      creditCardSpend: Math.max(0, num(cf.creditCardSpend)),
      debitCardSpend: Math.max(0, num(cf.debitCardSpend)),
      billsPaid: Math.max(0, num(cf.billsPaid)),
      leftThisMonth: num(cf.leftThisMonth),
      savingsRatePct: num(cf.savingsRatePct),
    },
    netWorth: {
      source: nw.source === 'snapshot' ? 'snapshot' : 'live',
      snapshotDate: optDate(nw.snapshotDate),
      totalAssets: Math.max(0, num(nw.totalAssets)),
      totalLiabilities: Math.max(0, num(nw.totalLiabilities)),
      netWorth: num(nw.netWorth),
      liquidAssets: Math.max(0, num(nw.liquidAssets)),
    },
    bills: {
      totalCount: intNonNeg(bl.totalCount),
      paidCount: intNonNeg(bl.paidCount),
      skippedCount: intNonNeg(bl.skippedCount),
      pendingCount: intNonNeg(bl.pendingCount),
      totalAmount: Math.max(0, num(bl.totalAmount)),
      paidAmount: Math.max(0, num(bl.paidAmount)),
      remainingAmount: Math.max(0, num(bl.remainingAmount)),
      unpaidCcRefAmount: Math.max(0, num(bl.unpaidCcRefAmount)),
      unpaidCcRefCount: intNonNeg(bl.unpaidCcRefCount),
    },
    investments: {
      asOfDate: optDate(inv.asOfDate),
      totalInvested: Math.max(0, num(inv.totalInvested)),
      currentValue: Math.max(0, num(inv.currentValue)),
      profitLoss: num(inv.profitLoss),
      profitLossPct: num(inv.profitLossPct),
      xirrPct: num(inv.xirrPct),
      holdingsCount: intNonNeg(inv.holdingsCount),
    },
    debt: {
      activeLoansCount: intNonNeg(dt.activeLoansCount),
      totalLoanOutstanding: Math.max(0, num(dt.totalLoanOutstanding)),
      otherLiabilities: Math.max(0, num(dt.otherLiabilities)),
      monthlyEmiTotal: Math.max(0, num(dt.monthlyEmiTotal)),
      remainingEmis: intNonNeg(dt.remainingEmis),
    },
    cards: {
      cardCount: intNonNeg(cd.cardCount),
      totalLimit: Math.max(0, num(cd.totalLimit)),
      currentBill: Math.max(0, num(cd.currentBill)),
      unbilledSpend: Math.max(0, num(cd.unbilledSpend)),
      estimateOutstanding: Math.max(0, num(cd.estimateOutstanding)),
      monthSpend: Math.max(0, num(cd.monthSpend)),
      totalOutstanding: Math.max(0, num(cd.totalOutstanding)),
      utilizationPct: Math.min(999, Math.max(0, utilRaw)),
    },
    policies: {
      policyCount: intNonNeg(pl.policyCount),
      epfPpfBalance: Math.max(0, num(pl.epfPpfBalance)),
      insuranceCover: Math.max(0, num(pl.insuranceCover)),
      annualPremiums: Math.max(0, num(pl.annualPremiums)),
    },
    goals: {
      activeCount: intNonNeg(gl.activeCount),
      goalsTarget: Math.max(0, num(gl.goalsTarget)),
      goalsSaved: num(gl.goalsSaved),
      sinkingTarget: Math.max(0, num(gl.sinkingTarget)),
      sinkingSaved: Math.max(0, num(gl.sinkingSaved)),
    },
    categories,
  }
}

export interface FinoraDerivedMetrics {
  emergencyRunwayMonths: number | null
  emiLoadPct: number | null
  dailySafeSpend: number | null
  daysLeftInMonth: number
}

function computeDaysLeftInMonth(yearMonthKey: string, today: Date): number {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonthKey)
  const year = match ? Number(match[1]) : today.getFullYear()
  const monthIdx = match ? Number(match[2]) - 1 : today.getMonth()
  const totalDays = new Date(year, monthIdx + 1, 0).getDate()

  const curYear = today.getFullYear()
  const curMonth = today.getMonth()
  if (year > curYear || (year === curYear && monthIdx > curMonth)) {
    return totalDays
  }
  if (year === curYear && monthIdx === curMonth) {
    return Math.max(1, totalDays - today.getDate() + 1)
  }
  return 0
}

/**
 * Computes 3 calm derived health indicators purely from an already-fetched KPI snapshot.
 * Returns `null` when the denominator is zero or the viewed month is already in the past.
 */
export function computeFinoraDerivedMetrics(
  snapshot: FinoraKpiSnapshot,
  today = new Date(),
): FinoraDerivedMetrics {
  const monthlyBurn =
    snapshot.cashflow.debitCardSpend > 0
      ? snapshot.cashflow.debitCardSpend
      : snapshot.cashflow.creditCardSpend + snapshot.cashflow.billsPaid
  const emergencyRunwayMonths =
    monthlyBurn > 0 ? Number((snapshot.netWorth.liquidAssets / monthlyBurn).toFixed(1)) : null

  const emiLoadPct =
    snapshot.cashflow.incomeEffective > 0
      ? Number(((snapshot.debt.monthlyEmiTotal / snapshot.cashflow.incomeEffective) * 100).toFixed(1))
      : null

  const daysLeftInMonth = computeDaysLeftInMonth(snapshot.month, today)
  const dailySafeSpend =
    daysLeftInMonth > 0
      ? Math.round(snapshot.cashflow.leftThisMonth / daysLeftInMonth)
      : null

  return {
    emergencyRunwayMonths,
    emiLoadPct,
    dailySafeSpend,
    daysLeftInMonth,
  }
}

export interface LocalMoneyKpis {
  savingsRatePct: number | null
  billsLoadPct: number | null
  emergencyRunwayMonths: number | null
  dailySafeSpend: number | null
  daysLeftInMonth: number
}

/**
 * Computes the matching KPI health indicators for Sanctuary's built-in Local Tracker
 * so users without Finora get the exact same calm overview.
 */
export function computeLocalMoneyKpis(
  input: {
    month: string
    income: number
    monthOutflow: number
    allBillsTotal: number
    totalSaved: number
  },
  today = new Date(),
): LocalMoneyKpis {
  const left = input.income - input.monthOutflow
  const savingsRatePct =
    input.income > 0 ? Number(((left / input.income) * 100).toFixed(1)) : null
  const billsLoadPct =
    input.income > 0 ? Number(((input.allBillsTotal / input.income) * 100).toFixed(1)) : null
  const emergencyRunwayMonths =
    input.monthOutflow > 0 ? Number((input.totalSaved / input.monthOutflow).toFixed(1)) : null
  const daysLeftInMonth = computeDaysLeftInMonth(input.month, today)
  const dailySafeSpend =
    input.income > 0 && daysLeftInMonth > 0 ? Math.round(left / daysLeftInMonth) : null

  return {
    savingsRatePct,
    billsLoadPct,
    emergencyRunwayMonths,
    dailySafeSpend,
    daysLeftInMonth,
  }
}

export interface FinoraFetchResult {
  ok: boolean
  data?: FinoraKpiPayload
  error?: string
}

export interface FinoraAutoLinkResult {
  linked: boolean
  status:
    | 'linked'
    | 'already_linked'
    | 'email_unverified'
    | 'finora_not_found'
    | 'conflict'
    | 'unauthorized'
    | 'error'
}

const VALID_LINK_STATUSES = new Set<FinoraAutoLinkResult['status']>([
  'linked',
  'already_linked',
  'email_unverified',
  'finora_not_found',
  'conflict',
  'unauthorized',
])

/**
 * Attempts safe server-side 1:1 auto-linking between the signed-in Clerk user
 * and a confirmed Finora account using ONLY verified JWT email claims.
 */
export async function autoLinkFinoraByEmail(): Promise<FinoraAutoLinkResult> {
  const client = getSupabaseClient()
  if (!client) return { linked: false, status: 'error' }

  const { data, error } = await client.rpc('auto_link_finora_by_email', {})
  if (error || !isRecord(data)) {
    if (import.meta.env.DEV && error) {
      console.warn('[Sthir Finora AutoLink]', error.code, error.message)
    }
    return { linked: false, status: 'error' }
  }

  const status = VALID_LINK_STATUSES.has(data.status as FinoraAutoLinkResult['status'])
    ? (data.status as FinoraAutoLinkResult['status'])
    : 'error'
  return { linked: data.linked === true, status }
}

/**
 * Fetches aggregated read-only Finora KPIs via `sanctuary.get_finora_kpis`.
 * Never queries `public.*` directly from the client.
 */
export async function fetchFinoraKpis(targetMonth: string): Promise<FinoraFetchResult> {
  if (!isValidYearMonth(targetMonth)) {
    return { ok: false, error: 'Invalid month format.' }
  }
  const client = getSupabaseClient()
  if (!client) {
    return { ok: false, error: 'Cloud database is not configured.' }
  }

  const { data, error } = await client.rpc('get_finora_kpis', {
    target_month: targetMonth,
  })
  if (error) {
    if (import.meta.env.DEV) {
      console.warn('[Sthir Finora KPI]', error.code, error.message)
    }
    return {
      ok: false,
      error: import.meta.env.DEV
        ? error.message
        : 'Could not reach Finora KPIs right now. Please try again shortly.',
    }
  }

  const parsed = validateFinoraKpiResponse(data)
  if (!parsed) {
    return { ok: false, error: 'Unexpected KPI response from database.' }
  }
  return { ok: true, data: parsed }
}
