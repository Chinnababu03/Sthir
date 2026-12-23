import { CheckCircle2, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { useSanctuary } from '@/store/SanctuaryContext'
import { PageHeader } from './PageHeader'

const swatches = ['#9caf88', '#eda276', '#b8a9d9', '#edadb8', '#d9c7b8', '#8a6a4e']

export function LibraryView() {
  const { state, actions } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [filter, setFilter] = useState<'all' | 'reading' | 'finished'>('all')
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [totalPages, setTotalPages] = useState('260')
  const [coverColor, setCoverColor] = useState(swatches[0] ?? '#9caf88')

  const filtered = state.bookshelf.filter((b) => {
    if (filter === 'reading') return !b.completed
    if (filter === 'finished') return b.completed
    return true
  })

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    actions.addBook({
      title,
      author,
      totalPages: Number(totalPages) || 200,
      coverColor,
    })
    setTitle('')
    setAuthor('')
  }

  return (
    <div ref={rootRef}>
      <div data-motion="reveal">
      <PageHeader
        title="Library"
        subtitle={`${state.bookshelf.filter((b) => b.completed).length} finished · ${state.bookshelf.length} books on your shelf`}
      />
      </div>

      <div className="mb-5 flex gap-2">
        {(['all', 'reading', 'finished'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={
              filter === key
                ? 'rounded-xl bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-medium capitalize text-[var(--accent-deep)] cursor-pointer'
                : 'rounded-xl bg-cream-50 px-3.5 py-1.5 text-xs capitalize text-brown-600 shadow-soft cursor-pointer'
            }
          >
            {key}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
          {filtered.map((book) => (
            <Card key={book.id} className="flex flex-col justify-between gap-4">
              <div className="flex gap-4">
                <div
                  className="flex h-28 w-20 shrink-0 items-end rounded-lg p-2 shadow-soft"
                  style={{ backgroundColor: book.coverColor }}
                >
                  {book.completed ? <CheckCircle2 size={16} className="text-cream-50" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <CardTitle className="truncate text-base">{book.title}</CardTitle>
                  <CardSubtitle className="truncate text-xs">{book.author}</CardSubtitle>
                  <p className="mt-2 text-xs text-brown-600">
                    p. {book.currentPage} / {book.totalPages} ({book.progress}%)
                  </p>
                  <input
                    type="range"
                    min={0}
                    max={book.totalPages}
                    value={book.currentPage}
                    aria-label={`Page progress for ${book.title}`}
                    onChange={(e) => actions.updateBookProgress(book.id, Number(e.target.value), 0)}
                    className="mt-1.5 w-full accent-[var(--accent-main)]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-cream-300/60 pt-3">
                <Button
                  variant={state.activeBookId === book.id ? 'soft' : 'subtle'}
                  size="sm"
                  onClick={() => actions.setActiveBook(book.id)}
                >
                  {state.activeBookId === book.id ? 'Current read' : 'Pin to dashboard'}
                </Button>
                <button
                  type="button"
                  aria-label={`Remove ${book.title}`}
                  onClick={() => actions.removeBook(book.id)}
                  className="rounded-xl p-2 text-brown-400 hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </Card>
          ))}
        </div>

        <Card className="col-span-12 h-fit lg:col-span-4">
          <CardTitle>Add a book</CardTitle>
          <CardSubtitle>Place a new spine on your shelf.</CardSubtitle>
          <form onSubmit={handleAdd} className="mt-4 space-y-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              maxLength={120}
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author"
              maxLength={100}
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <input
              type="number"
              min={10}
              max={5000}
              value={totalPages}
              onChange={(e) => setTotalPages(e.target.value)}
              placeholder="Pages"
              className="w-full rounded-2xl border border-cream-300 bg-cream-100 px-3.5 py-2.5 text-sm"
            />
            <div className="flex gap-2">
              {swatches.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setCoverColor(hex)}
                  aria-label={`Cover color ${hex}`}
                  className={`h-7 w-7 rounded-lg cursor-pointer ${
                    coverColor === hex ? 'ring-2 ring-brown-600 ring-offset-1' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <Button type="submit" className="w-full">
              <Plus size={15} /> Add book
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
