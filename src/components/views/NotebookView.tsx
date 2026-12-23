import { SegmentedPill } from '@/components/ui/segmented-pill'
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
        <SegmentedPill
          options={tabs}
          value={activeTab}
          onChange={onTabChange}
          ariaLabel="Notebook sections"
        />
      </div>

      {activeTab === 'journal' ? (
        <JournalView />
      ) : activeTab === 'books' ? (
        <LibraryView />
      ) : (
        <div className="space-y-8">
          <GoalsView />
          <VisionBoardView embedded />
        </div>
      )}
    </div>
  )
}
