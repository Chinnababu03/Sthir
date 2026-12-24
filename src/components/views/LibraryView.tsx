import { BookOpen, CheckCircle2, LayoutGrid, Library, Loader2, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { BookReaderOverlay } from '@/components/widgets/BookReaderOverlay'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { searchBooksOnline, type BookSearchResult } from '@/lib/bookSearch'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { BookEntry } from '@/types'
import { PageHeader } from './PageHeader'

const SPINE_PALETTES = [
  '#22262e',
  '#6e3422',
  '#253959',
  '#2f5238',
  '#5a3b61',
  '#7d5c38',
  '#7c3342',
  '#2c5359',
]

const VIEW_STORAGE_KEY = 'sthir:library_view'

function getSpineMetrics(book: BookEntry, idx: number) {
  const widthPx = Math.round(Math.min(62, Math.max(38, 34 + (book.totalPages / 600) * 24)))
  const seed = book.title.length * 7 + idx * 13
  const heightPx = 196 + (seed % 50)
  const bg = book.coverColor || (SPINE_PALETTES[seed % SPINE_PALETTES.length] ?? '#253959')
  return { widthPx, heightPx, bg }
}

/** Front-facing hardcover book standing directly on the walnut shelf with natural cover aspect ratio. */
function ShelfBookFront({
  book,
  onOpen,
  onRemove,
}: {
  book: BookEntry
  onOpen: () => void
  onRemove: () => void
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const hasRealCover = Boolean(book.coverUrl && !imgFailed)

  return (
    <div className="group relative flex shrink-0 flex-col items-center">
      <button
        type="button"
        aria-label={`Remove ${book.title}`}
        title={`Delete ${book.title}`}
        onClick={(e) => {
          e.stopPropagation()
          onRemove()
        }}
        className="relative z-20 mb-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white opacity-0 shadow-md backdrop-blur-md transition-all duration-300 ease-out hover:scale-110 hover:border-rose-400 hover:bg-rose-500 group-hover:-translate-y-3 group-hover:opacity-100 focus-visible:-translate-y-3 focus-visible:opacity-100 cursor-pointer"
      >
        <Trash2 size={12} />
      </button>

      <button
        type="button"
        onClick={onOpen}
        aria-label={`View ${book.title} by ${book.author} (${book.progress}% completed)`}
        title={`${book.title} · ${book.author} (${book.progress}%)`}
        className="relative cursor-pointer transition-all duration-300 ease-out group-hover:-translate-y-3 group-hover:scale-[1.03] focus-visible:outline-none"
      >
        <span
          aria-hidden="true"
          className="absolute bottom-[3px] right-[-4px] top-[3px] w-[5px] rounded-r-[3px] bg-gradient-to-r from-[#dfd7c8] via-[#f8f3e8] to-[#d6ccb9] shadow-sm"
        />

        <div
          className="relative h-[186px] overflow-hidden rounded-r-[8px] rounded-l-[3px] shadow-[0_14px_26px_rgba(0,0,0,0.45)]"
          style={{ backgroundColor: book.coverColor }}
        >
          {hasRealCover ? (
            <img
              src={book.coverUrl}
              alt={book.title}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="block h-[186px] w-auto max-w-[152px] object-cover"
            />
          ) : (
            <div className="flex h-[186px] w-[124px] flex-col justify-between bg-gradient-to-br from-white/15 via-transparent to-black/35 p-3 text-left text-white">
              <BookOpen size={13} className="opacity-75" />
              <div>
                <p className="line-clamp-3 font-serif text-xs font-semibold leading-snug">
                  {book.title}
                </p>
                <p className="mt-1 truncate text-[10px] opacity-80">{book.author}</p>
              </div>
              <span className="h-0.5 w-6 rounded-full bg-white/55" />
            </div>
          )}

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/38 via-white/12 to-transparent"
          />

          {book.completed ? (
            <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
              <CheckCircle2 size={11} />
            </span>
          ) : null}

          {book.progress > 0 ? (
            <span className="absolute inset-x-0 bottom-0 h-1 bg-black/35">
              <span
                className="block h-full bg-emerald-400"
                style={{ width: `${book.progress}%` }}
              />
            </span>
          ) : null}
        </div>
      </button>
    </div>
  )
}

/** Vertical single-color spine standing shoulder-to-shoulder on the walnut shelf. */
function ShelfBookSpine({
  book,
  idx,
  onOpen,
  onRemove,
}: {
  book: BookEntry
  idx: number
  onOpen: () => void
  onRemove: () => void
}) {
  const { widthPx, heightPx, bg } = getSpineMetrics(book, idx)

  return (
    <div className="group relative flex shrink-0 flex-col items-center">
      <button
        type="button"
        aria-label={`Remove ${book.title}`}
        title={`Delete ${book.title}`}
        onClick={(e) => {
          e.stopPropagation()
          onRemove()
        }}
        className="relative z-20 mb-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white opacity-0 shadow-md backdrop-blur-md transition-all duration-300 ease-out hover:scale-110 hover:border-rose-400 hover:bg-rose-500 group-hover:-translate-y-4 group-hover:opacity-100 focus-visible:-translate-y-4 focus-visible:opacity-100 cursor-pointer"
      >
        <Trash2 size={12} />
      </button>

      <button
        type="button"
        onClick={onOpen}
        aria-label={`View ${book.title} by ${book.author} (${book.progress}% completed)`}
        title={`${book.title} · ${book.author} (${book.progress}%)`}
        style={{
          width: `${widthPx}px`,
          height: `${heightPx}px`,
          backgroundColor: bg,
        }}
        className="relative flex flex-col items-center justify-between overflow-hidden rounded-t-[3px] rounded-b-[1px] text-white shadow-[3px_0_10px_rgba(0,0,0,0.42)] transition-all duration-300 ease-out group-hover:-translate-y-4 group-hover:scale-[1.03] group-hover:shadow-[0_18px_34px_rgba(0,0,0,0.55)] cursor-pointer focus-visible:outline-none"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(0,0,0,0.32) 0%, rgba(255,255,255,0.16) 18%, rgba(255,255,255,0.02) 48%, rgba(0,0,0,0.26) 100%)',
          }}
        />
        <span aria-hidden="true" className="relative z-10 mt-3.5 h-[1.5px] w-3/4 bg-white/30" />
        <span
          className="relative z-10 my-auto max-h-[68%] overflow-hidden px-1 font-serif text-[12px] font-semibold tracking-[0.08em] text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
          style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
        >
          {book.title}
        </span>
        <div className="relative z-10 flex w-full flex-col items-center gap-1 pb-2.5">
          <span aria-hidden="true" className="h-[1px] w-3/4 bg-white/30" />
          {book.completed ? (
            <CheckCircle2 size={12} className="text-emerald-300" />
          ) : (
            <span className="max-w-full truncate px-1 text-[8.5px] font-medium uppercase tracking-wider text-white/75">
              {book.author.trim().split(/\s+/).slice(-1)[0] ?? ''}
            </span>
          )}
        </div>
      </button>
    </div>
  )
}

export function LibraryView() {
  const { state, actions } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)

  const [filter, setFilter] = useState<'all' | 'reading' | 'finished'>('all')
  const [shelfMode, setShelfMode] = useState<'front' | 'spine'>(() => {
    try {
      return window.localStorage.getItem(VIEW_STORAGE_KEY) === 'spine' ? 'spine' : 'front'
    } catch {
      return 'front'
    }
  })

  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [totalPages, setTotalPages] = useState('260')
  const [coverColor, setCoverColor] = useState(
    () => SPINE_PALETTES[state.bookshelf.length % SPINE_PALETTES.length] ?? '#3b5249',
  )
  const [coverUrl, setCoverUrl] = useState('')

  const [results, setResults] = useState<BookSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [openBook, setOpenBook] = useState<BookEntry | null>(null)
  const skipNextSearchRef = useRef(false)
  const shelfWrapRef = useRef<HTMLDivElement | null>(null)
  const [shelfWidth, setShelfWidth] = useState(1100)

  // Dynamically measure shelf width so every walnut plank fills edge-to-edge with zero wasted space
  useEffect(() => {
    const el = shelfWrapRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const update = () => setShelfWidth(el.clientWidth || 1100)
    update()
    const obs = new ResizeObserver(update)
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const changeShelfMode = (next: 'front' | 'spine') => {
    setShelfMode(next)
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, next)
    } catch {
      // Ignore storage errors
    }
  }

  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false
      return
    }
    const q = title.trim()
    if (q.length < 3) return
    const ctrl = new AbortController()
    const timer = window.setTimeout(async () => {
      setSearching(true)
      const found = await searchBooksOnline(q, ctrl.signal)
      if (!ctrl.signal.aborted) {
        setResults(found)
        setSearching(false)
      }
    }, 360)
    return () => {
      window.clearTimeout(timer)
      ctrl.abort()
    }
  }, [title])

  const filtered = state.bookshelf.filter((b) => {
    if (filter === 'reading') return !b.completed
    if (filter === 'finished') return b.completed
    return true
  })

  // Dynamic books-per-shelf matching actual container width (zero wasted space on any screen)
  const shelfRows = useMemo(() => {
    if (filtered.length === 0) return []
    const usable = Math.max(300, shelfWidth - 36)
    const perRow =
      shelfMode === 'front'
        ? Math.max(2, Math.floor(usable / 146))
        : Math.max(6, Math.floor(usable / 48))
    const rows: BookEntry[][] = []
    for (let i = 0; i < filtered.length; i += perRow) {
      rows.push(filtered.slice(i, i + perRow))
    }
    return rows
  }, [filtered, shelfMode, shelfWidth])

  function pickSearchResult(res: BookSearchResult) {
    skipNextSearchRef.current = true
    setTitle(res.title)
    setAuthor(res.author)
    setTotalPages(String(res.totalPages))
    setCoverUrl(res.coverUrl ?? '')
    setResults([])
    setSearching(false)
  }

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    actions.addBook({
      title,
      author,
      totalPages: Number(totalPages) || 260,
      coverColor,
      coverUrl: coverUrl.trim() || undefined,
    })
    skipNextSearchRef.current = true
    setTitle('')
    setAuthor('')
    setTotalPages('260')
    setCoverUrl('')
    setCoverColor(SPINE_PALETTES[(state.bookshelf.length + 1) % SPINE_PALETTES.length] ?? '#3b5249')
    setResults([])
    setSearching(false)
  }

  return (
    <div ref={rootRef} className="space-y-5">
      <div data-motion="reveal">
        <PageHeader
          title="Library"
          subtitle={`${state.bookshelf.filter((b) => b.completed).length} finished · ${state.bookshelf.length} on shelf`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              {/* Filter pills */}
              <div className="inline-flex rounded-full bg-cream-200/70 p-0.5">
                {(['all', 'reading', 'finished'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer',
                      filter === key ? 'pill-active shadow-soft' : 'text-[var(--ink-muted)] hover:text-brown-700',
                    )}
                  >
                    {key}
                  </button>
                ))}
              </div>

              {/* Front Cover / Spine Side View Toggle */}
              <div
                role="tablist"
                aria-label="Bookshelf view mode"
                className="inline-flex rounded-full bg-cream-200/70 p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={shelfMode === 'front'}
                  onClick={() => changeShelfMode('front')}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                    shelfMode === 'front' ? 'pill-active shadow-soft' : 'text-[var(--ink-muted)] hover:text-brown-700',
                  )}
                >
                  <LayoutGrid size={12} /> Front
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={shelfMode === 'spine'}
                  onClick={() => changeShelfMode('spine')}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                    shelfMode === 'spine' ? 'pill-active shadow-soft' : 'text-[var(--ink-muted)] hover:text-brown-700',
                  )}
                >
                  <Library size={12} /> Side
                </button>
              </div>
            </div>
          }
        />
      </div>

      {/* Sleek Single-Surface Spotlight-Style Add & Search Bar (no double nested borders) */}
      <form
        onSubmit={handleAdd}
        className="glass-chrome relative z-20 flex flex-wrap items-center gap-1.5 rounded-2xl px-2.5 py-1.5 sm:flex-nowrap"
      >
        <div className="relative min-w-[200px] flex-1">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            required
            value={title}
            onChange={(e) => {
              const next = e.target.value
              setTitle(next)
              if (next.trim().length < 3) {
                setResults([])
                setSearching(false)
              }
            }}
            placeholder="Search or add book title (e.g. Atomic Habits)…"
            maxLength={120}
            className="h-9 w-full bg-transparent pl-8 pr-7 text-sm text-brown-700 placeholder:text-[var(--ink-muted)] focus-visible:shadow-none"
          />
          {searching ? (
            <Loader2 size={13} className="absolute right-2 top-1/2 -translate-y-1/2 animate-spin text-[var(--accent-main)]" />
          ) : null}

          {/* Floating live search dropdown right under the search input */}
          {results.length > 0 ? (
            <div className="mat-thick absolute left-0 right-0 top-full z-30 mt-3 max-h-64 space-y-1 overflow-y-auto rounded-2xl border border-cream-300/70 p-2 shadow-soft-lg">
              {results.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => pickSearchResult(res)}
                  className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition-colors hover:bg-cream-200/70 cursor-pointer"
                >
                  <div className="h-11 w-8 shrink-0 overflow-hidden rounded-md bg-cream-300/50">
                    {res.coverUrl ? (
                      <img src={res.coverUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[var(--ink-muted)]">
                        <BookOpen size={12} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-brown-700">{res.title}</p>
                    <p className="truncate text-[10.5px] text-[var(--ink-muted)]">
                      {res.author} · {res.totalPages}p{res.year ? ` · ${res.year}` : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {coverUrl ? (
          <img
            src={coverUrl}
            alt="Selected cover"
            title="Real cover selected"
            className="h-8 w-auto shrink-0 rounded-md object-contain shadow-sm"
          />
        ) : null}

        <span aria-hidden="true" className="hidden h-5 w-px shrink-0 bg-cream-300/50 sm:block" />

        <input
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="Author"
          maxLength={100}
          className="h-9 w-full bg-transparent px-2.5 text-sm text-brown-700 placeholder:text-[var(--ink-muted)] focus-visible:shadow-none sm:w-44"
        />

        <span aria-hidden="true" className="hidden h-5 w-px shrink-0 bg-cream-300/50 sm:block" />

        <input
          type="number"
          min={10}
          max={5000}
          value={totalPages}
          onChange={(e) => setTotalPages(e.target.value)}
          placeholder="Pages"
          aria-label="Total pages"
          className="font-metric h-9 w-20 shrink-0 bg-transparent px-2 text-sm text-brown-700 focus-visible:shadow-none"
        />

        <Button type="submit" size="sm" className="h-8 shrink-0 rounded-xl px-4">
          <Plus size={14} /> Add
        </Button>
      </form>

      {/* Full-Width Floating Walnut Wooden Shelves */}
      <div ref={shelfWrapRef} className="space-y-10 pt-2">
        {shelfRows.length === 0 ? (
          <div className="pt-4">
            <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 text-center">
              <BookOpen size={24} className="text-[var(--ink-muted)] opacity-60" />
              <p className="text-sm font-medium text-brown-700">Your wooden shelf is empty</p>
            </div>
            <div
              aria-hidden="true"
              className="h-4 w-full rounded-[5px]"
              style={{
                background: 'linear-gradient(180deg, #9a6b47 0%, #764c2e 42%, #52331d 100%)',
                boxShadow:
                  'inset 0 1.5px 0 rgba(255,232,202,0.42), inset 0 -1px 0 rgba(0,0,0,0.35), 0 16px 28px -4px rgba(0,0,0,0.58)',
              }}
            />
            <div
              aria-hidden="true"
              className="mx-3 h-2.5 rounded-b-lg bg-gradient-to-b from-black/35 to-transparent"
            />
          </div>
        ) : (
          shelfRows.map((row, rowIdx) => (
            <div key={rowIdx} className="relative">
              <div
                data-lenis-prevent
                className={cn(
                  'flex items-end overflow-x-auto px-8 pt-10 pb-0',
                  shelfMode === 'front'
                    ? row.length >= 2 && rowIdx < shelfRows.length - 1
                      ? 'justify-evenly gap-6'
                      : 'justify-start gap-7'
                    : 'justify-start gap-[3px]',
                )}
              >
                {row.map((book, idx) =>
                  shelfMode === 'front' ? (
                    <ShelfBookFront
                      key={book.id}
                      book={book}
                      onOpen={() => setOpenBook(book)}
                      onRemove={() => actions.removeBook(book.id)}
                    />
                  ) : (
                    <ShelfBookSpine
                      key={book.id}
                      book={book}
                      idx={rowIdx * 16 + idx}
                      onOpen={() => setOpenBook(book)}
                      onRemove={() => actions.removeBook(book.id)}
                    />
                  ),
                )}
              </div>

              {/* Rich Walnut Floating Shelf Plank */}
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="h-4 w-full rounded-[5px]"
                  style={{
                    background: 'linear-gradient(180deg, #9a6b47 0%, #764c2e 42%, #52331d 100%)',
                    boxShadow:
                      'inset 0 1.5px 0 rgba(255,232,202,0.42), inset 0 -1px 0 rgba(0,0,0,0.35), 0 16px 28px -4px rgba(0,0,0,0.58)',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="mx-3 h-2.5 rounded-b-lg bg-gradient-to-b from-black/35 to-transparent"
                />
              </div>
            </div>
          ))
        )}
      </div>

      {/* 3D Physical Opening Hardcover Book */}
      {openBook ? (
        <BookReaderOverlay
          key={openBook.id}
          book={openBook}
          onClose={() => setOpenBook(null)}
        />
      ) : null}
    </div>
  )
}
