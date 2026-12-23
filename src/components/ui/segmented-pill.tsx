import gsap from 'gsap'
import { useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { prefersReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

export interface SegmentedPillOption<T extends string> {
  id: T
  label: string
}

interface SegmentedPillProps<T extends string> {
  options: SegmentedPillOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
  size?: 'sm' | 'md'
}

/**
 * Calm frosted segmented control with a single GSAP sliding active indicator pill
 * and full `role="tablist"` keyboard navigation (ArrowLeft / ArrowRight / Home / End).
 */
export function SegmentedPill<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  size = 'md',
}: SegmentedPillProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const pillRef = useRef<HTMLDivElement | null>(null)
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const mountedRef = useRef(false)

  useLayoutEffect(() => {
    const pill = pillRef.current
    const activeBtn = btnRefs.current[value]
    if (!pill || !activeBtn) return

    const x = activeBtn.offsetLeft
    const width = activeBtn.offsetWidth

    if (!mountedRef.current || prefersReducedMotion()) {
      gsap.set(pill, { x, width, opacity: 1 })
      mountedRef.current = true
      return
    }

    const tween = gsap.to(pill, {
      x,
      width,
      duration: 0.32,
      ease: 'power3.out',
    })
    return () => {
      tween.kill()
    }
  }, [value, options.length])

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const idx = options.findIndex((o) => o.id === value)
    if (idx === -1) return
    let nextIdx = -1
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % options.length
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + options.length) % options.length
    else if (e.key === 'Home') nextIdx = 0
    else if (e.key === 'End') nextIdx = options.length - 1
    if (nextIdx >= 0) {
      e.preventDefault()
      const target = options[nextIdx]
      if (target) {
        onChange(target.id)
        btnRefs.current[target.id]?.focus()
      }
    }
  }

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn(
        'glass-chrome relative inline-flex items-center gap-0.5 rounded-full p-1',
        className,
      )}
    >
      <div
        ref={pillRef}
        aria-hidden="true"
        className="pill-active pointer-events-none absolute inset-y-1 left-0 rounded-full opacity-0 shadow-soft"
      />
      {options.map((opt) => {
        const active = opt.id === value
        return (
          <button
            key={opt.id}
            ref={(el) => {
              btnRefs.current[opt.id] = el
            }}
            type="button"
            role="tab"
            tabIndex={active ? 0 : -1}
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'relative z-10 rounded-full font-medium transition-colors cursor-pointer whitespace-nowrap',
              size === 'sm' ? 'px-3 py-1 text-[11px]' : 'px-4 py-1.5 text-xs',
              active
                ? 'text-[var(--pill-active-fg)]'
                : 'text-brown-600 hover:text-brown-700',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
