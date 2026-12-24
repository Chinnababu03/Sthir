import { ClerkProvider } from '@clerk/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { AuthGate } from './components/auth/AuthGate.tsx'
import { AuthProvider, isClerkConfigured } from './store/AuthContext.tsx'

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined

const appTree = (
  <AuthProvider>
    <AuthGate />
  </AuthProvider>
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isClerkConfigured() && clerkPublishableKey ? (
      <ClerkProvider publishableKey={clerkPublishableKey} afterSignOutUrl="/">
        {appTree}
      </ClerkProvider>
    ) : (
      appTree
    )}
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ignore SW registration failures on unsupported/restricted environments
    })
  })
}
