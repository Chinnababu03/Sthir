import type { PillarStatus } from '@/lib/gamification'

interface CairnIllustrationProps {
  pillars: PillarStatus[]
  size?: 'sm' | 'lg'
  highlightedPillar?: PillarStatus['id'] | null
}

/**
 * Frosted stacked-stone "Cairn" illustration matching the 4 daily pillars:
 *   Top    -> Schedule     (cool quartz glass)
 *   2nd    -> Skin & hair  (warm amber peach)
 *   3rd    -> Trackers     (soft blush rose)
 *   Bottom -> Habits       (botanical sage)
 * Marks `data-cairn="hero"` on `size="lg"` so GSAP hero choreography never touches `size="sm"` logos.
 */
export function CairnIllustration({
  pillars,
  size = 'lg',
  highlightedPillar = null,
}: CairnIllustrationProps) {
  const ratio = (id: PillarStatus['id']) => pillars.find((p) => p.id === id)?.ratio ?? 0
  const sched = ratio('schedule')
  const skin = ratio('skinHair')
  const trk = ratio('trackers')
  const hab = ratio('habits')

  const stoneStyle = (id: PillarStatus['id'], baseOpacity: number) => {
    const isFocused = highlightedPillar === id
    const isDimmed = highlightedPillar !== null && !isFocused
    return {
      opacity: isFocused ? 1 : isDimmed ? Math.max(0.28, baseOpacity * 0.48) : baseOpacity,
      transform: isFocused ? 'scale(1.045)' : 'scale(1)',
      transformOrigin: '110px 100px',
      transition: 'opacity 260ms ease, transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
    }
  }

  const cls = size === 'sm' ? 'h-8 w-8 shrink-0' : 'h-40 w-44 sm:h-44 sm:w-52 shrink-0'
  const idPrefix = size === 'sm' ? 'cairn-sm' : 'cairn-lg'

  return (
    <svg
      viewBox="0 0 220 190"
      className={cls}
      data-cairn={size === 'lg' ? 'hero' : 'logo'}
      role="img"
      aria-label="Stacked frosted stone cairn representing daily progress"
    >
      <defs>
        <linearGradient id={`${idPrefix}-hab`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#cfe3ca" />
          <stop offset="55%" stopColor="#8fb487" />
          <stop offset="100%" stopColor="#6c8f65" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-trk`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8e3ea" />
          <stop offset="55%" stopColor="#dfb2c0" />
          <stop offset="100%" stopColor="#c594a4" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-skin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fbe0c6" />
          <stop offset="55%" stopColor="#e6ad80" />
          <stop offset="100%" stopColor="#cc8b5a" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-sch`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f2f6fa" />
          <stop offset="55%" stopColor="#c6d4e0" />
          <stop offset="100%" stopColor="#9ab0c2" />
        </linearGradient>
        <filter id={`${idPrefix}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#181a20" floodOpacity="0.12" />
        </filter>
      </defs>

      {/* Subtle grounded shadow */}
      <ellipse cx="110" cy="176" rx="68" ry="8" fill="#181a20" opacity="0.1" />

      {/* Stone 4 (Bottom): Habits */}
      <g
        data-cairn-stone
        style={stoneStyle('habits', 0.48 + hab * 0.52)}
        filter={`url(#${idPrefix}-shadow)`}
      >
        <path
          d="M36 146 C36 126, 72 122, 110 122 C148 122, 184 128, 184 148 C184 166, 152 172, 110 172 C68 172, 36 164, 36 146 Z"
          fill={`url(#${idPrefix}-hab)`}
        />
        <ellipse cx="92" cy="134" rx="34" ry="6" fill="#ffffff" opacity="0.45" />
      </g>

      {/* Stone 3: Trackers */}
      <g
        data-cairn-stone
        style={stoneStyle('trackers', 0.48 + trk * 0.52)}
        filter={`url(#${idPrefix}-shadow)`}
      >
        <path
          d="M52 108 C52 92, 78 88, 110 88 C142 88, 168 94, 168 110 C168 126, 144 130, 110 130 C76 130, 52 124, 52 108 Z"
          fill={`url(#${idPrefix}-trk)`}
        />
        <ellipse cx="96" cy="98" rx="28" ry="5" fill="#ffffff" opacity="0.52" />
      </g>

      {/* Stone 2: Skin & hair */}
      <g
        data-cairn-stone
        style={stoneStyle('skinHair', 0.48 + skin * 0.52)}
        filter={`url(#${idPrefix}-shadow)`}
      >
        <path
          d="M66 74 C66 59, 86 55, 110 55 C134 55, 154 61, 154 75 C154 90, 134 94, 110 94 C86 94, 66 89, 66 74 Z"
          fill={`url(#${idPrefix}-skin)`}
        />
        <ellipse cx="98" cy="65" rx="22" ry="4.5" fill="#ffffff" opacity="0.5" />
      </g>

      {/* Stone 1 (Top): Schedule */}
      <g
        data-cairn-stone
        style={stoneStyle('schedule', 0.56 + sched * 0.44)}
        filter={`url(#${idPrefix}-shadow)`}
      >
        <path
          d="M80 42 C80 28, 94 24, 110 24 C126 24, 140 29, 140 43 C140 56, 127 60, 110 60 C93 60, 80 55, 80 42 Z"
          fill={`url(#${idPrefix}-sch)`}
        />
        <ellipse cx="101" cy="33" rx="15" ry="3.5" fill="#ffffff" opacity="0.72" />
      </g>
    </svg>
  )
}
