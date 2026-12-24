import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { SurfaceStyle, VantaEffectId } from '@/types'

export interface VantaEffectInstance {
  destroy: () => void
  resize?: () => void
  renderer?: {
    forceContextLoss?: () => void
    dispose?: () => void
  }
}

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

/** Detects WebGL support safely without leaving dangling contexts. */
export function isWebGLSupported(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    if (!gl) return false
    if ('getExtension' in gl && typeof gl.getExtension === 'function') {
      const loseExt = gl.getExtension('WEBGL_lose_context')
      loseExt?.loseContext()
    }
    return true
  } catch {
    return false
  }
}

/** Pure gate for enabling Lenis inertial smooth scrolling. */
export function shouldEnableLenis(smoothScroll: boolean, reducedMotion: boolean): boolean {
  return smoothScroll && !reducedMotion
}

export interface VantaEnableInput {
  effect: VantaEffectId
  surfaceStyle: SurfaceStyle
  reducedMotion: boolean
  reducedTransparency: boolean
  hidden: boolean
  webglSupported: boolean
  /** When false (mobile/low-memory/saveData), skips loading WebGL three.js chunk. */
  capableDevice?: boolean
}

/**
 * Checks whether the current device can comfortably run a live Vanta WebGL canvas
 * without draining battery, spinning laptop fans, or stalling mobile paint.
 */
export function isVantaCapableDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) {
    return false
  }
  const nav = navigator as Navigator & {
    deviceMemory?: number
    connection?: { saveData?: boolean }
  }
  if (nav.connection?.saveData) return false
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return false
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) return false
  return true
}

/** Pure gate for mounting a live Vanta.js WebGL backdrop. */
export function shouldEnableVanta(opts: VantaEnableInput): boolean {
  return (
    opts.effect !== 'off' &&
    opts.surfaceStyle === 'frost' &&
    !opts.reducedMotion &&
    !opts.reducedTransparency &&
    !opts.hidden &&
    opts.webglSupported &&
    (opts.capableDevice ?? true)
  )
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

/** Cancellation token guard for async dynamic imports (e.g. Vanta effect switching). */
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

/**
 * Resolves a Vanta factory function across Vite ESM, Rolldown, and double-wrapped
 * webpack UMD bundles (`mod`, `mod.default`, or `mod.default.default`).
 */
export function resolveVantaFactory<TOptions>(
  mod: unknown,
): ((options: TOptions) => VantaEffectInstance) | null {
  if (typeof mod === 'function') {
    return mod as (options: TOptions) => VantaEffectInstance
  }
  if (mod && typeof mod === 'object') {
    const rec = mod as Record<string, unknown>
    if (typeof rec.default === 'function') {
      return rec.default as (options: TOptions) => VantaEffectInstance
    }
    if (rec.default && typeof rec.default === 'object') {
      const inner = rec.default as Record<string, unknown>
      if (typeof inner.default === 'function') {
        return inner.default as (options: TOptions) => VantaEffectInstance
      }
    }
  }
  return null
}

/** Cleanly tears down a Vanta instance and forces WebGL context release. */
export function destroyVantaInstance(instance: VantaEffectInstance | null): void {
  if (!instance) return
  try {
    instance.destroy()
  } catch {
    // Ignore teardown errors from already-lost contexts
  }
  try {
    instance.renderer?.forceContextLoss?.()
  } catch {
    // Ignore unsupported context-loss hooks
  }
  try {
    instance.renderer?.dispose?.()
  } catch {
    // Ignore disposal errors
  }
}
