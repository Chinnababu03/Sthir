import { Leaf } from 'lucide-react'
import App from '@/App'
import { AuthScreen } from '@/components/auth/AuthScreen'
import { useAuth } from '@/store/AuthContext'
import { SanctuaryProvider } from '@/store/SanctuaryContext'

export function AuthGate() {
  const { configured, loading, user, guestMode } = useAuth()

  if (loading) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-cream-100"
        aria-live="polite"
      >
        <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-[var(--accent-main)] text-cream-50 shadow-soft">
          <Leaf size={22} />
        </div>
        <p className="font-serif text-base text-brown-600">Opening your sanctuary...</p>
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
