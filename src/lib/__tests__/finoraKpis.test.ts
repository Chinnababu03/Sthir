import { describe, expect, it } from 'vitest'
import {
  computeFinoraDerivedMetrics,
  computeLocalMoneyKpis,
  isValidYearMonth,
  validateFinoraKpiResponse,
} from '@/lib/finoraKpis'

describe('Finora read-only KPI validation', () => {
  it('validates strict YYYY-MM period keys', () => {
    expect(isValidYearMonth('2026-12')).toBe(true)
    expect(isValidYearMonth('2026-01')).toBe(true)
    expect(isValidYearMonth('2026-13')).toBe(false)
    expect(isValidYearMonth('2026-00')).toBe(false)
    expect(isValidYearMonth("2026-12'; DROP TABLE")).toBe(false)
    expect(isValidYearMonth('Dec 2026')).toBe(false)
  })

  it('handles unlinked responses cleanly', () => {
    expect(validateFinoraKpiResponse({ linked: false })).toEqual({ linked: false })
    expect(validateFinoraKpiResponse({})).toEqual({ linked: false })
    expect(validateFinoraKpiResponse(null)).toBeNull()
  })

  it('normalizes full KPI payloads safely including numeric strings and clamps', () => {
    const res = validateFinoraKpiResponse({
      linked: true,
      month: '2026-12',
      cashflow: {
        incomeExpected: '85000',
        incomeReceived: 85000,
        incomeEffective: 85000,
        txExpenses: 22500,
        creditCardSpend: 12500,
        debitCardSpend: 10000,
        billsPaid: 18000,
        leftThisMonth: 44500,
        savingsRatePct: 52.4,
      },
      netWorth: {
        snapshotDate: '2026-12-20',
        totalAssets: 1200000,
        totalLiabilities: 300000,
        netWorth: 900000,
        liquidAssets: 250000,
      },
      bills: { totalCount: 8, paidCount: 5, skippedCount: 1, pendingCount: 2, totalAmount: 30000, paidAmount: 18000, remainingAmount: 12000 },
      investments: { asOfDate: 'bad-date', totalInvested: 500000, currentValue: 615000, profitLoss: 115000, profitLossPct: 23, xirrPct: 16.4, holdingsCount: 12 },
      debt: { activeLoansCount: 1, totalLoanOutstanding: 300000, otherLiabilities: 0, monthlyEmiTotal: 12000, remainingEmis: 25 },
      cards: { cardCount: 3, totalLimit: 400000, currentBill: 25000, totalOutstanding: 48000, utilizationPct: 12 },
      policies: { policyCount: 4, epfPpfBalance: 380000, insuranceCover: 10000000, annualPremiums: 32000 },
      goals: { activeCount: 2, goalsTarget: 500000, goalsSaved: 150000, sinkingTarget: 60000, sinkingSaved: 20000 },
      categories: [{ category: 'Groceries', spent: 8000, budgetLimit: 12000 }],
    })

    expect(res?.linked).toBe(true)
    if (res?.linked) {
      expect(res.cashflow.incomeExpected).toBe(85000)
      expect(res.netWorth.source).toBe('live')
      expect(res.investments.asOfDate).toBeNull()
      expect(res.cards.utilizationPct).toBe(12)
      expect(res.policies.insuranceCover).toBe(10000000)
      expect(res.categories[0]?.category).toBe('Groceries')
    }
  })

  it('rejects malformed month or non-numeric pollution safely', () => {
    expect(validateFinoraKpiResponse({ linked: true, month: 'invalid' })).toBeNull()
    const bad = validateFinoraKpiResponse({
      linked: true,
      month: '2026-12',
      cards: { utilizationPct: 50000 },
    })
    expect(bad?.linked && bad.cards.utilizationPct).toBe(999)
  })

  it('computes emergency runway, EMI load, and daily safe spend safely', () => {
    const parsed = validateFinoraKpiResponse({
      linked: true,
      month: '2026-12',
      cashflow: {
        incomeExpected: 100000,
        incomeReceived: 100000,
        incomeEffective: 100000,
        txExpenses: 70000,
        creditCardSpend: 20000,
        debitCardSpend: 50000,
        billsPaid: 20000,
        leftThisMonth: 50000,
        savingsRatePct: 50,
      },
      netWorth: { source: 'live', snapshotDate: null, totalAssets: 500000, totalLiabilities: 100000, netWorth: 400000, liquidAssets: 250000 },
      debt: { activeLoansCount: 1, totalLoanOutstanding: 100000, otherLiabilities: 0, monthlyEmiTotal: 25000, remainingEmis: 4 },
    })
    expect(parsed?.linked).toBe(true)
    if (!parsed?.linked) return

    // 22 Dec 2026 -> 10 days remaining inclusive (22..31)
    const midMonth = computeFinoraDerivedMetrics(parsed, new Date(2026, 11, 22))
    expect(midMonth.emergencyRunwayMonths).toBe(5)
    expect(midMonth.emiLoadPct).toBe(25)
    expect(midMonth.daysLeftInMonth).toBe(10)
    expect(midMonth.dailySafeSpend).toBe(5000)

    // Past month -> dailySafeSpend is null
    const pastMonth = computeFinoraDerivedMetrics(parsed, new Date(2027, 0, 5))
    expect(pastMonth.daysLeftInMonth).toBe(0)
    expect(pastMonth.dailySafeSpend).toBeNull()
  })

  it('computes matching Local Tracker KPIs safely', () => {
    const kpis = computeLocalMoneyKpis(
      {
        month: '2026-12',
        income: 80000,
        monthOutflow: 40000,
        allBillsTotal: 20000,
        totalSaved: 160000,
      },
      new Date(2026, 11, 22),
    )
    expect(kpis.savingsRatePct).toBe(50)
    expect(kpis.billsLoadPct).toBe(25)
    expect(kpis.emergencyRunwayMonths).toBe(4)
    expect(kpis.daysLeftInMonth).toBe(10)
    expect(kpis.dailySafeSpend).toBe(4000)

    const empty = computeLocalMoneyKpis(
      { month: '2026-12', income: 0, monthOutflow: 0, allBillsTotal: 0, totalSaved: 0 },
      new Date(2026, 11, 22),
    )
    expect(empty.savingsRatePct).toBeNull()
    expect(empty.billsLoadPct).toBeNull()
    expect(empty.emergencyRunwayMonths).toBeNull()
    expect(empty.dailySafeSpend).toBeNull()
  })
})
