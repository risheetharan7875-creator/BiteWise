import { ChefHat, ChevronDown, ChevronUp, Pencil, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { FoodImage } from '@/components/common/food-image'
import type { RecipeRecord } from '@/types/recipe'

interface SavedRecipesListProps {
  recipes: RecipeRecord[]
  onRemove: (recipeId: string) => void
  onStartCooking: (recipeId: string) => void
  onEdit: (recipeId: string) => void
  removeError?: string | null
}

/** Saved recipes listed alphabetically, with a quick title/ingredient search. */
export function SavedRecipesList({
  recipes,
  onRemove,
  onStartCooking,
  onEdit,
  removeError,
}: SavedRecipesListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  // Always alphabetical by recipe name (user request 2026-12-03), so the
  // list stays predictable no matter what order recipes were saved in.
  const sortedRecipes = useMemo(
    () => [...recipes].sort((a, b) => a.title.localeCompare(b.title)),
    [recipes],
  )

  // Search matches the title or any ingredient name, case-insensitive, so a
  // user with many saved recipes can find one without scrolling the list.
  const visibleRecipes = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) {
      return sortedRecipes
    }
    return sortedRecipes.filter(
      (recipe) =>
        recipe.title.toLowerCase().includes(query) ||
        recipe.ingredients.some((ingredient) =>
          ingredient.name.toLowerCase().includes(query),
        ),
    )
  }, [sortedRecipes, search])

  if (recipes.length === 0) {
    return (
      <Card className="rounded-2xl">
        <CardContent className="py-8 text-center">
          <p className="text-body-sm text-muted-foreground">
            No saved recipes yet. Generate a recipe above and save it. It stays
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

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search saved recipes by name or ingredient"
          aria-label="Search saved recipes"
          className="pl-9"
        />
      </div>
      {search.trim() ? (
        <p className="text-caption text-muted-foreground" aria-live="polite">
          {visibleRecipes.length} of {recipes.length} saved recipes match
        </p>
      ) : null}

      {visibleRecipes.length === 0 ? (
        <Card className="rounded-2xl">
          <CardContent className="py-6 text-center">
            <p className="text-body-sm text-muted-foreground">
              No saved recipe matches "{search.trim()}". Try a shorter word or
              an ingredient name.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleRecipes.map((recipe) => {
            const isExpanded = expandedId === recipe.id
            return (
              <Card key={recipe.id} className="overflow-hidden rounded-2xl">
                <CardContent className="space-y-3 py-4">
                  <FoodImage
                    recipeName={recipe.title}
                    alt={`A reference photograph representing ${recipe.title}`}
                    className="h-32 w-full rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <h3 className="text-h4 font-semibold text-ink">{recipe.title}</h3>
                    <p className="mt-1 text-body-sm text-muted-foreground">
                      {recipe.cuisine ? `${recipe.cuisine} · ` : ''}{recipe.prepTimeMinutes + recipe.cookTimeMinutes} min ·{' '}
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

                  {isExpanded ? <RecipeDetail recipe={recipe} /> : null}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

function RecipeDetail({ recipe }: { recipe: RecipeRecord }) {
  return (
    <div className="space-y-4 rounded-xl border border-border-soft bg-canvas p-4">
      <p className="text-body-sm text-ink">{recipe.description}</p>

      <div>
        <h4 className="text-label text-ink">Ingredients</h4>
        <ul className="mt-1 space-y-1">
          {recipe.ingredients.map((ingredient) => (
            <li key={ingredient.name} className="text-body-sm text-muted-foreground">
              {ingredient.name} · {ingredient.quantity} {ingredient.unit}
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
                {substitution.unit}). Your choice, not an equivalence claim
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
