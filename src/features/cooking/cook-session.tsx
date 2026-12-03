import { Check, ChefHat, Circle, LoaderCircle } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '@/auth/auth-context'
import { ROUTES } from '@/app/routes'
import { MEAL_SLOT_LABELS, MEAL_SLOTS } from '@shared/registries'
import {
  buildMeasureGuide,
  stepCookingTips,
  stepImpliedMinutes,
  stripStepNumbering,
} from '@shared/guided-cooking'
import { FoodImage } from '@/components/common/food-image'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  createCookingSession,
  loadCookingSession,
  saveCookingSession,
  type CookingSessionRecord,
} from '@/services/cooking-session-service'
import { logRecipeMeal } from '@/services/nutrition-service'
import { findRecipe } from '@/services/recipe-store'
import type { MealSlot } from '@shared/types'
import type { RecipeRecord } from '@/types/recipe'

import { CookTimer } from './cook-timer'

type StepViewMode = 'guided' | 'list'

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Cook With Me session for one saved recipe.
 * Step progress and the ingredient checklist persist (guest storage or
 * Firestore); the timer does not. Guided mode focuses one step at a
 * time with prev/next navigation (arrow keys work too); the full list
 * stays one tap away.
 */
export function CookSession({ recipeId }: { recipeId: string }) {
  const { user, guestData, refreshGuestData } = useAuth()
  const storeUser = { user, guestData }

  const [recipe, setRecipe] = useState<RecipeRecord | null>(null)
  const [session, setSession] = useState<CookingSessionRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [completedBanner, setCompletedBanner] = useState(false)
  const [viewMode, setViewMode] = useState<StepViewMode>('guided')
  const [logNotice, setLogNotice] = useState<string | null>(null)
  const [logBusy, setLogBusy] = useState(false)
  const [logSlot, setLogSlot] = useState<MealSlot>('dinner')
  const [logPortions, setLogPortions] = useState(1)

  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      try {
        const loadedRecipe = await findRecipe(storeUser, recipeId)
        if (cancelled) {
          return
        }
        if (!loadedRecipe) {
          setRecipe(null)
          setLoading(false)
          return
        }
        setRecipe(loadedRecipe)
        const existing = await loadCookingSession(storeUser, recipeId)
        if (!cancelled) {
          const loaded = existing ?? createCookingSession(recipeId)
          // Clamp against a recipe whose step count changed since the
          // session was saved.
          loaded.currentStepIndex = Math.min(
            Math.max(0, loaded.currentStepIndex),
            Math.max(0, loadedRecipe.steps.length - 1),
          )
          setSession(loaded)
        }
      } catch {
        if (!cancelled) {
          setError('Could not load the recipe for this cooking session.')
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipeId, user, guestData])

  const persist = useCallback(
    async (next: CookingSessionRecord) => {
      setSession(next)
      try {
        await saveCookingSession(storeUser, next)
        refreshGuestData()
      } catch {
        setError('Progress could not be saved. It will be lost if you leave this page.')
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, guestData],
  )

  const totalSteps = recipe?.steps.length ?? 0
  const focusedIndex = session
    ? Math.min(Math.max(0, session.currentStepIndex), Math.max(0, totalSteps - 1))
    : 0
  const doneCount = session?.completedSteps.length ?? 0
  const isComplete = totalSteps > 0 && doneCount === totalSteps

  const goToStep = (index: number) => {
    if (!session || totalSteps === 0) {
      return
    }
    const clamped = Math.min(Math.max(0, index), totalSteps - 1)
    if (clamped === session.currentStepIndex) {
      return
    }
    void persist({ ...session, currentStepIndex: clamped, updatedAt: new Date().toISOString() })
  }

  const markDoneAndAdvance = () => {
    if (!session || totalSteps === 0) {
      return
    }
    const index = focusedIndex
    const completedSteps = session.completedSteps.includes(index)
      ? session.completedSteps
      : [...session.completedSteps, index]
    const sorted = [...completedSteps].sort((a, b) => a - b)
    const nowComplete = sorted.length === totalSteps
    const nextIndex = Math.min(index + 1, totalSteps - 1)
    void persist({
      ...session,
      completedSteps: sorted,
      currentStepIndex: nowComplete ? index : nextIndex,
      completedAt: nowComplete ? new Date().toISOString() : null,
      updatedAt: new Date().toISOString(),
    })
    setCompletedBanner(nowComplete)
  }

  const toggleStep = async (stepIndex: number) => {
    if (!session) {
      return
    }
    const alreadyDone = session.completedSteps.includes(stepIndex)
    const completedSteps = alreadyDone
      ? session.completedSteps.filter((s) => s !== stepIndex)
      : [...session.completedSteps, stepIndex]
    const now = new Date().toISOString()
    const nowComplete = recipe ? completedSteps.length === recipe.steps.length : false
    await persist({
      ...session,
      completedSteps: [...completedSteps].sort((a, b) => a - b),
      currentStepIndex: Math.min(
        completedSteps.length,
        recipe ? recipe.steps.length - 1 : 0,
      ),
      completedAt: nowComplete ? now : null,
      updatedAt: now,
    })
    setCompletedBanner(nowComplete)
  }

  const toggleIngredient = (name: string) => {
    if (!session) {
      return
    }
    const current = session.checkedIngredients ?? []
    const checked = current.includes(name)
      ? current.filter((n) => n !== name)
      : [...current, name]
    void persist({
      ...session,
      checkedIngredients: checked,
      updatedAt: new Date().toISOString(),
    })
  }

  // Keyboard support for guided navigation: → behaves exactly like the
  // Next button (marks the step done so the progress bar stays in sync),
  // ← behaves like Previous. Skipped while typing in inputs so arrow
  // keys keep working inside the timer and "log this meal" form.
  useEffect(() => {
    if (viewMode !== 'guided' || isComplete || totalSteps <= 1) {
      return
    }
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) {
        return
      }
      if (event.key === 'ArrowRight') {
        markDoneAndAdvance()
      } else if (event.key === 'ArrowLeft') {
        goToStep(focusedIndex - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, focusedIndex, isComplete, totalSteps, session])

  /** Explicit "log this meal" confirmation. The existing food-log flow. */
  const logMeal = async () => {
    if (!recipe) {
      return
    }
    setLogBusy(true)
    setLogNotice(null)
    setError(null)
    try {
      const result = await logRecipeMeal(storeUser, {
        date: todayIso(),
        mealSlot: logSlot,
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
        portions: logPortions,
      })
      if (!user) {
        refreshGuestData()
      }
      setLogNotice(
        result.status === 'duplicate'
          ? `${recipe.title} is already logged for that ${MEAL_SLOT_LABELS[logSlot].toLowerCase()}. It was not added twice.`
          : `${recipe.title} logged as eaten. About ${result.log?.calories ?? 0} kcal added to your food log.`,
      )
    } catch {
      setError('The meal could not be logged. Please try again.')
    } finally {
      setLogBusy(false)
    }
  }

  if (loading) {
    return (
      <Card className="rounded-2xl">
        <CardContent className="flex items-center gap-3 py-8">
          <LoaderCircle className="animate-spin text-primary-600" aria-hidden="true" />
          <p className="text-body-sm text-muted-foreground">Loading recipe…</p>
        </CardContent>
      </Card>
    )
  }

  if (error && !recipe) {
    return (
      <Card className="rounded-2xl">
        <CardContent className="py-8 text-center">
          <p role="alert" className="text-body-sm text-danger">
            {error}
          </p>
        </CardContent>
      </Card>
    )
  }

  if (!recipe) {
    return (
      <Card className="rounded-2xl">
        <CardContent className="space-y-2 py-8 text-center">
          <p className="text-body-sm text-muted-foreground">
            This recipe could not be found in your saved recipes. It may have been
            removed, or it was saved in a different session.
          </p>
          <p className="text-caption text-subtle">
            Generate and save a recipe first, then start Cook With Me from there.
          </p>
        </CardContent>
      </Card>
    )
  }

  const measureGuide = buildMeasureGuide(recipe.ingredients)
  const focusedStep = recipe.steps[focusedIndex] ?? ''
  const stepTips = stepCookingTips(focusedStep)
  const suggestedMinutes = stepImpliedMinutes(focusedStep)
  // Defensive: a stored session may predate the checklist field.
  const checkedIngredients = session?.checkedIngredients ?? []
  const checkedCount = checkedIngredients.length

  return (
    <div className="space-y-6">
      {/* Hero band: featured dish photo with the recipe facts in a white
          panel below it. */}
      <div className="overflow-hidden rounded-2xl border border-border-soft bg-surface shadow-card">
        <FoodImage
          recipeName={recipe.title}
          alt={`Photograph of ${recipe.title}`}
          className="h-44 w-full object-cover sm:h-56"
          eager
        />
        <div className="flex flex-wrap items-start justify-between gap-3 p-5">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 font-display text-h2 font-bold text-forest">
              <ChefHat className="size-6 shrink-0 text-chilli-600" aria-hidden="true" />
              <span className="min-w-0 break-words">{recipe.title}</span>
            </h2>
            <p className="mt-1 text-body-sm text-muted-foreground">
              {recipe.servings} servings · {recipe.prepTimeMinutes} min prep ·{' '}
              {recipe.cookTimeMinutes} min cook
            </p>
          </div>
          <Badge variant={isComplete ? 'success' : 'outline'} className="text-body-sm">
            {doneCount}/{recipe.steps.length} steps done
          </Badge>
        </div>
      </div>

      <Card className="rounded-2xl">
        <CardHeader className="gap-3">
          <CardTitle>Ingredients</CardTitle>
          <p className="text-caption text-muted-foreground">
            Tap each ingredient once you have it ready. The checklist is saved
            with your progress.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {recipe.ingredients.map((ingredient) => {
                const isChecked = checkedIngredients.includes(ingredient.name)
                return (
                  <li key={ingredient.name}>
                    <button
                      type="button"
                      onClick={() => toggleIngredient(ingredient.name)}
                      aria-pressed={isChecked}
                      className="flex w-full items-center gap-2 rounded-lg border border-transparent px-1.5 py-1 text-left transition-colors hover:bg-canvas"
                    >
                      <span
                        className={
                          isChecked
                            ? 'flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-white'
                            : 'flex size-5 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface text-subtle'
                        }
                        aria-hidden="true"
                      >
                        {isChecked ? <Check className="size-3.5" /> : null}
                      </span>
                      <span
                        className={
                          isChecked
                            ? 'text-body-sm text-muted-foreground line-through'
                            : 'text-body-sm text-ink'
                        }
                      >
                        {ingredient.name} · {ingredient.quantity} {ingredient.unit}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 text-caption text-subtle">
              {checkedCount} of {recipe.ingredients.length} gathered
            </p>
          </div>

          {error ? (
            <p role="alert" className="rounded-xl bg-warning-bg p-2 text-caption text-warning">
              {error}
            </p>
          ) : null}
          {completedBanner || isComplete ? (
            <div className="space-y-3 rounded-2xl border border-success/30 bg-success-bg p-4">
              <p className="text-body-sm text-success">
                All steps completed. Enjoy your meal!
              </p>
              {recipe.substitutions && recipe.substitutions.length > 0 ? (
                <p className="text-caption text-success">
                  Cooked with your substitution
                  {recipe.substitutions.length > 1 ? 's' : ''}:{' '}
                  {recipe.substitutions
                    .map((substitution) => `${substitution.from} → ${substitution.to}`)
                    .join(', ')}
                  .
                </p>
              ) : null}
              <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  void logMeal()
                }}
              >
                <label className="text-caption text-muted-foreground">
                  <span className="block">Meal slot</span>
                  <select
                    value={logSlot}
                    onChange={(event) => setLogSlot(event.target.value as MealSlot)}
                    className="mt-1 rounded-md border border-border-soft bg-surface px-2 py-1.5 text-body-sm text-ink"
                  >
                    {MEAL_SLOTS.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-caption text-muted-foreground">
                  <span className="block">Portions eaten</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    step={1}
                    value={logPortions}
                    onChange={(event) => {
                      const value = Number(event.target.value)
                      setLogPortions(Number.isFinite(value) ? Math.max(1, value) : 1)
                    }}
                    className="mt-1 w-20 rounded-md border border-border-soft bg-surface px-2 py-1.5 text-body-sm text-ink"
                  />
                </label>
                <Button type="submit" size="sm" variant="chilli" disabled={logBusy}>
                  Log this meal
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link to={ROUTES.nutrition}>Open the nutrition tracker</Link>
                </Button>
              </form>
              {logNotice ? (
                <p role="status" className="text-caption text-ink">
                  {logNotice}
                </p>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="rounded-2xl">
          <CardHeader className="gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Steps</CardTitle>
                <p className="text-body-sm text-muted-foreground">
                  {viewMode === 'guided'
                    ? 'One step at a time. Next completes the step; the → key does the same and ← goes back.'
                    : 'Tap a step to mark it done. Progress is saved automatically.'}
                </p>
              </div>
              <div className="flex gap-1.5" role="group" aria-label="Step view">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={viewMode === 'guided'}
                  onClick={() => setViewMode('guided')}
                  className={
                    viewMode === 'guided'
                      ? 'rounded-full bg-chilli-600 px-4 text-white shadow-card hover:bg-chilli-700'
                      : 'rounded-full bg-primary-50 px-4 text-primary-900 hover:bg-primary-100'
                  }
                >
                  Guided
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                  className={
                    viewMode === 'list'
                      ? 'rounded-full bg-chilli-600 px-4 text-white shadow-card hover:bg-chilli-700'
                      : 'rounded-full bg-primary-50 px-4 text-primary-900 hover:bg-primary-100'
                  }
                >
                  All steps
                </Button>
              </div>
            </div>
            {viewMode === 'guided' && totalSteps > 0 ? (
              /* Position-based progress: the bar follows the focused step,
                 advancing with Next/→ and receding with Previous/←. The
                 header badge keeps tracking completed steps. */
              <div
                role="progressbar"
                aria-label={`Guided step ${focusedIndex + 1} of ${totalSteps}`}
                aria-valuemin={0}
                aria-valuemax={totalSteps}
                aria-valuenow={focusedIndex + 1}
                className="h-2 overflow-hidden rounded-full bg-primary-100"
              >
                <div
                  className="h-full rounded-full bg-chilli-600 transition-all"
                  style={{ width: `${((focusedIndex + 1) / totalSteps) * 100}%` }}
                />
              </div>
            ) : null}
          </CardHeader>
          <CardContent>
            {viewMode === 'guided' && totalSteps > 0 ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-border-soft bg-canvas p-4 sm:p-5">
                  <p className="text-label text-muted-foreground">
                    Step {focusedIndex + 1} of {totalSteps}
                    {session?.completedSteps.includes(focusedIndex) ? ' · done' : ''}
                  </p>
                  <p className="mt-3 text-h4 text-ink">
                    <span
                      className="mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-turmeric-300 align-middle font-display text-h3 font-bold text-ink"
                    >
                      {focusedIndex + 1}.
                    </span>
                    {stripStepNumbering(focusedStep)}
                  </p>
                  {stepTips.length > 0 ? (
                    <div className="mt-3 space-y-1.5">
                      {stepTips.map((tip) => (
                        <p
                          key={tip}
                          className="rounded-xl border border-turmeric-200 bg-turmeric-100/70 p-2.5 text-caption text-turmeric-600"
                        >
                          {tip}
                        </p>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => goToStep(focusedIndex - 1)}
                    disabled={focusedIndex === 0}
                    className="min-h-11 rounded-full"
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant={isComplete ? 'secondary' : 'chilli'}
                    onClick={() => markDoneAndAdvance()}
                    disabled={isComplete}
                    className="min-h-11"
                  >
                    {focusedIndex === totalSteps - 1 ? 'Mark step done' : 'Next'}
                  </Button>
                </div>
              </div>
            ) : (
              <ol className="space-y-2">
                {recipe.steps.map((step, index) => {
                  const isDone = session?.completedSteps.includes(index) ?? false
                  return (
                    <li key={index}>
                      <button
                        type="button"
                        onClick={() => void toggleStep(index)}
                        aria-pressed={isDone}
                        className="flex w-full items-start gap-3 rounded-xl border border-border-soft bg-surface p-3 text-left transition-colors hover:bg-canvas"
                      >
                        <span
                          className={
                            isDone
                              ? 'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-success text-white'
                              : 'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface text-subtle'
                          }
                          aria-hidden="true"
                        >
                          {isDone ? <Check className="size-4" /> : <Circle className="size-2.5 fill-current" />}
                        </span>
                        <span
                          className={
                            isDone
                              ? 'text-body-sm text-muted-foreground line-through'
                              : 'text-body-sm text-ink'
                          }
                        >
                          <span className="mr-1 font-semibold">{index + 1}.</span>
                          {stripStepNumbering(step)}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <CookTimer suggestedMinutes={suggestedMinutes} />
          <div className="rounded-2xl border border-border-soft bg-canvas p-4 shadow-card">
            <h3 className="text-label text-ink">Measurement guide</h3>
            <p className="text-caption text-muted-foreground">
              Reference conversions from the trusted BiteWise catalogue. Estimates,
              not live data.
            </p>
            <ul className="mt-2 space-y-2">
              {measureGuide.map((entry) => (
                <li key={entry.name} className="text-caption text-muted-foreground">
                  <span className="font-medium text-ink">{entry.name}</span>
                  {!entry.inCatalogue ? (
                    <span> (not in the BiteWise catalogue)</span>
                  ) : (
                    <>
                      {entry.recipeGrams !== null ? (
                        <span>
                          {' '}
                          · {Math.round(entry.recipeGrams)} g for this recipe
                          {entry.estimated ? ' (estimate)' : ''}
                        </span>
                      ) : null}
                      {entry.conversions.length > 0 ? (
                        <span className="block">
                          {entry.conversions
                            .map(
                              (conversion) =>
                                `1 ${conversion.unit} ≈ ${Math.round(conversion.gramsPerUnit)} g`,
                            )
                            .join(' · ')}
                        </span>
                      ) : null}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
          {recipe.allergens.length > 0 ? (
            <div className="rounded-2xl border border-border-soft bg-canvas p-4 shadow-card">
              <h3 className="text-label text-ink">Allergens</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {recipe.allergens.map((allergen) => (
                  <Badge key={allergen} variant="warning">
                    {allergen}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
          <div className="rounded-2xl border border-border-soft bg-canvas p-4 shadow-card">
            <h3 className="text-label text-ink">Per serving</h3>
            <p className="mt-1 text-body-sm text-muted-foreground">
              {recipe.calories} kcal · {recipe.protein} g protein · RM{' '}
              {recipe.costPerServing.toFixed(2)}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
