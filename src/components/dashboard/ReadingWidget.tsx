import { BookOpen, Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useSanctuary } from '@/store/SanctuaryContext'

export function ReadingWidget() {
  const { meta, actions } = useSanctuary()
  const book = meta.activeBook

  if (!book) {
    return (
      <Card className="col-span-12 sm:col-span-6 lg:col-span-4">
        <CardTitle>Reading</CardTitle>
        <CardSubtitle>No book selected yet</CardSubtitle>
        <p className="mt-4 text-sm text-[var(--ink-muted)]">
          Add a book using Create or open your Library to start tracking pages.
        </p>
      </Card>
    )
  }

  return (
    <Card className="col-span-12 flex flex-col justify-between sm:col-span-6 lg:col-span-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle>Reading</CardTitle>
            <CardSubtitle className="truncate">{book.title}</CardSubtitle>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-beige-100 text-brown-500">
            <BookOpen size={18} />
          </div>
        </div>

        <div className="mt-5 flex items-baseline justify-between text-sm text-brown-700">
          <span>
            Page {book.currentPage} of {book.totalPages}
          </span>
          <span className="text-xs text-[var(--ink-muted)]">{book.progress}%</span>
        </div>

        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-cream-200">
          <div
            className="h-full rounded-full bg-brown-400 transition-[width] duration-500 ease-out"
            style={{ width: `${book.progress}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-xs text-[var(--ink-muted)]">
          {book.completed ? 'Finished' : `${book.minutesToday ?? 0} minutes today`}
        </p>
        <div className="flex gap-1.5">
          <Button
            variant="subtle"
            size="sm"
            aria-label="Go back 10 pages"
            disabled={book.currentPage <= 0}
            onClick={() => actions.updateBookProgress(book.id, book.currentPage - 10, 0)}
          >
            <Minus size={12} /> 10
          </Button>
          <Button
            variant="soft"
            size="sm"
            aria-label="Advance 10 pages"
            disabled={book.completed}
            onClick={() => actions.updateBookProgress(book.id, book.currentPage + 10, 8)}
          >
            <Plus size={12} /> 10
          </Button>
        </div>
      </div>
    </Card>
  )
}
