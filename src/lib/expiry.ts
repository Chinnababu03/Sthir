import { parseIsoDateSafe, toDateKey } from '@/lib/format'
import type { SanctuaryState, SkinHairProduct } from '@/types'

export type ExpiryTone = 'expired' | 'soon' | 'safe'

export interface ExpiryStatus {
  daysLeft: number
  tone: ExpiryTone
  label: string
  effectiveDate: string
  source: 'printed' | 'pao'
}

export interface ExpiryAlertItem {
  id: string
  kind: 'grocery' | 'product'
  name: string
  expiryDate: string
  daysLeft: number
  tone: 'expired' | 'soon'
  label: string
  source: 'printed' | 'pao'
}

/** Thresholds tuned to real household usage: food spoils fast, skincare/medicine needs 30d notice. */
export const GROCERY_EXPIRY_WARN_DAYS = 7
export const PRODUCT_EXPIRY_WARN_DAYS = 30

/** Adds `months` calendar months safely to a `YYYY-MM-DD` key. */
export function addMonthsToDateKey(dateKey: string, months: number): string | undefined {
  const base = parseIsoDateSafe(dateKey)
  if (!base || !Number.isFinite(months) || months <= 0) return undefined
  const target = new Date(base.getFullYear(), base.getMonth() + Math.round(months), base.getDate())
  return toDateKey(target)
}

/** Resolves the earliest applicable expiration date (printed expiry vs. openedDate + PAO months). */
export function resolveProductExpiry(
  product: Pick<SkinHairProduct, 'expiryDate' | 'openedDate' | 'paoMonths'>,
): { date: string; source: 'printed' | 'pao' } | null {
  const printed = product.expiryDate
  const pao =
    product.openedDate && product.paoMonths
      ? addMonthsToDateKey(product.openedDate, product.paoMonths)
      : undefined

  if (printed && pao) {
    return pao < printed ? { date: pao, source: 'pao' } : { date: printed, source: 'printed' }
  }
  if (pao) return { date: pao, source: 'pao' }
  if (printed) return { date: printed, source: 'printed' }
  return null
}

/** Computes whole days from `todayKey` to `expiryDate` and assigns a semantic alert tone. */
export function getExpiryStatus(
  expiryDate: string | undefined,
  todayKey: string,
  warnDays: number,
  source: 'printed' | 'pao' = 'printed',
): ExpiryStatus | null {
  if (!expiryDate) return null
  const exp = parseIsoDateSafe(expiryDate)
  const today = parseIsoDateSafe(todayKey)
  if (!exp || !today) return null

  const msPerDay = 86_400_000
  const daysLeft = Math.round((exp.getTime() - today.getTime()) / msPerDay)

  if (daysLeft < 0) {
    const abs = Math.abs(daysLeft)
    return {
      daysLeft,
      tone: 'expired',
      label: abs === 1 ? 'Expired yesterday' : `Expired ${abs}d ago`,
      effectiveDate: expiryDate,
      source,
    }
  }
  if (daysLeft === 0) {
    return {
      daysLeft: 0,
      tone: 'soon',
      label: 'Expires today',
      effectiveDate: expiryDate,
      source,
    }
  }
  if (daysLeft <= warnDays) {
    return {
      daysLeft,
      tone: 'soon',
      label: daysLeft === 1 ? '1d left' : `${daysLeft}d left`,
      effectiveDate: expiryDate,
      source,
    }
  }
  return {
    daysLeft,
    tone: 'safe',
    label: `${daysLeft}d left`,
    effectiveDate: expiryDate,
    source,
  }
}

/** Returns all expired or soon-expiring active groceries/pantry items and products sorted by urgency. */
export function getExpiringAlerts(state: SanctuaryState, todayKey: string): ExpiryAlertItem[] {
  const alerts: ExpiryAlertItem[] = []

  for (const item of state.groceries) {
    if ((!item.inPantry && item.checked) || !item.expiryDate) continue
    const status = getExpiryStatus(item.expiryDate, todayKey, GROCERY_EXPIRY_WARN_DAYS)
    if (status && status.tone !== 'safe') {
      alerts.push({
        id: `groc-${item.id}`,
        kind: 'grocery',
        name: item.label,
        expiryDate: status.effectiveDate,
        daysLeft: status.daysLeft,
        tone: status.tone,
        label: status.label,
        source: status.source,
      })
    }
  }

  for (const prod of state.skinHair.products) {
    const resolved = resolveProductExpiry(prod)
    if (!resolved) continue
    const status = getExpiryStatus(
      resolved.date,
      todayKey,
      PRODUCT_EXPIRY_WARN_DAYS,
      resolved.source,
    )
    if (status && status.tone !== 'safe') {
      alerts.push({
        id: `prod-${prod.id}`,
        kind: 'product',
        name: prod.name,
        expiryDate: status.effectiveDate,
        daysLeft: status.daysLeft,
        tone: status.tone,
        label: status.source === 'pao' ? `${status.label} (PAO)` : status.label,
        source: status.source,
      })
    }
  }

  return alerts.sort((a, b) => a.daysLeft - b.daysLeft || a.name.localeCompare(b.name))
}
