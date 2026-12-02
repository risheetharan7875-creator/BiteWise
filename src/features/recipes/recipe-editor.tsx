import { CheckCircle2, LoaderCircle, Repeat, X } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { findIngredientMeta } from '@shared/ingredient-data'
import {
  SUBSTITUTION_ROLES,
  findPlansUsingRecipe,
  listSubstitutionCandidates,
  substituteIngredient,
  substitutionRoleLabel,
  type IngredientCategory,
} from '@shared/recipe-substitution'
import type { AllergenId, DietaryPreferenceId } from '@shared/types'

import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { listMealPlans } from '@/services/meal-planner-service'
import { findRecipe, saveRecipe } from '@/services/recipe-store'
import type { MealPlanDocument } from '@/types/firestore'
import type { RecipeRecord } from '@/types/recipe'

const RECIPE_UNITS = ['g', 'kg', 'piece', 'cup', 'tbsp', 'tsp', 'ml'] as const

function formatMoney(value: number): string {
  return `RM ${value.toFixed(2)}`
}

interface RecipeEditorProps {
  recipeId: string
}

/**
 * Recipe editor (Phase 6 C): replace an ingredient BiteWise cannot price
 * or nutrition-track with a catalogue ingredient of the user's choosing.
 * The role and the replacement are always the user's decisions; every
 * recomputed value comes from the trusted catalogue, never AI.
 */
export function RecipeEditor({ recipeId }: RecipeEditorProps) {
  const { user, guestData } = useAuth()
  const [recipe, setRecipe] = useState<RecipeRecord | null>(null)
  const [plans, setPlans] = useState<MealPlanDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [replacingIndex, setReplacingIndex] = useState<number | null>(null)
  const [role, setRole] = useState<IngredientCategory | ''>('')
  const [candidateId, setCandidateId] = useState<string | null>(null)
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState<string>('g')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const [found, loadedPlans] = await Promise.all([
          findRecipe({ user, guestData }, recipeId),
          listMealPlans({ user, guestData }),
        ])
        if (cancelled) {
          return
        }
        if (!found) {
          setLoadError('This recipe could not be found in your saved recipes.')
        } else {
          setRecipe(found)
        }
        setPlans(loadedPlans)
      } catch {
        if (!cancelled) {
          setLoadError('The recipe could not be loaded. Please try again.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
  }, [user, guestData, recipeId])

  const references = useMemo(
    () => (recipe ? findPlansUsingRecipe(plans, recipe.id) : []),
    [plans, recipe],
  )

  /** Allergies/diet restrictions of every plan that cooks this recipe. */
  const planAllergies = useMemo(() => {
    const set = new Set<AllergenId>()
    for (const reference of references) {
      const plan = plans.find((candidate) => candidate.id === reference.planId)
      for (const allergen of (plan?.allergies ?? []) as AllergenId[]) {
        set.add(allergen)
      }
    }
    return [...set]
  }, [plans, references])

  const planDietary = useMemo(() => {
    const set = new Set<DietaryPreferenceId>()
    for (const reference of references) {
      const plan = plans.find((candidate) => candidate.id === reference.planId)
      for (const preference of (plan?.dietaryPreferences ??
        []) as DietaryPreferenceId[]) {
        set.add(preference)
      }
    }
    return [...set]
  }, [plans, references])

  const candidates = useMemo(
    () =>
      role === ''
        ? []
        : listSubstitutionCandidates(role, planAllergies, planDietary),
    [role, planAllergies, planDietary],
  )

  const replacingIngredient =
    recipe && replacingIndex !== null ? recipe.ingredients[replacingIndex] : null

  const preview = useMemo(() => {
    if (!recipe || replacingIndex === null || role === '' || !candidateId) {
      return null
    }
    return substituteIngredient({
      ingredients: recipe.ingredients,
      servings: recipe.servings,
      ingredientIndex: replacingIndex,
      replacementName: candidateId,
      replacementQuantity: Number.parseFloat(quantity),
      replacementUnit: unit,
      role,
      allergies: planAllergies,
      dietaryPreferences: planDietary,
    })
    // The preview is recomputed as the user edits; `at` is only fixed at apply time.
  }, [
    recipe,
    replacingIndex,
    role,
    candidateId,
    quantity,
    unit,
    planAllergies,
    planDietary,
  ])

  const startReplacing = (index: number) => {
    if (!recipe) {
      return
    }
    const original = recipe.ingredients[index]
    setReplacingIndex(index)
    setRole('')
    setCandidateId(null)
    setQuantity(String(original.quantity))
    setUnit(
      (RECIPE_UNITS as readonly string[]).includes(original.unit)
        ? original.unit
        : 'g',
    )
    setSaveError(null)
    setSuccess(null)
  }

  const closePanel = () => {
    setReplacingIndex(null)
    setRole('')
    setCandidateId(null)
    setSaveError(null)
  }

  const apply = (event: FormEvent) => {
    event.preventDefault()
    if (!recipe || replacingIndex === null || role === '' || !candidateId) {
      return
    }
    const result = substituteIngredient({
      ingredients: recipe.ingredients,
      servings: recipe.servings,
      ingredientIndex: replacingIndex,
      replacementName: candidateId,
      replacementQuantity: Number.parseFloat(quantity),
      replacementUnit: unit,
      role,
      allergies: planAllergies,
      dietaryPreferences: planDietary,
      at: new Date().toISOString(),
    })
    if (!result.ok) {
      setSaveError(result.message)
      return
    }
    const updated: RecipeRecord = {
      ...recipe,
      ingredients: result.ingredients,
      estimatedCost: result.estimatedCost,
      costPerServing: result.costPerServing,
      calories: result.calories,
      protein: result.protein,
      carbs: result.carbs,
      fat: result.fat,
      allergens: result.allergens,
      warnings: result.warnings,
      substitutions: [...(recipe.substitutions ?? []), result.substitution],
      updatedAt: new Date().toISOString(),
    }
    setSaving(true)
    setSaveError(null)
    saveRecipe({ user, guestData }, updated)
      .then((saved) => {
        setRecipe({ ...saved, substitutions: saved.substitutions ?? [] })
        setSuccess(
          `${result.substitution.from} replaced with ${result.substitution.to} — cost, nutrition and allergens recomputed from the BiteWise catalogue.`,
        )
        closePanel()
      })
      .catch(() => {
        setSaveError('Could not save the substitution. Please try again.')
      })
      .finally(() => {
        setSaving(false)
      })
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center gap-3 py-8">
          <LoaderCircle className="animate-spin text-primary-600" aria-hidden="true" />
          <p className="text-body-sm text-muted-foreground">Loading recipe…</p>
        </CardContent>
      </Card>
    )
  }

  if (loadError || !recipe) {
    return (
      <Card>
        <CardContent className="space-y-3 py-8 text-center">
          <p className="text-body-sm text-muted-foreground">
            {loadError ?? 'This recipe could not be loaded.'}
          </p>
          <Button asChild variant="outline">
            <Link to={ROUTES.recipes}>Back to my recipes</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {success ? (
        <p role="status" className="rounded-md bg-success-bg p-3 text-body-sm text-success">
          {success}
        </p>
      ) : null}
      {saveError ? (
        <p role="alert" className="rounded-md bg-danger-bg p-3 text-body-sm text-danger">
          {saveError}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            {recipe.title}
            <Badge variant="outline">{recipe.servings} servings</Badge>
            <Badge variant="outline">
              {formatMoney(recipe.costPerServing)} per serving
            </Badge>
            <Badge variant="outline">{recipe.calories} kcal per serving</Badge>
          </CardTitle>
          <p className="text-body-sm text-muted-foreground">{recipe.description}</p>
          {recipe.allergens.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {recipe.allergens.map((allergen) => (
                <Badge key={allergen} variant="warning">
                  {allergen}
                </Badge>
              ))}
            </div>
          ) : null}
        </CardHeader>
      </Card>

      {recipe.substitutions && recipe.substitutions.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Your substitutions</CardTitle>
            <p className="text-body-sm text-muted-foreground">
              Replacements you picked. BiteWise does not claim the original and
              the replacement are equivalent — cost, nutrition and allergens
              are simply recomputed from the catalogue for your choice.
            </p>
          </CardHeader>
          <CardContent className="space-y-2">
            {recipe.substitutions.map((substitution, index) => (
              <p
                key={`${substitution.at}-${index}`}
                className="flex flex-wrap items-center gap-1 text-body-sm text-ink"
              >
                <Badge variant="outline">
                  <Repeat aria-hidden="true" />
                  {substitutionRoleLabel(substitution.role)}
                </Badge>
                <span>
                  {substitution.from} → {substitution.to} ({substitution.quantity}{' '}
                  {substitution.unit})
                </span>
              </p>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Ingredients</CardTitle>
          <p className="text-body-sm text-muted-foreground">
            Ingredients outside the trusted catalogue cannot be priced or
            nutrition-tracked. Replace one with a catalogue ingredient of your
            choosing and the whole recipe recomputes from trusted data.
          </p>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {recipe.ingredients.map((ingredient, index) => {
              const inCatalogue = findIngredientMeta(ingredient.name) !== null
              return (
                <li
                  key={`${ingredient.name}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-soft p-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-ink">
                      {ingredient.quantity} {ingredient.unit} — {ingredient.name}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {inCatalogue ? (
                        <Badge variant="success">In catalogue</Badge>
                      ) : (
                        <Badge variant="warning">
                          Not in the BiteWise catalogue
                        </Badge>
                      )}
                    </div>
                  </div>
                  {!inCatalogue ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => startReplacing(index)}
                    >
                      <Repeat aria-hidden="true" />
                      Replace with a catalogue ingredient
                    </Button>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>

      {replacingIndex !== null && replacingIngredient ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Replace {replacingIngredient.name} ({replacingIngredient.quantity}{' '}
                {replacingIngredient.unit})
              </span>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Cancel substitution"
                onClick={closePanel}
              >
                <X aria-hidden="true" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={apply} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="substitution-role"
                  className="mb-1 block text-body-sm font-medium text-ink"
                >
                  What role does {replacingIngredient.name} play?
                </label>
                <select
                  id="substitution-role"
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-body-sm text-ink"
                  value={role}
                  onChange={(event) => {
                    setRole(
                      event.target.value === ''
                        ? ''
                        : (event.target.value as IngredientCategory),
                    )
                    setCandidateId(null)
                  }}
                >
                  <option value="" disabled>
                    Choose a role…
                  </option>
                  {SUBSTITUTION_ROLES.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-caption text-muted-foreground">
                  Your choice — BiteWise never guesses whether an ingredient is
                  the main protein or just a garnish.
                </p>
              </div>

              {role !== '' ? (
                <div>
                  <p className="mb-1 text-body-sm font-medium text-ink">
                    Catalogue items in this role, cheapest first
                  </p>
                  <p className="mb-2 text-caption text-muted-foreground">
                    {references.length > 0
                      ? "Filtered by the allergies and dietary preferences of the plans that cook this recipe."
                      : 'No saved plan cooks this recipe yet, so nothing is filtered by allergies.'}
                  </p>
                  {candidates.length === 0 ? (
                    <p className="text-body-sm text-muted-foreground">
                      No catalogue item in this role is safe for your plan's
                      allergies and dietary preferences.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {candidates.map((candidate) => {
                        const selected = candidateId === candidate.id
                        return (
                          <li key={candidate.id}>
                            <button
                              type="button"
                              aria-pressed={selected}
                              className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-left text-body-sm ${
                                selected
                                  ? 'border-primary-600 bg-primary-50 text-ink'
                                  : 'border-border-soft bg-white text-ink hover:border-primary-400'
                              }`}
                              onClick={() => {
                                setCandidateId(candidate.id)
                                setSaveError(null)
                              }}
                            >
                              <span className="font-medium">
                                {candidate.displayName}
                              </span>
                              <span className="flex flex-wrap items-center gap-1">
                                {candidate.allergens.map((allergen) => (
                                  <Badge key={allergen} variant="warning">
                                    {allergen}
                                  </Badge>
                                ))}
                                <span className="text-caption text-muted-foreground">
                                  {formatMoney(candidate.pricePer100g)} per 100 g
                                  (estimate)
                                </span>
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              ) : null}

              {candidateId ? (
                <div className="flex flex-wrap items-end gap-2">
                  <div>
                    <label
                      htmlFor="substitution-quantity"
                      className="mb-1 block text-body-sm font-medium text-ink"
                    >
                      Quantity
                    </label>
                    <Input
                      id="substitution-quantity"
                      type="number"
                      min="0"
                      step="any"
                      className="w-28"
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="substitution-unit"
                      className="mb-1 block text-body-sm font-medium text-ink"
                    >
                      Unit
                    </label>
                    <select
                      id="substitution-unit"
                      className="h-9 rounded-md border border-input bg-white px-3 text-body-sm text-ink"
                      value={unit}
                      onChange={(event) => setUnit(event.target.value)}
                    >
                      {RECIPE_UNITS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="text-caption text-muted-foreground">
                    Original: {replacingIngredient.quantity}{' '}
                    {replacingIngredient.unit} (reference — pick what you will
                    actually cook)
                  </p>
                </div>
              ) : null}

              {preview ? (
                preview.ok ? (
                  <div className="rounded-md border border-border-soft p-3">
                    <p className="mb-2 font-medium text-ink">
                      Preview — recomputed from the BiteWise catalogue
                    </p>
                    <dl className="space-y-1 text-body-sm">
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">Estimated cost</dt>
                        <dd className="text-ink">
                          {formatMoney(recipe.estimatedCost)} →{' '}
                          {formatMoney(preview.estimatedCost)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">Per serving</dt>
                        <dd className="text-ink">
                          {formatMoney(recipe.costPerServing)} →{' '}
                          {formatMoney(preview.costPerServing)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">Calories</dt>
                        <dd className="text-ink">
                          {recipe.calories} → {preview.calories} kcal
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">Protein</dt>
                        <dd className="text-ink">
                          {recipe.protein} → {preview.protein} g
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">Allergens</dt>
                        <dd className="text-ink">
                          {recipe.allergens.length > 0
                            ? recipe.allergens.join(', ')
                            : 'none'}{' '}
                          →{' '}
                          {preview.allergens.length > 0
                            ? preview.allergens.join(', ')
                            : 'none'}
                        </dd>
                      </div>
                    </dl>
                    {preview.unknownIngredients.length > 0 ? (
                      <p className="mt-2 text-body-sm text-warning">
                        Still not in the catalogue:{' '}
                        {preview.unknownIngredients.join(', ')} — they stay
                        unpriced and unchecked.
                      </p>
                    ) : null}
                    <p className="mt-2 text-caption text-muted-foreground">
                      Your substitution — BiteWise does not claim{' '}
                      {preview.substitution.from} and {preview.substitution.to}{' '}
                      are equivalent.
                    </p>
                  </div>
                ) : (
                  <p role="alert" className="rounded-md bg-warning-bg p-3 text-body-sm text-warning">
                    {preview.message}
                  </p>
                )
              ) : null}

              {references.length > 0 ? (
                <p className="rounded-md bg-warning-bg p-3 text-body-sm text-warning">
                  Saved plans that cook this recipe:{' '}
                  {references
                    .map(
                      (reference) =>
                        `${reference.planName} (${reference.dates.join(', ')})`,
                    )
                    .join('; ')}
                  . The substitution edits the saved recipe, so the grocery
                  list, budget estimate and nutrition update everywhere it is
                  used.
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={!preview?.ok || saving}>
                  {saving ? (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 aria-hidden="true" />
                  )}
                  Apply substitution
                </Button>
                <Button type="button" variant="ghost" onClick={closePanel}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
