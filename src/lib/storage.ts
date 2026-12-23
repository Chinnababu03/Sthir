export interface StorageAdapter<T> {
  get: () => T | null
  set: (value: T) => boolean
  remove: () => void
  subscribe: (listener: () => void) => () => void
}

const DEFAULT_KEY = 'sanctuary:state:v2'

/**
 * Creates a safe, swappable persistence adapter backed by localStorage.
 * Handles private-browsing/quota errors gracefully and supports cross-tab sync.
 */
export function createLocalStorageAdapter<T>(
  key = DEFAULT_KEY,
  validate?: (raw: unknown) => T | null,
): StorageAdapter<T> {
  function canUseStorage(): boolean {
    try {
      return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
    } catch {
      return false
    }
  }

  return {
    get() {
      if (!canUseStorage()) return null
      try {
        const raw = window.localStorage.getItem(key)
        if (!raw) return null
        const parsed: unknown = JSON.parse(raw)
        return validate ? validate(parsed) : (parsed as T)
      } catch {
        return null
      }
    },

    set(value: T) {
      if (!canUseStorage()) return false
      try {
        window.localStorage.setItem(key, JSON.stringify(value))
        return true
      } catch {
        return false
      }
    },

    remove() {
      if (!canUseStorage()) return
      try {
        window.localStorage.removeItem(key)
      } catch {
        // Ignore storage restrictions
      }
    },

    subscribe(listener: () => void) {
      if (typeof window === 'undefined') return () => {}
      const onStorage = (event: StorageEvent) => {
        if (event.key === key) listener()
      }
      window.addEventListener('storage', onStorage)
      return () => window.removeEventListener('storage', onStorage)
    },
  }
}

export const STORAGE_KEY = DEFAULT_KEY
