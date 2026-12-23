import { SignIn, SignUp } from '@clerk/react'
import gsap from 'gsap'
import { Leaf } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { LandscapeScene } from '@/components/illustrations/LandscapeScene'
import { VantaBackdrop } from '@/components/layout/VantaBackdrop'
import { prefersReducedMotion } from '@/lib/motion'
import { useAuth } from '@/store/AuthContext'

type AuthTab = 'signin' | 'signup'

const clerkAppearance = {
  variables: {
    colorPrimary: '#4f7349',
    colorBackground: '#ffffff',
    colorInputBackground: '#eceef2',
    colorText: '#141518',
    colorTextSecondary: '#535762',
    colorNeutral: '#4c5059',
    borderRadius: '1rem',
    fontFamily: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif",
  },
  elements: {
    rootBox: 'w-full',
    cardBox: 'w-full shadow-none border-0 bg-transparent',
    card: 'w-full shadow-none border-0 bg-transparent p-0',
    headerTitle: 'font-serif text-brown-700',
    headerSubtitle: 'text-[var(--ink-muted)]',
    socialButtonsBlockButton:
      'rounded-2xl border border-cream-300 bg-cream-100/80 text-brown-700 hover:bg-cream-200/70 shadow-none',
    formButtonPrimary:
      'rounded-2xl bg-[var(--accent-main)] hover:bg-[var(--accent-deep)] text-[var(--accent-fg)] shadow-soft',
    formFieldInput:
      'rounded-2xl border border-cream-300 bg-cream-100/80 text-brown-700',
    footer: 'hidden',
  },
}

export function AuthScreen() {
  const { enterGuestMode } = useAuth()
  const [tab, setTab] = useState<AuthTab>('signin')
  const cardRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    if (!cardRef.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', clearProps: 'transform' },
      )
    })
    return () => ctx.revert()
  }, [])

  return (
    <div className="relative min-h-screen p-4 sm:p-6 lg:flex lg:items-center lg:justify-center lg:p-10">
      <VantaBackdrop theme="pearl" effect="fog" surfaceStyle="frost" />
      <div
        ref={cardRef}
        className="glass-card mx-auto grid w-full max-w-5xl overflow-hidden rounded-[2rem] lg:grid-cols-12"
      >
        {/* Left calm illustrated panel */}
        <div className="relative flex min-h-60 flex-col justify-between overflow-hidden p-8 lg:col-span-6 lg:min-h-[600px] lg:p-10">
          <LandscapeScene palette="sunrise" />
          <div className="relative z-10 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-main)] text-cream-50 shadow-soft">
              <Leaf size={18} />
            </div>
            <span className="font-serif text-xl text-[#4f3f33]">Sthir</span>
          </div>

          <div className="relative z-10 mt-10 max-w-sm rounded-3xl border border-[#fdfbf7]/65 bg-[#fdfbf7]/82 p-5 backdrop-blur-sm">
            <h1 className="font-serif text-2xl font-medium leading-snug text-[#4f3f33] sm:text-3xl">
              A quiet space for your days, habits, and reflections.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#6b5544]/90">
              Sign in with Google or email. Private to your account — track routines, sleep, reading, goals, and mindful rupees.
            </p>
          </div>
        </div>

        {/* Right Clerk auth panel */}
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6">
          <div
            className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-cream-200/70 p-1"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'signin'}
              onClick={() => setTab('signin')}
              className={
                tab === 'signin'
                  ? 'rounded-xl bg-cream-50 py-2 text-xs font-medium text-brown-700 shadow-soft cursor-pointer'
                  : 'rounded-xl py-2 text-xs text-brown-500 hover:text-brown-700 cursor-pointer'
              }
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'signup'}
              onClick={() => setTab('signup')}
              className={
                tab === 'signup'
                  ? 'rounded-xl bg-cream-50 py-2 text-xs font-medium text-brown-700 shadow-soft cursor-pointer'
                  : 'rounded-xl py-2 text-xs text-brown-500 hover:text-brown-700 cursor-pointer'
              }
            >
              Create account
            </button>
          </div>

          <div className="flex justify-center">
            {tab === 'signin' ? (
              <SignIn
                routing="hash"
                appearance={clerkAppearance}
                fallbackRedirectUrl="/"
              />
            ) : (
              <SignUp
                routing="hash"
                appearance={clerkAppearance}
                fallbackRedirectUrl="/"
              />
            )}
          </div>

          <div className="mt-6 border-t border-cream-300/60 pt-4 text-center">
            <button
              type="button"
              onClick={enterGuestMode}
              className="text-xs font-medium text-brown-500 underline-offset-4 hover:text-brown-700 hover:underline cursor-pointer"
            >
              Continue locally without an account
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
