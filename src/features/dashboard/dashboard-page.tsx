import { LayoutDashboard } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/common/feature-placeholder'

export default function DashboardPage() {
  return (
    <FeaturePlaceholder
      title="Progress dashboard"
      description="A single view of budget, spending, meal completion and nutrition records."
      icon={LayoutDashboard}
      plannedItems={[
        'Budget and actual spending summary from real records',
        'Meal-plan completion and grocery estimate links',
        'Nutrition trend charts derived from confirmed food logs',
        'Honest empty states when no records exist',
      ]}
    />
  )
}
