import { describe, expect, it } from 'vitest'
import { createCancelGuard, createPauseCounter, shouldEnableLenis } from '@/lib/motion'

describe('motion & Lenis guards', () => {
  it('enables Lenis only when smoothScroll is true and reducedMotion is false', () => {
    expect(shouldEnableLenis(true, false)).toBe(true)
    expect(shouldEnableLenis(false, false)).toBe(false)
    expect(shouldEnableLenis(true, true)).toBe(false)
    expect(shouldEnableLenis(false, true)).toBe(false)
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

  it('tracks async cancellation cleanly', () => {
    const guard = createCancelGuard()
    expect(guard.isCancelled()).toBe(false)
    guard.cancel()
    expect(guard.isCancelled()).toBe(true)
  })
})
