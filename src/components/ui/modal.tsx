import gsap from 'gsap'
import { X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useLenisControl } from '@/components/layout/LenisProvider'
import { prefersReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  className?: string
}

export function Modal({ open, onClose, title, subtitle, children, className }: ModalProps) {
  const titleId = useId()
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const { pause, resume } = useLenisControl()

  useEffect(() => {
    if (!open) return
    pause()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      resume()
    }
  }, [open, onClose, pause, resume])

  useLayoutEffect(() => {
    if (!open || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      if (overlayRef.current) {
        gsap.fromTo(
          overlayRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.2, ease: 'power1.out' },
        )
      }
      if (panelRef.current) {
        gsap.fromTo(
          panelRef.current,
          { opacity: 0, scale: 0.96, y: 12 },
          { opacity: 1, scale: 1, y: 0, duration: 0.24, ease: 'power2.out', clearProps: 'transform' },
        )
      }
    })
    return () => ctx.revert()
  }, [open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        ref={overlayRef}
        onClick={onClose}
        className="absolute inset-0 bg-brown-700/25 backdrop-blur-[2px]"
      />
      <div
        ref={panelRef}
        data-lenis-prevent
        className={cn(
          'glass-chrome relative z-10 max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl border p-6 shadow-soft-lg',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="font-serif text-xl text-brown-700">
              {title}
            </h2>
            {subtitle ? <p className="mt-0.5 text-sm text-[var(--ink-muted)]">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-brown-500 transition-colors hover:bg-cream-200 hover:text-brown-700 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  )
}
