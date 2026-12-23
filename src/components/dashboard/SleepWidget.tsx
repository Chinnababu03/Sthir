import { Minus, Plus } from 'lucide-react'
import { MoonScene } from '@/components/illustrations/MoonScene'
import { formatSleepDuration } from '@/lib/gamification'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'

const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export function SleepWidget() {
  const { state, actions } = useSanctuary()
  const { sleep } = state
  const maxHours = Math.max(sleep.targetHours + 1, ...sleep.weekHours)

  return (
    <div className="col-span-12 rounded-3xl bg-gradient-to-br from-lavender-900 to-lavender-950 p-6 text-cream-50 shadow-soft-lg sm:col-span-6 lg:col-span-5">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-serif text-lg text-cream-50">Sleep</h3>
          <p className="text-sm text-lavender-200/80">Last night</p>
        </div>
        <MoonScene />
      </div>

      <div className="mt-1 flex items-end justify-between gap-4">
        <div>
          <p className="font-metric text-4xl font-semibold text-cream-50">
            {formatSleepDuration(sleep.lastNightHours)}
          </p>
          <p className="text-sm text-lavender-200/75">Target: {sleep.targetHours}h</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Decrease sleep by 15 minutes"
            onClick={() => actions.setLastNightSleep(sleep.lastNightHours - 0.25)}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-cream-50 hover:bg-white/20 cursor-pointer"
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            aria-label="Increase sleep by 15 minutes"
            onClick={() => actions.setLastNightSleep(sleep.lastNightHours + 0.25)}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-cream-50 hover:bg-white/20 cursor-pointer"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      <div className="mt-6 flex items-end gap-2">
        {days.map((day, i) => {
          const hours = sleep.weekHours[i] ?? 0
          const heightPct = Math.min(100, Math.round((hours / maxHours) * 100))
          const hitTarget = hours >= sleep.targetHours - 0.2
          return (
            <div
              key={i}
              className="flex flex-1 flex-col items-center gap-2"
              title={`${day}: ${formatSleepDuration(hours)}`}
            >
              <div className="flex h-16 w-full items-end overflow-hidden rounded-lg bg-white/10">
                <div
                  className={cn(
                    'w-full rounded-lg transition-[height] duration-500 ease-out',
                    i === 6 ? 'bg-peach-300' : hitTarget ? 'bg-lavender-200' : 'bg-lavender-300/75',
                  )}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span className="text-[11px] text-lavender-200/80">{day}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
