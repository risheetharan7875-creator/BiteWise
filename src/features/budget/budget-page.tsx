import { Wallet } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/common/feature-placeholder'

export default function BudgetPage() {
  return (
    <FeaturePlaceholder
      title="Smart budget planner"
      description="Compare grocery estimates with actual purchases."
      icon={Wallet}
      plannedItems={[
        'Daily, weekly and monthly budget targets',
        'Combined grocery estimates from meal plans',
        'User-entered actual expenses kept separate from estimates',
        'Clear over-budget and near-limit warnings',
      ]}
    />
  )
}
