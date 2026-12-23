import gsap from 'gsap'
import {
  Calendar,
  Droplets,
  HeartPulse,
  Home,
  IndianRupee,
  Layers,
  NotebookText,
  Palette,
  PanelLeft,
  Plus,
  Search,
  Settings,
  ShoppingBasket,
  Sparkles,
  Wind,
} from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { prefersReducedMotion } from '@/lib/motion'
import { THEMES } from '@/lib/themes'
import { cn } from '@/lib/utils'
import { VANTA_EFFECTS } from '@/lib/vantaThemes'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { RouteId } from '@/types'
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
  onNavigate: (route: RouteId) => void
  onOpenCreate: () => void
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onOpenCreate,
}: CommandPaletteProps) {
  const { state, actions } = useSanctuary()
  const { pause, resume } = useLenisControl()
  const [query, setQuery] = useState('')
  const [activeIdx, setActiveIdx] = useState(0)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listboxId = useId()

  const commands = useMemo<CommandItem[]>(() => {
    const nav: CommandItem[] = [
      { id: 'nav-today', group: 'Navigate', label: 'Today', hint: 'Daily home', icon: Home, action: () => onNavigate('today') },
      { id: 'nav-wellness', group: 'Navigate', label: 'Wellness', hint: 'Steps, sleep, breath', icon: HeartPulse, action: () => onNavigate('wellness') },
      { id: 'nav-calendar', group: 'Navigate', label: 'Calendar', hint: 'Monthly schedule', icon: Calendar, action: () => onNavigate('calendar') },
      { id: 'nav-groceries', group: 'Navigate', label: 'Groceries', hint: 'Pantry checklist', icon: ShoppingBasket, action: () => onNavigate('groceries') },
      { id: 'nav-skin', group: 'Navigate', label: 'Skin & Hair', hint: 'Weekly routine', icon: Droplets, action: () => onNavigate('skin-hair') },
      { id: 'nav-notebook', group: 'Navigate', label: 'Notebook', hint: 'Journal, books, goals', icon: NotebookText, action: () => onNavigate('notebook') },
      { id: 'nav-money', group: 'Navigate', label: 'Money', hint: '₹ KPIs & tracker', icon: IndianRupee, action: () => onNavigate('money') },
      { id: 'nav-growth', group: 'Navigate', label: 'Growth', hint: 'Rules, forest, activity', icon: Sparkles, action: () => onNavigate('growth') },
      { id: 'nav-settings', group: 'Navigate', label: 'Settings', hint: 'Themes & sync', icon: Settings, action: () => onNavigate('settings') },
    ]

    const quick: CommandItem[] = [
      { id: 'act-create', group: 'Actions', label: 'Create new entry', hint: 'Habit, goal, note…', icon: Plus, action: onOpenCreate },
      {
        id: 'act-surface',
        group: 'Actions',
        label:
          state.settings.surfaceStyle === 'frost'
            ? 'Switch to Solid Paper surface'
            : 'Switch to Frost Glass surface',
        icon: Layers,
        action: () =>
          actions.updateSettings({
            surfaceStyle: state.settings.surfaceStyle === 'frost' ? 'paper' : 'frost',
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
    ]

    const themes: CommandItem[] = THEMES.map((t) => ({
      id: `theme-${t.id}`,
      group: 'Themes',
      label: `Theme: ${t.name}`,
      hint: t.mode,
      icon: Palette,
      action: () => actions.updateSettings({ theme: t.id }),
    }))

    const vanta: CommandItem[] = VANTA_EFFECTS.map((ef) => ({
      id: `vanta-${ef.id}`,
      group: 'Backdrop',
      label: `Backdrop: ${ef.label}`,
      hint: ef.description,
      icon: Wind,
      action: () => actions.updateSettings({ vantaEffect: ef.id }),
    }))

    return [...nav, ...quick, ...themes, ...vanta]
  }, [actions, onNavigate, onOpenCreate, state.settings.sidebarCollapsed, state.settings.surfaceStyle])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.hint?.toLowerCase().includes(q) ?? false),
    )
  }, [commands, query])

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
            placeholder="Jump to a screen, theme, or backdrop…"
            aria-label="Search commands"
            className="w-full bg-transparent text-sm text-brown-700 placeholder:text-[var(--ink-muted)] focus-visible:ring-0 focus-visible:ring-offset-0"
          />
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
      </div>
    </div>
  )
}
