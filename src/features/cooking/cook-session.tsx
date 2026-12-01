import { Check, ChefHat, Circle, LoaderCircle } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import { useAuth } from '@/auth/auth-context'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  createCookingSession,
  loadCookingSession,
  saveCookingSession,
  type CookingSessionRecord,
} from '@/services/cooking-session-service'
import { findRecipe } from '@/services/recipe-store'
import type { RecipeRecord } from '@/types/recipe'

import { CookTimer } from './cook-timer'

/**
 * Cook With Me session for one saved recipe.
 * Step progress persists (guest storage or Firestore); the timer does not.
 */
export function CookSession({ recipeId }: { recipeId: string }) {
  const { user, guestData, refreshGuestData } = useAuth()
  const storeUser = { user, guestData }

  const [recipe, setRecipe] = useState<RecipeRecord | null>(null)
  const [session, setSession] = useState<CookingSessionRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [completedBanner, setCompletedBanner] = useState(false)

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
          setSession(existing ?? createCookingSession(recipeId))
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
        setError('Progress could not be saved — it will be lost if you leave this page.')
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, guestData],
  )

  const toggleStep = async (stepIndex: number) => {
    if (!session) {
      return
    }
    const alreadyDone = session.completedSteps.includes(stepIndex)
    const completedSteps = alreadyDone
      ? session.completedSteps.filter((s) => s !== stepIndex)
      : [...session.completedSteps, stepIndex]
    const now = new Date().toISOString()
    const isComplete = recipe ? completedSteps.length === recipe.steps.length : false
    await persist({
      ...session,
      completedSteps: [...completedSteps].sort((a, b) => a - b),
      currentStepIndex: Math.min(
        completedSteps.length,
        recipe ? recipe.steps.length - 1 : 0,
      ),
      completedAt: isComplete ? now : null,
      updatedAt: now,
    })
    setCompletedBanner(isComplete)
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

  if (error && !recipe) {
    return (
      <Card>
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
      <Card>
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

  const doneCount = session?.completedSteps.length ?? 0
  const isComplete = doneCount === recipe.steps.length && recipe.steps.length > 0

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ChefHat className="size-5 text-primary-600" aria-hidden="true" />
                {recipe.title}
              </CardTitle>
              <p className="mt-1 text-body-sm text-muted-foreground">
                {recipe.servings} servings · {recipe.prepTimeMinutes} min prep ·{' '}
                {recipe.cookTimeMinutes} min cook
              </p>
            </div>
            <Badge variant={isComplete ? 'success' : 'outline'}>
              {doneCount}/{recipe.steps.length} steps done
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="text-label text-ink">Ingredients</h3>
            <ul className="mt-1 grid gap-1 sm:grid-cols-2">
              {recipe.ingredients.map((ingredient) => (
                <li key={ingredient.name} className="text-body-sm text-muted-foreground">
                  {ingredient.name} — {ingredient.quantity} {ingredient.unit}
                </li>
              ))}
            </ul>
          </div>

          {error ? (
            <p role="alert" className="rounded-md bg-warning-bg p-2 text-caption text-warning">
              {error}
            </p>
          ) : null}
          {completedBanner || isComplete ? (
            <p className="rounded-md bg-success-bg p-2 text-body-sm text-success">
              All steps completed — enjoy your meal! Log it in the nutrition tracker
              to record the intake.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card>
          <CardHeader>
            <CardTitle>Steps</CardTitle>
            <p className="text-body-sm text-muted-foreground">
              Tap a step to mark it done. Progress is saved automatically.
            </p>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2">
              {recipe.steps.map((step, index) => {
                const isDone = session?.completedSteps.includes(index) ?? false
                return (
                  <li key={index}>
                    <button
                      type="button"
                      onClick={() => void toggleStep(index)}
                      aria-pressed={isDone}
                      className="flex w-full items-start gap-3 rounded-md border border-border-soft bg-surface p-3 text-left transition-colors hover:bg-canvas"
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
                        {step}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <CookTimer />
          {recipe.allergens.length > 0 ? (
            <div className="rounded-md border border-border-soft bg-canvas p-4">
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
          <div className="rounded-md border border-border-soft bg-canvas p-4">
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
