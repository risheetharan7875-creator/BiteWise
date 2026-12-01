import { CalendarDays } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/common/feature-placeholder'

export default function MealPlannerPage() {
  return (
    <FeaturePlaceholder
      title="Weekly meal planner"
      description="Plan seven days of breakfast, lunch, dinner and snack slots."
      icon={CalendarDays}
      plannedItems={[
        'Seven-day grid with four meal slots per day',
        'Servings, cost and nutrition estimates per slot',
        'Recipes referenced without duplicating authoritative data',
        'Combined grocery list derived from planned meals',
      ]}
    />
  )
}
