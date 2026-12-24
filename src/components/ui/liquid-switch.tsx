import { cn } from '@/lib/utils'

interface LiquidSwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  description?: string
  disabled?: boolean
  size?: 'sm' | 'md'
}

/**
 * macOS / iOS-style Liquid Glass toggle switch (`role="switch"`) with smooth
 * compositor thumb slide, tactile press expansion, and accessible focus ring.
 */
export function LiquidSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = 'md',
}: LiquidSwitchProps) {
  const isSm = size === 'sm'
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-cream-300/60 bg-cream-50/55 px-4 py-3.5 transition-colors hover:bg-cream-50/80">
      <div className="min-w-0">
        <p className={cn('font-medium text-brown-700', isSm ? 'text-xs' : 'text-sm')}>{label}</p>
        {description ? (
          <p className={cn('mt-0.5 leading-relaxed text-[var(--ink-muted)]', isSm ? 'text-[11px]' : 'text-xs')}>
            {description}
          </p>
        ) : null}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'group relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
          isSm ? 'h-5 w-9' : 'h-[26px] w-[46px]',
          checked
            ? 'bg-[var(--accent-main)] shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]'
            : 'bg-cream-300/85 shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)] dark:bg-cream-300/45',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none block rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.22),0_0_0_0.5px_rgba(0,0,0,0.06)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-active:scale-x-110',
            isSm ? 'h-4 w-4' : 'h-[22px] w-[22px]',
            checked
              ? isSm
                ? 'translate-x-4'
                : 'translate-x-5'
              : 'translate-x-0',
          )}
        />
      </button>
    </div>
  )
}
