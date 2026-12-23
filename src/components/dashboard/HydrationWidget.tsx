import { GlassWater } from 'lucide-react'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'

export function HydrationWidget() {
  const { state, actions } = useSanctuary()
  const { hydration, hydrationTarget } = state
  const percent = Math.round((hydration / Math.max(1, hydrationTarget)) * 100)

  return (
    <Card className="col-span-12 sm:col-span-6 lg:col-span-4">
      <div className="flex items-start justify-between">
        <div>
          <CardTitle>Hydration</CardTitle>
          <CardSubtitle>
            {hydration} of {hydrationTarget} glasses today
          </CardSubtitle>
        </div>
        <span className="rounded-full bg-lavender-100 px-2.5 py-1 text-xs font-medium text-lavender-900/80">
          {percent}%
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {Array.from({ length: hydrationTarget }, (_, i) => {
          const filled = i < hydration
          return (
            <button
              key={i}
              type="button"
              onClick={() => actions.setHydration(i + 1 === hydration ? i : i + 1)}
              className={cn(
                'relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border transition-colors cursor-pointer',
                filled
                  ? 'border-lavender-300 text-lavender-900'
                  : 'border-cream-300/70 bg-cream-200/70 text-brown-400/60 hover:bg-cream-200',
              )}
              aria-label={`Set hydration to ${i + 1} glasses`}
              aria-pressed={filled}
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-lavender-300 to-lavender-200 transition-[height] duration-300 ease-out"
                style={{ height: filled ? '100%' : '0%' }}
              />
              <GlassWater size={18} className="relative z-10" />
            </button>
          )
        })}
      </div>

      <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-cream-200">
        <div
          className="h-full rounded-full bg-lavender-300 transition-[width] duration-500 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </Card>
  )
}
