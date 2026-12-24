import { useRef, type TouchEvent } from 'react'

interface SwipeActionOptions {
  onSwipeRight?: () => void
  onSwipeLeft?: () => void
  thresholdPx?: number
}

/**
 * Lightweight mobile swipe-gesture hook:
 * swipe right → complete, swipe left → snooze / delete.
 */
export function useSwipeAction({
  onSwipeRight,
  onSwipeLeft,
  thresholdPx = 64,
}: SwipeActionOptions) {
  const startXRef = useRef<number | null>(null)
  const startYRef = useRef<number | null>(null)

  const onTouchStart = (e: TouchEvent) => {
    const touch = e.touches[0]
    if (!touch) return
    startXRef.current = touch.clientX
    startYRef.current = touch.clientY
  }

  const onTouchEnd = (e: TouchEvent) => {
    const touch = e.changedTouches[0]
    if (!touch || startXRef.current === null || startYRef.current === null) return
    const dx = touch.clientX - startXRef.current
    const dy = touch.clientY - startYRef.current
    startXRef.current = null
    startYRef.current = null
    // Ignore vertical scrolls
    if (Math.abs(dy) > Math.abs(dx) * 0.8) return
    if (dx >= thresholdPx) onSwipeRight?.()
    else if (dx <= -thresholdPx) onSwipeLeft?.()
  }

  return { onTouchStart, onTouchEnd }
}
