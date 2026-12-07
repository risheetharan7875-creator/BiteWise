/**
 * Student Survival Mode page (Phase 6, PRD §25.1).
 *
 * A LENS over the existing modules. Never a parallel system:
 * - the profile maps onto the existing meal-plan generation request;
 * - suggestions are ranked from the user's saved recipes and the trusted
 *   fallback library with deterministic equipment/time/allergen filters;
 * - "Generate my student week" calls the existing planner pipeline;
 * - the budget overview reads the existing plan, recipe and expense data.
 */

import {
  ChefHat,
  Coins,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  Timer,
  Utensils,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { checkAllergens } from '@shared/allergen-check'
import { computeCost } from '@shared/cost'
import {
  FALLBACK_RECIPES,
  type FallbackRecipe,
} from '@shared/fallback-recipes'
import { computeNutrition } from '@shared/nutrition'
import { CUISINE_LABELS } from '@shared/registries'
import {
  buildStudentMealPlanRequest,
  createDefaultStudentProfile,
  rankStudentRecipes,
  studentCostPerServing,
  studentWeeklyBudget,
  type StudentProfile,
} from '@shared/student-mode'

import { AppHeroHeader } from '@/components/common/app-hero-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import {
  loadStudentProfile,
  saveStudentProfile,
} from '@/services/student-profile-store'
import { loadRecipes, saveRecipe } from '@/services/recipe-store'
import {
  getWeekStart,
  loadMealPlan,
  saveGeneratedMealPlan,
} from '@/services/meal-planner-service'
import { loadExpenses } from '@/services/budget-service'
import {
  requestMealPlanGeneration,
  type MealPlanGenerationInput,
} from '@/services/meal-plan-api'
import type { ExpenseDocument, MealPlanDocument } from '@/types/firestore'
import type { RecipeRecord } from '@/types/recipe'
import { cn } from '@/lib/utils'

import { StudentProfileForm } from './student-profile-form'

interface SuggestionView {
  key: string
  title: string
  description: string
  costPerServing: number | null
  totalMinutes: number
  servings: number
  reasons: string[]
  recipeId: string | null
  score: number
}

function computePlanCost(
  plan: MealPlanDocument | null,
  recipes: RecipeRecord[],
): number {
  if (!plan) {
    return 0
  }
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  let total = 0
  for (const day of plan.days) {
    for (const meal of day.meals) {
      const recipe = meal.recipeId ? byId.get(meal.recipeId) : null
      if (!recipe) {
        continue
      }
      const scale = meal.servings / (recipe.servings > 0 ? recipe.servings : 1)
      total += recipe.estimatedCost * scale
    }
  }
  return Math.round(total * 100) / 100
}

function sumWeekExpenses(
  expenses: ExpenseDocument[],
  weekStart: string,
  weekEnd: string,
): number {
  let total = 0
  for (const expense of expenses) {
    if (expense.date >= weekStart && expense.date <= weekEnd) {
      total += expense.amount
    }
  }
  return Math.round(total * 100) / 100
}

function formatMyr(value: number): string {
  return `RM ${value.toFixed(2)}`
}

/**
 * Build a storable recipe from a trusted library pick so a library
 * suggestion can start a Cook With Me session (which reads saved recipes).
 * Uses the same application-owned nutrition, cost and allergen pipeline as
 * generated recipes.
 */
function libraryRecipeToRecord(recipe: FallbackRecipe): RecipeRecord {
  const now = new Date().toISOString()
  const nutrition = computeNutrition(recipe.ingredients, recipe.baseServings)
  const cost = computeCost(recipe.ingredients, [], recipe.baseServings)
  const allergens = checkAllergens(recipe.ingredients, [])
  return {
    id: `${recipe.id}-cook`,
    title: recipe.title,
    description: recipe.description,
    ingredients: recipe.ingredients.map((ingredient) => ({
      name: ingredient.name,
      quantity: ingredient.quantity,
      unit: ingredient.unit,
    })),
    steps: [...recipe.steps],
    servings: recipe.baseServings,
    prepTimeMinutes: recipe.prepTimeMinutes,
    cookTimeMinutes: recipe.cookTimeMinutes,
    source: 'fallback',
    estimatedCost: cost.total,
    calories: nutrition.nutritionPerServing.calories,
    protein: nutrition.nutritionPerServing.protein,
    carbs: nutrition.nutritionPerServing.carbohydrates,
    fat: nutrition.nutritionPerServing.fat,
    cuisine: CUISINE_LABELS[recipe.cuisine],
    dietTags: [...recipe.dietTags],
    allergens: allergens.presentAllergenLabels,
    warnings: allergens.warnings,
    costPerServing: cost.perServing,
    generatedAt: now,
    createdAt: now,
    updatedAt: now,
    equipment: recipe.equipment,
  }
}

const MAX_SUGGESTIONS = 6

export default function StudentModePage() {
  const { user, guestData, refreshGuestData } = useAuth()
  const store = useMemo(() => ({ user, guestData }), [user, guestData])
  const navigate = useNavigate()
  const weekStart = getWeekStart(new Date())
  const weekEnd = useMemo(() => {
    const date = new Date(`${weekStart}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + 6)
    return date.toISOString().slice(0, 10)
  }, [weekStart])

  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [recipes, setRecipes] = useState<RecipeRecord[]>([])
  const [plan, setPlan] = useState<MealPlanDocument | null>(null)
  const [expenses, setExpenses] = useState<ExpenseDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [seed, setSeed] = useState(0)
  const [suggestionSeed, setSuggestionSeed] = useState(0)
  const [startingKey, setStartingKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [planWarnings, setPlanWarnings] = useState<string[]>([])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    // Load each part independently: a failure in one subcollection (for
    // example a permission error on a brand-new Firestore path) must not
    // block the rest of the page.
    const [profileResult, recipesResult, planResult, expensesResult] =
      await Promise.allSettled([
        loadStudentProfile(store),
        loadRecipes(store),
        loadMealPlan(store, weekStart),
        loadExpenses(store),
      ])

    setProfile(
      profileResult.status === 'fulfilled'
        ? (profileResult.value ?? createDefaultStudentProfile())
        : createDefaultStudentProfile(),
    )
    setRecipes(recipesResult.status === 'fulfilled' ? recipesResult.value : [])
    setPlan(planResult.status === 'fulfilled' ? planResult.value : null)
    setExpenses(expensesResult.status === 'fulfilled' ? expensesResult.value : [])

    const failedParts = [
      profileResult.status === 'rejected' ? 'student profile' : null,
      recipesResult.status === 'rejected' ? 'saved recipes' : null,
      planResult.status === 'rejected' ? 'meal plan' : null,
      expensesResult.status === 'rejected' ? 'expenses' : null,
    ].filter((part): part is string => part !== null)

    if (failedParts.length === 4) {
      setError('Your student data could not be loaded. Please try again.')
    } else if (failedParts.length > 0) {
      setError(
        `Your ${failedParts.join(', ')} could not be loaded. The rest of the page is up to date. Please try again.`,
      )
    }
    setLoading(false)
  }, [store, weekStart])

  useEffect(() => {
    const load = async () => {
      await refresh()
    }
    void load()
  }, [refresh])

  const activeProfile = profile ?? createDefaultStudentProfile()

  const suggestions = useMemo<SuggestionView[]>(() => {
    if (loading) {
      return []
    }

    const savedRanked = rankStudentRecipes(
      recipes,
      activeProfile,
      (recipe) => recipe.costPerServing,
      (recipe) => recipe.ingredients.map((ingredient) => ingredient.name),
    ).map<SuggestionView>((suggestion) => ({
      key: suggestion.recipe.id,
      title: suggestion.recipe.title,
      description: suggestion.recipe.description,
      costPerServing: suggestion.recipe.costPerServing,
      totalMinutes:
        suggestion.recipe.prepTimeMinutes + suggestion.recipe.cookTimeMinutes,
      servings: suggestion.recipe.servings,
      reasons: suggestion.reasons,
      recipeId: suggestion.recipe.id,
      score: suggestion.score,
    }))

    const libraryRanked = rankStudentRecipes(
      FALLBACK_RECIPES.map((recipe) => ({
        ...recipe,
        servings: recipe.baseServings,
      })),
      activeProfile,
      (recipe) =>
        studentCostPerServing(recipe.ingredients, recipe.baseServings) ??
        Number.MAX_SAFE_INTEGER,
      (recipe) => recipe.ingredients.map((ingredient) => ingredient.name),
    ).map<SuggestionView>((suggestion) => ({
      key: suggestion.recipe.id,
      title: suggestion.recipe.title,
      description: suggestion.recipe.description,
      costPerServing:
        studentCostPerServing(
          suggestion.recipe.ingredients,
          suggestion.recipe.baseServings,
        ),
      totalMinutes:
        suggestion.recipe.prepTimeMinutes + suggestion.recipe.cookTimeMinutes,
      servings: suggestion.recipe.baseServings,
      reasons: suggestion.reasons,
      recipeId: null,
      score: suggestion.score,
    }))

    const ranked = [...savedRanked, ...libraryRanked].sort((a, b) => a.score - b.score)
    if (ranked.length === 0) {
      return ranked
    }
    // Regenerate button: deterministic rotation of the ranked list so
    // every click surfaces a different batch without randomness.
    const offset = suggestionSeed % ranked.length
    return [...ranked.slice(offset), ...ranked.slice(0, offset)].slice(0, MAX_SUGGESTIONS)
  }, [recipes, activeProfile, loading, suggestionSeed])

  const weeklyBudget = studentWeeklyBudget(activeProfile)
  const planCost = computePlanCost(plan, recipes)
  const spentThisWeek = sumWeekExpenses(expenses, weekStart, weekEnd)
  const spentShare =
    weeklyBudget > 0
      ? Math.min(100, (spentThisWeek / weeklyBudget) * 100)
      : 0

  const saveProfile = async (next: StudentProfile) => {
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      await saveStudentProfile(store, next)
      setProfile(next)
      if (!user) {
        refreshGuestData()
      }
      setNotice('Student profile saved.')
    } catch {
      setError('The student profile could not be saved. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const startCookingSuggestion = async (suggestion: SuggestionView) => {
    if (startingKey) {
      return
    }
    setError(null)
    setNotice(null)
    if (suggestion.recipeId) {
      navigate(`${ROUTES.cookIndex}/${suggestion.recipeId}`)
      return
    }
    const libraryRecipe = FALLBACK_RECIPES.find(
      (recipe) => recipe.id === suggestion.key,
    )
    if (!libraryRecipe) {
      setError('The selected library recipe could not be found.')
      return
    }
    setStartingKey(suggestion.key)
    try {
      // Cook With Me reads saved recipes, so persist the library pick first.
      const record = libraryRecipeToRecord(libraryRecipe)
      await saveRecipe(store, record)
      if (!user) {
        refreshGuestData()
      }
      navigate(`${ROUTES.cookIndex}/${record.id}`)
    } catch {
      setError('The recipe could not be saved before cooking. Please try again.')
    } finally {
      setStartingKey(null)
    }
  }

  const generateStudentWeek = async () => {
    setGenerating(true)
    setError(null)
    setNotice(null)
    setPlanWarnings([])
    try {
      // The profile maps onto the SAME request the shared mapper builds:
      // budget, equipment, cuisine, registry AND free-text allergies all
      // travel through one pipeline.
      const input: MealPlanGenerationInput = buildStudentMealPlanRequest(
        activeProfile,
        weekStart,
        seed,
      )
      const result = await requestMealPlanGeneration(input, user)
      if (!result.ok || !result.plan || !result.source || !result.generatedAt) {
        setError(result.error ?? 'The student plan could not be generated.')
        return
      }
      await saveGeneratedMealPlan(
        store,
        result.plan,
        result.source,
        result.generatedAt,
        {
          // Custom (free-text) allergies are recorded alongside the
          // registry ids so the saved plan documents every restriction.
          allergies: [
            ...activeProfile.allergies,
            ...(activeProfile.customAllergies ?? []),
          ],
          dietaryPreferences: [],
        },
      )
      setSeed((value) => value + 1)
      setPlanWarnings(result.plan.warnings)
      setNotice('Student plan generated and saved for this week.')
      if (!user) {
        refreshGuestData()
      }
      await refresh()
    } catch {
      setError(
        'The student plan could not be saved after generation. Please try again.',
      )
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <section>
        <AppHeroHeader
          eyebrow="Student survival mode"
          title="Student survival mode"
          description="Affordable, beginner-friendly meals that fit your equipment, budget and time."
        />
        <Card className="rounded-2xl">
          <CardContent className="flex items-center gap-3 py-10 text-body-sm text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            Loading your student profile…
          </CardContent>
        </Card>
      </section>
    )
  }

  return (
    <section className="space-y-6">
      <AppHeroHeader
        eyebrow="Student survival mode"
        title="Student survival mode"
        description="Affordable, beginner-friendly meals that fit your equipment, budget and time. Costs are BiteWise catalogue estimates in MYR. Never live supermarket prices."
      />

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger-bg p-4 text-body-sm text-danger"
        >
          {error}
        </div>
      ) : null}
      {notice ? (
        <div
          role="status"
          className="rounded-xl border border-success/30 bg-success-bg p-4 text-body-sm text-success"
        >
          {notice}{' '}
          <Link
            to={ROUTES.mealPlanner}
            className="font-medium underline underline-offset-2"
          >
            Open the weekly meal planner
          </Link>
        </div>
      ) : null}
      {planWarnings.length > 0 ? (
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="text-label">Plan warnings</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-body-sm text-muted-foreground">
              {planWarnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <StudentProfileForm
        initial={activeProfile}
        onSave={(next) => void saveProfile(next)}
        isSaving={saving}
      />

      <Card className="rounded-2xl">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="size-5 text-chilli-600" aria-hidden="true" />
                Your student week
              </CardTitle>
              <p className="mt-1 text-body-sm text-muted-foreground">
                Generates a seven-day plan with the same trusted pipeline as
                the meal planner, using your student budget, equipment,
                cuisine preference, allergies and time limit.
              </p>
            </div>
            <Button
              type="button"
              variant="chilli"
              onClick={() => void generateStudentWeek()}
              disabled={generating}
            >
              {generating ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles aria-hidden="true" />
              )}
              {generating ? 'Generating…' : 'Generate my student week'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border-soft bg-canvas p-4">
              <dt className="flex items-center gap-2 text-label text-ink">
                <Coins className="size-4 text-chilli-600" aria-hidden="true" />
                Weekly budget
              </dt>
              <dd className="mt-1 text-h2 font-bold text-ink">
                {formatMyr(weeklyBudget)}
              </dd>
              <p className="mt-1 text-caption text-muted-foreground">
                {activeProfile.preset === 'custom'
                  ? 'Your custom amount'
                  : 'Student preset estimate'}
              </p>
            </div>
            <div
              className={cn(
                'rounded-xl border p-4',
                plan && planCost > weeklyBudget
                  ? 'border-warning/40 bg-warning-bg'
                  : 'border-border-soft bg-canvas',
              )}
            >
              <dt className="flex items-center gap-2 text-label text-ink">
                <Utensils className="size-4 text-chilli-600" aria-hidden="true" />
                Plan estimate this week
              </dt>
              <dd className="mt-1 text-h2 font-bold text-ink">
                {plan ? formatMyr(planCost) : 'No plan yet'}
              </dd>
              <p
                className={cn(
                  'mt-1 text-caption',
                  plan
                    ? planCost <= weeklyBudget
                      ? 'text-success'
                      : 'text-warning'
                    : 'text-muted-foreground',
                )}
              >
                {plan
                  ? planCost <= weeklyBudget
                    ? 'Within your weekly budget (estimate)'
                    : 'Above your weekly budget (estimate)'
                  : 'No plan saved for this week yet'}
              </p>
            </div>
            <div className="rounded-xl border border-border-soft bg-canvas p-4">
              <dt className="flex items-center gap-2 text-label text-ink">
                <Timer className="size-4 text-chilli-600" aria-hidden="true" />
                Recorded spending this week
              </dt>
              <dd className="mt-1 text-h2 font-bold text-ink">
                {formatMyr(spentThisWeek)}
              </dd>
              <p className="mt-1 text-caption text-muted-foreground">
                {`Spent of ${formatMyr(weeklyBudget)} · ${formatMyr(
                  Math.max(0, weeklyBudget - spentThisWeek),
                )} left (estimate)`}
              </p>
              {weeklyBudget > 0 ? (
                <div
                  aria-hidden="true"
                  className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-primary-100"
                >
                  <div
                    className={cn(
                      'h-full rounded-full',
                      spentThisWeek > weeklyBudget
                        ? 'bg-danger'
                        : 'bg-turmeric-500',
                    )}
                    style={{ width: `${spentShare}%` }}
                  />
                </div>
              ) : null}
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ChefHat className="size-5 text-chilli-600" aria-hidden="true" />
                Suggested for you
              </CardTitle>
              <p className="mt-1 text-body-sm text-muted-foreground">
                Ranked by estimated cost per serving, then time and steps. Only
                recipes that match your cuisine preference, that you can cook
                with your equipment, within your time limit and clear of your
                allergies. Library picks are saved into your recipes when you
                cook one or generate a student week.
              </p>
            </div>
            <Button
              type="button"
              variant="chilli"
              onClick={() => setSuggestionSeed((value) => value + 1)}
              disabled={suggestions.length === 0}
            >
              <RefreshCw aria-hidden="true" />
              Regenerate suggestions
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {suggestions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border-strong bg-canvas p-6 text-body-sm text-muted-foreground">
              No recipes match your profile yet. Try adding equipment,
              increasing your time limit or picking another cuisine.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {suggestions.map((suggestion) => (
                <li
                  key={suggestion.key}
                  className="flex flex-col overflow-hidden rounded-xl border border-border-soft bg-canvas transition-shadow hover:shadow-card"
                >
                  <div className="flex flex-1 flex-col gap-2.5 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="min-w-0 text-label font-semibold text-ink">
                        {suggestion.title}
                      </h3>
                      {suggestion.recipeId === null ? (
                        <Badge variant="secondary">BiteWise library</Badge>
                      ) : null}
                    </div>
                    <span className="w-fit rounded-full bg-turmeric-100 px-3 py-1 text-caption font-semibold text-turmeric-600">
                      {suggestion.costPerServing !== null
                        ? `${formatMyr(suggestion.costPerServing)} / serving`
                        : 'Unpriced'}
                    </span>
                    <p className="text-body-sm text-muted-foreground">
                      {suggestion.description}
                    </p>
                    <div className="mt-auto flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">
                        {suggestion.totalMinutes} min ·{' '}
                        {suggestion.servings} servings
                      </Badge>
                      {suggestion.reasons
                        .slice(2)
                        .filter((reason) => reason !== 'beginner-friendly')
                        .map((reason) => (
                          <Badge key={reason} variant="success">
                            {reason}
                          </Badge>
                        ))}
                      {suggestion.reasons.includes('beginner-friendly') ? (
                        <Badge variant="success">beginner-friendly</Badge>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => void startCookingSuggestion(suggestion)}
                      disabled={startingKey === suggestion.key}
                      className="inline-flex w-fit text-left text-body-sm font-medium text-primary-600 hover:underline disabled:cursor-wait disabled:opacity-60"
                    >
                      {startingKey === suggestion.key
                        ? 'Preparing recipe...'
                        : 'Cook this recipe'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-caption text-muted-foreground">
            Library recipes carry trusted equipment tags; a saved AI recipe
            without a tag is assumed to need a stove. BiteWise never invents
            appliance data.
          </p>
        </CardContent>
      </Card>
    </section>
  )
}
