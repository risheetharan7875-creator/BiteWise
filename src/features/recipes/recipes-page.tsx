import { BookOpen, LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import type { GeneratedRecipe, RecipeSource } from '@shared/types'

import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { AppHeroHeader } from '@/components/common/app-hero-header'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

import { RecipeGeneratorForm } from './recipe-generator-form'
import { RecipeResult } from './recipe-result'
import { RecipeSuggestions } from './recipe-suggestions'
import { SavedRecipesList } from './saved-recipes-list'
import {
  requestRecipeGeneration,
  type RecipeGenerationInput,
} from '@/services/recipe-api'
import {
  loadRecipes,
  removeRecipe,
  saveRecipe,
} from '@/services/recipe-store'
import { addRecipeToMealPlan } from '@/services/meal-planner-service'
import { generatedRecipeToRecord, type RecipeRecord } from '@/types/recipe'

interface ActiveSuggestion {
  recipe: GeneratedRecipe
  source: RecipeSource
  generatedAt: string
}

export default function RecipesPage() {
  const { user, guestData, refreshGuestData } = useAuth()
  const navigate = useNavigate()

  const [isGenerating, setIsGenerating] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)
  /** Multiple suggestions from one generation request (2026-12-05). */
  const [suggestions, setSuggestions] = useState<ActiveSuggestion[]>([])
  /** recipeId of the suggestion shown in the detail view. */
  const [viewedId, setViewedId] = useState<string | null>(null)
  const [lastInput, setLastInput] = useState<RecipeGenerationInput | null>(null)
  const [regenerateSeed, setRegenerateSeed] = useState(0)

  const [savedRecipes, setSavedRecipes] = useState<RecipeRecord[]>([])
  const [savedLoading, setSavedLoading] = useState(true)
  const [actionError, setActionError] = useState<string | null>(null)
  const [plannerMessage, setPlannerMessage] = useState<string | null>(null)
  const [busyAction, setBusyAction] = useState<string | null>(null)

  const storeUser = { user, guestData }

  // Load saved recipes for the active session (guest or Firestore) on mount
  // and whenever the session identity changes.
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const recipes = await loadRecipes(storeUser)
        if (!cancelled) {
          setSavedRecipes(recipes)
        }
      } catch {
        if (!cancelled) {
          setSavedRecipes([])
        }
      } finally {
        if (!cancelled) {
          setSavedLoading(false)
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, guestData])

  /** Refresh the saved list after a save/remove action. */
  const refreshSavedRecipes = async () => {
    try {
      setSavedRecipes(await loadRecipes(storeUser))
    } catch {
      setSavedRecipes([])
    }
  }

  const handleGenerate = (input: RecipeGenerationInput) => {
    setLastInput(input)
    setRegenerateSeed(0)
    setSuggestions([])
    setViewedId(null)
    setPlannerMessage(null)
    setActionError(null)
    void runGeneration(input)
  }

  /** Core call: fetch suggestions and land them in state. */
  const runGeneration = async (input: RecipeGenerationInput) => {
    setIsGenerating(true)
    setGenerateError(null)
    setPlannerMessage(null)
    setActionError(null)

    const result = await requestRecipeGeneration(input, user)
    setIsGenerating(false)

    if (!result.ok || !result.suggestions || result.suggestions.length === 0) {
      setGenerateError(result.error ?? 'Recipe generation failed. Please try again.')
      setSuggestions([])
      setViewedId(null)
      return
    }

    const generatedAt = result.generatedAt ?? new Date().toISOString()
    const created: ActiveSuggestion[] = result.suggestions.map((suggestion) => ({
      recipe: suggestion.recipe,
      source: suggestion.source,
      generatedAt,
    }))
    setSuggestions(created)
    // The first suggestion is auto-selected so the detail view is never empty.
    setViewedId(created[0]?.recipe.recipeId ?? null)
  }

  /** Set-level: ask for a whole new set of suggestions. */
  const handleRegenerateAll = async () => {
    if (!lastInput) {
      return
    }
    const nextSeed = regenerateSeed + 1
    setRegenerateSeed(nextSeed)
    setSuggestions([])
    setViewedId(null)
    await runGeneration({ ...lastInput, seed: nextSeed })
  }

  /** Detail-level: replace just the viewed suggestion in place. */
  const handleRegenerateOne = async (recipeId: string) => {
    if (!lastInput) {
      return
    }
    const index = suggestions.findIndex((s) => s.recipe.recipeId === recipeId)
    if (index < 0) {
      return
    }
    const nextSeed = regenerateSeed + 1
    setRegenerateSeed(nextSeed)
    setBusyAction('regenerate')
    setActionError(null)
    setPlannerMessage(null)
    try {
      const result = await requestRecipeGeneration(
        { ...lastInput, seed: nextSeed, recipeCount: 1 },
        user,
      )
      if (!result.ok || !result.suggestions || result.suggestions.length === 0) {
        setActionError(result.error ?? 'Could not regenerate this recipe. Please try again.')
        return
      }
      const replacement: ActiveSuggestion = {
        recipe: result.suggestions[0].recipe,
        source: result.suggestions[0].source,
        generatedAt: result.generatedAt ?? new Date().toISOString(),
      }
      const next = [...suggestions]
      next[index] = replacement
      setSuggestions(next)
      setViewedId(replacement.recipe.recipeId)
    } finally {
      setBusyAction(null)
    }
  }

  const viewedSuggestion = suggestions.find((s) => s.recipe.recipeId === viewedId) ?? null

  const isSaved = (recipe: GeneratedRecipe): boolean =>
    savedRecipes.some((r) => r.id === recipe.recipeId)

  const handleSave = async () => {
    if (!viewedSuggestion) {
      return
    }
    setBusyAction('save')
    setActionError(null)
    setPlannerMessage(null)
    try {
      const record = generatedRecipeToRecord(
        viewedSuggestion.recipe,
        viewedSuggestion.source,
        viewedSuggestion.generatedAt,
      )
      await saveRecipe(storeUser, record)
      // Keep the guest session state in sync with the new localStorage write.
      refreshGuestData()
      await refreshSavedRecipes()
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Could not save the recipe. Please try again.',
      )
    } finally {
      setBusyAction(null)
    }
  }

  const handleRemove = async (recipeId: string) => {
    setActionError(null)
    try {
      await removeRecipe(storeUser, recipeId)
      refreshGuestData()
      await refreshSavedRecipes()
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Could not remove the recipe. Please try again.',
      )
    }
  }

  const handleAddToPlanner = async () => {
    if (!viewedSuggestion) {
      return
    }
    setBusyAction('planner')
    setActionError(null)
    setPlannerMessage(null)
    try {
      const record = generatedRecipeToRecord(
        viewedSuggestion.recipe,
        viewedSuggestion.source,
        viewedSuggestion.generatedAt,
      )
      const result = await addRecipeToMealPlan(storeUser, record)
      if (result.ok) {
        setPlannerMessage(`Added to your meal planner: ${result.slotLabel}.`)
        refreshGuestData()
      } else {
        setActionError(result.error ?? 'Could not add the recipe to the meal planner.')
      }
    } finally {
      setBusyAction(null)
    }
  }

  const handleStartCooking = async () => {
    if (!viewedSuggestion) {
      return
    }
    setBusyAction('cook')
    setActionError(null)
    try {
      // The recipe must be saved before a cooking session can reference it.
      if (!isSaved(viewedSuggestion.recipe)) {
        const record = generatedRecipeToRecord(
          viewedSuggestion.recipe,
          viewedSuggestion.source,
          viewedSuggestion.generatedAt,
        )
        await saveRecipe(storeUser, record)
        refreshGuestData()
        await refreshSavedRecipes()
      }
      navigate(`${ROUTES.cookIndex}/${viewedSuggestion.recipe.recipeId}`)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Could not start the cooking session.',
      )
      setBusyAction(null)
    }
  }

  const handleStartSavedCooking = (recipeId: string) => {
    navigate(`${ROUTES.cookIndex}/${recipeId}`)
  }

  const handleEditRecipe = (recipeId: string) => {
    navigate(`${ROUTES.recipes}/${recipeId}/edit`)
  }

  return (
    <section className="space-y-6">
      <AppHeroHeader
        eyebrow="Recipe generator"
        title="AI recipe generator"
        description="Turn what you already have into affordable meal ideas. Every generate gives you several distinct recipes to choose from, and nutrition and costs are always calculated from trusted reference data, never invented."
      />

      <RecipeGeneratorForm onSubmit={handleGenerate} isGenerating={isGenerating} />

      {generateError ? (
        <Card className="rounded-2xl border-danger">
          <CardContent className="flex items-start gap-2 py-4">
            <p role="alert" className="text-body-sm text-danger">
              {generateError}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {isGenerating ? (
        <Card className="rounded-2xl">
          <CardContent className="flex items-center gap-3 py-8">
            <LoaderCircle className="animate-spin text-primary-600" aria-hidden="true" />
            <p className="text-body-sm text-muted-foreground">
              Putting together recipes that fit your ingredients, time and preferences…
            </p>
          </CardContent>
        </Card>
      ) : null}

      {!isGenerating && suggestions.length > 0 ? (
        <RecipeSuggestions
          suggestions={suggestions}
          viewedId={viewedId}
          onView={(recipeId) => setViewedId(recipeId)}
          onRegenerateAll={handleRegenerateAll}
          isRegenerating={busyAction === 'regenerate'}
          isSaved={isSaved}
        />
      ) : null}

      {viewedSuggestion ? (
        <RecipeResult
          recipe={viewedSuggestion.recipe}
          onSave={handleSave}
          onRegenerate={() => void handleRegenerateOne(viewedSuggestion.recipe.recipeId)}
          onAddToPlanner={handleAddToPlanner}
          onStartCooking={handleStartCooking}
          isSaved={isSaved(viewedSuggestion.recipe)}
          plannerMessage={plannerMessage}
          actionError={actionError}
          busyAction={busyAction}
        />
      ) : null}

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="h-5 w-1.5 rounded-full bg-turmeric-400" />
          <h2 className="text-h3 font-semibold text-ink">Saved recipes</h2>
          <Badge variant="outline">
            <BookOpen className="size-3" aria-hidden="true" />
            {savedRecipes.length} saved
          </Badge>
        </div>
        {savedLoading ? (
          <Card className="rounded-2xl">
            <CardContent className="flex items-center gap-3 py-8">
              <LoaderCircle className="animate-spin text-primary-600" aria-hidden="true" />
              <p className="text-body-sm text-muted-foreground">Loading saved recipes…</p>
            </CardContent>
          </Card>
        ) : (
          <SavedRecipesList
            recipes={savedRecipes}
            onRemove={handleRemove}
            onStartCooking={handleStartSavedCooking}
            onEdit={handleEditRecipe}
          />
        )}
      </div>
    </section>
  )
}
