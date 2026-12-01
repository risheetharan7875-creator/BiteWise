import { Leaf } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/common/feature-placeholder'

export default function NutritionPage() {
  return (
    <FeaturePlaceholder
      title="Nutrition tracker"
      description="Monitor calorie and macronutrient intake from confirmed food logs."
      icon={Leaf}
      plannedItems={[
        'Calorie and macronutrient targets',
        'Manual and recipe-based food logs that require user confirmation',
        'Progress from reference-based estimates only',
        'Planned meals never become consumed logs automatically',
      ]}
    />
  )
}
