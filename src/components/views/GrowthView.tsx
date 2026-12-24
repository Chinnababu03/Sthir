import { SegmentedPill } from '@/components/ui/segmented-pill'
import { GrowthExtras } from '@/components/widgets/GrowthExtras'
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
        <SegmentedPill
          options={tabs}
          value={activeTab}
          onChange={onTabChange}
          ariaLabel="Growth sections"
        />
      </div>

      {activeTab === 'rules' ? (
        <RulesView />
      ) : activeTab === 'forest' ? (
        <div className="space-y-5">
          <GrowthExtras />
          <CollectionsView />
        </div>
      ) : (
        <HistoryView />
      )}
    </div>
  )
}
