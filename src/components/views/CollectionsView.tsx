import {
  BookOpen,
  Droplets,
  Flame,
  Heart,
  Moon,
  Sparkles,
  Sprout,
  Trophy,
} from 'lucide-react'
import { useRef } from 'react'
import { TreeIllustration } from '@/components/illustrations/TreeIllustration'
import { WoodenShelf } from '@/components/illustrations/WoodenShelf'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { Achievement } from '@/types'
import { PageHeader } from './PageHeader'

const badgeIcons: Record<Achievement['icon'], typeof Sprout> = {
  sprout: Sprout,
  flame: Flame,
  book: BookOpen,
  droplets: Droplets,
  moon: Moon,
  heart: Heart,
  sparkles: Sparkles,
  trophy: Trophy,
}

export function CollectionsView() {
  const { meta } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const { levelInfo, achievements } = meta
  const unlockedCount = achievements.filter((a) => a.unlocked).length

  const trees: { label: string; variant: 'sage' | 'blossom' | 'lavender' | 'pine'; unlockLevel: number }[] = [
    { label: 'Morning Sage', variant: 'sage', unlockLevel: 1 },
    { label: 'Spring Blossom', variant: 'blossom', unlockLevel: 4 },
    { label: 'Dusk Lavender', variant: 'lavender', unlockLevel: 7 },
    { label: 'Elder Pine', variant: 'pine', unlockLevel: 10 },
  ]

  return (
    <div ref={rootRef}>
      <div data-motion="reveal">
      <PageHeader
        title="Collections"
        subtitle="Your growing forest grove and gentle milestones."
      />
      </div>

      <div className="space-y-6">
        <Card>
          <CardTitle>Your Forest Grove</CardTitle>
          <CardSubtitle>
            Level {levelInfo.level} · {levelInfo.rank} ({levelInfo.currentXp} / {levelInfo.xpForNext} XP)
          </CardSubtitle>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {trees.map((tree) => {
              const unlocked = levelInfo.level >= tree.unlockLevel
              return (
                <div
                  key={tree.label}
                  className={`flex flex-col items-center rounded-2xl border p-4 text-center ${
                    unlocked
                      ? 'border-[var(--accent-mid)] bg-cream-100/80'
                      : 'border-dashed border-cream-300 bg-cream-100/40 opacity-60'
                  }`}
                >
                  <TreeIllustration
                    level={unlocked ? Math.max(2, levelInfo.level - tree.unlockLevel + 3) : 1}
                    variant={tree.variant}
                    size="sm"
                  />
                  <p className="mt-2 font-serif text-sm text-brown-700">{tree.label}</p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    {unlocked ? 'Growing' : `Unlocks Lv ${tree.unlockLevel}`}
                  </p>
                </div>
              )
            })}
          </div>
        </Card>

        <div
          className="relative rounded-3xl border border-cream-300/60 p-6 pb-12 shadow-soft-lg sm:p-8 sm:pb-14"
          style={{
            background: 'linear-gradient(to bottom, var(--shelf-from), var(--shelf-to))',
          }}
        >
          <h2 className="font-serif text-xl text-brown-700">Achievements Shelf</h2>
          <p className="text-sm text-[var(--ink-muted)]">
            {unlockedCount} of {achievements.length} keepsakes earned
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {achievements.map((badge) => {
              const Icon = badgeIcons[badge.icon]
              const pct = Math.min(100, Math.round((badge.progress / Math.max(1, badge.target)) * 100))
              return (
                <div
                  key={badge.id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    badge.unlocked
                      ? 'border-[var(--accent-mid)] bg-cream-50 shadow-soft'
                      : 'border-cream-300/70 bg-cream-50/55 opacity-75'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      badge.unlocked
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-deep)]'
                        : 'bg-cream-200 text-brown-400'
                    }`}
                  >
                    <Icon size={18} />
                  </div>
                  <h3 className="mt-3 font-serif text-base text-brown-700">{badge.title}</h3>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">{badge.description}</p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-cream-200">
                    <div
                      className="h-full rounded-full bg-[var(--accent-main)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1 font-metric text-[11px] text-[var(--ink-muted)]">
                    {badge.progress} / {badge.target}
                  </p>
                </div>
              )
            })}
          </div>

          <WoodenShelf />
        </div>
      </div>
    </div>
  )
}
