import { BookOpen, ChefHat, ChevronDown, ChevronUp, Pencil, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { RecipeRecord } from '@/types/recipe'

interface SavedRecipesListProps {
  recipes: RecipeRecord[]
  onRemove: (recipeId: string) => void
  onStartCooking: (recipeId: string) => void
  onEdit: (recipeId: string) => void
  removeError?: string | null
}

/** Saved recipes with expandable details, remove, edit and cook actions. */
export function SavedRecipesList({
  recipes,
  onRemove,
  onStartCooking,
  onEdit,
  removeError,
}: SavedRecipesListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (recipes.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-body-sm text-muted-foreground">
            No saved recipes yet. Generate a recipe above and save it — it stays
            on this device while you are a guest, and in your account once you
            sign in.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      {removeError ? (
        <p role="alert" className="rounded-md bg-danger-bg p-2 text-body-sm text-danger">
          {removeError}
        </p>
      ) : null}

      {recipes.map((recipe) => {
        const isExpanded = expandedId === recipe.id
        return (
          <Card key={recipe.id}>
            <CardContent className="space-y-3 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-h4 font-semibold text-ink">{recipe.title}</h3>
                    {recipe.source === 'gemini' || recipe.source === 'groq' ? (
                      <Badge variant="info" className="gap-1">
                        <Sparkles className="size-3" aria-hidden="true" />
                        {recipe.source === 'groq' ? 'Groq' : 'Gemini'}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="gap-1">
                        <BookOpen className="size-3" aria-hidden="true" />
                        Library
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-body-sm text-muted-foreground">
                    {recipe.cuisine ?? '—'} · {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min ·{' '}
                    {recipe.servings} servings · RM {recipe.costPerServing.toFixed(2)}/serving ·{' '}
                    {recipe.calories} kcal/serving
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setExpandedId(isExpanded ? null : recipe.id)}
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp aria-hidden="true" />
                        Hide
                      </>
                    ) : (
                      <>
                        <ChevronDown aria-hidden="true" />
                        View
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(recipe.id)}
                    aria-label={`Edit ingredients for ${recipe.title}`}
                  >
                    <Pencil aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onStartCooking(recipe.id)}
                  >
                    <ChefHat aria-hidden="true" />
                    Cook
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger hover:bg-danger-bg"
                    onClick={() => onRemove(recipe.id)}
                    aria-label={`Remove ${recipe.title}`}
                  >
                    <Trash2 aria-hidden="true" />
                    Remove
                  </Button>
                </div>
              </div>

              {isExpanded ? <RecipeDetail recipe={recipe} /> : null}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

function RecipeDetail({ recipe }: { recipe: RecipeRecord }) {
  return (
    <div className="space-y-4 rounded-md border border-border-soft bg-canvas p-4">
      <p className="text-body-sm text-ink">{recipe.description}</p>

      <div>
        <h4 className="text-label text-ink">Ingredients</h4>
        <ul className="mt-1 space-y-1">
          {recipe.ingredients.map((ingredient) => (
            <li key={ingredient.name} className="text-body-sm text-muted-foreground">
              {ingredient.name} — {ingredient.quantity} {ingredient.unit}
            </li>
          ))}
        </ul>
      </div>

      {recipe.substitutions && recipe.substitutions.length > 0 ? (
        <div>
          <h4 className="text-label text-ink">Your substitutions</h4>
          <ul className="mt-1 space-y-1">
            {recipe.substitutions.map((substitution, index) => (
              <li
                key={`${substitution.at}-${index}`}
                className="text-body-sm text-muted-foreground"
              >
                {substitution.from} → {substitution.to} ({substitution.quantity}{' '}
                {substitution.unit}) — your choice, not an equivalence claim
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div>
        <h4 className="text-label text-ink">Steps</h4>
        <ol className="mt-1 list-decimal space-y-1 pl-5">
          {recipe.steps.map((step, index) => (
            <li key={index} className="text-body-sm text-muted-foreground">
              {step}
            </li>
          ))}
        </ol>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <DetailStat label="Calories/serving" value={`${recipe.calories} kcal`} />
        <DetailStat label="Protein/serving" value={`${recipe.protein} g`} />
        <DetailStat label="Total cost" value={`RM ${recipe.estimatedCost.toFixed(2)}`} />
        <DetailStat label="Per serving" value={`RM ${recipe.costPerServing.toFixed(2)}`} />
      </div>

      {recipe.allergens.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {recipe.allergens.map((allergen) => (
            <Badge key={allergen} variant="warning">
              {allergen}
            </Badge>
          ))}
        </div>
      ) : null}

      {recipe.warnings.map((warning) => (
        <p key={warning} className="text-caption text-warning">
          {warning}
        </p>
      ))}
    </div>
  )
}

function DetailStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border-soft bg-surface px-3 py-2">
      <p className="text-caption text-subtle">{label}</p>
      <p className="text-body-sm font-medium text-ink">{value}</p>
    </div>
  )
}
