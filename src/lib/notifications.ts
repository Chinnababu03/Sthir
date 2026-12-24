import { getExpiringAlerts } from '@/lib/expiry'
import { getLocalDateKey } from '@/lib/gamification'
import type { SanctuaryState } from '@/types'

const DIGEST_LAST_KEY = 'sthir:digest_last_date'

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export async function requestDigestPermission(): Promise<boolean> {
  if (!isNotificationSupported()) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  try {
    const res = await Notification.requestPermission()
    return res === 'granted'
  } catch {
    return false
  }
}

/** Sends at most one gentle daily browser digest summarizing expiring items and reminders. */
export function maybeSendMorningDigest(state: SanctuaryState): void {
  if (!state.settings.digestEnabled || !isNotificationSupported()) return
  if (Notification.permission !== 'granted') return

  const today = getLocalDateKey()
  try {
    if (window.localStorage.getItem(DIGEST_LAST_KEY) === today) return
  } catch {
    return
  }

  const expiring = getExpiringAlerts(state, today)
  const pendingReminders = state.reminders.filter((r) => !r.completed && (!r.dueDate || r.dueDate <= today))
  const parts: string[] = []
  if (expiring.length > 0) {
    parts.push(`${expiring.length} ${expiring.length === 1 ? 'item' : 'items'} expiring soon`)
  }
  if (pendingReminders.length > 0) {
    parts.push(`${pendingReminders.length} ${pendingReminders.length === 1 ? 'reminder' : 'reminders'} due`)
  }
  if (parts.length === 0) return

  try {
    new Notification('Sthir — Good morning', {
      body: parts.join(' · '),
      icon: '/favicon.svg',
      tag: 'sthir-daily-digest',
    })
    window.localStorage.setItem(DIGEST_LAST_KEY, today)
  } catch {
    // Ignore blocked notifications
  }
}
