import { cn } from '@/lib/utils'
import type { GrowthTab } from '@/types'
import { CollectionsView } from './CollectionsView'
import { HistoryView } from './HistoryView'
import { RulesView } from './RulesView'

interface GrowthViewProps {
  activeTab: GrowthTab
  onTabChange: (tab: GrowthTab) => void
}

const tabs: { id: GrowthTab; label: string }[] = [
  { id: 'rules', label: 'Rules' },
  { id: 'forest', label: 'Forest & Badges' },
  { id: 'history', label: 'Activity' },
]

/** Unified growth hub combining Rules, Forest/Achievements, and Activity History. */
export function GrowthView({ activeTab, onTabChange }: GrowthViewProps) {
  return (
    <div className="space-y-5">
      <div className="flex justify-center">
        <div
          role="tablist"
          aria-label="Growth sections"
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

      {activeTab === 'rules' ? (
        <RulesView onSwitchTab={onTabChange} />
      ) : activeTab === 'forest' ? (
        <CollectionsView />
      ) : (
        <HistoryView />
      )}
    </div>
  )
}
