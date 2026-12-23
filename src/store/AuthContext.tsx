import { useClerk, useSession, useUser } from '@clerk/react'
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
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
  enterGuestMode: () => void
  leaveGuestMode: () => void
}

const GUEST_STORAGE_KEY = 'sanctuary:guest_mode'
const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined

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
  const { signOut: clerkSignOut } = useClerk()
  const [guestMode, setGuestMode] = useState<boolean>(() => readInitialGuest())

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

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: true,
      loading: !isLoaded,
      user: authUser,
      guestMode: authUser ? false : guestMode,
      signOut,
      enterGuestMode,
      leaveGuestMode,
    }),
    [authUser, enterGuestMode, guestMode, isLoaded, leaveGuestMode, signOut],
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
