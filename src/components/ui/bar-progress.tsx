import { cn } from '@/lib/utils'

interface BarProgressProps {
  /** Progress ratio 0 to 100 */
  percent: number
  label: string
  color?: string
  heightClass?: string
  className?: string
}

/** Compositor-only `scaleX` progress bar with proper `progressbar` ARIA semantics. */
export function BarProgress({
  percent,
  label,
  color = 'var(--accent-main)',
  heightClass = 'h-2',
  className,
}: BarProgressProps) {
  const clamped = Math.min(100, Math.max(0, percent))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('w-full overflow-hidden rounded-full bg-cream-200', heightClass, className)}
    >
      <div
        className="h-full w-full origin-left rounded-full transition-transform duration-500 ease-out"
        style={{
          transform: `scaleX(${clamped / 100})`,
          backgroundColor: color,
        }}
      />
    </div>
  )
}
