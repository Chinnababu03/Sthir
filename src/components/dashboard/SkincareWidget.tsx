import { Check, Sparkles } from 'lucide-react'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'

export function SkincareWidget() {
  const { state, actions } = useSanctuary()

  return (
    <Card className="col-span-12 sm:col-span-6 lg:col-span-3 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>Skincare</CardTitle>
            <CardSubtitle>Daily routine</CardSubtitle>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-100 text-pink-300">
            <Sparkles size={16} />
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {state.skincare.map((routine) => (
            <button
              key={routine.id}
              type="button"
              aria-pressed={routine.done}
              onClick={() => actions.toggleSkincare(routine.id)}
              className={cn(
                'flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                routine.done
                  ? 'border-[var(--accent-mid)] bg-[var(--accent-soft)] text-[var(--accent-deep)]'
                  : 'border-cream-300/70 bg-cream-200/50 text-brown-600 hover:bg-cream-200',
              )}
            >
              <div>
                <p className="text-sm font-medium">{routine.label}</p>
                {routine.steps.length > 0 ? (
                  <p className="text-[11px] opacity-75">{routine.steps.join(' · ')}</p>
                ) : (
                  <p className="text-[11px] opacity-65">Tap to mark done</p>
                )}
              </div>
              <span
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                  routine.done ? 'bg-[var(--accent-main)] text-cream-50' : 'bg-cream-50',
                )}
              >
                {routine.done ? <Check size={12} strokeWidth={3} /> : null}
              </span>
            </button>
          ))}
        </div>
      </div>
    </Card>
  )
}
