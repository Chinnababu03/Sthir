import { useClerk, useSession, useUser } from '@clerk/react'
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { setSupabaseAccessTokenProvider } from '@/lib/supabase'

export interface AuthUser {
  id: string
  email: string
  name: string
  imageUrl?: string
}

interface AuthContextValue {
  configured: boolean
  loading: boolean
  user: AuthUser | null
  guestMode: boolean
  signOut: () => Promise<void>
  openUserProfile: () => void
  enterGuestMode: () => void
  leaveGuestMode: () => void
}

const GUEST_STORAGE_KEY = 'sanctuary:guest_mode'
const CLEAR_FLAG_PREFIX = 'sanctuary:clear_on_signout:'
const DIRTY_FLAG_PREFIX = 'sanctuary:dirty:'
const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined

function clearUserLocalCacheIfFlagged(prevUserId: string) {
  try {
    // Safety gate: never wipe unsynced local edits on sign-out so data cannot be lost.
    const dirty = window.localStorage.getItem(`${DIRTY_FLAG_PREFIX}${prevUserId}`)
    if (dirty === '1') return

    const flag = window.localStorage.getItem(`${CLEAR_FLAG_PREFIX}${prevUserId}`)
    if (flag === '0') return
    window.localStorage.removeItem(`sanctuary:state:v2:${prevUserId}`)
    window.localStorage.removeItem(`${CLEAR_FLAG_PREFIX}${prevUserId}`)
    window.localStorage.removeItem(`${DIRTY_FLAG_PREFIX}${prevUserId}`)
  } catch {
    // Ignore storage restrictions
  }
}

// oxlint-disable-next-line react/only-export-components
export function isClerkConfigured(): boolean {
  return Boolean(clerkKey && clerkKey.startsWith('pk_'))
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readInitialGuest(): boolean {
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(GUEST_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

/** Active Clerk-backed AuthProvider (mounted only inside <ClerkProvider>). */
function ClerkAuthAdapter({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, user } = useUser()
  const { session } = useSession()
  const { signOut: clerkSignOut, openUserProfile: clerkOpenUserProfile } = useClerk()
  const [guestMode, setGuestMode] = useState<boolean>(() => readInitialGuest())
  const prevUserIdRef = useRef<string | null>(null)

  // Clear local cache on ANY sign-out path (custom button, Clerk <UserButton />, or session expiry)
  useEffect(() => {
    const currentId = isSignedIn && user ? user.id : null
    const prevId = prevUserIdRef.current
    if (prevId && prevId !== currentId) {
      clearUserLocalCacheIfFlagged(prevId)
    }
    prevUserIdRef.current = currentId
  }, [isSignedIn, user])

  // Keep Supabase Third-Party Auth client wired with the active Clerk session JWT.
  useEffect(() => {
    if (isSignedIn && session) {
      setSupabaseAccessTokenProvider(async () => session.getToken())
    } else {
      setSupabaseAccessTokenProvider(null)
    }
    return () => {
      setSupabaseAccessTokenProvider(null)
    }
  }, [isSignedIn, session])

  const authUser = useMemo<AuthUser | null>(() => {
    if (!isSignedIn || !user) return null
    return {
      id: user.id,
      email: user.primaryEmailAddress?.emailAddress ?? '',
      name: user.fullName ?? user.firstName ?? '',
      imageUrl: user.imageUrl,
    }
  }, [isSignedIn, user])

  const signOut = useCallback(async () => {
    const prevId = prevUserIdRef.current
    if (prevId) clearUserLocalCacheIfFlagged(prevId)
    try {
      window.sessionStorage.removeItem(GUEST_STORAGE_KEY)
    } catch {
      // Ignore storage restrictions
    }
    setGuestMode(false)
    setSupabaseAccessTokenProvider(null)
    await clerkSignOut({ redirectUrl: window.location.origin })
  }, [clerkSignOut])

  const enterGuestMode = useCallback(() => {
    try {
      window.sessionStorage.setItem(GUEST_STORAGE_KEY, '1')
    } catch {
      // Ignore storage restrictions
    }
    setGuestMode(true)
  }, [])

  const leaveGuestMode = useCallback(() => {
    try {
      window.sessionStorage.removeItem(GUEST_STORAGE_KEY)
    } catch {
      // Ignore storage restrictions
    }
    setGuestMode(false)
  }, [])

  const openUserProfile = useCallback(() => {
    clerkOpenUserProfile()
  }, [clerkOpenUserProfile])

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: true,
      loading: !isLoaded,
      user: authUser,
      guestMode: authUser ? false : guestMode,
      signOut,
      openUserProfile,
      enterGuestMode,
      leaveGuestMode,
    }),
    [authUser, enterGuestMode, guestMode, isLoaded, leaveGuestMode, openUserProfile, signOut],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

/** Local-only fallback when Clerk publishable key is not configured. */
function LocalAuthFallback({ children }: { children: ReactNode }) {
  const noop = useCallback(async () => {}, [])
  const noopSync = useCallback(() => {}, [])
  const value = useMemo<AuthContextValue>(
    () => ({
      configured: false,
      loading: false,
      user: null,
      guestMode: true,
      signOut: noop,
      openUserProfile: noopSync,
      enterGuestMode: noopSync,
      leaveGuestMode: noopSync,
    }),
    [noop, noopSync],
  )
  return <AuthContext value={value}>{children}</AuthContext>
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return isClerkConfigured() ? (
    <ClerkAuthAdapter>{children}</ClerkAuthAdapter>
  ) : (
    <LocalAuthFallback>{children}</LocalAuthFallback>
  )
}

// oxlint-disable-next-line react/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = use(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
