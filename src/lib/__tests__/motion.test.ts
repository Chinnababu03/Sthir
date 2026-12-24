import { describe, expect, it, vi } from 'vitest'
import {
  createCancelGuard,
  createPauseCounter,
  destroyVantaInstance,
  resolveVantaFactory,
  shouldEnableLenis,
  shouldEnableVanta,
} from '@/lib/motion'

describe('motion, Lenis & Vanta guards', () => {
  it('enables Lenis only when smoothScroll is true and reducedMotion is false', () => {
    expect(shouldEnableLenis(true, false)).toBe(true)
    expect(shouldEnableLenis(false, false)).toBe(false)
    expect(shouldEnableLenis(true, true)).toBe(false)
    expect(shouldEnableLenis(false, true)).toBe(false)
  })

  it('enables Vanta only on frost surface with active effect, visible tab, WebGL, and no reduced motion/transparency', () => {
    const base = {
      effect: 'fog' as const,
      surfaceStyle: 'frost' as const,
      reducedMotion: false,
      reducedTransparency: false,
      hidden: false,
      webglSupported: true,
    }
    expect(shouldEnableVanta(base)).toBe(true)
    expect(shouldEnableVanta({ ...base, effect: 'off' })).toBe(false)
    expect(shouldEnableVanta({ ...base, surfaceStyle: 'paper' })).toBe(false)
    expect(shouldEnableVanta({ ...base, reducedMotion: true })).toBe(false)
    expect(shouldEnableVanta({ ...base, reducedTransparency: true })).toBe(false)
    expect(shouldEnableVanta({ ...base, hidden: true })).toBe(false)
    expect(shouldEnableVanta({ ...base, webglSupported: false })).toBe(false)
    expect(shouldEnableVanta({ ...base, capableDevice: false })).toBe(false)
    expect(shouldEnableVanta({ ...base, capableDevice: true })).toBe(true)
  })

  it('ref-counts stacked overlay pauses without resuming early or going negative', () => {
    const counter = createPauseCounter()
    expect(counter.isPaused()).toBe(false)
    expect(counter.pause()).toBe(1)
    expect(counter.isPaused()).toBe(true)
    expect(counter.pause()).toBe(2)
    expect(counter.resume()).toBe(1)
    expect(counter.isPaused()).toBe(true)
    expect(counter.resume()).toBe(0)
    expect(counter.isPaused()).toBe(false)
    expect(counter.resume()).toBe(0)
    expect(counter.isPaused()).toBe(false)
  })

  it('tracks async import cancellation cleanly', () => {
    const guard = createCancelGuard()
    expect(guard.isCancelled()).toBe(false)
    guard.cancel()
    expect(guard.isCancelled()).toBe(true)
  })

  it('tears down Vanta instances and forces WebGL context release safely', () => {
    const destroy = vi.fn()
    const forceContextLoss = vi.fn()
    const dispose = vi.fn()

    destroyVantaInstance({
      destroy,
      renderer: { forceContextLoss, dispose },
    })

    expect(destroy).toHaveBeenCalledTimes(1)
    expect(forceContextLoss).toHaveBeenCalledTimes(1)
    expect(dispose).toHaveBeenCalledTimes(1)

    // Swallows errors and handles null
    expect(() => destroyVantaInstance(null)).not.toThrow()
    expect(() =>
      destroyVantaInstance({
        destroy: () => {
          throw new Error('context lost')
        },
        renderer: {
          forceContextLoss: () => {
            throw new Error('no ext')
          },
          dispose: () => {
            throw new Error('already disposed')
          },
        },
      }),
    ).not.toThrow()
  })

  it('unwraps Vanta factory functions across ESM, CJS, and double-wrapped UMD exports', () => {
    const fn = () => ({ destroy: () => {} })
    expect(resolveVantaFactory(fn)).toBe(fn)
    expect(resolveVantaFactory({ default: fn })).toBe(fn)
    expect(resolveVantaFactory({ default: { default: fn } })).toBe(fn)
    expect(resolveVantaFactory({ default: {} })).toBeNull()
    expect(resolveVantaFactory(null)).toBeNull()
    expect(resolveVantaFactory('bad')).toBeNull()
  })
})
