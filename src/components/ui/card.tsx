import type { HTMLAttributes, PointerEvent } from 'react'
import { cn } from '@/lib/utils'

/**
 * Frosted glass card surface with zero-rerender pointer-tracked specular spotlight
 * (desktop `pointer: fine` only, suppressed on Solid Paper & reduced transparency).
 */
export function Card({ className, onPointerMove, ...props }: HTMLAttributes<HTMLDivElement>) {
  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse') {
      const rect = e.currentTarget.getBoundingClientRect()
      e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`)
      e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`)
    }
    onPointerMove?.(e)
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      className={cn(
        'glass-card rounded-3xl p-6 hover:-translate-y-0.5',
        className,
      )}
      {...props}
    />
  )
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('font-serif text-lg text-brown-700', className)} {...props} />
}

export function CardSubtitle({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm text-[var(--ink-muted)]', className)} {...props} />
}
