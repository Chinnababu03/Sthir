import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { prefersReducedMotion } from '@/lib/motion'

interface TreeIllustrationProps {
  level: number
  variant?: 'sage' | 'blossom' | 'lavender' | 'pine'
  size?: 'sm' | 'md'
}

const canopyColors = {
  sage: { main: '#b3c89d', side: '#9caf88', top: '#d3e0c4', bloom: '#fdece0' },
  blossom: { main: '#f5cdd4', side: '#edadb8', top: '#fbe9ec', bloom: '#fff7f0' },
  lavender: { main: '#dcd0ee', side: '#b8a9d9', top: '#efeaf7', bloom: '#fdfbf7' },
  pine: { main: '#7f9a6a', side: '#637d50', top: '#9caf88', bloom: '#eaf0e3' },
} as const

export function TreeIllustration({
  level,
  variant = 'sage',
  size = 'md',
}: TreeIllustrationProps) {
  const scale = Math.min(1, 0.52 + level * 0.065)
  const palette = canopyColors[variant]
  const sizeClass = size === 'sm' ? 'h-24 w-24' : 'h-32 w-32'
  const canopyRef = useRef<SVGGElement | null>(null)

  useLayoutEffect(() => {
    const node = canopyRef.current
    if (!node) return
    if (prefersReducedMotion()) {
      node.style.opacity = '1'
      node.style.transform = `scale(${scale})`
      return
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        node,
        { scale: Math.max(0.45, scale * 0.8), y: 18, opacity: 0, transformOrigin: '80px 150px' },
        { scale, y: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.25)' },
      )
    })
    return () => ctx.revert()
  }, [scale])

  return (
    <svg
      viewBox="0 0 160 160"
      className={sizeClass}
      role="img"
      aria-label={`Growing ${variant} tree at level ${level}`}
    >
      <ellipse cx="80" cy="150" rx="46" ry="8" fill="#637d50" opacity="0.14" />
      <g ref={canopyRef} style={{ transformOrigin: '80px 150px' }}>
        <rect x="73" y="100" width="14" height="50" rx="5" fill="#8a6a4e" />
        <circle cx="80" cy="80" r="38" fill={palette.main} />
        <circle cx="52" cy="95" r="26" fill={palette.side} />
        <circle cx="108" cy="95" r="26" fill={palette.side} />
        <circle cx="80" cy="50" r="30" fill={palette.top} />
        <circle cx="64" cy="70" r="6" fill={palette.bloom} opacity="0.78" />
        <circle cx="100" cy="60" r="4" fill={palette.bloom} opacity="0.7" />
        {level >= 6 ? (
          <circle cx="84" cy="36" r="4.5" fill={palette.bloom} opacity="0.85" />
        ) : null}
      </g>
    </svg>
  )
}
