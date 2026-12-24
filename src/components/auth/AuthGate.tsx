import { AuthenticateWithRedirectCallback } from '@clerk/react'
import App from '@/App'
import { AuthScreen } from '@/components/auth/AuthScreen'
import { CairnIllustration } from '@/components/illustrations/CairnIllustration'
import { useAuth } from '@/store/AuthContext'
import { SanctuaryProvider } from '@/store/SanctuaryContext'

const LOADING_PILLARS = [
  { id: 'schedule' as const, label: 'Schedule', done: 1, total: 1, ratio: 0.9, color: '#9ab0c2' },
  { id: 'skinHair' as const, label: 'Care', done: 1, total: 1, ratio: 0.85, color: '#cc8b5a' },
  { id: 'trackers' as const, label: 'Trackers', done: 1, total: 1, ratio: 0.85, color: '#c594a4' },
  { id: 'habits' as const, label: 'Habits', done: 1, total: 1, ratio: 0.9, color: '#6c8f65' },
]

export function AuthGate() {
  const { configured, loading, user, guestMode } = useAuth()

  // Handle Google OAuth redirect callback silently inside Sthir's calm chrome
  if (configured && typeof window !== 'undefined' && window.location.pathname === '/sso-callback') {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-3" aria-live="polite">
        <div className="frost-backdrop" aria-hidden="true" />
        <CairnIllustration pillars={LOADING_PILLARS} size="sm" />
        <p className="font-serif text-base text-brown-700">Completing sign-in…</p>
        <AuthenticateWithRedirectCallback
          signInFallbackRedirectUrl="/"
          signUpFallbackRedirectUrl="/"
        />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-3" aria-live="polite">
        <div className="frost-backdrop" aria-hidden="true" />
        <div className="animate-pulse">
          <CairnIllustration pillars={LOADING_PILLARS} size="sm" />
        </div>
        <p className="font-serif text-base text-brown-700">Opening Sthir…</p>
      </div>
    )
  }

  if (configured && !user && !guestMode) {
    return <AuthScreen />
  }

  // Keyed by user ID so switching accounts never leaks in-memory state between users.
  return (
    <SanctuaryProvider key={user?.id ?? 'guest'} userId={user?.id}>
      <App />
    </SanctuaryProvider>
  )
}
