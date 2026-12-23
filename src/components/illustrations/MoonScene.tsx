import { useId } from 'react'

export function MoonScene() {
  const glowId = `moon-glow-${useId().replace(/:/g, '')}`
  const stars = [
    [20, 20], [60, 45], [110, 15], [160, 50], [40, 80], [140, 90], [190, 30], [10, 60],
  ]

  return (
    <svg viewBox="0 0 200 120" className="h-24 w-24 shrink-0" role="img" aria-label="Crescent moon in a night sky">
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#efeaf7" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#efeaf7" stopOpacity="0" />
        </radialGradient>
      </defs>
      {stars.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i % 3 === 0 ? 1.6 : 1}
          fill="#efeaf7"
          className="animate-pulse"
          style={{
            opacity: 0.72,
            animationDuration: `${3.2 + (i % 4) * 0.9}s`,
            animationDelay: `${(i * 0.45).toFixed(2)}s`,
          }}
        />
      ))}
      <circle cx="100" cy="60" r="48" fill={`url(#${glowId})`} />
      <path
        d="M118 30a40 40 0 1 0 0 60 32 32 0 1 1 0-60z"
        fill="#f5ede1"
      />
    </svg>
  )
}
