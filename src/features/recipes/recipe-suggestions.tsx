import { Clock, Flame, RefreshCw, Users, Wallet } from 'lucide-react'

import type { GeneratedRecipe, RecipeSource } from '@shared/types'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export interface RecipeSuggestionEntry {
  recipe: GeneratedRecipe
  source: RecipeSource
}

interface RecipeSuggestionsProps {
  suggestions: RecipeSuggestionEntry[]
  /** recipeId of the suggestion currently shown in the detail view. */
  viewedId: string | null
  onView: (recipeId: string) => void
  /** Regenerates the whole suggestion set. */
  onRegenerateAll: () => void
  isRegenerating: boolean
  isSaved: (recipe: GeneratedRecipe) => boolean
}

/**
 * Compact cards for the multiple recipe suggestions returned by one
 * generation request (2026-12-05 expansion). Each card has a View button
 * that opens the full recipe detail below; the set-level regenerate
 * button asks for a whole new set.
 */
export function RecipeSuggestions({
  suggestions,
  viewedId,
  onView,
  onRegenerateAll,
  isRegenerating,
  isSaved,
}: RecipeSuggestionsProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="h-5 w-1.5 rounded-full bg-chilli-500" />
          <h2 className="text-h3 font-semibold text-ink">Suggested recipes</h2>
          <Badge variant="outline">{suggestions.length} choices</Badge>
        </div>
        <Button
          variant="ghost"
          onClick={onRegenerateAll}
          disabled={isRegenerating}
          className="gap-2"
        >
          <RefreshCw className={cn('size-4', isRegenerating && 'animate-spin')} aria-hidden="true" />
          {isRegenerating ? 'Regenerating…' : 'Regenerate suggestions'}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {suggestions.map(({ recipe }) => {
          const viewed = recipe.recipeId === viewedId
          return (
            <Card
              key={recipe.recipeId}
              className={cn(
                'rounded-2xl transition-colors',
                viewed && 'border-primary ring-1 ring-primary',
              )}
            >
              <CardContent className="flex h-full flex-col gap-3 py-4">
                <div className="space-y-1">
                  <h3 className="text-h4 font-semibold text-ink">{recipe.recipeName}</h3>
                  <p className="text-caption text-muted-foreground">{recipe.cuisine}</p>
                </div>

                <p className="line-clamp-2 text-body-sm text-muted-foreground">
                  {recipe.description}
                </p>

                <div className="flex flex-wrap gap-1.5 text-caption">
                  <span className="inline-flex items-center gap-1 rounded-full bg-turmeric-100 px-2 py-1 font-medium text-turmeric-600">
                    <Clock className="size-3" aria-hidden="true" />
                    {recipe.preparationTime + recipe.cookingTime} min
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-1 font-medium text-primary-700">
                    <Flame className="size-3" aria-hidden="true" />
                    {recipe.nutritionPerServing.calories} kcal
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-chilli-50 px-2 py-1 font-medium text-chilli-700">
                    <Wallet className="size-3" aria-hidden="true" />
                    RM {recipe.estimatedCost.perServing.toFixed(2)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-1 font-medium text-primary-700">
                    <Users className="size-3" aria-hidden="true" />
                    {recipe.servings} servings
                  </span>
                </div>

                <div className="mt-auto flex items-center gap-2 pt-1">
                  <Button
                    variant={viewed ? 'secondary' : 'chilli'}
                    size="sm"
                    onClick={() => onView(recipe.recipeId)}
                    aria-pressed={viewed}
                  >
                    {viewed ? 'Viewing' : 'View recipe'}
                  </Button>
                  {isSaved(recipe) ? <Badge variant="success">Saved</Badge> : null}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
