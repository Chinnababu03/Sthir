import { useState } from 'react'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { sanitizeImageUrl } from '@/lib/validation'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { VisionItem } from '@/types'

export function VisionBoardWidget() {
  const { state } = useSanctuary()
  const [selected, setSelected] = useState<VisionItem | null>(null)

  return (
    <Card className="col-span-12 lg:col-span-7">
      <CardTitle>Vision Board</CardTitle>
      <CardSubtitle>Reminders of where you're headed</CardSubtitle>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {state.visionItems.length === 0 ? (
          <p className="col-span-full rounded-2xl border border-dashed border-cream-300 bg-cream-100/60 px-4 py-8 text-center text-sm text-brown-500/80">
            Your vision board is clear and ready. Open Vision Board to pin cards or https:// images.
          </p>
        ) : null}
        {state.visionItems.slice(0, 6).map((item) => {
          const safeImage = item.imageUrl ? sanitizeImageUrl(item.imageUrl) : undefined
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className="group relative flex aspect-square items-end overflow-hidden rounded-2xl p-3 text-left transition-transform hover:scale-[1.03] cursor-pointer"
              style={{
                background: `linear-gradient(135deg, ${item.colorFrom}, ${item.colorTo})`,
              }}
            >
              {safeImage ? (
                <img
                  src={safeImage}
                  alt={item.label}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : null}
              <span
                className={
                  safeImage
                    ? 'relative z-10 rounded-lg bg-brown-700/60 px-2 py-1 text-xs font-medium text-cream-50 backdrop-blur-sm'
                    : 'relative z-10 text-xs font-medium text-brown-700'
                }
              >
                {item.label}
              </span>
            </button>
          )
        })}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.label ?? ''}
        subtitle="Vision reminder"
      >
        {selected ? (
          <div className="space-y-4">
            <div
              className="h-44 w-full overflow-hidden rounded-2xl"
              style={{
                background: `linear-gradient(135deg, ${selected.colorFrom}, ${selected.colorTo})`,
              }}
            >
              {selected.imageUrl && sanitizeImageUrl(selected.imageUrl) ? (
                <img
                  src={sanitizeImageUrl(selected.imageUrl)}
                  alt={selected.label}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
            <p className="text-sm text-brown-600 leading-relaxed">
              {selected.note || 'Keep this softly in view as you move through the season.'}
            </p>
          </div>
        ) : null}
      </Modal>
    </Card>
  )
}
