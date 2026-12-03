import {
  Flame,
  Leaf,
  LoaderCircle,
  Plus,
  Target,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { INGREDIENTS, type IngredientCategory } from '@shared/ingredient-data'
import { MEAL_SLOT_LABELS } from '@shared/registries'
import {
  addDaysIso,
  buildDailyNutritionHistory,
  computeManualPortion,
  computeRecipePortion,
  nutritionProgress,
  summariseFoodLogs,
} from '@shared/food-log'
import {
  ACTIVITY_LEVELS,
  calculateNutritionTargets,
  FOOD_LOG_DATA_SOURCE,
  FOOD_LOG_SLOTS,
  FOOD_PORTION_UNITS,
  NUTRITION_ESTIMATE_DISCLAIMER,
  NUTRITION_GOALS,
  type ActivityLevel,
  type NutritionGoal as NutritionGoalChoice,
  type NutritionProfileInput,
  type NutritionSex,
} from '@shared/nutrition-targets'

import { AppHeroHeader } from '@/components/common/app-hero-header'
import { FoodImage } from '@/components/common/food-image'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/auth/auth-context'
import { CalorieRing } from './calorie-ring'
import { loadRecipes } from '@/services/recipe-store'
import {
  deleteFoodLog,
  loadFoodLogs,
  loadNutritionGoal,
  logManualFood,
  logRecipeMeal,
  saveNutritionGoal,
  targetsFromGoal,
} from '@/services/nutrition-service'
import type { FoodLogDocument, NutritionGoalDocument } from '@/types/firestore'
import type { MealSlot } from '@shared/types'
import type { RecipeRecord } from '@/types/recipe'

const HISTORY_DAYS = 14

/** Brand palette for the history chart (2026-12 bold redesign). */
const CHART_BAR = '#D02F2C'
const CHART_TODAY = '#E89A0C'
const CHART_TARGET = '#173F2E'
const CHART_GRID = '#DDE5DC'

const CATEGORY_LABELS: Record<IngredientCategory, string> = {
  protein: 'Proteins',
  grain: 'Grains & noodles',
  vegetable: 'Vegetables',
  fruit: 'Fruits',
  dairy: 'Dairy',
  legume: 'Legumes & nuts',
  pantry: 'Pantry',
  condiment: 'Condiments & sauces',
  herb: 'Herbs & aromatics',
}

const CATEGORY_ORDER: IngredientCategory[] = [
  'protein',
  'grain',
  'vegetable',
  'fruit',
  'dairy',
  'legume',
  'pantry',
  'condiment',
  'herb',
]

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function formatDay(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

interface ProfileForm {
  sex: NutritionSex
  age: string
  heightCm: string
  weightKg: string
  activityLevel: ActivityLevel
  goal: NutritionGoalChoice
}

const DEFAULT_PROFILE_FORM: ProfileForm = {
  sex: 'male',
  age: '30',
  heightCm: '170',
  weightKg: '70',
  activityLevel: 'sedentary',
  goal: 'maintain',
}

export default function NutritionPage() {
  const { user, guestData, refreshGuestData } = useAuth()
  const store = useMemo(() => ({ user, guestData }), [user, guestData])

  const [goal, setGoal] = useState<NutritionGoalDocument | null>(null)
  const [logs, setLogs] = useState<FoodLogDocument[]>([])
  const [recipes, setRecipes] = useState<RecipeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busyKey, setBusyKey] = useState<string | null>(null)

  const [profileForm, setProfileForm] = useState<ProfileForm>(DEFAULT_PROFILE_FORM)
  const [foodForm, setFoodForm] = useState({
    foodId: INGREDIENTS[0]?.id ?? '',
    quantity: '100',
    unit: 'g',
    mealSlot: 'lunch' as MealSlot,
    date: todayIso(),
  })
  const [recipeForm, setRecipeForm] = useState({
    recipeId: '',
    portions: '1',
    mealSlot: 'dinner' as MealSlot,
    date: todayIso(),
  })

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const today = todayIso()
      const [storedGoal, storedLogs, storedRecipes] = await Promise.all([
        loadNutritionGoal(store),
        loadFoodLogs(store, addDaysIso(today, -(HISTORY_DAYS - 1)), today),
        loadRecipes(store),
      ])
      setGoal(storedGoal)
      setLogs(storedLogs)
      setRecipes(storedRecipes)
      if (storedGoal?.profile) {
        setProfileForm({
          sex: storedGoal.profile.sex,
          age: String(storedGoal.profile.age),
          heightCm: String(storedGoal.profile.heightCm),
          weightKg: String(storedGoal.profile.weightKg),
          activityLevel: storedGoal.profile.activityLevel,
          goal: storedGoal.profile.goal,
        })
      }
    } catch {
      setError('Nutrition records could not be loaded. Please refresh and try again.')
    } finally {
      setLoading(false)
    }
  }, [store])

  useEffect(() => {
    const load = async () => {
      await refresh()
    }
    void load()
  }, [refresh])

  const targets = useMemo(() => targetsFromGoal(goal), [goal])

  const todayTotals = useMemo(() => {
    const today = todayIso()
    return summariseFoodLogs(logs.filter((log) => log.date === today))
  }, [logs])

  const progress = useMemo(
    () =>
      targets
        ? nutritionProgress(todayTotals, targets)
        : null,
    [todayTotals, targets],
  )

  const portionPreview = useMemo(() => {
    const quantity = Number(foodForm.quantity)
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return null
    }
    return computeManualPortion(foodForm.foodId, quantity, foodForm.unit)
  }, [foodForm])

  const selectedRecipe = useMemo(() => {
    const effectiveId =
      recipeForm.recipeId && recipes.some((recipe) => recipe.id === recipeForm.recipeId)
        ? recipeForm.recipeId
        : recipes[0]?.id ?? ''
    return recipes.find((recipe) => recipe.id === effectiveId) ?? null
  }, [recipes, recipeForm.recipeId])

  const recipePreview = useMemo(() => {
    const portions = Number(recipeForm.portions)
    if (!selectedRecipe || !Number.isFinite(portions) || portions <= 0) {
      return null
    }
    return computeRecipePortion(
      {
        calories: selectedRecipe.calories,
        protein: selectedRecipe.protein,
        carbs: selectedRecipe.carbs,
        fat: selectedRecipe.fat,
      },
      portions,
    )
  }, [selectedRecipe, recipeForm.portions])

  const historyByDate = useMemo(() => {
    const groups = new Map<string, FoodLogDocument[]>()
    for (const log of logs) {
      const existing = groups.get(log.date)
      if (existing) {
        existing.push(log)
      } else {
        groups.set(log.date, [log])
      }
    }
    return Array.from(groups.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1))
  }, [logs])

  const historyTrend = useMemo(
    () => buildDailyNutritionHistory(logs, HISTORY_DAYS, todayIso()),
    [logs],
  )

  const saveProfile = async () => {
    const age = Number(profileForm.age)
    const heightCm = Number(profileForm.heightCm)
    const weightKg = Number(profileForm.weightKg)
    if (!Number.isFinite(age) || !Number.isFinite(heightCm) || !Number.isFinite(weightKg)) {
      setError('Age, height and weight must be numbers.')
      return
    }
    const profile: NutritionProfileInput = {
      sex: profileForm.sex,
      age,
      heightCm,
      weightKg,
      activityLevel: profileForm.activityLevel,
      goal: profileForm.goal,
    }
    setBusyKey('profile')
    setError(null)
    setNotice(null)
    try {
      const saved = await saveNutritionGoal(store, { profile })
      setGoal(saved)
      if (!user) {
        refreshGuestData()
      }
      setNotice(
        `Daily target saved: about ${saved.dailyCalories} kcal with ${saved.dailyProtein} g protein, ${saved.dailyCarbs} g carbs and ${saved.dailyFat} g fat.`,
      )
    } catch {
      setError('The nutrition goal could not be saved. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  const addManualFood = async () => {
    const quantity = Number(foodForm.quantity)
    if (!foodForm.foodId || !Number.isFinite(quantity) || quantity <= 0) {
      setError('Choose a food and enter a portion greater than zero.')
      return
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(foodForm.date)) {
      setError('Choose a valid date for the food log.')
      return
    }
    setBusyKey('manual')
    setError(null)
    setNotice(null)
    try {
      const result = await logManualFood(store, {
        date: foodForm.date,
        mealSlot: foodForm.mealSlot,
        foodId: foodForm.foodId,
        quantity,
        unit: foodForm.unit,
      })
      if (result.status === 'unknown-food' || !result.log) {
        setError('That food is not in the reference catalogue, so it cannot be logged.')
        return
      }
      setLogs((previous) => [result.log as FoodLogDocument, ...previous])
      if (!user) {
        refreshGuestData()
      }
      setNotice(`${result.log.description} logged. About ${result.log.calories} kcal.`)
    } catch {
      setError('The food could not be logged. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  const addRecipeMeal = async () => {
    const portions = Number(recipeForm.portions)
    if (!selectedRecipe) {
      setError('Choose a saved recipe to log.')
      return
    }
    if (!Number.isFinite(portions) || portions <= 0) {
      setError('Enter a number of portions greater than zero.')
      return
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(recipeForm.date)) {
      setError('Choose a valid date for the food log.')
      return
    }
    setBusyKey('recipe')
    setError(null)
    setNotice(null)
    try {
      const result = await logRecipeMeal(store, {
        date: recipeForm.date,
        mealSlot: recipeForm.mealSlot,
        recipe: {
          recipeId: selectedRecipe.id,
          recipeTitle: selectedRecipe.title,
          servingsPerRecipe: selectedRecipe.servings,
          perServing: {
            calories: selectedRecipe.calories,
            protein: selectedRecipe.protein,
            carbs: selectedRecipe.carbs,
            fat: selectedRecipe.fat,
          },
        },
        portions,
      })
      if (result.status === 'duplicate') {
        setNotice(
          `${selectedRecipe.title} is already logged for that meal, so it was not added again.`,
        )
        return
      }
      setLogs((previous) => [result.log as FoodLogDocument, ...previous])
      if (!user) {
        refreshGuestData()
      }
      setNotice(`${selectedRecipe.title} logged. About ${result.log?.calories} kcal.`)
    } catch {
      setError('The recipe meal could not be logged. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  const removeLog = async (log: FoodLogDocument) => {
    setBusyKey(`delete:${log.id}`)
    setError(null)
    setNotice(null)
    try {
      await deleteFoodLog(store, log.id)
      setLogs((previous) => previous.filter((candidate) => candidate.id !== log.id))
      if (!user) {
        refreshGuestData()
      }
      setNotice('Food log entry removed.')
    } catch {
      setError('The food log entry could not be removed. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  if (loading) {
    return (
      <section>
        <AppHeroHeader
          eyebrow="Nutrition tracker"
          title="Nutrition tracker"
          description="Log what you actually ate and track calories and macros against estimated targets."
        />
        <Card>
          <CardContent className="flex items-center gap-3 py-10 text-body-sm text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            Loading your nutrition records…
          </CardContent>
        </Card>
      </section>
    )
  }

  const selectClassName =
    'h-10 w-full rounded-lg border border-input bg-white px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

  return (
    <section className="space-y-6">
      <AppHeroHeader
        eyebrow="Nutrition tracker"
        title="Nutrition tracker"
        description="Log what you actually ate and track calories and macros. Values are estimates from BiteWise reference data. Planned meals are only logged when you confirm them."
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

      {/* ---------- Today: daily progress hero ---------- */}
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-chilli-50 text-chilli-600">
              <Flame className="size-4" aria-hidden="true" />
            </span>
            Today
          </CardTitle>
          <CardDescription>{formatDay(todayIso())}. From confirmed logs only.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
            <CalorieRing
              percent={progress?.caloriesPercent ?? 0}
              value={
                progress && targets
                  ? `${todayTotals.calories} / ${targets.calories}`
                  : `${todayTotals.calories}`
              }
            />
            <div className="w-full flex-1 space-y-4">
              {progress && targets ? (
                <>
                  <div className="space-y-3">
                    <MacroBar
                      label="Protein"
                      value={todayTotals.protein}
                      target={targets.proteinGrams}
                      percent={progress.proteinPercent}
                      fillClass="bg-chilli-600"
                    />
                    <MacroBar
                      label="Carbs"
                      value={todayTotals.carbs}
                      target={targets.carbGrams}
                      percent={progress.carbsPercent}
                      fillClass="bg-turmeric-500"
                    />
                    <MacroBar
                      label="Fat"
                      value={todayTotals.fat}
                      target={targets.fatGrams}
                      percent={progress.fatPercent}
                      fillClass="bg-forest"
                    />
                  </div>
                  <p className="text-caption text-muted-foreground">
                    {progress.caloriesStatus === 'under'
                      ? 'You are below your estimated calorie target so far today.'
                      : progress.caloriesStatus === 'within'
                        ? 'You are within your estimated calorie target today.'
                        : 'You are above your estimated calorie target today.'}
                  </p>
                </>
              ) : todayTotals.entryCount > 0 ? (
                <p className="py-2 text-center text-body-sm text-muted-foreground sm:text-left">
                  {todayTotals.calories} kcal logged today. Set a daily target below to see
                  progress.
                </p>
              ) : (
                <p className="py-2 text-center text-body-sm text-muted-foreground sm:text-left">
                  Nothing logged today yet. Log a food or confirm a meal below.
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ---------- Targets & profile ---------- */}
      <Card className="rounded-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <IconBadge>
              <Target className="size-4" aria-hidden="true" />
            </IconBadge>
            Daily targets
          </CardTitle>
          <CardDescription>
            Estimated with the Mifflin-St Jeor formula from your profile.
          </CardDescription>
        </CardHeader>
          <CardContent className="space-y-4">
            {targets ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <SummaryTile label="Calories" value={`${targets.calories} kcal`} />
                <SummaryTile label="Protein" value={`${targets.proteinGrams} g`} />
                <SummaryTile label="Carbs" value={`${targets.carbGrams} g`} />
                <SummaryTile label="Fat" value={`${targets.fatGrams} g`} />
              </div>
            ) : (
              <p className="py-2 text-center text-body-sm text-muted-foreground">
                No daily target yet. Fill in your profile below to get an estimate.
              </p>
            )}
            <p className="text-caption text-muted-foreground">{NUTRITION_ESTIMATE_DISCLAIMER}</p>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-body-sm font-medium text-ink">
                Sex
                <select
                  className={selectClassName}
                  value={profileForm.sex}
                  onChange={(event) =>
                    setProfileForm((form) => ({
                      ...form,
                      sex: event.target.value as NutritionSex,
                    }))
                  }
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </label>
              <label className="space-y-1 text-body-sm font-medium text-ink">
                Age (years)
                <Input
                  type="number"
                  min={15}
                  max={90}
                  value={profileForm.age}
                  onChange={(event) =>
                    setProfileForm((form) => ({ ...form, age: event.target.value }))
                  }
                />
              </label>
              <label className="space-y-1 text-body-sm font-medium text-ink">
                Height (cm)
                <Input
                  type="number"
                  min={120}
                  max={220}
                  value={profileForm.heightCm}
                  onChange={(event) =>
                    setProfileForm((form) => ({ ...form, heightCm: event.target.value }))
                  }
                />
              </label>
              <label className="space-y-1 text-body-sm font-medium text-ink">
                Weight (kg)
                <Input
                  type="number"
                  min={30}
                  max={200}
                  value={profileForm.weightKg}
                  onChange={(event) =>
                    setProfileForm((form) => ({ ...form, weightKg: event.target.value }))
                  }
                />
              </label>
              <label className="space-y-1 text-body-sm font-medium text-ink">
                Activity level
                <select
                  className={selectClassName}
                  value={profileForm.activityLevel}
                  onChange={(event) =>
                    setProfileForm((form) => ({
                      ...form,
                      activityLevel: event.target.value as ActivityLevel,
                    }))
                  }
                >
                  {ACTIVITY_LEVELS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-body-sm font-medium text-ink">
                Goal
                <select
                  className={selectClassName}
                  value={profileForm.goal}
                  onChange={(event) =>
                    setProfileForm((form) => ({
                      ...form,
                      goal: event.target.value as NutritionGoalChoice,
                    }))
                  }
                >
                  {NUTRITION_GOALS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <PreviewTargets form={profileForm} />

            <Button
              type="button"
              onClick={() => void saveProfile()}
              disabled={busyKey === 'profile'}
            >
              {busyKey === 'profile' ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              {targets ? 'Update daily target' : 'Save daily target'}
            </Button>
          </CardContent>
        </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* ---------- Manual food logging ---------- */}
        <Card className="rounded-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5">
              <IconBadge>
                <Leaf className="size-4" aria-hidden="true" />
              </IconBadge>
              Log a food
            </CardTitle>
            <CardDescription>
              Choose a reference food, set the portion and check the estimate before adding.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-body-sm font-medium text-ink">
                Food
                <select
                  className={selectClassName}
                  value={foodForm.foodId}
                  onChange={(event) =>
                    setFoodForm((form) => ({ ...form, foodId: event.target.value }))
                  }
                >
                  {CATEGORY_ORDER.map((category) => {
                    const items = INGREDIENTS.filter(
                      (ingredient) => ingredient.category === category,
                    )
                    if (items.length === 0) {
                      return null
                    }
                    return (
                      <optgroup key={category} label={CATEGORY_LABELS[category]}>
                        {items.map((ingredient) => (
                          <option key={ingredient.id} value={ingredient.id}>
                            {ingredient.displayName}
                          </option>
                        ))}
                      </optgroup>
                    )
                  })}
                </select>
              </label>
              <label className="space-y-1 text-body-sm font-medium text-ink">
                Meal
                <select
                  className={selectClassName}
                  value={foodForm.mealSlot}
                  onChange={(event) =>
                    setFoodForm((form) => ({
                      ...form,
                      mealSlot: event.target.value as MealSlot,
                    }))
                  }
                >
                  {FOOD_LOG_SLOTS.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-body-sm font-medium text-ink">
                Quantity
                <Input
                  type="number"
                  min={0}
                  step="any"
                  value={foodForm.quantity}
                  onChange={(event) =>
                    setFoodForm((form) => ({ ...form, quantity: event.target.value }))
                  }
                />
              </label>
              <label className="space-y-1 text-body-sm font-medium text-ink">
                Unit
                <select
                  className={selectClassName}
                  value={foodForm.unit}
                  onChange={(event) =>
                    setFoodForm((form) => ({ ...form, unit: event.target.value }))
                  }
                >
                  {FOOD_PORTION_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-body-sm font-medium text-ink">
                Date
                <Input
                  type="date"
                  value={foodForm.date}
                  onChange={(event) =>
                    setFoodForm((form) => ({ ...form, date: event.target.value }))
                  }
                />
              </label>
            </div>

            {portionPreview?.found ? (
              <div className="rounded-xl border border-border-soft bg-canvas p-3">
                <p className="text-body-sm font-medium text-ink">
                  {portionPreview.displayName} · {portionPreview.calories} kcal
                </p>
                <p className="text-caption text-muted-foreground">
                  {portionPreview.grams} g · protein {portionPreview.protein} g · carbs{' '}
                  {portionPreview.carbs} g · fat {portionPreview.fat} g
                </p>
                {portionPreview.estimated ? (
                  <p className="mt-1 text-caption text-warning">
                    That unit is not exact for this food, so a typical amount was used.
                  </p>
                ) : null}
              </div>
            ) : null}

            <Button
              type="button"
              variant="chilli"
              onClick={() => void addManualFood()}
              disabled={busyKey === 'manual'}
            >
              {busyKey === 'manual' ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="size-4" aria-hidden="true" />
              )}
              Add to food log
            </Button>
            <p className="text-caption text-muted-foreground">{FOOD_LOG_DATA_SOURCE}</p>
          </CardContent>
        </Card>

        {/* ---------- Log from saved recipes ---------- */}
        <Card className="rounded-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5">
              <IconBadge>
                <Leaf className="size-4" aria-hidden="true" />
              </IconBadge>
              Log a saved recipe
            </CardTitle>
            <CardDescription>
              Add a meal you cooked. The same recipe on the same day and meal is not logged twice.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {recipes.length === 0 ? (
              <p className="py-2 text-center text-body-sm text-muted-foreground">
                No saved recipes yet. Generate or save a recipe first.
              </p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-body-sm font-medium text-ink">
                    Recipe
                    <select
                      className={selectClassName}
                      value={selectedRecipe?.id ?? ''}
                      onChange={(event) =>
                        setRecipeForm((form) => ({ ...form, recipeId: event.target.value }))
                      }
                    >
                      {recipes.map((recipe) => (
                        <option key={recipe.id} value={recipe.id}>
                          {recipe.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-body-sm font-medium text-ink">
                    Meal
                    <select
                      className={selectClassName}
                      value={recipeForm.mealSlot}
                      onChange={(event) =>
                        setRecipeForm((form) => ({
                          ...form,
                          mealSlot: event.target.value as MealSlot,
                        }))
                      }
                    >
                      {FOOD_LOG_SLOTS.map((slot) => (
                        <option key={slot.id} value={slot.id}>
                          {slot.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-body-sm font-medium text-ink">
                    Portions (servings eaten)
                    <Input
                      type="number"
                      min={0.5}
                      step={0.5}
                      value={recipeForm.portions}
                      onChange={(event) =>
                        setRecipeForm((form) => ({ ...form, portions: event.target.value }))
                      }
                    />
                  </label>
                  <label className="space-y-1 text-body-sm font-medium text-ink">
                    Date
                    <Input
                      type="date"
                      value={recipeForm.date}
                      onChange={(event) =>
                        setRecipeForm((form) => ({ ...form, date: event.target.value }))
                      }
                    />
                  </label>
                </div>

                {recipePreview && selectedRecipe ? (
                  <div className="flex items-center gap-3 rounded-xl border border-border-soft bg-canvas p-3">
                    <FoodImage
                      recipeName={selectedRecipe.title}
                      alt={`${selectedRecipe.title}, a reference photograph of the dish`}
                      className="size-16 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0">
                      <p className="text-body-sm font-medium text-ink">
                        {selectedRecipe.title} · {recipePreview.calories} kcal
                      </p>
                      <p className="text-caption text-muted-foreground">
                        protein {recipePreview.protein} g · carbs {recipePreview.carbs} g · fat{' '}
                        {recipePreview.fat} g
                      </p>
                    </div>
                  </div>
                ) : null}

                <Button
                  type="button"
                  variant="chilli"
                  onClick={() => void addRecipeMeal()}
                  disabled={busyKey === 'recipe'}
                >
                  {busyKey === 'recipe' ? (
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <UtensilsCrossed className="size-4" aria-hidden="true" />
                  )}
                  Log this meal
                </Button>
                <p className="text-caption text-muted-foreground">
                  Recipe nutrition was estimated from reference ingredient data when the recipe was
                  saved.
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ---------- History ---------- */}
      <Card className="rounded-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <IconBadge>
              <Leaf className="size-4" aria-hidden="true" />
            </IconBadge>
            Nutrition history
          </CardTitle>
          <CardDescription>
            Confirmed food logs from the last {HISTORY_DAYS} days.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {historyByDate.length === 0 ? (
            <p className="py-6 text-center text-body-sm text-muted-foreground">
              No food logs yet. Nothing is ever logged automatically, so add your first entry above.
            </p>
          ) : (
            <>
              <p className="text-caption font-semibold uppercase tracking-wide text-subtle">
                Calories logged per day
              </p>
              <div
                className="mt-2 h-56 w-full"
                role="img"
                aria-label={`Bar chart of calories logged per day for the last ${HISTORY_DAYS} days`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={historyTrend} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                    <CartesianGrid stroke={CHART_GRID} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(value: string) => formatDay(value).split(' ')[0]}
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={44} />
                    <Tooltip
                      labelFormatter={(label) => formatDay(String(label))}
                      formatter={(value) => [`${value} kcal`, 'Logged']}
                    />
                    {targets ? (
                      <ReferenceLine
                        y={targets.calories}
                        stroke={CHART_TARGET}
                        strokeDasharray="6 4"
                      />
                    ) : null}
                    <Bar dataKey="calories" name="Logged" fill={CHART_BAR} radius={[4, 4, 0, 0]}>
                      {historyTrend.map((day, index) => (
                        <Cell
                          key={day.date}
                          fill={index === historyTrend.length - 1 ? CHART_TODAY : CHART_BAR}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <ul className="divide-y divide-border-soft">
              {historyByDate.map(([date, dayLogs]) => {
                const dayTotals = summariseFoodLogs(dayLogs)
                return (
                  <li key={date} className="py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-body-sm font-semibold text-ink">{formatDay(date)}</p>
                      <p className="text-caption text-muted-foreground">
                        {dayTotals.calories} kcal · protein {dayTotals.protein} g · carbs{' '}
                        {dayTotals.carbs} g · fat {dayTotals.fat} g
                      </p>
                    </div>
                    <ul className="mt-2 space-y-1.5">
                      {dayLogs.map((log) => (
                        <li
                          key={log.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-soft bg-surface p-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-body-sm text-ink">{log.description}</p>
                            <p className="text-caption text-muted-foreground">
                              {MEAL_SLOT_LABELS[log.mealSlot]} · {log.calories} kcal
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="size-8 text-danger"
                              aria-label={`Remove ${log.description} from the food log`}
                              disabled={busyKey === `delete:${log.id}`}
                              onClick={() => void removeLog(log)}
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </li>
                )
              })}
              </ul>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  )
}

function PreviewTargets({ form }: { form: ProfileForm }) {
  const age = Number(form.age)
  const heightCm = Number(form.heightCm)
  const weightKg = Number(form.weightKg)
  if (!Number.isFinite(age) || !Number.isFinite(heightCm) || !Number.isFinite(weightKg)) {
    return null
  }
  const targets = calculateNutritionTargets({
    sex: form.sex,
    age,
    heightCm,
    weightKg,
    activityLevel: form.activityLevel,
    goal: form.goal,
  })
  return (
    <p className="text-caption text-muted-foreground">
      Preview: about {targets.calories} kcal · protein {targets.proteinGrams} g · carbs{' '}
      {targets.carbGrams} g · fat {targets.fatGrams} g
    </p>
  )
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border-soft bg-canvas p-3">
      <p className="text-caption text-subtle">{label}</p>
      <p className="mt-1 text-number-md text-ink">{value}</p>
    </div>
  )
}

/** Icon in a soft badge, used beside every section heading. */
function IconBadge({ children }: { children: ReactNode }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-900">
      {children}
    </span>
  )
}

function MacroBar({
  label,
  value,
  target,
  percent,
  fillClass,
}: {
  label: string
  value: number
  target: number
  percent: number
  fillClass: string
}) {
  const clamped = Math.min(100, Math.max(0, percent))
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-caption font-medium text-ink">{label}</p>
        <p className="text-caption text-muted-foreground">
          {value} / {target} g · {percent.toFixed(0)}% of target
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={`${label} progress`}
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1 h-2.5 rounded-full bg-primary-100"
      >
        <div className={`h-2.5 rounded-full ${fillClass}`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  )
}
