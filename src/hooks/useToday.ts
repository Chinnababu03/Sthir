import { useEffect, useState } from 'react'
import { getLocalDateKey } from '@/lib/gamification'

/** Computes milliseconds until the next local midnight (plus a small 250ms buffer). */
export function msUntilNextMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 250)
  return Math.max(1000, next.getTime() - now.getTime())
}

/**
 * Returns the live local `YYYY-MM-DD` date key and automatically refreshes at local
 * midnight or when the tab becomes visible again so "today" never goes stale overnight.
 */
export function useToday(): string {
  const [todayKey, setTodayKey] = useState(() => getLocalDateKey())

  useEffect(() => {
    let timer = 0
    const syncAndSchedule = () => {
      const current = getLocalDateKey()
      setTodayKey((prev) => (prev === current ? prev : current))
      window.clearTimeout(timer)
      timer = window.setTimeout(syncAndSchedule, msUntilNextMidnight())
    }

    timer = window.setTimeout(syncAndSchedule, msUntilNextMidnight())

    const onVisibility = () => {
      if (!document.hidden) syncAndSchedule()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return todayKey
}
