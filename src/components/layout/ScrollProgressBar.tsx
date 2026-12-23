import { useEffect, useRef } from 'react'

/** Razor-thin 2px scroll progress indicator updated via rAF (zero React re-renders). */
export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const bar = barRef.current
    if (!bar) return
    let rafId = 0

    const update = () => {
      const doc = document.documentElement
      const maxScroll = Math.max(1, doc.scrollHeight - doc.clientHeight)
      const ratio = doc.scrollHeight > doc.clientHeight + 24 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0
      bar.style.transform = `scaleX(${ratio})`
      rafId = 0
    }

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="scroll-progress-bar"
      style={{ transform: 'scaleX(0)' }}
    />
  )
}
