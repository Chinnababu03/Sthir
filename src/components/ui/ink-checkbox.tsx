import { useId } from 'react'

interface InkCheckboxProps {
  checked: boolean
  onChange: () => void
  label: string
  ariaLabel?: string
  size?: 'sm' | 'md'
  className?: string
}

/**
 * Apple-crafted check-off ink interaction:
 * Ring fills softly → SVG tick draws itself along stroke-dashoffset → text fades to strikethrough.
 */
export function InkCheckbox({
  checked,
  onChange,
  label,
  ariaLabel,
  size = 'md',
  className = '',
}: InkCheckboxProps) {
  const id = useId()
  const box = size === 'sm' ? 'h-4.5 w-4.5' : 'h-5 w-5'

  return (
    <button
      id={id}
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel ?? label}
      onClick={onChange}
      className={`group inline-flex items-center gap-2.5 text-left cursor-pointer ${className}`}
    >
      <span
        className={`relative flex shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${box} ${
          checked
            ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-white scale-100 shadow-[0_2px_8px_rgba(0,122,255,0.28)]'
            : 'border-cream-300 bg-cream-50/70 group-hover:border-[var(--accent-main)]/65 group-active:scale-90'
        }`}
      >
        <svg
          viewBox="0 0 16 16"
          className="h-3 w-3 overflow-visible"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3.2 8.4 L6.5 11.6 L12.8 4.8"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={checked ? 'ink-tick-checked' : 'ink-tick-unchecked'}
          />
        </svg>
      </span>
      <span
        className={`transition-all duration-300 ${
          checked ? 'text-[var(--ink-muted)] line-through opacity-75' : 'text-brown-700'
        }`}
      >
        {label}
      </span>
    </button>
  )
}
