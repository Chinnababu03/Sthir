import gsap from 'gsap'
import { Sparkles, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLenisControl } from '@/components/layout/LenisProvider'
import { prefersReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import { Button } from './button'

export function ToastViewport() {
  const { meta, actions } = useSanctuary()
  const { pause, resume } = useLenisControl()
  const toastListRef = useRef<HTMLDivElement | null>(null)
  const levelOverlayRef = useRef<HTMLDivElement | null>(null)
  const levelCardRef = useRef<HTMLDivElement | null>(null)
  const levelIconRef = useRef<HTMLDivElement | null>(null)

  const levelUpOpen = Boolean(meta.levelUpEvent)

  useEffect(() => {
    if (!levelUpOpen) return
    pause()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') actions.dismissLevelUp()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      resume()
    }
  }, [actions, levelUpOpen, pause, resume])

  useLayoutEffect(() => {
    if (prefersReducedMotion() || !toastListRef.current) return
    const items = toastListRef.current.querySelectorAll<HTMLElement>('[data-toast-item]')
    const last = items[items.length - 1]
    if (!last) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        last,
        { opacity: 0, y: 12, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.24, ease: 'power2.out', clearProps: 'transform' },
      )
    })
    return () => ctx.revert()
  }, [meta.toasts.length])

  useLayoutEffect(() => {
    if (!levelUpOpen || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      if (levelOverlayRef.current) {
        gsap.fromTo(
          levelOverlayRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.22, ease: 'power1.out' },
        )
      }
      if (levelCardRef.current) {
        gsap.fromTo(
          levelCardRef.current,
          { opacity: 0, scale: 0.92, y: 16 },
          { opacity: 1, scale: 1, y: 0, duration: 0.34, ease: 'back.out(1.4)', clearProps: 'transform' },
        )
      }
      if (levelIconRef.current) {
        gsap.fromTo(
          levelIconRef.current,
          { scale: 0.6, rotation: -12 },
          { scale: 1, rotation: 0, duration: 0.4, delay: 0.08, ease: 'back.out(1.6)', clearProps: 'transform' },
        )
      }
    })
    return () => ctx.revert()
  }, [levelUpOpen])

  return (
    <>
      <div
        ref={toastListRef}
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] right-4 z-40 flex flex-col gap-2 sm:right-6 lg:bottom-20"
      >
        {meta.toasts.map((toast) => (
          <div
            key={toast.id}
            data-toast-item
            className={cn(
              'pointer-events-auto flex w-72 items-start justify-between gap-3 rounded-2xl border px-4 py-3 shadow-soft-lg backdrop-blur',
              toast.tone === 'sage' && 'border-sage-200 bg-cream-50/95',
              toast.tone === 'lavender' && 'border-lavender-200 bg-cream-50/95',
              toast.tone === 'peach' && 'border-peach-200 bg-cream-50/95',
              toast.tone === 'neutral' && 'border-cream-300 bg-cream-50/95',
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-brown-700">{toast.title}</p>
              {toast.description ? (
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{toast.description}</p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {toast.onUndo && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onUndo?.()
                    actions.dismissToast(toast.id)
                  }}
                  className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-deep)] transition-colors hover:bg-[var(--accent-main)] hover:text-white cursor-pointer"
                >
                  {toast.undoLabel ?? 'Undo'}
                </button>
              )}
              <button
                type="button"
                onClick={() => actions.dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-brown-400 hover:bg-cream-200 hover:text-brown-700 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Calm level-up celebration overlay */}
      {meta.levelUpEvent ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="level-up-title"
        >
          <div
            ref={levelOverlayRef}
            onClick={actions.dismissLevelUp}
            className="absolute inset-0 bg-brown-700/25 backdrop-blur-[2px]"
          />
          <div
            ref={levelCardRef}
            className="glass-chrome relative z-10 w-full max-w-sm overflow-hidden rounded-3xl border border-sage-200 p-8 text-center shadow-soft-lg"
          >
            {/* Confetti-free Apple soft radial bloom */}
            <div
              aria-hidden="true"
              className="level-bloom-aura pointer-events-none absolute -top-16 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full"
            />
            <div
              ref={levelIconRef}
              className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-deep)] shadow-[0_0_28px_rgba(0,122,255,0.28)]"
            >
              <Sparkles size={26} />
            </div>
            {/* New luminous Cairn stone */}
            <div className="mx-auto mt-4 flex flex-col items-center gap-1" aria-hidden="true">
              <span className="h-3 w-12 rounded-full bg-gradient-to-r from-[var(--accent-mid)] to-[var(--accent-main)] shadow-sm" />
              <span className="h-3.5 w-16 rounded-full bg-cream-300/70" />
            </div>
            <h2 id="level-up-title" className="mt-4 font-serif text-2xl font-semibold text-brown-700">
              A new stone settled
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              You reached{' '}
              <span className="font-semibold text-brown-700">
                Level {meta.levelUpEvent.level}
              </span>{' '}
              — {meta.levelUpEvent.rank}. Steady days compound quietly.
            </p>
            <Button className="mt-6 w-full" onClick={actions.dismissLevelUp}>
              Keep moving calmly
            </Button>
          </div>
        </div>
      ) : null}
    </>
  )
}
