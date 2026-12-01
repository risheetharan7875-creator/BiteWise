import { BookOpen } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/common/feature-placeholder'

export default function RecipesPage() {
  return (
    <FeaturePlaceholder
      title="AI recipe generator"
      description="Generate recipe ideas from ingredients and preferences."
      icon={BookOpen}
      plannedItems={[
        'Ingredient, allergy, diet, cuisine, goal, time and servings inputs',
        'Validated structured output with Gemini or labelled fallback content',
        'Cost and nutrition recalculated by application logic',
        'Source labels that distinguish generated and fallback recipes',
      ]}
    />
  )
}
