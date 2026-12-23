import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { createContext, use, useEffect, useMemo, useRef, type ReactNode } from 'react'
import {
  createPauseCounter,
  prefersReducedMotion,
  registerMotionPlugins,
  shouldEnableLenis,
} from '@/lib/motion'

interface LenisControl {
  scrollToTop: () => void
  pause: () => void
  resume: () => void
}

const noopControl: LenisControl = {
  scrollToTop: () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0 })
    }
  },
  pause: () => {},
  resume: () => {},
}

const LenisContext = createContext<LenisControl>(noopControl)

interface LenisProviderProps {
  enabled: boolean
  children: ReactNode
}

export function LenisProvider({ enabled, children }: LenisProviderProps) {
  const lenisRef = useRef<Lenis | null>(null)
  const pauseCounterRef = useRef(createPauseCounter())

  useEffect(() => {
    registerMotionPlugins()
    const html = document.documentElement

    const syncMode = () => {
      const active = shouldEnableLenis(enabled, prefersReducedMotion())
      html.classList.toggle('native-smooth-scroll', !active && !prefersReducedMotion())

      if (!active) {
        if (lenisRef.current) {
          lenisRef.current.destroy()
          lenisRef.current = null
        }
        return undefined
      }

      const lenis = new Lenis({
        duration: 1.25,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        touchMultiplier: 1.25,
        wheelMultiplier: 0.95,
      })
      lenisRef.current = lenis

      if (pauseCounterRef.current.isPaused()) {
        lenis.stop()
      }

      lenis.on('scroll', ScrollTrigger.update)
      const onTick = (time: number) => {
        lenis.raf(time * 1000)
      }
      gsap.ticker.add(onTick)
      gsap.ticker.lagSmoothing(0)

      return () => {
        gsap.ticker.remove(onTick)
        lenis.destroy()
        if (lenisRef.current === lenis) {
          lenisRef.current = null
        }
        html.classList.remove('native-smooth-scroll')
      }
    }

    let cleanup = syncMode()
    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null
    const onChange = () => {
      cleanup?.()
      cleanup = syncMode()
    }
    mq?.addEventListener('change', onChange)

    return () => {
      mq?.removeEventListener('change', onChange)
      cleanup?.()
      html.classList.remove('native-smooth-scroll')
    }
  }, [enabled])

  const control = useMemo<LenisControl>(
    () => ({
      scrollToTop: () => {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(0, { immediate: false })
        } else {
          window.scrollTo({ top: 0 })
        }
      },
      pause: () => {
        pauseCounterRef.current.pause()
        lenisRef.current?.stop()
      },
      resume: () => {
        const remaining = pauseCounterRef.current.resume()
        if (remaining === 0) {
          lenisRef.current?.start()
        }
      },
    }),
    [],
  )

  return <LenisContext value={control}>{children}</LenisContext>
}

// oxlint-disable-next-line react/only-export-components
export function useLenisControl(): LenisControl {
  return use(LenisContext)
}
