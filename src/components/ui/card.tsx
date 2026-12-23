import { useRef, type HTMLAttributes, type PointerEvent } from 'react'
import { cn } from '@/lib/utils'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Opt-in gentle vertical hover lift for clickable cards (disabled by default for calm static containers). */
  interactive?: boolean
}

/**
 * Frosted glass card surface with rAF-throttled, cached-rect pointer-tracked specular spotlight
 * (desktop `pointer: fine` only, suppressed on Solid Paper & reduced transparency).
 */
export function Card({
  className,
  interactive = false,
  onPointerEnter,
  onPointerMove,
  ...props
}: CardProps) {
  const rectRef = useRef<DOMRect | null>(null)
  const rafRef = useRef(0)
  const pointRef = useRef({ x: 0, y: 0 })

  function handlePointerEnter(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse') {
      rectRef.current = e.currentTarget.getBoundingClientRect()
    }
    onPointerEnter?.(e)
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse') {
      const target = e.currentTarget
      const rect = rectRef.current ?? target.getBoundingClientRect()
      rectRef.current = rect
      pointRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      if (!rafRef.current) {
        rafRef.current = window.requestAnimationFrame(() => {
          target.style.setProperty('--spot-x', `${pointRef.current.x}px`)
          target.style.setProperty('--spot-y', `${pointRef.current.y}px`)
          rafRef.current = 0
        })
      }
    }
    onPointerMove?.(e)
  }

  return (
    <div
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      className={cn(
        'glass-card rounded-3xl p-6',
        interactive && 'hover:-translate-y-0.5',
        className,
      )}
      {...props}
    />
  )
}

interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: 'h2' | 'h3'
}

export function CardTitle({ as: Tag = 'h2', className, ...props }: CardTitleProps) {
  return <Tag className={cn('font-serif text-lg text-brown-700', className)} {...props} />
}

export function CardSubtitle({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm text-[var(--ink-muted)]', className)} {...props} />
}
