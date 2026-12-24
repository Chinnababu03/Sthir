import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

let pluginsRegistered = false

/** Registers GSAP ScrollTrigger exactly once per app lifecycle. */
export function registerMotionPlugins(): void {
  if (pluginsRegistered) return
  gsap.registerPlugin(ScrollTrigger)
  pluginsRegistered = true
}

/** Checks OS reduced-motion preference safely (SSR/test-safe). */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Checks OS reduced-transparency preference safely (SSR/test-safe). */
export function prefersReducedTransparency(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-transparency: reduce)').matches
}

/** Pure gate for enabling Lenis inertial smooth scrolling. */
export function shouldEnableLenis(smoothScroll: boolean, reducedMotion: boolean): boolean {
  return smoothScroll && !reducedMotion
}

/** Reference-counted pause tracker so stacked overlays keep Lenis paused safely. */
export function createPauseCounter() {
  let count = 0
  return {
    pause(): number {
      count += 1
      return count
    },
    resume(): number {
      count = Math.max(0, count - 1)
      return count
    },
    isPaused(): boolean {
      return count > 0
    },
  }
}

/** Cancellation token guard for async flows. */
export function createCancelGuard() {
  let cancelled = false
  return {
    cancel(): void {
      cancelled = true
    },
    isCancelled(): boolean {
      return cancelled
    },
  }
}
