import { useEffect, useRef, useState } from 'react'
import {
  createCancelGuard,
  destroyVantaInstance,
  isVantaCapableDevice,
  isWebGLSupported,
  prefersReducedMotion,
  prefersReducedTransparency,
  resolveVantaFactory,
  shouldEnableVanta,
  type VantaEffectInstance,
} from '@/lib/motion'
import { getVantaPalette } from '@/lib/vantaThemes'
import type { SurfaceStyle, ThemeId, VantaEffectId } from '@/types'

interface VantaBackdropProps {
  theme: ThemeId
  effect: VantaEffectId
  surfaceStyle?: SurfaceStyle
}

/**
 * Full-viewport ambient backdrop combining an instant CSS `.frost-backdrop` base
 * with a lazy-loaded, theme-tinted Vanta.js WebGL layer (`fog | clouds | waves | off`).
 * Uses `resolveVantaFactory` to unwrap webpack UMD `default.default` exports under Vite 8.
 */
export function VantaBackdrop({
  theme,
  effect,
  surfaceStyle = 'frost',
}: VantaBackdropProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const instanceRef = useRef<VantaEffectInstance | null>(null)
  const effectRef = useRef<VantaEffectId>(effect)
  const paletteRef = useRef(getVantaPalette(theme))
  const [hidden, setHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  )
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion())
  const [reducedTransparency, setReducedTransparency] = useState(() =>
    prefersReducedTransparency(),
  )
  const [webglSupported] = useState(() => isWebGLSupported())
  const [capableDevice] = useState(() => isVantaCapableDevice())
  const [idleReady, setIdleReady] = useState(false)

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setIdleReady(true), { timeout: 1200 })
      return () => win.cancelIdleCallback?.(id)
    }
    const timer = window.setTimeout(() => setIdleReady(true), 200)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)

    const rmQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null
    const rtQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-transparency: reduce)')
        : null

    const onRmChange = () => setReducedMotion(rmQuery?.matches ?? false)
    const onRtChange = () => setReducedTransparency(rtQuery?.matches ?? false)
    rmQuery?.addEventListener('change', onRmChange)
    rtQuery?.addEventListener('change', onRtChange)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      rmQuery?.removeEventListener('change', onRmChange)
      rtQuery?.removeEventListener('change', onRtChange)
    }
  }, [])

  const palette = getVantaPalette(theme)
  useEffect(() => {
    paletteRef.current = palette
    effectRef.current = effect
  }, [palette, effect])

  const active =
    idleReady &&
    shouldEnableVanta({
      effect,
      surfaceStyle,
      reducedMotion,
      reducedTransparency,
      hidden,
      webglSupported,
      capableDevice,
    })

  // Create/destroy WebGL instance ONLY when `active` or `effect` changes — never on theme click
  useEffect(() => {
    if (!active || !containerRef.current) return
    const el = containerRef.current
    const guard = createCancelGuard()
    let instance: VantaEffectInstance | null = null

    const pointerFine =
      typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches

    async function mount() {
      try {
        const THREE = await import('three')
        if (guard.isCancelled()) return

        const rawMod =
          effect === 'clouds'
            ? await import('vanta/dist/vanta.clouds.min')
            : effect === 'waves'
              ? await import('vanta/dist/vanta.waves.min')
              : await import('vanta/dist/vanta.fog.min')
        if (guard.isCancelled()) return

        const factory = resolveVantaFactory<Record<string, unknown>>(rawMod)
        if (!factory) {
          console.warn('[Sthir Vanta] Could not resolve effect factory for', effect)
          return
        }

        const p = paletteRef.current
        const effectOpts =
          effect === 'clouds'
            ? p.clouds
            : effect === 'waves'
              ? { scale: 1.0, scaleMobile: 1.0, ...p.waves }
              : p.fog

        instance = factory({
          el,
          THREE,
          mouseControls: pointerFine,
          touchControls: false,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          ...effectOpts,
        })
        instanceRef.current = instance
      } catch (err) {
        console.warn('[Sthir Vanta] Falling back to CSS backdrop:', err)
        destroyVantaInstance(instance)
        instance = null
        instanceRef.current = null
      }
    }

    void mount()

    return () => {
      guard.cancel()
      destroyVantaInstance(instance)
      instance = null
      instanceRef.current = null
    }
  }, [active, effect])

  // Seamless zero-flash theme palette update via setOptions()
  useEffect(() => {
    const inst = instanceRef.current as (VantaEffectInstance & { setOptions?: (opts: Record<string, unknown>) => void }) | null
    if (!inst || typeof inst.setOptions !== 'function') return
    const opts =
      effect === 'clouds'
        ? palette.clouds
        : effect === 'waves'
          ? { scale: 1.0, scaleMobile: 1.0, ...palette.waves }
          : palette.fog
    try {
      inst.setOptions(opts)
    } catch {
      // Older Vanta versions safely ignore unsupported option keys
    }
  }, [palette, effect])

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {/* Instant CSS radial mesh fallback & first-paint base */}
      <div className="frost-backdrop" />

      {/* Theme-tinted lazy Vanta WebGL canvas */}
      {active ? (
        <>
          <div
            ref={containerRef}
            className="absolute inset-0 h-full w-full transition-opacity duration-500"
            style={{ opacity: palette.canvasOpacity }}
          />
          <div
            className="absolute inset-0 transition-colors duration-500"
            style={{ backgroundColor: palette.veilColor }}
          />
        </>
      ) : null}
    </div>
  )
}
