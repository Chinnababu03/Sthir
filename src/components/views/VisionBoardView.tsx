import { Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { sanitizeImageUrl } from '@/lib/validation'
import { useSanctuary } from '@/store/SanctuaryContext'
import { PageHeader } from './PageHeader'

const gradients = [
  { name: 'Sage', from: '#d3e0c4', to: '#9caf88' },
  { name: 'Peach', from: '#fad7bd', to: '#eda276' },
  { name: 'Lavender', from: '#dcd0ee', to: '#b8a9d9' },
  { name: 'Blush', from: '#f5cdd4', to: '#edadb8' },
  { name: 'Linen', from: '#e3d2bb', to: '#d9c7b8' },
]

export function VisionBoardView({ embedded = false }: { embedded?: boolean }) {
  const { state, actions } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [label, setLabel] = useState('')
  const [note, setNote] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [gradIdx, setGradIdx] = useState(0)
  const [urlError, setUrlError] = useState('')

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!label.trim()) return

    let validatedUrl: string | undefined
    if (imageUrl.trim()) {
      validatedUrl = sanitizeImageUrl(imageUrl)
      if (!validatedUrl) {
        setUrlError('Only valid https:// image links are allowed.')
        return
      }
    }
    setUrlError('')
    const g = gradients[gradIdx] ?? gradients[0]
    actions.addVisionItem({
      label,
      note,
      colorFrom: g.from,
      colorTo: g.to,
      imageUrl: validatedUrl,
    })
    setLabel('')
    setNote('')
    setImageUrl('')
  }

  return (
    <div ref={rootRef}>
      <div data-motion="reveal">
      {embedded ? (
        <div className="mb-4">
          <h2 className="font-serif text-2xl text-brown-700">Vision Board</h2>
          <p className="text-sm text-[var(--ink-muted)]">Quiet reminders of the life you are tending.</p>
        </div>
      ) : (
        <PageHeader
          title="Vision Board"
          subtitle="Quiet reminders of the life you are tending."
        />
      )}
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
          {state.visionItems.map((item) => {
            const safeUrl = item.imageUrl ? sanitizeImageUrl(item.imageUrl) : undefined
            return (
              <div
                key={item.id}
                className="group relative flex min-h-48 flex-col justify-end overflow-hidden rounded-3xl p-5 shadow-soft"
                style={{ background: `linear-gradient(135deg, ${item.colorFrom}, ${item.colorTo})` }}
              >
                {safeUrl ? (
                  <img
                    src={safeUrl}
                    alt={item.label}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : null}
                <button
                  type="button"
                  aria-label={`Remove ${item.label}`}
                  onClick={() => actions.removeVisionItem(item.id)}
                  className="absolute right-3 top-3 z-10 rounded-xl bg-black/55 p-2 text-white opacity-80 backdrop-blur-sm transition-opacity hover:bg-black/75 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
                <div
                  className={
                    safeUrl
                      ? 'relative z-10 rounded-2xl bg-black/60 p-3 text-white backdrop-blur-sm'
                      : 'relative z-10'
                  }
                >
                  <h3 className={`font-serif text-lg ${safeUrl ? 'text-white' : 'text-[#1f1e1c]'}`}>
                    {item.label}
                  </h3>
                  {item.note ? (
                    <p className={`mt-0.5 text-xs ${safeUrl ? 'text-white/90' : 'text-[#2f2c27]/85'}`}>
                      {item.note}
                    </p>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>

        <Card className="col-span-12 h-fit lg:col-span-4">
          <CardTitle>Pin a vision</CardTitle>
          <CardSubtitle>Color card or safe https image link.</CardSubtitle>
          <form onSubmit={handleAdd} className="mt-4 space-y-3">
            <input
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Intention title"
              maxLength={80}
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Short note about why this matters"
              maxLength={400}
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <div>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value)
                  if (urlError) setUrlError('')
                }}
                placeholder="Optional https:// image URL"
                className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
              />
              {urlError ? (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {urlError}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {gradients.map((g, i) => (
                <button
                  key={g.name}
                  type="button"
                  onClick={() => setGradIdx(i)}
                  className={`h-8 w-8 rounded-xl cursor-pointer ${
                    gradIdx === i ? 'ring-2 ring-brown-600 ring-offset-1' : ''
                  }`}
                  style={{ background: `linear-gradient(135deg, ${g.from}, ${g.to})` }}
                  aria-label={`Use ${g.name} gradient`}
                />
              ))}
            </div>
            <Button type="submit" className="w-full">
              <Plus size={15} /> Pin to board
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
