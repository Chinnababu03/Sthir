import { Modal } from '@/components/ui/modal'

interface ShortcutsModalProps {
  open: boolean
  onClose: () => void
}

const SHORTCUTS = [
  { keys: ['⌘K', 'Ctrl K'], label: 'Open Spotlight search' },
  { keys: ['⌥1 – ⌥8'], label: 'Jump directly between screens' },
  { keys: ['?'], label: 'Show keyboard shortcuts' },
  { keys: ['Esc'], label: 'Close open dialog or search' },
]

/** Compact macOS-style keyboard shortcut reference dialog. */
export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Keyboard shortcuts"
      subtitle="Move through Sthir without reaching for the trackpad."
    >
      <dl className="divide-y divide-cream-300/55">
        {SHORTCUTS.map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-4 py-3">
            <dt className="text-sm text-brown-700">{item.label}</dt>
            <dd className="flex shrink-0 items-center gap-1.5">
              {item.keys.map((k) => (
                <kbd
                  key={k}
                  className="rounded-lg border border-cream-300/80 bg-cream-100 px-2 py-0.5 font-sans text-[11px] font-medium text-brown-600"
                >
                  {k}
                </kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}
