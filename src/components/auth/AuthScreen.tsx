import { useSignIn, useSignUp } from '@clerk/react'
import gsap from 'gsap'
import { ArrowLeft, ArrowRight, Loader2, Mail, ShieldCheck } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { CairnIllustration } from '@/components/illustrations/CairnIllustration'
import { VantaBackdrop } from '@/components/layout/VantaBackdrop'
import { SegmentedPill } from '@/components/ui/segmented-pill'
import type { PillarStatus } from '@/lib/gamification'
import { prefersReducedMotion } from '@/lib/motion'
import { useAuth } from '@/store/AuthContext'

type AuthTab = 'signin' | 'signup'
type AuthStep = 'entry' | 'verify'

const AUTH_TABS: { id: AuthTab; label: string }[] = [
  { id: 'signin', label: 'Sign in' },
  { id: 'signup', label: 'Create account' },
]

const SHOWCASE_PILLARS: PillarStatus[] = [
  { id: 'schedule', label: 'Schedule', done: 4, total: 5, ratio: 0.85, color: '#9ab0c2' },
  { id: 'skinHair', label: 'Care', done: 3, total: 4, ratio: 0.78, color: '#cc8b5a' },
  { id: 'trackers', label: 'Trackers', done: 4, total: 5, ratio: 0.82, color: '#c594a4' },
  { id: 'habits', label: 'Habits', done: 3, total: 3, ratio: 0.92, color: '#6c8f65' },
]

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  )
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback
  const e = err as { longMessage?: string; message?: string; errors?: { longMessage?: string; message?: string }[] }
  return e.longMessage || e.message || e.errors?.[0]?.longMessage || e.errors?.[0]?.message || fallback
}

/**
 * Bespoke frosted-glass authentication screen for Sthir powered headlessly by
 * Clerk Core 3 hooks (`useSignIn` / `useSignUp`). Zero third-party auth chrome,
 * badges, or legacy branding — pure Pearl Frost + animated Cairn identity.
 */
export function AuthScreen() {
  const { enterGuestMode } = useAuth()
  const { signIn, fetchStatus: signInFetch } = useSignIn()
  const { signUp, fetchStatus: signUpFetch } = useSignUp()

  const [tab, setTab] = useState<AuthTab>('signin')
  const [step, setStep] = useState<AuthStep>('entry')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [highlightedPillar, setHighlightedPillar] = useState<PillarStatus['id'] | null>(null)

  const shellRef = useRef<HTMLDivElement | null>(null)
  const cairnWrapRef = useRef<HTMLDivElement | null>(null)
  const cairnFloatRef = useRef<HTMLDivElement | null>(null)
  const formRef = useRef<HTMLDivElement | null>(null)

  const isFetching = busy || signInFetch === 'fetching' || signUpFetch === 'fetching'

  // Resend cooldown ticker
  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  // Single orchestrated entrance + gentle Cairn settle & breath
  useLayoutEffect(() => {
    const shell = shellRef.current
    if (!shell || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        shell,
        { opacity: 0, y: 18, scale: 0.985 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.58,
          ease: 'power3.out',
          clearProps: 'transform',
        },
      )

      const stones = shell.querySelectorAll<SVGGElement>('[data-cairn="hero"] [data-cairn-stone]')
      if (stones.length > 0) {
        gsap.fromTo(
          stones,
          { scale: 0.9, y: -14, opacity: 0, transformOrigin: 'center center' },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.72,
            delay: 0.16,
            stagger: 0.085,
            ease: 'back.out(1.25)',
            clearProps: 'transform,opacity',
          },
        )
      }

      if (cairnFloatRef.current) {
        gsap.to(cairnFloatRef.current, {
          y: -8,
          duration: 3.8,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })
      }
    }, shell)
    return () => ctx.revert()
  }, [])

  // Subtle desktop-only pointer parallax on outer Cairn wrapper
  useEffect(() => {
    const shell = shellRef.current
    const wrap = cairnWrapRef.current
    if (!shell || !wrap || prefersReducedMotion()) return
    const fine = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches
    if (!fine) return

    const xTo = gsap.quickTo(wrap, 'x', { duration: 0.65, ease: 'power2.out' })
    const yTo = gsap.quickTo(wrap, 'y', { duration: 0.65, ease: 'power2.out' })
    let rect = shell.getBoundingClientRect()
    let rafId = 0
    let lx = 0
    let ly = 0

    const onEnter = () => {
      rect = shell.getBoundingClientRect()
    }
    const onMove = (e: PointerEvent) => {
      lx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5
      ly = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5
      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          xTo(lx * 14)
          yTo(ly * 12)
          rafId = 0
        })
      }
    }
    const onLeave = () => {
      xTo(0)
      yTo(0)
    }
    shell.addEventListener('pointerenter', onEnter)
    shell.addEventListener('pointermove', onMove)
    shell.addEventListener('pointerleave', onLeave)
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      shell.removeEventListener('pointerenter', onEnter)
      shell.removeEventListener('pointermove', onMove)
      shell.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  // Smooth crossfade on tab/step transition
  useLayoutEffect(() => {
    if (!formRef.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        formRef.current,
        { opacity: 0, x: 10 },
        { opacity: 1, x: 0, duration: 0.28, ease: 'power2.out', clearProps: 'transform' },
      )
    })
    return () => ctx.revert()
  }, [tab, step])

  function switchTab(next: AuthTab) {
    setTab(next)
    setStep('entry')
    setCode('')
    setErrorMsg('')
  }

  async function handleGoogle() {
    setErrorMsg('')
    setGoogleBusy(true)
    try {
      const origin = window.location.origin
      const redirectUrl = `${origin}/`
      const redirectCallbackUrl = `${origin}/sso-callback`
      const result =
        tab === 'signin'
          ? await signIn.sso({ strategy: 'oauth_google', redirectUrl, redirectCallbackUrl })
          : await signUp.sso({ strategy: 'oauth_google', redirectUrl, redirectCallbackUrl })
      if (result.error) {
        setErrorMsg(extractErrorMessage(result.error, 'Could not start Google sign-in. Please try again.'))
        setGoogleBusy(false)
      }
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Could not start Google sign-in. Please try again.'))
      setGoogleBusy(false)
    }
  }

  async function handleSendCode(e?: FormEvent) {
    e?.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) return
    setErrorMsg('')
    setBusy(true)
    try {
      if (tab === 'signin') {
        const res = await signIn.emailCode.sendCode({ emailAddress: trimmed })
        if (res.error) {
          setErrorMsg(
            extractErrorMessage(
              res.error,
              'Could not find an account for this email. Try Create account instead.',
            ),
          )
          return
        }
      } else {
        const createRes = await signUp.create({ emailAddress: trimmed })
        if (createRes.error) {
          // If the email already has an account, guide smoothly or switch cleanly
          setErrorMsg(
            extractErrorMessage(
              createRes.error,
              'Could not create account. If you already joined, switch to Sign in.',
            ),
          )
          return
        }
        const sendRes = await signUp.verifications.sendEmailCode()
        if (sendRes.error) {
          setErrorMsg(extractErrorMessage(sendRes.error, 'Could not send verification code.'))
          return
        }
      }
      setStep('verify')
      setCode('')
      setCooldown(30)
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Something went wrong while sending the code.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault()
    const cleaned = code.replace(/\D/g, '').slice(0, 6)
    if (cleaned.length < 6) {
      setErrorMsg('Enter the 6-digit code sent to your email.')
      return
    }
    setErrorMsg('')
    setBusy(true)
    try {
      if (tab === 'signin') {
        const res = await signIn.emailCode.verifyCode({ code: cleaned })
        if (res.error) {
          setErrorMsg(extractErrorMessage(res.error, 'Invalid or expired code. Please try again.'))
          return
        }
        if (signIn.status === 'complete') {
          await signIn.finalize({
            navigate: async ({ decorateUrl }) => {
              const url = decorateUrl('/')
              window.location.href = url
            },
          })
          return
        }
        setErrorMsg('Verification needs one more step. Try signing in with Google.')
      } else {
        const res = await signUp.verifications.verifyEmailCode({ code: cleaned })
        if (res.error) {
          setErrorMsg(extractErrorMessage(res.error, 'Invalid or expired code. Please try again.'))
          return
        }
        if (signUp.status === 'complete') {
          await signUp.finalize({
            navigate: async ({ decorateUrl }) => {
              const url = decorateUrl('/')
              window.location.href = url
            },
          })
          return
        }
        setErrorMsg('Almost there — please verify your code again or use Google.')
      }
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Could not verify that code. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4 sm:p-6 lg:p-10">
      <VantaBackdrop theme="pearl" effect="fog" surfaceStyle="frost" />
      <div className="frost-grain" aria-hidden="true" />

      <div
        ref={shellRef}
        className="glass-card relative mx-auto grid w-full max-w-[980px] overflow-hidden rounded-[2.25rem] lg:grid-cols-12"
      >
        {/* Left Chamber — Signature Frosted Sthir Cairn & Interactive Pillars */}
        <div
          className="relative flex flex-col justify-between overflow-hidden border-b border-cream-300/50 p-7 sm:p-10 lg:col-span-6 lg:min-h-[580px] lg:border-b-0 lg:border-r"
          style={{
            background:
              'radial-gradient(ellipse 75% 65% at 50% 42%, rgba(255,255,255,0.62) 0%, rgba(227,236,224,0.34) 48%, rgba(244,214,191,0.22) 78%, transparent 100%)',
          }}
        >
          {/* Brand wordmark */}
          <div className="relative z-10 flex items-center gap-2.5">
            <CairnIllustration pillars={SHOWCASE_PILLARS} size="sm" />
            <span className="font-serif text-xl font-medium tracking-tight text-brown-700">
              Sthir
            </span>
          </div>

          {/* Centerpiece floating frosted Cairn */}
          <div className="relative z-10 my-6 flex flex-col items-center justify-center lg:my-4">
            <div ref={cairnWrapRef}>
              <div ref={cairnFloatRef}>
                <CairnIllustration
                  pillars={SHOWCASE_PILLARS}
                  highlightedPillar={highlightedPillar}
                />
              </div>
            </div>

            {/* Interactive 4-stone legend */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {SHOWCASE_PILLARS.map((pillar) => {
                const active = highlightedPillar === pillar.id
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onMouseEnter={() => setHighlightedPillar(pillar.id)}
                    onMouseLeave={() => setHighlightedPillar(null)}
                    onFocus={() => setHighlightedPillar(pillar.id)}
                    onBlur={() => setHighlightedPillar(null)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all cursor-default ${
                      active
                        ? 'border-cream-300 bg-cream-50/90 text-brown-700 shadow-soft'
                        : 'border-white/70 bg-white/45 text-[var(--ink-muted)] hover:bg-white/75 hover:text-brown-700'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: pillar.color }}
                    />
                    {pillar.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Calm editorial copy */}
          <div className="relative z-10 max-w-sm">
            <h1 className="font-serif text-[28px] font-medium leading-[1.18] tracking-tight text-brown-700 sm:text-[32px]">
              A steady place for your days, habits, and reflections.
            </h1>
            <p className="font-journal mt-2.5 text-[15px] italic leading-relaxed text-[var(--ink-muted)]">
              Routines, wellness, notes, and mindful ₹ KPIs — quiet, private, and yours.
            </p>
          </div>
        </div>

        {/* Right Chamber — Pure Bespoke Auth (zero third-party branding/chrome) */}
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-6 lg:p-12">
          <div className="mx-auto w-full max-w-[360px]">
            <div className="mb-7 flex justify-center">
              <SegmentedPill
                options={AUTH_TABS}
                value={tab}
                onChange={switchTab}
                ariaLabel="Account access mode"
              />
            </div>

            <div ref={formRef}>
              {step === 'entry' ? (
                <div className="space-y-5">
                  <div className="text-center">
                    <h2 className="font-serif text-2xl font-medium text-brown-700">
                      {tab === 'signin' ? 'Welcome back' : 'Start gently'}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--ink-muted)]">
                      {tab === 'signin'
                        ? 'Sign in to continue your rhythm.'
                        : 'Create your private Sthir account in seconds.'}
                    </p>
                  </div>

                  {/* Google OAuth button */}
                  <button
                    type="button"
                    onClick={() => void handleGoogle()}
                    disabled={googleBusy || isFetching}
                    className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-cream-300/90 bg-cream-50/85 px-4 py-3 text-sm font-medium text-brown-700 shadow-soft transition-all hover:-translate-y-0.5 hover:bg-cream-50 disabled:pointer-events-none disabled:opacity-60 cursor-pointer"
                  >
                    {googleBusy ? (
                      <Loader2 size={17} className="animate-spin text-[var(--ink-muted)]" />
                    ) : (
                      <GoogleMark />
                    )}
                    <span>Continue with Google</span>
                  </button>

                  {/* Hairline divider */}
                  <div className="flex items-center gap-3 text-[11px] text-[var(--ink-muted)]">
                    <span className="h-px flex-1 bg-cream-300/80" />
                    <span>or with email</span>
                    <span className="h-px flex-1 bg-cream-300/80" />
                  </div>

                  {/* Passwordless email OTP form */}
                  <form onSubmit={(e) => void handleSendCode(e)} className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="auth-email"
                        className="mb-1.5 block text-xs font-medium text-brown-600"
                      >
                        Email address
                      </label>
                      <div className="relative">
                        <Mail
                          size={15}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
                        />
                        <input
                          id="auth-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value)
                            if (errorMsg) setErrorMsg('')
                          }}
                          placeholder="you@example.com"
                          className="w-full rounded-2xl border border-cream-300/90 bg-cream-50/75 py-3 pl-10 pr-4 text-sm text-brown-700 placeholder:text-[var(--ink-muted)]/75 transition-colors focus:bg-cream-50"
                        />
                      </div>
                    </div>

                    {errorMsg ? (
                      <p
                        role="alert"
                        className="status-danger rounded-xl px-3 py-2 text-xs leading-relaxed"
                      >
                        {errorMsg}
                      </p>
                    ) : null}

                    <button
                      type="submit"
                      disabled={isFetching || googleBusy || !email.trim()}
                      className="pill-active flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-soft transition-all hover:opacity-92 disabled:pointer-events-none disabled:opacity-55 cursor-pointer"
                    >
                      {isFetching ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <>
                          <span>
                            {tab === 'signin' ? 'Send sign-in code' : 'Send verification code'}
                          </span>
                          <ArrowRight size={15} />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-5">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('entry')
                      setCode('')
                      setErrorMsg('')
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-brown-700 cursor-pointer"
                  >
                    <ArrowLeft size={13} /> Change email
                  </button>

                  <div className="text-center">
                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-deep)]">
                      <ShieldCheck size={20} />
                    </div>
                    <h2 className="font-serif text-2xl font-medium text-brown-700">
                      Check your inbox
                    </h2>
                    <p className="mt-1 text-sm text-[var(--ink-muted)]">
                      We sent a 6-digit code to{' '}
                      <span className="font-medium text-brown-700">{email.trim()}</span>
                    </p>
                  </div>

                  <form onSubmit={(e) => void handleVerifyCode(e)} className="space-y-4">
                    <div>
                      <label htmlFor="auth-otp" className="sr-only">
                        6-digit verification code
                      </label>
                      <input
                        id="auth-otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        autoFocus
                        maxLength={6}
                        value={code}
                        onChange={(e) => {
                          setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                          if (errorMsg) setErrorMsg('')
                        }}
                        placeholder="000000"
                        className="font-metric w-full rounded-2xl border border-cream-300/90 bg-cream-50/85 py-3.5 text-center text-2xl font-semibold tracking-[0.42em] text-brown-700 placeholder:tracking-[0.42em] placeholder:text-cream-300"
                      />
                    </div>

                    {errorMsg ? (
                      <p
                        role="alert"
                        className="status-danger rounded-xl px-3 py-2 text-xs leading-relaxed"
                      >
                        {errorMsg}
                      </p>
                    ) : null}

                    <button
                      type="submit"
                      disabled={isFetching || code.length < 6}
                      className="pill-active flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-soft transition-all hover:opacity-92 disabled:pointer-events-none disabled:opacity-55 cursor-pointer"
                    >
                      {isFetching ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <span>{tab === 'signin' ? 'Verify & sign in' : 'Verify & enter Sthir'}</span>
                      )}
                    </button>
                  </form>

                  <p className="text-center text-xs text-[var(--ink-muted)]">
                    Didn&apos;t get it?{' '}
                    <button
                      type="button"
                      disabled={cooldown > 0 || isFetching}
                      onClick={() => void handleSendCode()}
                      className="font-medium text-brown-700 underline-offset-4 hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Send a new code'}
                    </button>
                  </p>
                </div>
              )}

              {/* Invisible bot-protection mount required for sign-up flows */}
              <div id="clerk-captcha" className="mt-2 flex justify-center" />
            </div>

            <div className="mt-6 border-t border-cream-300/60 pt-4 text-center">
              <button
                type="button"
                onClick={enterGuestMode}
                className="text-xs font-medium text-[var(--ink-muted)] underline-offset-4 transition-colors hover:text-brown-700 hover:underline cursor-pointer"
              >
                Continue locally without an account
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
