import { useEffect, useRef, useState } from 'react'
import {
  createCancelGuard,
  destroyVantaInstance,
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
  const [hidden, setHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  )
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion())
  const [reducedTransparency, setReducedTransparency] = useState(() =>
    prefersReducedTransparency(),
  )
  const [webglSupported] = useState(() => isWebGLSupported())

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
  const active = shouldEnableVanta({
    effect,
    surfaceStyle,
    reducedMotion,
    reducedTransparency,
    hidden,
    webglSupported,
  })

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

        const effectOpts =
          effect === 'clouds'
            ? palette.clouds
            : effect === 'waves'
              ? { scale: 1.0, scaleMobile: 1.0, ...palette.waves }
              : palette.fog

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
      } catch (err) {
        console.warn('[Sthir Vanta] Falling back to CSS backdrop:', err)
        destroyVantaInstance(instance)
        instance = null
      }
    }

    void mount()

    return () => {
      guard.cancel()
      destroyVantaInstance(instance)
      instance = null
    }
  }, [active, effect, palette])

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
            className="absolute inset-0"
            style={{ backgroundColor: palette.veilColor }}
          />
        </>
      ) : null}
    </div>
  )
}
