import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-2xl text-sm font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--accent-main)] text-[var(--accent-fg)] shadow-soft hover:bg-[var(--accent-deep)]',
        soft: 'bg-[var(--accent-soft)] text-[var(--accent-deep)] hover:bg-[var(--accent-mid)]/60',
        subtle: 'bg-cream-200/80 text-brown-600 hover:bg-cream-300/90',
        ghost: 'text-brown-500 hover:bg-cream-200/60 hover:text-brown-700',
        danger: 'bg-pink-100 text-brown-700 hover:bg-pink-200',
      },
      size: {
        sm: 'px-3 py-1.5 text-xs rounded-xl',
        md: 'px-4 py-2.5',
        lg: 'px-5 py-3',
        icon: 'h-9 w-9 rounded-xl p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
