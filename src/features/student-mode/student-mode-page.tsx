import { Calculator } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/common/feature-placeholder'

export default function StudentModePage() {
  return (
    <FeaturePlaceholder
      title="Student survival mode"
      description="Find affordable, beginner-friendly meals that fit your equipment."
      icon={Calculator}
      plannedItems={[
        'Budget, equipment, experience and time filters',
        'Deterministic exclusion of known allergens',
        'Unknown ingredients treated as unsafe, not assumed safe',
        'Simple presets designed for beginner cooks',
      ]}
    />
  )
}
