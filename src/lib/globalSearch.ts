import { formatShortDate } from '@/lib/format'
import type { GrowthTab, NotebookTab, RouteId, SanctuaryState } from '@/types'

export interface SearchHit {
  id: string
  group: string
  label: string
  hint: string
  route: RouteId
  tab?: NotebookTab | GrowthTab
}

interface RankedHit extends SearchHit {
  score: number
}

function scoreField(text: string | undefined, q: string, weight: number): number {
  if (!text) return 0
  const lower = text.toLowerCase()
  if (lower === q) return weight * 4
  if (lower.startsWith(q)) return weight * 3
  if (lower.includes(q)) return weight
  return 0
}

/** Ranked full-text search across saved notes, books, goals, events, reminders, groceries, products, and rules. */
export function searchSavedRecords(state: SanctuaryState, rawQuery: string, limit = 12): SearchHit[] {
  const q = rawQuery.trim().toLowerCase()
  if (q.length < 2) return []
  const ranked: RankedHit[] = []

  const maybePush = (score: number, hit: SearchHit) => {
    if (score > 0) ranked.push({ ...hit, score })
  }

  for (const j of state.journal) {
    const score = Math.max(scoreField(j.title, q, 10), scoreField(j.content, q, 3))
    maybePush(score, {
      id: `sr-j-${j.id}`,
      group: 'Notes & Journal',
      label: j.title,
      hint: formatShortDate(j.date),
      route: 'notebook',
      tab: 'journal',
    })
  }

  for (const b of state.bookshelf) {
    const score = Math.max(
      scoreField(b.title, q, 10),
      scoreField(b.author, q, 6),
      scoreField(b.notes, q, 3),
    )
    maybePush(score, {
      id: `sr-b-${b.id}`,
      group: 'Books',
      label: b.title,
      hint: b.author,
      route: 'notebook',
      tab: 'books',
    })
  }

  for (const g of state.goals) {
    const score = Math.max(scoreField(g.title, q, 10), scoreField(g.note, q, 3))
    maybePush(score, {
      id: `sr-goal-${g.id}`,
      group: 'Goals',
      label: g.title,
      hint: `${g.progress}%`,
      route: 'notebook',
      tab: 'goals',
    })
  }

  for (const ev of state.calendarEvents) {
    const score = scoreField(ev.title, q, 10)
    maybePush(score, {
      id: `sr-ev-${ev.id}`,
      group: 'Calendar',
      label: ev.title,
      hint: formatShortDate(ev.date),
      route: 'calendar',
    })
  }

  for (const r of state.reminders) {
    const score = Math.max(scoreField(r.title, q, 10), scoreField(r.note, q, 4))
    maybePush(score, {
      id: `sr-rem-${r.id}`,
      group: 'Reminders',
      label: r.title,
      hint: r.dueDate ? formatShortDate(r.dueDate) : 'Today',
      route: 'today',
    })
  }

  for (const item of state.groceries) {
    const score = Math.max(scoreField(item.label, q, 10), scoreField(item.category, q, 4))
    maybePush(score, {
      id: `sr-groc-${item.id}`,
      group: item.inPantry ? 'Pantry' : 'Groceries',
      label: item.label,
      hint: item.quantity ?? item.category,
      route: 'groceries',
    })
  }

  for (const prod of state.skinHair.products) {
    const score = Math.max(
      scoreField(prod.name, q, 10),
      scoreField(prod.category, q, 5),
      scoreField(prod.note, q, 3),
    )
    maybePush(score, {
      id: `sr-prod-${prod.id}`,
      group: 'Care & Medicines',
      label: prod.name,
      hint: prod.category,
      route: 'skin-hair',
    })
  }

  for (const rule of state.rules) {
    const score = Math.max(scoreField(rule.title, q, 10), scoreField(rule.detail, q, 3))
    maybePush(score, {
      id: `sr-rule-${rule.id}`,
      group: 'Rules',
      label: rule.title,
      hint: rule.category,
      route: 'growth',
      tab: 'rules',
    })
  }

  return ranked
    .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label))
    .slice(0, limit)
    .map(({ score: _score, ...hit }) => hit)
}
