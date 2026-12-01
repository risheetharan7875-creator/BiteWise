import { ChefHat } from 'lucide-react'
import { useParams } from 'react-router-dom'

import { FeaturePlaceholder } from '@/components/common/feature-placeholder'

export default function CookWithMePage() {
  const { recipeId } = useParams<{ recipeId: string }>()

  return (
    <FeaturePlaceholder
      title="Cook With Me"
      description={
        recipeId
          ? `Recipe session placeholder for "${recipeId}". No recipe data is loaded in this phase.`
          : 'Follow stored recipe steps with an ingredient checklist and timer.'
      }
      icon={ChefHat}
      plannedItems={[
        'Step-by-step guidance from stored recipes',
        'Ingredient checklist and basic step navigation',
        'Timer controls without Gemini calls',
        'Pausable and resumable session state',
      ]}
    />
  )
}
