import { useId } from 'react'
import type { PillarStatus } from '@/lib/gamification'
import type { CairnSkin } from '@/types'

interface CairnIllustrationProps {
  pillars: PillarStatus[]
  size?: 'sm' | 'lg'
  highlightedPillar?: PillarStatus['id'] | null
  skin?: CairnSkin
  rareStone?: 'moon' | 'amber' | 'jade' | null
  onRareTap?: () => void
}

const SKIN_PALETTES: Record<
  CairnSkin,
  { hab: [string, string, string]; trk: [string, string, string]; skin: [string, string, string]; sch: [string, string, string] }
> = {
  classic: {
    hab: ['#cfe3ca', '#8fb487', '#6c8f65'],
    trk: ['#f8e3ea', '#dfb2c0', '#c594a4'],
    skin: ['#fbe0c6', '#e6ad80', '#cc8b5a'],
    sch: ['#f2f6fa', '#c6d4e0', '#9ab0c2'],
  },
  jade: {
    hab: ['#c7f0dc', '#63c29b', '#2f8a68'],
    trk: ['#d7f3ef', '#76c7c0', '#3f9690'],
    skin: ['#e4f7ea', '#8fd4a4', '#4fa36b'],
    sch: ['#eefaf5', '#a6dfcb', '#5eab91'],
  },
  amber: {
    hab: ['#fde4c4', '#e8a863', '#b8732e'],
    trk: ['#fce0d2', '#e89b79', '#be6546'],
    skin: ['#fef0c7', '#f0be5b', '#c68a1f'],
    sch: ['#fff7e5', '#f2d49b', '#cca35e'],
  },
  moonstone: {
    hab: ['#dce8fc', '#8cb4f5', '#4b7bd6'],
    trk: ['#e7e2fc', '#a899f5', '#6b5bd6'],
    skin: ['#e3f4fc', '#84cbe8', '#3e92b8'],
    sch: ['#f5f8ff', '#ccd9f2', '#8fa5cf'],
  },
}

/**
 * Frosted stacked-stone "Cairn" illustration matching the 4 daily pillars.
 * Each completed pillar settles with a gentle bounce; all 4 completed emits a quiet halo.
 * Supports unlockable skins (`classic`, `jade`, `amber`, `moonstone`) and a rare bonus stone.
 */
export function CairnIllustration({
  pillars,
  size = 'lg',
  highlightedPillar = null,
  skin = 'classic',
  rareStone = null,
  onRareTap,
}: CairnIllustrationProps) {
  const ratio = (id: PillarStatus['id']) => pillars.find((p) => p.id === id)?.ratio ?? 0
  const sched = ratio('schedule')
  const skinRatio = ratio('skinHair')
  const trk = ratio('trackers')
  const hab = ratio('habits')
  const allComplete =
    pillars.length > 0 &&
    pillars.some((p) => p.total > 0) &&
    pillars.every((p) => p.total === 0 || p.ratio >= 1)

  const palette = SKIN_PALETTES[skin] ?? SKIN_PALETTES.classic

  const stoneStyle = (id: PillarStatus['id'], baseOpacity: number) => {
    const isFocused = highlightedPillar === id
    const isDimmed = highlightedPillar !== null && !isFocused
    return {
      opacity: isFocused ? 1 : isDimmed ? Math.max(0.28, baseOpacity * 0.48) : baseOpacity,
      transform: isFocused ? 'scale(1.045)' : 'scale(1)',
      transformOrigin: '110px 100px',
      transition: 'opacity 260ms ease, transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
    }
  }

  const reactId = useId()
  const cls = size === 'sm' ? 'h-8 w-8 shrink-0' : 'h-40 w-44 sm:h-44 sm:w-52 shrink-0'
  const idPrefix = `cairn-${reactId.replace(/:/g, '')}`

  const rareFill =
    rareStone === 'amber'
      ? '#ff9f0a'
      : rareStone === 'jade'
        ? '#30d158'
        : '#a5b4fc'

  return (
    <svg
      viewBox="0 0 220 196"
      className={cls}
      style={
        size === 'lg'
          ? {
              filter: allComplete
                ? 'drop-shadow(0 0 20px rgba(0, 122, 255, 0.32)) drop-shadow(0 8px 14px rgba(18, 20, 26, 0.16))'
                : 'drop-shadow(0 8px 14px rgba(18, 20, 26, 0.14))',
            }
          : undefined
      }
      data-cairn={size === 'lg' ? 'hero' : 'logo'}
      role="img"
      aria-label="Stacked frosted stone cairn representing daily progress"
    >
      <defs>
        <linearGradient id={`${idPrefix}-hab`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.hab[0]} />
          <stop offset="55%" stopColor={palette.hab[1]} />
          <stop offset="100%" stopColor={palette.hab[2]} />
        </linearGradient>
        <linearGradient id={`${idPrefix}-trk`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.trk[0]} />
          <stop offset="55%" stopColor={palette.trk[1]} />
          <stop offset="100%" stopColor={palette.trk[2]} />
        </linearGradient>
        <linearGradient id={`${idPrefix}-skin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.skin[0]} />
          <stop offset="55%" stopColor={palette.skin[1]} />
          <stop offset="100%" stopColor={palette.skin[2]} />
        </linearGradient>
        <linearGradient id={`${idPrefix}-sch`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.sch[0]} />
          <stop offset="55%" stopColor={palette.sch[1]} />
          <stop offset="100%" stopColor={palette.sch[2]} />
        </linearGradient>
        <radialGradient id={`${idPrefix}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--accent-main)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--accent-main)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {allComplete && size === 'lg' && (
        <circle cx="110" cy="100" r="88" fill={`url(#${idPrefix}-glow)`} className="cairn-complete-halo" />
      )}

      {/* Subtle grounded shadow */}
      <ellipse cx="110" cy="182" rx="68" ry="8" fill="#181a20" opacity="0.1" />

      {/* Stone 4 (Bottom): Habits */}
      <g data-cairn-stone className={hab >= 1 ? 'cairn-stone-settled' : undefined}>
        <g style={stoneStyle('habits', 0.48 + hab * 0.52)}>
          <path
            d="M36 152 C36 132, 72 128, 110 128 C148 128, 184 134, 184 154 C184 172, 152 178, 110 178 C68 178, 36 170, 36 152 Z"
            fill={`url(#${idPrefix}-hab)`}
          />
          <ellipse cx="92" cy="140" rx="34" ry="6" fill="#ffffff" opacity="0.45" />
        </g>
      </g>

      {/* Stone 3: Trackers */}
      <g data-cairn-stone className={trk >= 1 ? 'cairn-stone-settled' : undefined}>
        <g style={stoneStyle('trackers', 0.48 + trk * 0.52)}>
          <path
            d="M52 114 C52 98, 78 94, 110 94 C142 94, 168 100, 168 116 C168 132, 144 136, 110 136 C76 136, 52 130, 52 114 Z"
            fill={`url(#${idPrefix}-trk)`}
          />
          <ellipse cx="96" cy="104" rx="28" ry="5" fill="#ffffff" opacity="0.52" />
        </g>
      </g>

      {/* Stone 2: Skin & hair */}
      <g data-cairn-stone className={skinRatio >= 1 ? 'cairn-stone-settled' : undefined}>
        <g style={stoneStyle('skinHair', 0.48 + skinRatio * 0.52)}>
          <path
            d="M66 80 C66 65, 86 61, 110 61 C134 61, 154 67, 154 81 C154 96, 134 100, 110 100 C86 100, 66 95, 66 80 Z"
            fill={`url(#${idPrefix}-skin)`}
          />
          <ellipse cx="98" cy="71" rx="22" ry="4.5" fill="#ffffff" opacity="0.5" />
        </g>
      </g>

      {/* Stone 1 (Top): Schedule */}
      <g data-cairn-stone className={sched >= 1 ? 'cairn-stone-settled' : undefined}>
        <g style={stoneStyle('schedule', 0.56 + sched * 0.44)}>
          <path
            d="M80 48 C80 34, 94 30, 110 30 C126 30, 140 35, 140 49 C140 62, 127 66, 110 66 C93 66, 80 61, 80 48 Z"
            fill={`url(#${idPrefix}-sch)`}
          />
          <ellipse cx="101" cy="39" rx="15" ry="3.5" fill="#ffffff" opacity="0.72" />
        </g>
      </g>

      {/* Optional rare hidden crown stone (moon / amber / jade) */}
      {rareStone && size === 'lg' && (
        <g
          className="cairn-stone-settled cursor-pointer"
          onClick={onRareTap}
          role={onRareTap ? 'button' : undefined}
          aria-label={`Rare ${rareStone} stone unlocked`}
        >
          <ellipse cx="110" cy="21" rx="16" ry="9" fill={rareFill} opacity="0.92" />
          <ellipse cx="105" cy="18" rx="6" ry="2.2" fill="#ffffff" opacity="0.75" />
        </g>
      )}
    </svg>
  )
}
