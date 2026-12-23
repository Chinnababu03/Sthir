import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { WoodenShelf } from '@/components/illustrations/WoodenShelf'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { BookEntry } from '@/types'

export function Bookshelf() {
  const { state, actions } = useSanctuary()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const completedCount = state.bookshelf.filter((b) => b.completed).length
  const selectedBook: BookEntry | undefined = state.bookshelf.find((b) => b.id === selectedId)

  return (
    <div className="relative col-span-12 rounded-3xl bg-gradient-to-b from-beige-100 to-beige-200 p-6 pb-10 shadow-soft-lg sm:p-8 sm:pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-serif text-lg text-brown-700">Bookshelf</h3>
          <p className="text-sm text-brown-500/80">
            {completedCount} books completed · click a book to update progress or notes
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-end gap-4 overflow-x-auto pb-6">
        {state.bookshelf.length === 0 ? (
          <p className="w-full rounded-2xl border border-dashed border-brown-400/40 bg-cream-50/45 px-4 py-10 text-center text-sm text-brown-600/85">
            Your shelf is waiting for its first book. Add one via Create or your Library.
          </p>
        ) : null}
        {state.bookshelf.map((book) => {
          const isActive = book.id === state.activeBookId
          return (
            <button
              key={book.id}
              type="button"
              onClick={() => setSelectedId(book.id)}
              className="group flex flex-col items-center gap-2 text-left cursor-pointer"
            >
              <div
                className={`relative flex h-40 w-24 shrink-0 flex-col justify-end overflow-hidden rounded-t-md rounded-b-sm shadow-[0_4px_8px_rgba(79,63,51,0.2)] transition-transform duration-200 group-hover:-translate-y-1.5 ${
                  isActive ? 'ring-2 ring-[var(--accent-deep)] ring-offset-2 ring-offset-beige-100' : ''
                }`}
              >
                <div className="absolute inset-0" style={{ backgroundColor: book.coverColor }} />
                {book.completed ? (
                  <div className="absolute right-1.5 top-1.5 z-10 text-cream-50">
                    <CheckCircle2 size={16} fill="rgba(255,255,255,0.25)" />
                  </div>
                ) : null}
                <div className="relative z-10 bg-black/22 px-2 py-2">
                  <p className="line-clamp-2 text-[11px] font-medium leading-tight text-cream-50">
                    {book.title}
                  </p>
                </div>
                <div className="absolute inset-x-0 bottom-0 h-1 bg-black/20" />
                <div
                  className="absolute bottom-0 left-0 h-1 bg-cream-50/85"
                  style={{ width: `${book.progress}%` }}
                />
              </div>
              <p className="w-24 truncate text-center text-[11px] text-brown-600/80">
                {book.completed ? 'Finished' : `p. ${book.currentPage}/${book.totalPages}`}
              </p>
            </button>
          )
        })}
      </div>

      <WoodenShelf />

      <Modal
        open={Boolean(selectedBook)}
        onClose={() => setSelectedId(null)}
        title={selectedBook?.title ?? ''}
        subtitle={selectedBook ? `${selectedBook.author} · ${selectedBook.progress}% read` : undefined}
      >
        {selectedBook ? (
          <div className="space-y-4">
            <label className="block text-xs font-medium text-brown-600">
              Current page ({selectedBook.currentPage} of {selectedBook.totalPages})
              <input
                type="range"
                min={0}
                max={selectedBook.totalPages}
                value={selectedBook.currentPage}
                onChange={(e) =>
                  actions.updateBookProgress(selectedBook.id, Number(e.target.value), 0)
                }
                className="mt-2 w-full accent-[var(--accent-main)]"
              />
            </label>

            <label className="block text-xs font-medium text-brown-600">
              Personal notes
              <textarea
                rows={4}
                value={selectedBook.notes ?? ''}
                onChange={(e) => actions.updateBookNotes(selectedBook.id, e.target.value)}
                placeholder="Jot down favorite lines or quiet reflections..."
                className="font-journal mt-1 w-full rounded-2xl border border-cream-300 bg-cream-100/70 px-3.5 py-2.5 text-[15px] leading-relaxed text-brown-700"
              />
            </label>

            <div className="flex flex-wrap justify-between gap-2 pt-2">
              <Button
                variant="soft"
                size="sm"
                onClick={() => {
                  actions.setActiveBook(selectedBook.id)
                  actions.notify('Now reading', `"${selectedBook.title}" pinned to dashboard.`)
                }}
              >
                Set as current read
              </Button>
              <Button size="sm" onClick={() => setSelectedId(null)}>
                Done
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
