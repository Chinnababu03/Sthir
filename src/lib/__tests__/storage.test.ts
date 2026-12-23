import { afterEach, describe, expect, it, vi } from 'vitest'
import { createLocalStorageAdapter } from '@/lib/storage'

function stubWindowStorage(store: Map<string, string>, throwOnSet = false) {
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (throwOnSet) throw new Error('QuotaExceededError')
        store.set(k, v)
      },
      removeItem: (k: string) => {
        store.delete(k)
      },
    },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('storage adapter', () => {
  it('round-trips JSON values and supports removal', () => {
    const map = new Map<string, string>()
    stubWindowStorage(map)
    const adapter = createLocalStorageAdapter<{ count: number }>('test:key')

    expect(adapter.get()).toBeNull()
    expect(adapter.set({ count: 7 })).toBe(true)
    expect(adapter.get()).toEqual({ count: 7 })
    adapter.remove()
    expect(adapter.get()).toBeNull()
  })

  it('returns null on corrupted JSON or failed validation', () => {
    const map = new Map<string, string>([['test:bad', '{broken']])
    stubWindowStorage(map)
    const adapter = createLocalStorageAdapter<{ ok: boolean }>('test:bad', (raw) =>
      typeof raw === 'object' && raw !== null && 'ok' in raw ? (raw as { ok: boolean }) : null,
    )
    expect(adapter.get()).toBeNull()

    map.set('test:bad', '{"wrong":1}')
    expect(adapter.get()).toBeNull()
  })

  it('handles quota errors gracefully without throwing', () => {
    const map = new Map<string, string>()
    stubWindowStorage(map, true)
    const adapter = createLocalStorageAdapter<{ big: string }>('test:quota')
    expect(adapter.set({ big: 'data' })).toBe(false)
  })
})
