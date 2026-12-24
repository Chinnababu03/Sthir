import { BookOpen, CheckCircle2, Minus, Plus, X } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useLenisControl } from '@/components/layout/LenisProvider'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { Button } from '@/components/ui/button'
import { ProgressRing } from '@/components/ui/progress-ring'
import { playGentleChime } from '@/lib/sound'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { BookEntry } from '@/types'

interface BookReaderOverlayProps {
  book: BookEntry | null
  onClose: () => void
}

const BOOK_HEIGHT = 490
const DEFAULT_LEAF_WIDTH = 326

/**
 * True 3D Physical Hardcover Book:
 * - Adapts its exact width to the book cover's real natural aspect ratio (zero grey bars, zero cropping)
 * - Stays closed showing ONLY the real cover until the user explicitly clicks it
 * - Clicking the cover swings it open 180deg around its left spine into warm ivory cotton book pages
 * - Clicking the mini cover or "Cover" button inside smoothly swings the hardcover closed again
 */
export function BookReaderOverlay({ book, onClose }: BookReaderOverlayProps) {
  const { state, actions } = useSanctuary()
  const { pause, resume } = useLenisControl()
  const [isOpen, setIsOpen] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)
  const [leafWidth, setLeafWidth] = useState(DEFAULT_LEAF_WIDTH)

  useEffect(() => {
    if (!book) return
    pause()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      resume()
    }
  }, [book, onClose, pause, resume])

  if (!book) return null

  const liveBook = state.bookshelf.find((b) => b.id === book.id) ?? book
  const pagesLeft = Math.max(0, liveBook.totalPages - liveBook.currentPage)
  const dailyGoal = Math.max(1, state.settings.dailyReadingPageGoal || 15)
  const estDaysLeft = pagesLeft > 0 ? Math.ceil(pagesLeft / dailyGoal) : 0
  const hasRealCover = Boolean(liveBook.coverUrl && !imgFailed)
  const isPinned = state.activeBookId === liveBook.id

  const pageSurface = 'text-[#241e18]'
  const pageMuted = 'text-[#736757]'
  const pageBorder = 'border-[#dfd3be]'
  const paperBackground: CSSProperties = {
    backgroundColor: '#f7f1e3',
    backgroundImage:
      'radial-gradient(rgba(120, 96, 68, 0.055) 1px, transparent 0), linear-gradient(180deg, rgba(255,253,247,0.65) 0%, rgba(242,233,214,0.35) 100%)',
    backgroundSize: '18px 18px, 100% 100%',
  }

  const toggleBookOpen = (next: boolean) => {
    setIsOpen(next)
    if (state.settings.soundEnabled) playGentleChime('tick')
  }

  const bumpPages = (delta: number) => {
    actions.updateBookProgress(liveBook.id, liveBook.currentPage + delta, delta > 0 ? 5 : 0)
    if (state.settings.soundEnabled) playGentleChime('tick')
  }

  const handleCoverLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      const ratio = img.naturalWidth / img.naturalHeight
      // Exact hardcover width matching the real cover image (clamped safely for desktop spread)
      const computed = Math.round(Math.min(370, Math.max(290, BOOK_HEIGHT * ratio)))
      setLeafWidth(computed)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={liveBook.title}
    >
      {/* Full-viewport deep frosted backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/75 backdrop-blur-xl transition-opacity duration-300"
      />

      {/* Viewport-level Close button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close book"
        className="fixed right-5 top-5 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-transform hover:scale-105 hover:bg-white/20 cursor-pointer"
      >
        <X size={18} />
      </button>

      {/* Desktop 3D Physical Opening Book */}
      <div
        className="relative z-20 hidden items-center justify-center md:flex"
        style={{ perspective: '2200px' }}
      >
        <div
          className="relative"
          style={{
            width: `${leafWidth * 2}px`,
            height: `${BOOK_HEIGHT}px`,
            transformStyle: 'preserve-3d',
            transform: isOpen ? 'translateX(0px)' : `translateX(-${Math.round(leafWidth / 2)}px)`,
            transition: 'transform 950ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* RIGHT PAGE (Stationary Base Page — non-interactive while closed so cover click always wins) */}
          <div
            className={cn(
              'absolute right-0 top-0 h-full rounded-r-2xl border-y border-r p-6',
              pageSurface,
              pageBorder,
              !isOpen && 'pointer-events-none',
            )}
            style={{
              ...paperBackground,
              width: `${leafWidth}px`,
              boxShadow:
                '5px 0 0 #ece2cf, 9px 0 0 #dfd2ba, 13px 0 0 #d2c2a6, 18px 28px 65px rgba(0,0,0,0.58)',
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-[#3a2c1c]/22 via-[#3a2c1c]/6 to-transparent"
            />

            <div className="relative flex h-full flex-col justify-between gap-4 pl-2">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={cn('text-[10.5px] font-semibold uppercase tracking-[0.16em]', pageMuted)}>
                    Progress
                  </span>
                  <div className="flex items-center gap-1">
                    {[-10, 5, 10, 25].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => bumpPages(delta)}
                        className={cn(
                          'font-metric inline-flex h-7 items-center gap-0.5 rounded-full px-2 text-[11px] font-semibold transition-transform active:scale-95 cursor-pointer',
                          delta > 0
                            ? 'bg-[#2c241b] text-[#fbf6eb] hover:bg-[#1a1510]'
                            : 'bg-[#e7dcc7] text-[#5e5243] hover:bg-[#ddd0b8]',
                        )}
                      >
                        {delta > 0 ? <Plus size={9} /> : <Minus size={9} />}
                        {Math.abs(delta)}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={liveBook.totalPages}
                  value={liveBook.currentPage}
                  aria-label={`Set page for ${liveBook.title}`}
                  onChange={(e) => actions.updateBookProgress(liveBook.id, Number(e.target.value), 0)}
                  className="w-full accent-[#8b5e3c] cursor-pointer"
                />
              </div>

              <div className="flex flex-1 flex-col gap-1.5">
                <label className={cn('text-[10.5px] font-semibold uppercase tracking-[0.16em]', pageMuted)}>
                  Margin notes
                </label>
                <textarea
                  value={liveBook.notes ?? ''}
                  onChange={(e) => actions.updateBookNotes(liveBook.id, e.target.value)}
                  placeholder="Write a quote, takeaway, or chapter thought…"
                  maxLength={4000}
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(transparent, transparent 27px, rgba(139, 94, 60, 0.14) 28px)',
                    lineHeight: '28px',
                  }}
                  className="font-journal flex-1 resize-none rounded-xl border border-[#e3d7c1] bg-[#fcf8ef]/80 px-3.5 py-2 text-sm text-[#241e18] placeholder:text-[#968976] focus-visible:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                {!liveBook.completed ? (
                  <button
                    type="button"
                    onClick={() => actions.updateBookProgress(liveBook.id, liveBook.totalPages, 15)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#e8decb] px-3 py-1.5 text-xs font-semibold text-[#3a2f24] transition-colors hover:bg-[#ddd0b8] cursor-pointer"
                  >
                    <CheckCircle2 size={13} /> Mark finished
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={13} /> Completed
                  </span>
                )}
                <span className={cn('font-metric text-[11px]', pageMuted)}>
                  p. {liveBook.currentPage} / {liveBook.totalPages}
                </span>
              </div>
            </div>
          </div>

          {/* HINGED FRONT COVER LEAF (Swings 0deg -> -180deg ONLY when clicked) */}
          <div
            className="absolute right-0 top-0 z-10 h-full"
            style={{
              width: `${leafWidth}px`,
              transformStyle: 'preserve-3d',
              transformOrigin: 'left center',
              transform: isOpen ? 'rotateY(-180deg)' : 'rotateY(0deg)',
              transition: 'transform 1050ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* FRONT FACE: Exact-Ratio Real Book Cover (zero grey bars, zero cropping) */}
            <button
              type="button"
              onClick={() => toggleBookOpen(true)}
              aria-label={`Open ${liveBook.title}`}
              className="group absolute inset-0 overflow-hidden rounded-r-2xl rounded-l-[5px] text-left shadow-[0_28px_70px_rgba(0,0,0,0.62)] cursor-pointer focus-visible:outline-none"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                backgroundColor: liveBook.coverColor,
                pointerEvents: isOpen ? 'none' : 'auto',
              }}
            >
              {hasRealCover ? (
                <img
                  src={liveBook.coverUrl}
                  alt={liveBook.title}
                  onLoad={handleCoverLoad}
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-fill"
                />
              ) : (
                <div className="flex h-full flex-col justify-between bg-gradient-to-br from-white/15 via-transparent to-black/35 p-8 text-white">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] opacity-80">
                    Sthir Edition
                  </span>
                  <div>
                    <h2 className="font-serif text-3xl font-semibold leading-snug drop-shadow-sm">
                      {liveBook.title}
                    </h2>
                    <p className="mt-2 text-sm opacity-85">{liveBook.author}</p>
                  </div>
                  <div className="h-0.5 w-12 rounded-full bg-white/60" />
                </div>
              )}

              {/* Left hardcover spine crease */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-black/40 via-white/14 to-transparent"
              />

              {/* Subtle sheen sweep */}
              {!isOpen && (
                <div
                  aria-hidden="true"
                  className="book-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-transparent via-white/35 to-transparent"
                />
              )}
            </button>

            {/* BACK FACE: Left Open Book Page — ivory paper + clickable cover thumbnail to close */}
            <div
              className={cn(
                'absolute inset-0 rounded-l-2xl border-y border-l p-6',
                pageSurface,
                pageBorder,
              )}
              style={{
                ...paperBackground,
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                pointerEvents: isOpen ? 'auto' : 'none',
                boxShadow:
                  '-5px 0 0 #ece2cf, -9px 0 0 #dfd2ba, -13px 0 0 #d2c2a6, -18px 28px 65px rgba(0,0,0,0.58)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[#3a2c1c]/22 via-[#3a2c1c]/6 to-transparent"
              />

              <div className="relative flex h-full flex-col justify-between pr-2">
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => toggleBookOpen(false)}
                    title="Click to close cover"
                    className="relative h-[108px] shrink-0 overflow-hidden rounded-r-lg rounded-l-[3px] shadow-[0_10px_22px_rgba(36,30,24,0.28)] transition-transform hover:scale-105 cursor-pointer"
                    style={{ backgroundColor: liveBook.coverColor }}
                  >
                    {hasRealCover ? (
                      <img
                        src={liveBook.coverUrl}
                        alt={liveBook.title}
                        onError={() => setImgFailed(true)}
                        className="block h-[108px] w-auto max-w-[82px] object-cover"
                      />
                    ) : (
                      <div className="flex h-[108px] w-[72px] items-end bg-gradient-to-br from-white/15 to-black/30 p-2">
                        <BookOpen size={14} className="text-white/90" />
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/35 to-transparent" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className={cn('text-[10px] font-semibold uppercase tracking-[0.18em]', pageMuted)}>
                      {liveBook.completed ? 'Completed' : 'Reading'}
                    </p>
                    <h2 className="mt-1 font-serif text-xl font-semibold leading-snug text-[#241e18]">
                      {liveBook.title}
                    </h2>
                    <p className={cn('mt-1 text-xs', pageMuted)}>{liveBook.author}</p>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-3 py-1">
                  <div className="relative flex h-28 w-28 items-center justify-center">
                    <ProgressRing
                      value={liveBook.progress / 100}
                      size={112}
                      strokeWidth={7}
                      trackColor="rgba(139, 94, 60, 0.16)"
                      strokeColor={liveBook.completed ? '#2e8b57' : '#8b5e3c'}
                      label={`${liveBook.progress}% completed`}
                    />
                    <div className="absolute text-center">
                      <span className="font-metric block text-2xl font-semibold leading-none text-[#241e18]">
                        <AnimatedNumber value={liveBook.progress} format={(v) => `${Math.round(v)}%`} />
                      </span>
                      <span className={cn('mt-1 block text-[10px]', pageMuted)}>read</span>
                    </div>
                  </div>

                  <div className="text-center text-xs">
                    <p className="font-metric font-semibold text-[#241e18]">
                      {pagesLeft > 0 ? `${pagesLeft} pages remaining` : 'Finished every page'}
                    </p>
                    {estDaysLeft > 0 ? (
                      <p className={cn('mt-0.5 text-[11px]', pageMuted)}>
                        ~{estDaysLeft} days at {dailyGoal} pages/day
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => actions.setActiveBook(liveBook.id)}
                    className={cn(
                      'flex-1 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer',
                      isPinned
                        ? 'bg-[#e8decb] text-[#3a2f24]'
                        : 'bg-[#2c241b] text-[#fbf6eb] hover:bg-[#1a1510]',
                    )}
                  >
                    {isPinned ? 'Current read ✓' : 'Set current read'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBookOpen(false)}
                    title="Close hardcover"
                    className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-medium text-[#5e5243] hover:bg-[#e8decb] cursor-pointer"
                  >
                    <BookOpen size={13} /> Cover
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle hint underneath closed cover on desktop */}
      {!isOpen ? (
        <button
          type="button"
          onClick={() => toggleBookOpen(true)}
          className="relative z-20 mt-6 hidden rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-medium text-white/90 backdrop-blur-md transition-colors hover:bg-white/20 md:inline-flex cursor-pointer"
        >
          Click cover to open
        </button>
      ) : null}

      {/* Mobile Clean Book View (manual click to open) */}
      <div className="relative z-20 w-full max-w-sm md:hidden">
        {!isOpen ? (
          <div className="flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={() => toggleBookOpen(true)}
              className="relative overflow-hidden rounded-r-2xl rounded-l-[5px] shadow-[0_24px_60px_rgba(0,0,0,0.6)] cursor-pointer"
              style={{ backgroundColor: liveBook.coverColor }}
            >
              {hasRealCover ? (
                <img
                  src={liveBook.coverUrl}
                  alt={liveBook.title}
                  className="block max-h-[380px] w-auto max-w-[270px] object-contain"
                />
              ) : (
                <div className="flex h-[340px] w-[230px] flex-col justify-between p-6 text-left text-white">
                  <BookOpen size={16} />
                  <div>
                    <h2 className="font-serif text-xl font-semibold">{liveBook.title}</h2>
                    <p className="mt-1 text-xs opacity-85">{liveBook.author}</p>
                  </div>
                </div>
              )}
              <div className="book-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
            </button>
            <button
              type="button"
              onClick={() => toggleBookOpen(true)}
              className="rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-medium text-white/90 backdrop-blur-md cursor-pointer"
            >
              Tap cover to open
            </button>
          </div>
        ) : (
          <div
            style={paperBackground}
            className={cn('route-enter space-y-5 rounded-3xl border p-6 shadow-2xl', pageSurface, pageBorder)}
          >
            <div className="flex items-start gap-3">
              {hasRealCover ? (
                <button type="button" onClick={() => toggleBookOpen(false)} className="shrink-0 cursor-pointer">
                  <img
                    src={liveBook.coverUrl}
                    alt={liveBook.title}
                    className="block h-20 w-auto rounded-r-md object-cover shadow-md"
                  />
                </button>
              ) : null}
              <div>
                <h2 className="font-serif text-xl font-semibold">{liveBook.title}</h2>
                <p className={cn('text-xs', pageMuted)}>{liveBook.author}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative flex h-20 w-20 items-center justify-center">
                <ProgressRing
                  value={liveBook.progress / 100}
                  size={80}
                  strokeWidth={6}
                  trackColor="rgba(139, 94, 60, 0.16)"
                  strokeColor={liveBook.completed ? '#2e8b57' : '#8b5e3c'}
                  label={`${liveBook.progress}%`}
                />
                <span className="font-metric absolute text-sm font-semibold">{liveBook.progress}%</span>
              </div>
              <div className="text-xs">
                <p className="font-metric font-semibold">
                  {liveBook.currentPage} / {liveBook.totalPages} pages
                </p>
                <p className={pageMuted}>{pagesLeft} left</p>
              </div>
            </div>
            <div className="flex gap-1.5">
              {[5, 10, 25].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => bumpPages(d)}
                  className="font-metric flex-1 rounded-full bg-[#2c241b] py-1.5 text-xs font-medium text-[#fbf6eb] cursor-pointer"
                >
                  +{d}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={liveBook.notes ?? ''}
              onChange={(e) => actions.updateBookNotes(liveBook.id, e.target.value)}
              placeholder="Margin notes…"
              className="font-journal w-full rounded-2xl border border-[#e3d7c1] bg-[#fcf8ef]/80 p-3 text-sm text-[#241e18]"
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => toggleBookOpen(false)}>
                Cover
              </Button>
              <Button size="sm" onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
