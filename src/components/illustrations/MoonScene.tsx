export function MoonScene() {
  const stars = [
    [20, 20], [60, 45], [110, 15], [160, 50], [40, 80], [140, 90], [190, 30], [10, 60],
  ]

  return (
    <svg viewBox="0 0 200 120" className="h-28 w-28" role="img" aria-label="Crescent moon in a night sky">
      <defs>
        <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#efeaf7" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#efeaf7" stopOpacity="0" />
        </radialGradient>
      </defs>
      {stars.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.6 : 1} fill="#efeaf7" opacity={0.8} />
      ))}
      <circle cx="100" cy="60" r="48" fill="url(#moonGlow)" />
      <path
        d="M118 30a40 40 0 1 0 0 60 32 32 0 1 1 0-60z"
        fill="#f5ede1"
      />
    </svg>
  )
}
