import { AlertTriangle, Check, Pencil, Plus, ScanBarcode, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { SegmentedPill } from '@/components/ui/segmented-pill'
import { useRouteMotion } from '@/hooks/useRouteMotion'
import { useToday } from '@/hooks/useToday'
import { getExpiryStatus, PRODUCT_EXPIRY_WARN_DAYS, resolveProductExpiry } from '@/lib/expiry'
import { formatFullDate, getMondayWeekdayIndex, getWeekRange, parseIsoDateSafe } from '@/lib/format'
import { getRefillEtaDays } from '@/lib/recurrence'
import { cn } from '@/lib/utils'
import { useSanctuary, type RoutineGroup } from '@/store/SanctuaryContext'
import type { WeekdayIndex } from '@/types'

const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const GROUPS: { key: RoutineGroup; title: string; dot: string }[] = [
  { key: 'morningSteps', title: 'Morning skin', dot: '#e5a87a' },
  { key: 'nightSteps', title: 'Night skin', dot: '#b2a3d4' },
  { key: 'hairSteps', title: 'Hair', dot: '#92b38b' },
]

export function SkinHairView() {
  const { state, actions } = useSanctuary()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useRouteMotion(rootRef)
  const [subTab, setSubTab] = useState<'routine' | 'products'>('routine')
  const todayKey = useToday()
  const [selectedWeekday, setSelectedWeekday] = useState<WeekdayIndex>(() =>
    getMondayWeekdayIndex(parseIsoDateSafe(todayKey) ?? new Date()),
  )
  const [renaming, setRenaming] = useState(false)
  const [labelDraft, setLabelDraft] = useState('')

  const [stepModalGroup, setStepModalGroup] = useState<RoutineGroup | null>(null)
  const [stepTitle, setStepTitle] = useState('')
  const [stepNote, setStepNote] = useState('')

  const [prodName, setProdName] = useState('')
  const [prodCat, setProdCat] = useState('Skincare')
  const [prodNote, setProdNote] = useState('')
  const [prodExpiry, setProdExpiry] = useState('')
  const [prodOpened, setProdOpened] = useState('')
  const [prodPao, setProdPao] = useState('')
  const [prodTime, setProdTime] = useState('')
  const [prodDose, setProdDose] = useState('1')
  const [prodStock, setProdStock] = useState('')
  const [prodRefillAt, setProdRefillAt] = useState('5')
  const [scanOpen, setScanOpen] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    if (!scanOpen) return
    let active = true
    let stream: MediaStream | null = null
    let rafId = 0

    async function startCamera() {
      setScanError(null)
      if (!navigator.mediaDevices?.getUserMedia) {
        setScanError('Camera access is unavailable in this browser.')
        return
      }
      const BarcodeDetectorCtor = (window as unknown as {
        BarcodeDetector?: new () => { detect: (src: HTMLVideoElement) => Promise<{ rawValue?: string }[]> }
      }).BarcodeDetector
      if (!BarcodeDetectorCtor) {
        setScanError('Barcode detection is not supported in this browser — enter product name manually.')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (!active) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          await video.play()
          const detector = new BarcodeDetectorCtor()
          const scanLoop = async () => {
            if (!active || !videoRef.current) return
            try {
              const codes = await detector.detect(videoRef.current)
              const code = codes[0]?.rawValue?.trim()
              if (code) {
                setProdNote((prev) => (prev ? `${prev} · Barcode ${code}` : `Barcode ${code}`))
                if (!prodName.trim()) setProdName(`Product #${code.slice(-6)}`)
                actions.notify('Barcode scanned', `Saved barcode ${code} locally.`, 'sage')
                setScanOpen(false)
                return
              }
            } catch {
              // Ignore single-frame detection errors
            }
            rafId = requestAnimationFrame(() => void scanLoop())
          }
          rafId = requestAnimationFrame(() => void scanLoop())
        }
      } catch {
        if (active) setScanError('Camera permission denied or no camera available.')
      }
    }

    void startCamera()
    return () => {
      active = false
      if (rafId) cancelAnimationFrame(rafId)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [actions, prodName, scanOpen])

  const week = getWeekRange(todayKey)
  const selectedDateKey = week.days[selectedWeekday] ?? todayKey

  const expiringProducts = useMemo(
    () =>
      state.skinHair.products
        .map((p) => {
          const resolved = resolveProductExpiry(p)
          if (!resolved) return null
          const status = getExpiryStatus(
            resolved.date,
            todayKey,
            PRODUCT_EXPIRY_WARN_DAYS,
            resolved.source,
          )
          return status && status.tone !== 'safe' ? { product: p, status } : null
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [state.skinHair.products, todayKey],
  )

  function handleSaveDayLabel(e: FormEvent) {
    e.preventDefault()
    actions.renameSkinHairDay(selectedWeekday, labelDraft)
    setRenaming(false)
  }

  function handleAddStep(e: FormEvent) {
    e.preventDefault()
    if (!stepModalGroup || !stepTitle.trim()) return
    actions.addRoutineStep(stepModalGroup, { title: stepTitle, note: stepNote })
    setStepTitle('')
    setStepNote('')
    setStepModalGroup(null)
  }

  function handleAddProduct(e: FormEvent) {
    e.preventDefault()
    if (!prodName.trim()) return
    const isMed = prodCat === 'Medicine' || prodCat === 'Supplement'
    actions.addSkinHairProduct({
      name: prodName,
      category: prodCat,
      note: prodNote,
      expiryDate: prodExpiry || undefined,
      openedDate: prodOpened || undefined,
      paoMonths: prodPao ? Number(prodPao) : undefined,
      scheduleTime: isMed && prodTime ? prodTime : undefined,
      dosePerDay: isMed && prodDose ? Number(prodDose) : undefined,
      stockCount: isMed && prodStock !== '' ? Number(prodStock) : undefined,
      refillThreshold: isMed && prodRefillAt ? Number(prodRefillAt) : undefined,
    })
    setProdName('')
    setProdNote('')
    setProdExpiry('')
    setProdOpened('')
    setProdPao('')
    setProdTime('')
    setProdDose('1')
    setProdStock('')
    setProdRefillAt('5')
  }

  return (
    <div ref={rootRef} className="space-y-4 sm:space-y-5">
      {/* Sub-toggle: Routine | Products (N) */}
      <div className="flex justify-center" data-motion="reveal">
        <SegmentedPill
          ariaLabel="Skin and hair view"
          value={subTab}
          onChange={setSubTab}
          options={[
            { id: 'routine', label: 'Routine' },
            { id: 'products', label: `Products (${state.skinHair.products.length})` },
          ]}
        />
      </div>

      {subTab === 'routine' ? (
        <>
          {/* Day heading + editable focus label */}
          <div className="flex flex-wrap items-center gap-3 px-1">
            <h1 className="font-serif text-2xl font-medium text-brown-700 sm:text-3xl">
              {WEEKDAY_NAMES[selectedWeekday]}
            </h1>
            {renaming ? (
              <form onSubmit={handleSaveDayLabel} className="flex items-center gap-2">
                <input
                  autoFocus
                  value={labelDraft}
                  onChange={(e) => setLabelDraft(e.target.value)}
                  maxLength={40}
                  className="rounded-full border border-cream-300 bg-cream-50/85 px-3 py-1 text-xs"
                />
                <Button type="submit" size="sm">
                  Save
                </Button>
              </form>
            ) : (
              <>
                <span className="text-sm text-[var(--ink-muted)]">
                  {state.skinHair.dayLabels[selectedWeekday]}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLabelDraft(state.skinHair.dayLabels[selectedWeekday])
                    setRenaming(true)
                  }}
                  aria-label="Rename day"
                  title="Rename day"
                  className="glass-chrome flex h-7 w-7 items-center justify-center rounded-full text-brown-700 cursor-pointer hover:bg-cream-50"
                >
                  <Pencil size={13} />
                </button>
              </>
            )}
          </div>

          {/* 7-day weekly focus strip (Monday-first: 0 = Mon .. 6 = Sun) */}
          <div
            role="radiogroup"
            aria-label="Weekday routine focus"
            className="grid grid-cols-7 gap-2"
          >
            {([0, 1, 2, 3, 4, 5, 6] as WeekdayIndex[]).map((idx) => {
              const active = selectedWeekday === idx
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedWeekday(idx)}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-2xl px-2 py-2.5 text-center transition-all cursor-pointer sm:rounded-3xl sm:py-3',
                    active ? 'pill-active shadow-soft-lg' : 'glass-card hover:-translate-y-0.5',
                  )}
                >
                  <span className="text-xs font-semibold">{WEEKDAY_SHORT[idx]}</span>
                  <span
                    className={cn(
                      'mt-0.5 hidden truncate max-w-full text-[10px] sm:block',
                      active ? 'opacity-85' : 'text-[var(--ink-muted)]',
                    )}
                  >
                    {state.skinHair.dayLabels[idx]}
                  </span>
                </button>
              )
            })}
          </div>

          {/* 3-Column Routine Checklists */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
            {GROUPS.map((group) => {
              const steps = state.skinHair[group.key]
              const doneCount = steps.filter((s) =>
                s.completedDates.includes(selectedDateKey),
              ).length
              return (
                <Card key={group.key} className="flex flex-col">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 font-serif text-lg font-medium text-brown-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: group.dot }}
                      />
                      {group.title}
                    </h2>
                    <span className="font-metric text-xs text-[var(--ink-muted)]">
                      {doneCount}/{steps.length}
                    </span>
                  </div>

                  <div className="mt-4 flex-1 space-y-2.5">
                    {steps.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-cream-300/80 bg-cream-50/40 px-3 py-6 text-center text-xs text-[var(--ink-muted)]">
                        No steps yet. Tap + Add step below.
                      </p>
                    ) : (
                      steps.map((step) => {
                        const done = step.completedDates.includes(selectedDateKey)
                        return (
                          <div
                            key={step.id}
                            className="group flex items-start gap-2.5 rounded-2xl border border-cream-300/60 bg-cream-50/60 px-3 py-2.5"
                          >
                            <button
                              type="button"
                              aria-pressed={done}
                              aria-label={`Mark ${step.title} ${done ? 'incomplete' : 'done'}`}
                              onClick={() =>
                                actions.toggleRoutineStepForDate(group.key, step.id, selectedDateKey)
                              }
                              className={cn(
                                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer',
                                done
                                  ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-fg)]'
                                  : 'border-cream-300 bg-cream-50',
                              )}
                            >
                              {done ? <Check size={11} strokeWidth={3} /> : null}
                            </button>
                            <div className="min-w-0 flex-1">
                              <p
                                className={cn(
                                  'text-sm font-medium',
                                  done ? 'line-through text-[var(--ink-muted)]' : 'text-brown-700',
                                )}
                              >
                                {step.title}
                              </p>
                              {step.note ? (
                                <p className="text-[11px] text-[var(--ink-muted)]">{step.note}</p>
                              ) : null}
                            </div>
                            <button
                              type="button"
                              aria-label={`Delete ${step.title}`}
                              onClick={() => actions.removeRoutineStep(group.key, step.id)}
                              className="rounded-lg p-1 text-[var(--ink-muted)] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        )
                      })
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setStepModalGroup(group.key)}
                    className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-cream-300 py-2 text-xs font-medium text-brown-600 hover:bg-cream-50/70 cursor-pointer"
                  >
                    <Plus size={13} /> Add step
                  </button>
                </Card>
              )
            })}
          </div>
        </>
      ) : (
        /* Products inventory shelf */
        <div className="space-y-4">
          {expiringProducts.length > 0 ? (
            <div
              role="status"
              className="glass-chrome flex items-center gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-brown-700"
            >
              <AlertTriangle size={15} className="shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong className="font-semibold">
                  {expiringProducts.length} {expiringProducts.length === 1 ? 'product' : 'products'}
                </strong>{' '}
                expired or expiring within {PRODUCT_EXPIRY_WARN_DAYS} days:{' '}
                {expiringProducts
                  .slice(0, 3)
                  .map((x) => `${x.product.name} (${x.status?.label})`)
                  .join(', ')}
                {expiringProducts.length > 3 ? ` +${expiringProducts.length - 3} more` : ''}
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
            <Card className="rounded-2xl p-6 lg:col-span-8">
              <h2 className="font-serif text-lg font-medium text-brown-700">Your product shelf</h2>
              {state.skinHair.products.length === 0 ? (
                <p className="py-10 text-center text-sm text-[var(--ink-muted)]">
                  No products logged yet. Track what works gently for you on the right.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {state.skinHair.products.map((prod) => {
                    const resolved = resolveProductExpiry(prod)
                    const status = resolved
                      ? getExpiryStatus(
                          resolved.date,
                          todayKey,
                          PRODUCT_EXPIRY_WARN_DAYS,
                          resolved.source,
                        )
                      : null
                    return (
                      <div
                        key={prod.id}
                        className="group flex items-start justify-between gap-2 rounded-xl border border-cream-300/60 bg-cream-50/60 p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-block rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-deep)]">
                              {prod.category}
                            </span>
                            {status ? (
                              <span
                                title={`Effective expiry ${formatFullDate(status.effectiveDate)}${status.source === 'pao' ? ' (from PAO)' : ''}`}
                                className={cn(
                                  'font-metric rounded-full px-2 py-0.5 text-[10px] font-medium',
                                  status.tone === 'expired'
                                    ? 'status-danger'
                                    : status.tone === 'soon'
                                      ? 'status-warn'
                                      : 'bg-cream-200/80 text-[var(--ink-muted)]',
                                )}
                              >
                                {status.tone === 'safe'
                                  ? `Exp ${formatFullDate(status.effectiveDate)}${status.source === 'pao' ? ' · PAO' : ''}`
                                  : `${status.label}${status.source === 'pao' ? ' (PAO)' : ''}`}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1.5 text-sm font-medium text-brown-700">{prod.name}</p>
                          {prod.note ? (
                            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{prod.note}</p>
                          ) : null}
                          {prod.category === 'Medicine' || prod.category === 'Supplement' ? (
                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                              {typeof prod.stockCount === 'number' ? (
                                <span
                                  className={cn(
                                    'font-metric rounded-full px-2 py-0.5 text-[10px] font-medium',
                                    prod.stockCount <= 0
                                      ? 'status-danger'
                                      : prod.stockCount <= (prod.refillThreshold ?? 5)
                                        ? 'status-warn'
                                        : 'bg-cream-200/80 text-[var(--ink-muted)]',
                                  )}
                                >
                                  {prod.stockCount <= 0
                                    ? 'Out of stock'
                                    : (() => {
                                        const eta = getRefillEtaDays(prod.stockCount, prod.dosePerDay)
                                        return eta !== null && eta > 0
                                          ? `${prod.stockCount} left (~${eta}d)`
                                          : `${prod.stockCount} left`
                                      })()}
                                </span>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => actions.logProductDose(prod.id, todayKey)}
                                className="font-metric rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[10.5px] font-medium text-[var(--accent-deep)] hover:opacity-85 cursor-pointer"
                              >
                                Log dose ({prod.doseLog?.[todayKey] ?? 0}
                                {prod.dosePerDay ? `/${prod.dosePerDay}` : ''})
                              </button>
                              {typeof prod.stockCount === 'number' &&
                              prod.stockCount <= (prod.refillThreshold ?? 5) ? (
                                <button
                                  type="button"
                                  onClick={() => actions.restockProduct(prod.id, 30)}
                                  className="rounded-lg border border-cream-300 bg-cream-50/70 px-2 py-1 text-[10.5px] font-medium text-brown-700 hover:bg-cream-200 cursor-pointer"
                                >
                                  +30 refill
                                </button>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${prod.name}`}
                          onClick={() => actions.removeSkinHairProduct(prod.id)}
                          className="rounded-lg p-1 text-[var(--ink-muted)] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 hover:bg-pink-100 hover:text-brown-700 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>

            <Card className="h-fit rounded-2xl p-6 lg:col-span-4">
              <h2 className="font-serif text-lg font-medium text-brown-700">Add product</h2>
              <form onSubmit={handleAddProduct} className="mt-4 space-y-3">
                <div className="flex gap-2">
                  <input
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="e.g. Gentle Gel Cleanser"
                    maxLength={80}
                    className="h-10 min-w-0 flex-1 rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
                  />
                  <button
                    type="button"
                    onClick={() => setScanOpen(true)}
                    aria-label="Scan product barcode"
                    title="Scan barcode (saved locally)"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cream-300/80 bg-cream-50/75 text-brown-600 hover:bg-cream-200/70 hover:text-brown-700 cursor-pointer"
                  >
                    <ScanBarcode size={16} />
                  </button>
                </div>
                <select
                  value={prodCat}
                  onChange={(e) => setProdCat(e.target.value)}
                  aria-label="Product category"
                  className="h-10 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
                >
                  <option value="Skincare">Skincare</option>
                  <option value="Sunscreen">Sunscreen</option>
                  <option value="Haircare">Haircare</option>
                  <option value="Body">Body</option>
                  <option value="Supplement">Supplement / Vitamin</option>
                  <option value="Medicine">Medicine</option>
                </select>
                <input
                  value={prodNote}
                  onChange={(e) => setProdNote(e.target.value)}
                  placeholder="Short note (optional)"
                  maxLength={200}
                  className="h-10 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
                />
                <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                  Printed expiry date (optional)
                  <input
                    type="date"
                    value={prodExpiry}
                    onChange={(e) => setProdExpiry(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-3.5 text-sm text-brown-700"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                    Opened date
                    <input
                      type="date"
                      value={prodOpened}
                      onChange={(e) => setProdOpened(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-2.5 text-xs text-brown-700"
                    />
                  </label>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                    PAO (after open)
                    <select
                      value={prodPao}
                      onChange={(e) => setProdPao(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-cream-300/80 bg-cream-50/75 px-2.5 text-xs text-brown-700"
                    >
                      <option value="">None</option>
                      <option value="3">3M</option>
                      <option value="6">6M</option>
                      <option value="12">12M</option>
                      <option value="18">18M</option>
                      <option value="24">24M</option>
                    </select>
                  </label>
                </div>
                {prodCat === 'Medicine' || prodCat === 'Supplement' ? (
                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-cream-300/55 bg-cream-200/35 p-2.5">
                    <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                      Dose time
                      <input
                        type="time"
                        value={prodTime}
                        onChange={(e) => setProdTime(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-cream-300/80 bg-cream-50/75 px-2 text-xs text-brown-700"
                      />
                    </label>
                    <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                      Doses / day
                      <input
                        type="number"
                        min="1"
                        max="12"
                        value={prodDose}
                        onChange={(e) => setProdDose(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-cream-300/80 bg-cream-50/75 px-2 text-xs text-brown-700"
                      />
                    </label>
                    <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                      Stock count
                      <input
                        type="number"
                        min="0"
                        max="1000"
                        value={prodStock}
                        onChange={(e) => setProdStock(e.target.value)}
                        placeholder="e.g. 30"
                        className="mt-1 h-9 w-full rounded-lg border border-cream-300/80 bg-cream-50/75 px-2 text-xs text-brown-700"
                      />
                    </label>
                    <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                      Refill alert at
                      <input
                        type="number"
                        min="1"
                        max="200"
                        value={prodRefillAt}
                        onChange={(e) => setProdRefillAt(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-cream-300/80 bg-cream-50/75 px-2 text-xs text-brown-700"
                      />
                    </label>
                  </div>
                ) : null}
                <Button type="submit" className="h-10 w-full rounded-xl pill-active hover:opacity-90">
                  <Plus size={15} /> Save product
                </Button>
              </form>
            </Card>
          </div>
        </div>
      )}

      {/* Local Barcode Scanner Modal */}
      <Modal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        title="Scan product barcode"
        subtitle="Processed locally on your device — nothing is uploaded."
      >
        <div className="space-y-3">
          {scanError ? (
            <p className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              {scanError}
            </p>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-cream-300/70 bg-black/80">
              <video ref={videoRef} playsInline muted className="aspect-video w-full object-cover" />
            </div>
          )}
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => setScanOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(stepModalGroup)}
        onClose={() => setStepModalGroup(null)}
        title="Add routine step"
      >
        <form onSubmit={handleAddStep} className="space-y-3">
          <input
            required
            value={stepTitle}
            onChange={(e) => setStepTitle(e.target.value)}
            placeholder="e.g. Vitamin C serum"
            maxLength={80}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <input
            value={stepNote}
            onChange={(e) => setStepNote(e.target.value)}
            placeholder="Short note (e.g. Pat on damp skin)"
            maxLength={200}
            className="w-full rounded-2xl border border-cream-300 bg-cream-50/80 px-3.5 py-2.5 text-sm"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => setStepModalGroup(null)}>
              Cancel
            </Button>
            <Button type="submit">Save step</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
