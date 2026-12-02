import { BookOpen, LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import type { GeneratedRecipe, RecipeSource } from '@shared/types'

import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { PageHeader } from '@/components/common/page-header'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

import { RecipeGeneratorForm } from './recipe-generator-form'
import { RecipeResult } from './recipe-result'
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

interface ActiveRecipe {
  recipe: GeneratedRecipe
  source: RecipeSource
  generatedAt: string
}

export default function RecipesPage() {
  const { user, guestData, refreshGuestData } = useAuth()
  const navigate = useNavigate()

  const [isGenerating, setIsGenerating] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)
  const [activeRecipe, setActiveRecipe] = useState<ActiveRecipe | null>(null)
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

  const handleGenerate = async (input: RecipeGenerationInput) => {
    setIsGenerating(true)
    setGenerateError(null)
    setActiveRecipe(null)
    setPlannerMessage(null)
    setActionError(null)
    setLastInput(input)
    setRegenerateSeed(0)

    const result = await requestRecipeGeneration(input, user)
    setIsGenerating(false)

    if (!result.ok || !result.recipe) {
      setGenerateError(result.error ?? 'Recipe generation failed. Please try again.')
      return
    }

    setActiveRecipe({
      recipe: result.recipe,
      source: result.source ?? 'fallback',
      generatedAt: result.generatedAt ?? new Date().toISOString(),
    })
  }

  const handleRegenerate = async () => {
    if (!lastInput) {
      return
    }
    const nextSeed = regenerateSeed + 1
    setRegenerateSeed(nextSeed)
    await handleGenerate({ ...lastInput, seed: nextSeed })
  }

  const isSaved = (recipe: GeneratedRecipe): boolean =>
    savedRecipes.some((r) => r.id === recipe.recipeId)

  const handleSave = async () => {
    if (!activeRecipe) {
      return
    }
    setBusyAction('save')
    setActionError(null)
    setPlannerMessage(null)
    try {
      const record = generatedRecipeToRecord(
        activeRecipe.recipe,
        activeRecipe.source,
        activeRecipe.generatedAt,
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
    if (!activeRecipe) {
      return
    }
    setBusyAction('planner')
    setActionError(null)
    setPlannerMessage(null)
    try {
      const record = generatedRecipeToRecord(
        activeRecipe.recipe,
        activeRecipe.source,
        activeRecipe.generatedAt,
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
    if (!activeRecipe) {
      return
    }
    setBusyAction('cook')
    setActionError(null)
    try {
      // The recipe must be saved before a cooking session can reference it.
      if (!isSaved(activeRecipe.recipe)) {
        const record = generatedRecipeToRecord(
          activeRecipe.recipe,
          activeRecipe.source,
          activeRecipe.generatedAt,
        )
        await saveRecipe(storeUser, record)
        refreshGuestData()
        await refreshSavedRecipes()
      }
      navigate(`${ROUTES.cookIndex}/${activeRecipe.recipe.recipeId}`)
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
      <PageHeader
        title="AI recipe generator"
        description="Turn what you already have into an affordable meal. Recipes come from Gemini or the labelled BiteWise library — nutrition and costs are always calculated from trusted reference data, never invented."
        badgeLabel="Live"
      />

      <RecipeGeneratorForm onSubmit={handleGenerate} isGenerating={isGenerating} />

      {generateError ? (
        <Card className="border-danger">
          <CardContent className="flex items-start gap-2 py-4">
            <p role="alert" className="text-body-sm text-danger">
              {generateError}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {isGenerating ? (
        <Card>
          <CardContent className="flex items-center gap-3 py-8">
            <LoaderCircle className="animate-spin text-primary-600" aria-hidden="true" />
            <p className="text-body-sm text-muted-foreground">
              Asking Gemini for a recipe that fits your ingredients, time and preferences…
            </p>
          </CardContent>
        </Card>
      ) : null}

      {activeRecipe ? (
        <RecipeResult
          recipe={activeRecipe.recipe}
          source={activeRecipe.source}
          onSave={handleSave}
          onRegenerate={handleRegenerate}
          onAddToPlanner={handleAddToPlanner}
          onStartCooking={handleStartCooking}
          isSaved={isSaved(activeRecipe.recipe)}
          plannerMessage={plannerMessage}
          actionError={actionError}
          busyAction={busyAction}
        />
      ) : null}

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-h3 font-semibold text-ink">Saved recipes</h2>
          <Badge variant="outline">
            <BookOpen className="size-3" aria-hidden="true" />
            {savedRecipes.length} saved
          </Badge>
        </div>
        <p className="text-body-sm text-muted-foreground">
          {user
            ? 'Saved to your BiteWise account (Firestore) — available on every device you sign in on.'
            : 'Saved in this browser while you are in guest mode. Create an account to keep them forever.'}
        </p>
        {savedLoading ? (
          <Card>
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
