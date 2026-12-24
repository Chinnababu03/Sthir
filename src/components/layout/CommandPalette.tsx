import gsap from 'gsap'
import {
  Calendar,
  Droplets,
  HeartPulse,
  Home,
  IndianRupee,
  Keyboard,
  Mic,
  MicOff,
  Moon,
  NotebookText,
  PanelLeft,
  Plus,
  Search,
  Settings,
  ShoppingBasket,
  Sparkles,
  Sun,
  Wind,
  Zap,
} from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { formatINR, formatShortDate, formatTime12h } from '@/lib/format'
import { getLocalDateKey } from '@/lib/gamification'
import { searchSavedRecords } from '@/lib/globalSearch'
import { prefersReducedMotion } from '@/lib/motion'
import { parseQuickCapture } from '@/lib/quickCapture'
import { getThemeDefinition } from '@/lib/themes'
import { cn } from '@/lib/utils'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { GrowthTab, NotebookTab, RouteId } from '@/types'
import { useLenisControl } from './LenisProvider'

interface CommandItem {
  id: string
  group: string
  label: string
  hint?: string
  icon: typeof Home
  action: () => void
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  onNavigate: (route: RouteId, tab?: NotebookTab | GrowthTab) => void
  onOpenCreate: () => void
  onOpenShortcuts?: () => void
  onOpenReview?: () => void
  onOpenMonthlyReview?: () => void
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onOpenCreate,
  onOpenShortcuts,
  onOpenReview,
  onOpenMonthlyReview,
}: CommandPaletteProps) {
  const { state, actions } = useSanctuary()
  const { pause, resume } = useLenisControl()
  const [query, setQuery] = useState('')
  const [activeIdx, setActiveIdx] = useState(0)
  const [listening, setListening] = useState(false)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listboxId = useId()

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

  function toggleVoiceCapture() {
    if (!speechSupported || listening) return
    type RecognitionInstance = {
      lang: string
      interimResults: boolean
      maxAlternatives: number
      onresult: ((ev: { results: { [k: number]: { [k: number]: { transcript?: string } } } }) => void) | null
      onerror: (() => void) | null
      onend: (() => void) | null
      start: () => void
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => RecognitionInstance
      webkitSpeechRecognition?: new () => RecognitionInstance
    }
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
    if (!Ctor) return
    try {
      const rec = new Ctor()
      rec.lang = 'en-IN'
      rec.interimResults = false
      rec.maxAlternatives = 1
      setListening(true)
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim()
        if (transcript) {
          // Normalize spoken "200 rupees auto" -> "₹200 auto" for quick-capture parser
          const normalized = transcript
            .replace(/^log\s+/i, '')
            .replace(/(\d+)\s*(?:rupees|rs\.?|inr)\b/i, '₹$1')
          setQuery(normalized)
          setActiveIdx(0)
        }
      }
      rec.onerror = () => setListening(false)
      rec.onend = () => setListening(false)
      rec.start()
    } catch {
      setListening(false)
    }
  }

  const commands = useMemo<CommandItem[]>(() => {
    const nav: CommandItem[] = [
      { id: 'nav-today', group: 'Navigate', label: 'Today', hint: '⌥1', icon: Home, action: () => onNavigate('today') },
      { id: 'nav-calendar', group: 'Navigate', label: 'Calendar', hint: '⌥2', icon: Calendar, action: () => onNavigate('calendar') },
      { id: 'nav-groceries', group: 'Navigate', label: 'Groceries', hint: '⌥3', icon: ShoppingBasket, action: () => onNavigate('groceries') },
      { id: 'nav-skin', group: 'Navigate', label: 'Skin & Hair', hint: '⌥4', icon: Droplets, action: () => onNavigate('skin-hair') },
      { id: 'nav-wellness', group: 'Navigate', label: 'Wellness', hint: '⌥5', icon: HeartPulse, action: () => onNavigate('wellness') },
      { id: 'nav-notebook', group: 'Navigate', label: 'Notebook', hint: '⌥6', icon: NotebookText, action: () => onNavigate('notebook') },
      { id: 'nav-money', group: 'Navigate', label: 'Money', hint: '⌥7', icon: IndianRupee, action: () => onNavigate('money') },
      { id: 'nav-growth', group: 'Navigate', label: 'Growth', hint: '⌥8', icon: Sparkles, action: () => onNavigate('growth') },
      { id: 'nav-unwind', group: 'Navigate', label: 'Unwind', hint: 'Calm & play', icon: Wind, action: () => onNavigate('unwind') },
      { id: 'nav-settings', group: 'Navigate', label: 'Settings', hint: 'Themes & sync', icon: Settings, action: () => onNavigate('settings') },
    ]

    const isDark = getThemeDefinition(state.settings.theme).mode === 'dark'

    const quick: CommandItem[] = [
      { id: 'act-create', group: 'Actions', label: 'Create new entry', hint: 'Habit, goal, note…', icon: Plus, action: onOpenCreate },
      {
        id: 'act-appearance',
        group: 'Actions',
        label: isDark ? 'Switch to Light mode' : 'Switch to Dark mode',
        icon: isDark ? Sun : Moon,
        action: () =>
          actions.updateSettings({
            theme: isDark ? 'pearl' : 'twilight',
          }),
      },
      {
        id: 'act-sidebar',
        group: 'Actions',
        label: state.settings.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar',
        icon: PanelLeft,
        action: () =>
          actions.updateSettings({ sidebarCollapsed: !state.settings.sidebarCollapsed }),
      },
      ...(onOpenReview
        ? [
            {
              id: 'act-review',
              group: 'Actions',
              label: 'Sunday Reset — Weekly Review',
              hint: 'Digest',
              icon: Sparkles,
              action: onOpenReview,
            },
          ]
        : []),
      ...(onOpenMonthlyReview
        ? [
            {
              id: 'act-monthly-review',
              group: 'Actions',
              label: 'Monthly Review — Trends',
              hint: 'Month',
              icon: Calendar,
              action: onOpenMonthlyReview,
            },
          ]
        : []),
      ...(onOpenShortcuts
        ? [
            {
              id: 'act-shortcuts',
              group: 'Actions',
              label: 'Keyboard shortcuts',
              hint: '?',
              icon: Keyboard,
              action: onOpenShortcuts,
            },
          ]
        : []),
    ]

    return [...nav, ...quick]
  }, [
    actions,
    onNavigate,
    onOpenCreate,
    onOpenMonthlyReview,
    onOpenReview,
    onOpenShortcuts,
    state.settings.sidebarCollapsed,
    state.settings.theme,
  ])

  const filtered = useMemo(() => {
    const q = query.trim()
    const lower = q.toLowerCase()
    const matches = lower
      ? commands.filter(
          (item) =>
            item.label.toLowerCase().includes(lower) ||
            item.group.toLowerCase().includes(lower) ||
            (item.hint?.toLowerCase().includes(lower) ?? false),
        )
      : commands

    const todayKey = getLocalDateKey()
    const parsed = parseQuickCapture(q, todayKey)
    const searchHits: CommandItem[] = searchSavedRecords(state, q).map((hit) => ({
      id: hit.id,
      group: hit.group,
      label: hit.label,
      hint: hit.hint,
      icon: Search,
      action: () => onNavigate(hit.route, hit.tab),
    }))
    if (!parsed) return [...matches, ...searchHits]

    let quickItem: CommandItem
    if (parsed.kind === 'expense') {
      quickItem = {
        id: 'qc-expense',
        group: 'Quick capture',
        label: `Log ${formatINR(parsed.amount)} — ${parsed.label}`,
        hint: parsed.category,
        icon: Zap,
        action: () => {
          actions.addFinanceEntry({
            label: parsed.label,
            amount: parsed.amount,
            kind: 'expense',
            category: parsed.category,
            date: parsed.date,
          })
          actions.notify('Expense logged', `${formatINR(parsed.amount)} · ${parsed.label}`, 'sage')
        },
      }
    } else if (parsed.kind === 'grocery') {
      quickItem = {
        id: 'qc-grocery',
        group: 'Quick capture',
        label: `Add grocery: ${parsed.label}`,
        hint: parsed.expiryDate ? `Exp ${formatShortDate(parsed.expiryDate)}` : 'List',
        icon: ShoppingBasket,
        action: () => {
          actions.addGrocery({
            label: parsed.label,
            category: parsed.category,
            expiryDate: parsed.expiryDate,
          })
          actions.notify('Grocery added', parsed.label, 'sage')
        },
      }
    } else if (parsed.kind === 'reminder') {
      quickItem = {
        id: 'qc-reminder',
        group: 'Quick capture',
        label: `Remind: ${parsed.title}`,
        hint: parsed.dueDate ? formatShortDate(parsed.dueDate) : 'Today',
        icon: Zap,
        action: () => {
          actions.addReminder({ title: parsed.title, dueDate: parsed.dueDate })
          actions.notify('Reminder added', parsed.title, 'sage')
        },
      }
    } else {
      quickItem = {
        id: 'qc-event',
        group: 'Quick capture',
        label: `Schedule: ${parsed.title}`,
        hint: `${formatShortDate(parsed.date)}${parsed.time ? ` ${formatTime12h(parsed.time)}` : ''}`,
        icon: Calendar,
        action: () => {
          actions.addCalendarEvent({
            title: parsed.title,
            date: parsed.date,
            time: parsed.time,
          })
          actions.notify('Event scheduled', parsed.title, 'sage')
        },
      }
    }

    return [quickItem, ...matches, ...searchHits]
  }, [actions, commands, onNavigate, query, state])

  const clampedIdx = filtered.length > 0 ? Math.min(activeIdx, filtered.length - 1) : 0
  const activeOptionId = filtered[clampedIdx] ? `${listboxId}-${filtered[clampedIdx].id}` : undefined

  const handleClose = () => {
    setQuery('')
    setActiveIdx(0)
    onClose()
  }

  useDialogFocus({
    open,
    containerRef: panelRef,
    initialFocusRef: inputRef,
    onClose: handleClose,
  })

  useEffect(() => {
    if (!open) return
    pause()
    return () => {
      resume()
    }
  }, [open, pause, resume])

  useEffect(() => {
    if (!open || !activeOptionId) return
    document.getElementById(activeOptionId)?.scrollIntoView({ block: 'nearest' })
  }, [open, activeOptionId])

  useLayoutEffect(() => {
    if (!open || !panelRef.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, scale: 0.96, y: -8 },
        { opacity: 1, scale: 1, y: 0, duration: 0.22, ease: 'power3.out', clearProps: 'transform' },
      )
    })
    return () => ctx.revert()
  }, [open])

  function runAndClose(item: CommandItem) {
    item.action()
    setQuery('')
    setActiveIdx(0)
    onClose()
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => (filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0))
    } else if (e.key === 'Enter' && filtered[clampedIdx]) {
      e.preventDefault()
      runAndClose(filtered[clampedIdx])
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        onClick={handleClose}
        className="absolute inset-0 bg-brown-700/25 backdrop-blur-[3px]"
      />
      <div
        ref={panelRef}
        onKeyDown={handleKeyDown}
        className="glass-chrome relative z-10 w-full max-w-lg overflow-hidden rounded-3xl shadow-soft-lg focus-within:ring-2 focus-within:ring-[var(--accent-main)]"
      >
        <div className="flex items-center gap-3 border-b border-cream-300/60 px-4 py-3.5">
          <Search size={17} className="shrink-0 text-[var(--ink-muted)]" />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIdx(0)
            }}
            placeholder="Search, or try “₹180 coffee”, “Paneer exp 29/12”, “Dentist Fri 10am”…"
            aria-label="Search commands"
            className="w-full bg-transparent text-sm text-brown-700 placeholder:text-[var(--ink-muted)] focus-visible:ring-0 focus-visible:ring-offset-0"
          />
          {speechSupported ? (
            <button
              type="button"
              onClick={toggleVoiceCapture}
              aria-label={listening ? 'Listening for voice capture' : 'Voice capture'}
              title={listening ? 'Listening…' : 'Speak a quick log (e.g. "log 200 rupees auto")'}
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer',
                listening
                  ? 'bg-rose-500/20 text-rose-500 animate-pulse'
                  : 'text-[var(--ink-muted)] hover:bg-cream-200/70 hover:text-brown-700',
              )}
            >
              {listening ? <MicOff size={14} /> : <Mic size={14} />}
            </button>
          ) : null}
          <kbd className="rounded-lg border border-cream-300/80 bg-cream-50/70 px-1.5 py-0.5 font-sans text-[10px] font-medium text-[var(--ink-muted)]">
            Esc
          </kbd>
        </div>

        <div
          id={listboxId}
          role="listbox"
          aria-label="Available commands"
          data-lenis-prevent
          className="max-h-80 overflow-y-auto p-2"
        >
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--ink-muted)]">
              No matching commands.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon
              const active = idx === clampedIdx
              const showHeader = idx === 0 || filtered[idx - 1]?.group !== item.group
              return (
                <div key={item.id} role="presentation">
                  {showHeader ? (
                    <p className="px-3 pb-1 pt-2 text-[10.5px] font-medium text-[var(--ink-muted)]" aria-hidden="true">
                      {item.group}
                    </p>
                  ) : null}
                  <button
                    id={`${listboxId}-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => runAndClose(item)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left text-sm transition-colors cursor-pointer',
                      active ? 'pill-active shadow-soft' : 'text-brown-700 hover:bg-cream-200/60',
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon size={15} className="shrink-0 opacity-85" />
                      <span className="truncate font-medium">{item.label}</span>
                    </span>
                    {item.hint ? (
                      <span
                        className={cn(
                          'shrink-0 text-[11px]',
                          active ? 'opacity-80' : 'text-[var(--ink-muted)]',
                        )}
                      >
                        {item.hint}
                      </span>
                    ) : null}
                  </button>
                </div>
              )
            })
          )}
        </div>

        {/* macOS Spotlight keyboard hint footer */}
        <div className="flex items-center justify-between border-t border-cream-300/50 bg-cream-50/35 px-4 py-2 text-[10.5px] text-[var(--ink-muted)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded bg-cream-200/80 px-1 py-0.5 font-sans text-[10px]">↑↓</kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded bg-cream-200/80 px-1 py-0.5 font-sans text-[10px]">↵</kbd>
              Open
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded bg-cream-200/80 px-1.5 py-0.5 font-sans text-[10px]">esc</kbd>
            Close
          </span>
        </div>
      </div>
    </div>
  )
}
