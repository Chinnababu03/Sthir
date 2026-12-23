import { cn } from '@/lib/utils'
import type { NotebookTab } from '@/types'
import { GoalsView } from './GoalsView'
import { JournalView } from './JournalView'
import { LibraryView } from './LibraryView'
import { VisionBoardView } from './VisionBoardView'

interface NotebookViewProps {
  activeTab: NotebookTab
  onTabChange: (tab: NotebookTab) => void
}

const tabs: { id: NotebookTab; label: string }[] = [
  { id: 'journal', label: 'Journal' },
  { id: 'books', label: 'Books & Notes' },
  { id: 'goals', label: 'Vision & Goals' },
]

export function NotebookView({ activeTab, onTabChange }: NotebookViewProps) {
  return (
    <div className="space-y-5">
      <div className="flex justify-center">
        <div
          role="tablist"
          aria-label="Notebook sections"
          className="glass-chrome inline-flex gap-1 rounded-full p-1"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                'rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors',
                activeTab === tab.id ? 'pill-active shadow-soft' : 'text-brown-600',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'journal' ? (
        <JournalView />
      ) : activeTab === 'books' ? (
        <LibraryView />
      ) : (
        <div className="space-y-8">
          <GoalsView />
          <VisionBoardView />
        </div>
      )}
    </div>
  )
}
