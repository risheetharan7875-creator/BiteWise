import {
  CalendarDays,
  ChefHat,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Minus,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { isPlannedMealEaten } from '@shared/food-log'
import { MEAL_SLOT_LABELS, MEAL_SLOTS } from '@shared/registries'
import type { MealSlot } from '@shared/types'

import { ROUTES } from '@/app/routes'
import { PageHeader } from '@/components/common/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/auth/auth-context'
import {
  createEmptyWeekPlan,
  getWeekStart,
  loadMealPlan,
  saveGeneratedMealPlan,
  saveMealPlan,
  updatePlannedMeal,
  updatePlannedServings,
} from '@/services/meal-planner-service'
import {
  requestMealPlanGeneration,
  type MealPlanGenerationInput,
} from '@/services/meal-plan-api'
import { loadRecipes } from '@/services/recipe-store'
import { loadFoodLogs, logRecipeMeal } from '@/services/nutrition-service'
import type { FoodLogDocument, MealPlanDocument } from '@/types/firestore'
import type { RecipeRecord } from '@/types/recipe'

import { MealPlanGeneratorForm } from './meal-plan-generator-form'

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function formatDay(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

interface PlanTotals {
  cost: number
  calories: number
  protein: number
  carbs: number
  fat: number
}

function computeTotals(plan: MealPlanDocument, recipes: RecipeRecord[]): PlanTotals {
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const totals: PlanTotals = { cost: 0, calories: 0, protein: 0, carbs: 0, fat: 0 }

  for (const day of plan.days) {
    for (const meal of day.meals) {
      const recipe = meal.recipeId ? byId.get(meal.recipeId) : null
      if (!recipe) {
        continue
      }
      const scale = meal.servings / (recipe.servings > 0 ? recipe.servings : 1)
      totals.cost += recipe.estimatedCost * scale
      totals.calories += recipe.calories * meal.servings
      totals.protein += recipe.protein * meal.servings
      totals.carbs += recipe.carbs * meal.servings
      totals.fat += recipe.fat * meal.servings
    }
  }

  totals.cost = Math.round(totals.cost * 100) / 100
  totals.calories = Math.round(totals.calories)
  totals.protein = Math.round(totals.protein * 10) / 10
  totals.carbs = Math.round(totals.carbs * 10) / 10
  totals.fat = Math.round(totals.fat * 10) / 10
  return totals
}

interface ActiveCell {
  date: string
  slot: MealSlot
}

export default function MealPlannerPage() {
  const { user, guestData, refreshGuestData } = useAuth()
  const store = useMemo(() => ({ user, guestData }), [user, guestData])

  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()))
  const [plan, setPlan] = useState<MealPlanDocument | null>(null)
  const [recipes, setRecipes] = useState<RecipeRecord[]>([])
  const [foodLogs, setFoodLogs] = useState<FoodLogDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [activeCell, setActiveCell] = useState<ActiveCell | null>(null)
  const [generating, setGenerating] = useState(false)
  const [seed, setSeed] = useState(0)
  const [lastSource, setLastSource] = useState<'gemini' | 'groq' | 'fallback' | null>(null)
  const [busyKey, setBusyKey] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [storedPlan, storedRecipes, weekLogs] = await Promise.all([
        loadMealPlan(store, weekStart),
        loadRecipes(store),
        loadFoodLogs(store, weekStart, addDays(weekStart, 6)),
      ])
      setPlan(storedPlan ?? createEmptyWeekPlan(weekStart, `plan-${weekStart}`))
      setRecipes(storedRecipes)
      setFoodLogs(weekLogs)
    } catch {
      setError('The meal planner could not be loaded. Please refresh and try again.')
    } finally {
      setLoading(false)
    }
  }, [store, weekStart])

  useEffect(() => {
    const load = async () => {
      await refresh()
    }
    void load()
  }, [refresh])

  const persist = useCallback(
    async (next: MealPlanDocument) => {
      setError(null)
      try {
        await saveMealPlan(store, next)
        setPlan(next)
        if (!user) {
          refreshGuestData()
        }
      } catch {
        setError('The meal plan could not be saved. Please try again.')
      }
    },
    [store, user, refreshGuestData],
  )

  const totals = useMemo(
    () => (plan ? computeTotals(plan, recipes) : null),
    [plan, recipes],
  )

  const recipeById = useMemo(
    () => new Map(recipes.map((recipe) => [recipe.id, recipe])),
    [recipes],
  )

  const assignRecipe = (cell: ActiveCell, recipe: RecipeRecord) => {
    if (!plan) {
      return
    }
    const next = updatePlannedMeal(plan, cell.date, cell.slot, recipe.id, recipe.servings)
    setActiveCell(null)
    setNotice(`${recipe.title} added to ${formatDay(cell.date)} ${MEAL_SLOT_LABELS[cell.slot].toLowerCase()}.`)
    void persist(next)
  }

  const removeMeal = (cell: ActiveCell) => {
    if (!plan) {
      return
    }
    const next = updatePlannedMeal(plan, cell.date, cell.slot, null, 1)
    void persist(next)
  }

  const changeServings = (cell: ActiveCell, delta: number) => {
    if (!plan) {
      return
    }
    const current =
      plan.days
        .find((day) => day.date === cell.date)
        ?.meals.find((meal) => meal.slot === cell.slot)?.servings ?? 1
    const next = updatePlannedServings(plan, cell.date, cell.slot, current + delta)
    void persist(next)
  }

  /**
   * Explicit "I ate this meal" confirmation. A planned meal is never logged
   * automatically, and the same date + slot + recipe cannot be logged twice.
   */
  const confirmEaten = async (cell: ActiveCell, recipe: RecipeRecord, servings: number) => {
    const key = `eat:${cell.date}:${cell.slot}`
    setBusyKey(key)
    setError(null)
    setNotice(null)
    try {
      const result = await logRecipeMeal(store, {
        date: cell.date,
        mealSlot: cell.slot,
        recipe: {
          recipeId: recipe.id,
          recipeTitle: recipe.title,
          servingsPerRecipe: recipe.servings,
          perServing: {
            calories: recipe.calories,
            protein: recipe.protein,
            carbs: recipe.carbs,
            fat: recipe.fat,
          },
        },
        portions: servings,
      })
      if (result.status === 'duplicate') {
        setNotice(
          `${recipe.title} is already logged for that ${MEAL_SLOT_LABELS[cell.slot].toLowerCase()} — it was not added twice.`,
        )
        return
      }
      if (result.log) {
        setFoodLogs((previous) => [result.log as FoodLogDocument, ...previous])
      }
      if (!user) {
        refreshGuestData()
      }
      setNotice(
        `${recipe.title} logged as eaten — about ${result.log?.calories ?? 0} kcal added to your food log.`,
      )
    } catch {
      setError('The meal could not be logged. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  const generate = async (
    input: Omit<MealPlanGenerationInput, 'startDate' | 'days'>,
  ) => {
    setGenerating(true)
    setError(null)
    setNotice(null)
    try {
      const result = await requestMealPlanGeneration(
        { ...input, startDate: weekStart, days: 7, seed },
        user,
      )
      if (!result.ok || !result.plan || !result.source || !result.generatedAt) {
        setError(result.error ?? 'The meal plan could not be generated.')
        return
      }
      await saveGeneratedMealPlan(store, result.plan, result.source, result.generatedAt, {
        // Custom (free-text) allergies are recorded alongside the registry
        // ids so the saved plan documents every active restriction.
        allergies: [...input.allergies, ...(input.customAllergies ?? [])],
        dietaryPreferences: input.dietaryPreferences,
      })
      setLastSource(result.source)
      setSeed((value) => value + 1)
      setNotice(
        result.plan.warnings.length > 0
          ? `Plan saved with ${result.plan.warnings.length} warning(s).`
          : 'Plan generated and saved.',
      )
      if (!user) {
        refreshGuestData()
      }
      await refresh()
    } catch {
      setError('The meal plan could not be saved after generation. Please try again.')
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <section>
        <PageHeader
          title="Weekly meal planner"
          description="Plan seven days of breakfast, lunch, dinner and snack slots."
          badgeLabel="Live"
        />
        <Card>
          <CardContent className="flex items-center gap-3 py-10 text-body-sm text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            Loading this week's plan…
          </CardContent>
        </Card>
      </section>
    )
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title="Weekly meal planner"
        description="Plan seven days of breakfast, lunch, dinner and snacks. Costs are BiteWise estimates, not live supermarket prices. Planning a meal never logs it as eaten — confirm with “I ate this”."
        badgeLabel="Live"
      />

      {error ? (
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger-bg p-4 text-body-sm text-danger">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="rounded-lg border border-success/30 bg-success-bg p-4 text-body-sm text-success">
          {notice}
        </div>
      ) : null}

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>
              Week of {formatDay(weekStart)} – {formatDay(addDays(weekStart, 6))}
            </CardTitle>
            <p className="text-body-sm text-muted-foreground">
              {totals ? `Estimated cost RM ${totals.cost.toFixed(2)} for the week.` : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setWeekStart((value) => addDays(value, -7))}
            >
              <ChevronLeft aria-hidden="true" />
              Previous week
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setWeekStart(getWeekStart(new Date()))}
            >
              This week
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setWeekStart((value) => addDays(value, 7))}
            >
              Next week
              <ChevronRight aria-hidden="true" />
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => void refresh()}>
              <RefreshCw aria-hidden="true" />
              Refresh
            </Button>
          </div>
        </CardHeader>
      </Card>

      {totals ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SummaryTile label="Estimated cost" value={`RM ${totals.cost.toFixed(2)}`} />
          <SummaryTile label="Calories / week" value={totals.calories.toLocaleString()} />
          <SummaryTile label="Protein / week" value={`${totals.protein} g`} />
          <SummaryTile label="Carbs / week" value={`${totals.carbs} g`} />
          <SummaryTile label="Fat / week" value={`${totals.fat} g`} />
        </div>
      ) : null}

      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[880px] grid-cols-7 gap-2">
          {plan?.days.map((day) => (
            <div key={day.date} className="space-y-2">
              <div className="rounded-md bg-primary-800 px-2 py-1.5 text-center text-caption font-semibold text-white">
                {formatDay(day.date)}
              </div>
              {MEAL_SLOTS.map((slotOption) => {
                const meal = day.meals.find((candidate) => candidate.slot === slotOption.id)
                const recipe = meal?.recipeId ? recipeById.get(meal.recipeId) : null
                const isPickerOpen =
                  activeCell?.date === day.date && activeCell.slot === slotOption.id
                const isEaten =
                  recipe && meal?.recipeId
                    ? isPlannedMealEaten(foodLogs, {
                        date: day.date,
                        slot: slotOption.id,
                        recipeId: meal.recipeId,
                      })
                    : false

                return (
                  <div
                    key={slotOption.id}
                    className="rounded-md border border-border-soft bg-surface p-2"
                  >
                    <p className="text-caption font-medium uppercase tracking-wide text-subtle">
                      {slotOption.label}
                    </p>

                    {recipe ? (
                      <div className="mt-1 space-y-1">
                        <p className="text-body-sm font-medium text-ink">{recipe.title}</p>
                        <p className="text-caption text-muted-foreground">
                          RM {recipe.costPerServing.toFixed(2)}/serving · {recipe.calories} kcal
                        </p>
                        {recipe.substitutions && recipe.substitutions.length > 0 ? (
                          <p className="text-caption text-muted-foreground">
                            Cooked with your substitution
                            {recipe.substitutions.length > 1 ? 's' : ''}:{' '}
                            {recipe.substitutions
                              .map(
                                (substitution) =>
                                  `${substitution.from} → ${substitution.to}`,
                              )
                              .join(', ')}
                          </p>
                        ) : null}
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-7"
                            aria-label={`Decrease servings for ${recipe.title}`}
                            onClick={() => changeServings({ date: day.date, slot: slotOption.id }, -1)}
                          >
                            <Minus aria-hidden="true" />
                          </Button>
                          <span className="min-w-10 text-center text-caption text-ink">
                            {meal?.servings ?? 1} serv.
                          </span>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-7"
                            aria-label={`Increase servings for ${recipe.title}`}
                            onClick={() => changeServings({ date: day.date, slot: slotOption.id }, 1)}
                          >
                            <Plus aria-hidden="true" />
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {meal ? (
                            /* Jump straight into Cook With Me for this
                                meal — no manual lookup on the /cook
                                index. */
                            <Button
                              asChild
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-caption"
                            >
                              <Link to={`${ROUTES.cookIndex}/${meal.recipeId}`}>
                                <ChefHat aria-hidden="true" />
                                Cook
                              </Link>
                            </Button>
                          ) : null}
                          {isEaten ? (
                            <Badge variant="success">
                              <CheckCircle2 aria-hidden="true" />
                              Logged as eaten
                            </Badge>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-caption"
                              disabled={busyKey === `eat:${day.date}:${slotOption.id}`}
                              onClick={() =>
                                void confirmEaten(
                                  { date: day.date, slot: slotOption.id },
                                  recipe,
                                  meal?.servings ?? 1,
                                )
                              }
                            >
                              <Utensils aria-hidden="true" />
                              I ate this
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-caption"
                            onClick={() =>
                              setActiveCell({ date: day.date, slot: slotOption.id })
                            }
                          >
                            Replace
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-caption text-danger"
                            onClick={() => removeMeal({ date: day.date, slot: slotOption.id })}
                          >
                            <Trash2 aria-hidden="true" />
                            Remove
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="mt-1 h-7 w-full px-2 text-caption"
                        onClick={() => setActiveCell({ date: day.date, slot: slotOption.id })}
                      >
                        <Plus aria-hidden="true" />
                        Add meal
                      </Button>
                    )}

                    {isPickerOpen ? (
                      <div className="mt-2 space-y-1">
                        {recipes.length === 0 ? (
                          <p className="text-caption text-muted-foreground">
                            Save a recipe first, then add it here.
                          </p>
                        ) : (
                          <select
                            aria-label={`Choose a recipe for ${slotOption.label} on ${formatDay(day.date)}`}
                            className="h-8 w-full rounded-md border border-input bg-white px-2 text-caption text-ink"
                            defaultValue=""
                            onChange={(event) => {
                              const selected = recipes.find(
                                (candidate) => candidate.id === event.target.value,
                              )
                              if (selected) {
                                assignRecipe({ date: day.date, slot: slotOption.id }, selected)
                              }
                            }}
                          >
                            <option value="" disabled>
                              Choose recipe…
                            </option>
                            {recipes.map((candidate) => (
                              <option key={candidate.id} value={candidate.id}>
                                {candidate.title}
                              </option>
                            ))}
                          </select>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-caption"
                          onClick={() => setActiveCell(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">
          <CalendarDays aria-hidden="true" />
          {recipes.length} saved recipe(s) available
        </Badge>
        {lastSource ? (
          <Badge variant={lastSource === 'fallback' ? 'warning' : 'success'}>
            <Sparkles aria-hidden="true" />
            Last generated:{' '}
            {lastSource === 'fallback'
              ? 'BiteWise library fallback'
              : `AI-assisted (${lastSource === 'groq' ? 'Groq' : 'Gemini'})`}
          </Badge>
        ) : null}
      </div>

      <MealPlanGeneratorForm
        startDate={weekStart}
        onSubmit={(input) => void generate(input)}
        isGenerating={generating}
      />
    </section>
  )
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-caption text-subtle">{label}</p>
        <p className="mt-1 text-number-md text-ink">{value}</p>
      </CardContent>
    </Card>
  )
}
