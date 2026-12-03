import {
  AlertTriangle,
  CalendarDays,
  ChefHat,
  Clock,
  Flame,
  Info,
  Users,
  Wallet,
} from 'lucide-react'

import type { GeneratedRecipe } from '@shared/types'

import { FoodImage } from '@/components/common/food-image'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

interface RecipeResultProps {
  recipe: GeneratedRecipe
  onSave: () => void
  onRegenerate: () => void
  onAddToPlanner: () => void
  onStartCooking: () => void
  isSaved: boolean
  plannerMessage?: string | null
  actionError?: string | null
  busyAction?: string | null
}

/**
 * Display a generated recipe with every output field:
 * identity, ingredients with prices, instructions, nutrition, cost,
 * allergens and warnings. The generation source is deliberately NOT shown
 * (2026-12). The API response keeps the `source` field for honesty in the
 * data layer, but the UI never labels recipes by provider.
 */
export function RecipeResult({
  recipe,
  onSave,
  onRegenerate,
  onAddToPlanner,
  onStartCooking,
  isSaved,
  plannerMessage,
  actionError,
  busyAction = null,
}: RecipeResultProps) {
  const totalMinutes = recipe.preparationTime + recipe.cookingTime

  return (
    <Card className="overflow-hidden rounded-2xl">
      <FoodImage
        recipeName={recipe.recipeName}
        alt={`A reference photograph representing ${recipe.recipeName}`}
        className="h-44 w-full rounded-t-2xl object-cover sm:h-52"
        eager
      />
      <CardHeader className="gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-h2 font-semibold text-ink">{recipe.recipeName}</h2>
            <p className="mt-1 max-w-2xl text-body-sm text-muted-foreground">
              {recipe.description}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="gap-1">
            <Flame className="size-3 text-terracotta" aria-hidden="true" />
            {recipe.cuisine}
          </Badge>
          {recipe.dietTags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag.replace(/_/g, ' ')}
            </Badge>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Stat
            icon={<Clock className="size-4" />}
            label={`${recipe.preparationTime} min prep`}
            tone="time"
          />
          <Stat
            icon={<Clock className="size-4" />}
            label={`${recipe.cookingTime} min cook`}
            tone="time"
          />
          <Stat
            icon={<Clock className="size-4" />}
            label={`${totalMinutes} min total`}
            tone="time"
          />
          <Stat
            icon={<Users className="size-4" />}
            label={`${recipe.servings} servings`}
            tone="primary"
          />
          <Stat
            icon={<Flame className="size-4" />}
            label={`${recipe.nutritionPerServing.calories} kcal`}
            tone="primary"
          />
          <Stat
            icon={<Wallet className="size-4" />}
            label={`RM ${recipe.estimatedCost.perServing.toFixed(2)} per serving`}
            tone="chilli"
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Ingredients */}
        <section aria-labelledby="recipe-ingredients">
          <h3 id="recipe-ingredients" className="text-h4 font-semibold text-ink">
            Ingredients
          </h3>
          <ul className="mt-2 divide-y divide-border-soft rounded-xl border border-border-soft">
            {recipe.ingredients.map((ingredient) => (
              <li
                key={`${ingredient.name}-${ingredient.quantity}`}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-body-sm"
              >
                <span className="text-ink">
                  <span className="font-medium">{ingredient.name}</span>
                  {' · '}
                  {ingredient.quantity} {ingredient.unit}
                </span>
                <span className="flex items-center gap-2">
                  {ingredient.isAvailable ? (
                    <Badge variant="success">Have it</Badge>
                  ) : (
                    <span className="text-body-sm text-muted-foreground">
                      est. RM {ingredient.estimatedPrice.toFixed(2)}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-caption text-subtle">
            Prices are catalogue estimates, not live supermarket prices.
          </p>
        </section>

        {/* Instructions */}
        <section aria-labelledby="recipe-instructions">
          <h3 id="recipe-instructions" className="text-h4 font-semibold text-ink">
            Instructions
          </h3>
          <ol className="mt-2 space-y-2">
            {recipe.instructions.map((step, index) => (
              <li key={index} className="flex gap-3 text-body-sm text-ink">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-100 text-caption font-semibold text-primary-900">
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <Separator />

        {/* Nutrition + cost */}
        <div className="grid gap-6 md:grid-cols-2">
          <section aria-labelledby="recipe-nutrition">
            <h3 id="recipe-nutrition" className="flex items-center gap-2 text-h4 font-semibold text-ink">
              <ChefHat className="size-4 text-primary-600" aria-hidden="true" />
              Nutrition per serving
            </h3>
            <dl className="mt-2 grid grid-cols-2 gap-2">
              <NutritionStat label="Calories" value={`${recipe.nutritionPerServing.calories}`} unit="kcal" />
              <NutritionStat label="Protein" value={`${recipe.nutritionPerServing.protein}`} unit="g" />
              <NutritionStat label="Carbs" value={`${recipe.nutritionPerServing.carbohydrates}`} unit="g" />
              <NutritionStat label="Fat" value={`${recipe.nutritionPerServing.fat}`} unit="g" />
            </dl>
            <p className="mt-1 text-caption text-subtle">
              {recipe.nutritionPerServing.basis === 'reference-data'
                ? 'Estimated from MyFCD/USDA reference data.'
                : 'Partial estimate. Some ingredients were not in reference data.'}
            </p>
          </section>

          <section aria-labelledby="recipe-cost">
            <h3 id="recipe-cost" className="flex items-center gap-2 text-h4 font-semibold text-ink">
              <Wallet className="size-4 text-primary-600" aria-hidden="true" />
              Estimated cost
            </h3>
            <dl className="mt-2 grid grid-cols-2 gap-2">
              <NutritionStat
                label="Total to buy"
                value={`RM ${recipe.estimatedCost.total.toFixed(2)}`}
                unit=""
              />
              <NutritionStat
                label="Per serving"
                value={`RM ${recipe.estimatedCost.perServing.toFixed(2)}`}
                unit=""
              />
            </dl>
            <p className="mt-1 text-caption text-subtle">
              Only ingredients you still need to buy are counted.
            </p>
          </section>
        </div>

        {/* Allergens + warnings */}
        <section aria-labelledby="recipe-allergens" className="space-y-2">
          <h3 id="recipe-allergens" className="flex items-center gap-2 text-h4 font-semibold text-ink">
            <AlertTriangle className="size-4 text-warning" aria-hidden="true" />
            Allergens
          </h3>
          {recipe.allergens.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {recipe.allergens.map((allergen) => (
                <Badge key={allergen} variant="warning">
                  {allergen}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-body-sm text-muted-foreground">
              No known allergens detected in this recipe.
            </p>
          )}
          {recipe.warnings.map((warning) => (
            <p
              key={warning}
              className="flex gap-2 rounded-md bg-warning-bg p-2 text-caption text-warning"
            >
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {warning}
            </p>
          ))}
        </section>

        <Separator />

        {/* Actions */}
        {actionError ? (
          <p role="alert" className="rounded-md bg-danger-bg p-2 text-body-sm text-danger">
            {actionError}
          </p>
        ) : null}
        {plannerMessage ? (
          <p className="flex items-center gap-2 rounded-md bg-success-bg p-2 text-body-sm text-success">
            <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
            {plannerMessage}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button variant="chilli" onClick={onSave} disabled={isSaved || busyAction === 'save'}>
            {isSaved ? 'Saved' : busyAction === 'save' ? 'Saving…' : 'Save recipe'}
          </Button>
          <Button variant="ghost" onClick={onRegenerate} disabled={busyAction !== null}>
            {busyAction === 'regenerate' ? 'Generating…' : 'Regenerate'}
          </Button>
          <Button
            variant="outline"
            onClick={onAddToPlanner}
            disabled={!isSaved || busyAction === 'planner'}
            title={isSaved ? undefined : 'Save the recipe first'}
          >
            {busyAction === 'planner' ? 'Adding…' : 'Add to meal planner'}
          </Button>
          <Button
            variant="outline"
            onClick={onStartCooking}
            disabled={!isSaved || busyAction === 'cook'}
            title={isSaved ? undefined : 'Save the recipe first'}
          >
            <ChefHat aria-hidden="true" />
            {busyAction === 'cook' ? 'Starting…' : 'Start Cook With Me'}
          </Button>
        </div>
        {!isSaved ? (
          <p className="text-caption text-subtle">
            Save the recipe to add it to the meal planner or cook along with it.
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

function Stat({
  icon,
  label,
  tone = 'time',
}: {
  icon: React.ReactNode
  label: string
  tone?: 'time' | 'primary' | 'chilli'
}) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-body-sm font-medium',
        tone === 'time' && 'bg-turmeric-100 text-turmeric-600',
        tone === 'primary' && 'bg-primary-50 text-primary-700',
        tone === 'chilli' && 'bg-chilli-50 text-chilli-700',
      )}
    >
      {icon}
      {label}
    </div>
  )
}

function NutritionStat({
  label,
  value,
  unit,
}: {
  label: string
  value: string
  unit: string
}) {
  return (
    <div className="rounded-md border border-border-soft bg-surface px-3 py-2">
      <dt className="text-caption text-subtle">{label}</dt>
      <dd className="text-number-md text-ink">
        {value}
        {unit ? <span className="ml-1 text-body-sm text-muted-foreground">{unit}</span> : null}
      </dd>
    </div>
  )
}
