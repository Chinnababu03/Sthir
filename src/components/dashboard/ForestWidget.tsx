import { Award } from 'lucide-react'
import { TreeIllustration } from '@/components/illustrations/TreeIllustration'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useSanctuary } from '@/store/SanctuaryContext'

export function ForestWidget() {
  const { state, meta } = useSanctuary()
  const { levelInfo, achievements } = meta
  const unlockedCount = achievements.filter((a) => a.unlocked).length

  return (
    <Card className="col-span-12 flex flex-col justify-between gap-4 sm:col-span-6 lg:col-span-5">
      <div className="flex items-center gap-5">
        <div className="relative flex shrink-0 items-end -space-x-6">
          <TreeIllustration level={levelInfo.level} variant="sage" />
          {levelInfo.level >= 4 ? (
            <div className="hidden opacity-85 sm:block">
              <TreeIllustration level={Math.max(2, levelInfo.level - 2)} variant="blossom" size="sm" />
            </div>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <CardTitle>Your Forest</CardTitle>
          <CardSubtitle>
            Level {levelInfo.level} · {levelInfo.rank}
          </CardSubtitle>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-cream-200">
            <div
              className="h-full rounded-full bg-[var(--accent-main)] transition-[width] duration-700 ease-out"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
          <div className="font-metric mt-2 flex justify-between text-xs text-[var(--ink-muted)]">
            <span>
              {levelInfo.currentXp} / {levelInfo.xpForNext} XP
            </span>
            <span className="font-semibold text-[var(--accent-deep)]">+{state.dailyXp} today</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-cream-300/60 pt-3 text-xs text-[var(--ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <Award size={14} className="text-[var(--accent-main)]" />
          {unlockedCount} of {achievements.length} badges unlocked
        </span>
        <span>{levelInfo.level >= 4 ? '2 trees growing' : '1 tree growing'}</span>
      </div>
    </Card>
  )
}
