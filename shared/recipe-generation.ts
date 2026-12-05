/**
 * Recipe generation orchestration.
 *
 * Flow: validate → Gemini (structured JSON) → Groq (secondary rung) →
 * app-owned safety validation → app-owned nutrition/cost/allergen
 * computation → fallback when needed.
 *
 * The Groq rung is tried only when Gemini fails with a retryable failure
 * (quota, server error, misconfiguration, bad output) — never after a
 * Gemini timeout, so a single request can never wait two full AI timeouts.
 *
 * Pure and dependency-injected (fetch, clock, random) so the entire
 * generation pipeline is testable in Vitest without Cloudflare.
 */

import { checkAllergens, checkCustomAllergens } from './allergen-check'
import { computeCost } from './cost'
import {
  FALLBACK_RECIPES,
  filterFallbackPoolByDishName,
  isRiceDishFormat,
  scaleFallbackIngredients,
  selectFallbackRecipe,
  type FallbackRecipe,
} from './fallback-recipes'
import { findCenterpieceIngredients } from './ingredient-roles'
import {
  generateRecipeWithGemini,
  type GeminiEnv,
  type GeminiFailureReason,
  type GeminiRecipe,
} from './gemini'
import { generateRecipeWithGroq, type GroqEnv } from './groq'
import { computeNutrition } from './nutrition'
import { CUISINE_LABELS, CUSTOM_ALLERGY_WARNING } from './registries'
import type {
  ApiErrorBody,
  EquipmentId,
  GeneratedRecipe,
  RecipeGenerateRequest,
  RecipeGenerateSuccess,
  RecipeSuggestion,
} from './types'

export interface GenerationOutcome {
  status: number
  body: RecipeGenerateSuccess | ApiErrorBody
}

interface GenerateDeps {
  fetchImpl?: typeof fetch
  now?: () => Date
  randomId?: () => string
}

/** Result of the deterministic safety review applied to Gemini output. */
interface SafetyReview {
  passed: boolean
  reason: 'allergen-conflict' | 'time-exceeded' | null
}

const AI_TIMEOUT_HINT =
  'The AI service took too long, so a BiteWise library recipe was used instead.'

/**
 * Failure reasons that trigger the Groq second rung. A Gemini timeout is
 * deliberately excluded: retrying after a full timeout could double the
 * user-facing latency. Safety-review rejections also do not retry — the
 * AI answered, just unsafely, and the deterministic fallback applies.
 */
const GROQ_RETRYABLE_FAILURES: ReadonlyArray<GeminiFailureReason> = [
  'not-configured',
  'http-429',
  'http-5xx',
  'network-error',
  'invalid-json',
  'schema-rejected',
]

/**
 * Generate recipe suggestions. Always returns a complete API response body
 * plus the HTTP status it should be sent with.
 *
 * One AI call asks for `recipeCount` distinct recipes (2026-12-05
 * expansion); every recipe is individually safety-reviewed, and any slots
 * the AI could not fill (failure, unsafe answer, too few recipes) are
 * topped up from the BiteWise library with honest per-suggestion source
 * labels. When the user names a specific dish, the AI prompt steers toward
 * it and the fallback pool is filtered by title match.
 */
export async function generateRecipe(
  request: RecipeGenerateRequest,
  env: GeminiEnv & GroqEnv,
  deps: GenerateDeps = {},
): Promise<GenerationOutcome> {
  const now = deps.now ?? (() => new Date())
  const randomId = deps.randomId ?? defaultRandomId
  const fetchImpl = deps.fetchImpl ?? fetch
  const seed = request.seed ?? 0
  const count = request.recipeCount ?? 1
  const customAllergies = request.customAllergies ?? []

  const gemini = await generateRecipeWithGemini(request, env, fetchImpl)

  // AI recipes that pass the deterministic safety review, deduplicated by
  // name so a model repeating itself never yields duplicate suggestions.
  const aiRecipes: Array<{ recipe: GeminiRecipe; source: 'gemini' | 'groq' }> = []
  const collectReviewed = (recipes: GeminiRecipe[], source: 'gemini' | 'groq'): void => {
    for (const recipe of recipes) {
      if (aiRecipes.length >= count) {
        return
      }
      const review = reviewGeminiRecipe(recipe, request)
      if (!review.passed) {
        continue
      }
      const name = recipe.recipeName.trim().toLowerCase()
      if (aiRecipes.some((existing) => existing.recipe.recipeName.trim().toLowerCase() === name)) {
        continue
      }
      aiRecipes.push({ recipe, source })
    }
  }

  let geminiTimedOut = false
  if (gemini.ok && gemini.recipes) {
    collectReviewed(gemini.recipes, 'gemini')
  } else if (
    gemini.failureReason &&
    GROQ_RETRYABLE_FAILURES.includes(gemini.failureReason)
  ) {
    // Safety-review rejections deliberately do not reach this branch: the
    // AI answered, just unsafely, and the deterministic fallback applies.
    const groq = await generateRecipeWithGroq(request, env, fetchImpl)
    if (groq.ok && groq.recipes) {
      collectReviewed(groq.recipes, 'groq')
    }
  } else if (gemini.failureReason === 'timeout') {
    geminiTimedOut = true
  }

  const suggestions: RecipeSuggestion[] = []

  for (const ai of aiRecipes) {
    const recipe = buildRecipeFromAi(ai.recipe, request, randomId, ai.source)
    suggestions.push({
      recipe: appendCustomAllergyWarning(recipe, customAllergies),
      source: ai.source,
    })
  }

  const fallbackNeeded = count - suggestions.length
  if (fallbackNeeded > 0) {
    const dishName = request.dishName?.trim() || undefined
    let dishPool: FallbackRecipe[]
    let dishWarning: string | null = null
    if (dishName) {
      const matching = filterFallbackPoolByDishName(FALLBACK_RECIPES, dishName)
      if (matching.length > 0) {
        dishPool = matching
      } else {
        dishPool = FALLBACK_RECIPES
        dishWarning = `No BiteWise library recipe matched the dish "${dishName}", so a close alternative was used instead.`
      }
    } else {
      dishPool = FALLBACK_RECIPES
    }

    // Variety steering (2026-12-05), applied only when no specific dish was
    // named: with cuisine "any" the fallback fill rotates cuisines instead
    // of clustering on one, and once a fried-rice / rice-bowl format dish is
    // already in the set the fill avoids adding another.
    const steerVariety = dishName === undefined
    const usedIds = new Set<string>()
    const usedCuisines = new Set<string>(
      suggestions.map((suggestion) => suggestion.recipe.cuisine),
    )
    let riceDishCount = suggestions.filter((suggestion) =>
      isRiceDishFormat(suggestion.recipe.recipeName),
    ).length

    // Tier-1 centerpieces the user actually has (canonical catalogue names):
    // the fill prefers library recipes built around the same main ingredient.
    const centerpieces = findCenterpieceIngredients([
      ...request.availableIngredients,
      ...request.purchasableIngredients,
    ])

    // Each pass removes the already-selected recipes from the pool, so the
    // deterministic seed rotation can never repeat a suggestion.
    for (let index = 0; index < fallbackNeeded; index += 1) {
      let effectivePool = dishPool.filter((recipe) => !usedIds.has(recipe.id))
      if (effectivePool.length === 0) {
        break
      }
      if (steerVariety && request.cuisine === 'any' && usedCuisines.size > 0) {
        const untriedCuisines = effectivePool.filter(
          (recipe) => !usedCuisines.has(recipe.cuisine),
        )
        if (untriedCuisines.length > 0) {
          effectivePool = untriedCuisines
        }
      }
      if (steerVariety && riceDishCount >= 1) {
        const nonRiceFormats = effectivePool.filter(
          (recipe) => !isRiceDishFormat(recipe.title),
        )
        if (nonRiceFormats.length > 0) {
          effectivePool = nonRiceFormats
        }
      }
      const fallback = selectFallbackRecipe(
        request.allergies,
        request.dietaryPreferences,
        request.cuisine,
        request.maxCookingMinutes,
        seed + index,
        effectivePool,
        undefined,
        customAllergies,
        centerpieces,
      )

      if (!fallback.recipe) {
        break
      }

      usedIds.add(fallback.recipe.id)
      usedCuisines.add(fallback.recipe.cuisine)
      if (isRiceDishFormat(fallback.recipe.title)) {
        riceDishCount += 1
      }
      const recipe = buildRecipeFromFallback(fallback.recipe, request)
      recipe.warnings.push(...fallback.warnings)
      if (dishWarning) {
        recipe.warnings.push(dishWarning)
      }
      if (geminiTimedOut) {
        recipe.warnings.push(AI_TIMEOUT_HINT)
      }
      suggestions.push({
        recipe: appendCustomAllergyWarning(recipe, customAllergies),
        source: 'fallback',
      })
    }
  }

  if (suggestions.length === 0) {
    return errorResponse(
      422,
      'ALLERGEN_CONFLICT',
      'No safe recipe could be assembled for the selected allergies and dietary preferences. Please relax a restriction and try again.',
    )
  }

  return successResponse(suggestions, now)
}

/**
 * Surface the limits of free-text allergy matching whenever custom
 * allergies are active — the name match is conservative, not a guarantee.
 */
function appendCustomAllergyWarning(
  recipe: GeneratedRecipe,
  customAllergies: string[],
): GeneratedRecipe {
  if (customAllergies.length === 0) {
    return recipe
  }
  return {
    ...recipe,
    warnings: [...recipe.warnings, CUSTOM_ALLERGY_WARNING],
  }
}

/**
 * Deterministic safety review of Gemini output.
 * Allergen conflicts and cooking-time violations fail the review and
 * trigger the fallback path.
 */
export function reviewGeminiRecipe(
  recipe: GeminiRecipe,
  request: RecipeGenerateRequest,
): SafetyReview {
  const allergenCheck = checkAllergens(
    recipe.ingredients.map((i) => ({ name: i.name, quantity: i.quantity, unit: i.unit })),
    request.allergies,
  )

  if (allergenCheck.conflicts.length > 0) {
    return { passed: false, reason: 'allergen-conflict' }
  }

  // Free-text allergies: conservative ingredient-name match.
  const customConflicts = checkCustomAllergens(
    recipe.ingredients.map((i) => ({ name: i.name, quantity: i.quantity, unit: i.unit })),
    request.customAllergies ?? [],
  )
  if (customConflicts.length > 0) {
    return { passed: false, reason: 'allergen-conflict' }
  }

  if (recipe.preparationTime + recipe.cookingTime > request.maxCookingMinutes) {
    return { passed: false, reason: 'time-exceeded' }
  }

  return { passed: true, reason: null }
}

/**
 * No server-side photograph is attached here (2026-12): recipe
 * photography was removed from the app entirely, and the `imageUrl`
 * field no longer exists on generated recipes.
 */

/** Assemble the final recipe payload from validated AI output. */
function buildRecipeFromAi(
  recipe: GeminiRecipe,
  request: RecipeGenerateRequest,
  randomId: () => string,
  source: 'gemini' | 'groq',
): GeneratedRecipe {
  // Scale servings when the AI ignored the instruction.
  const scalingFactor = recipe.servings > 0 ? request.servings / recipe.servings : 1
  const ingredients = recipe.ingredients.map((i) => ({
    name: i.name,
    quantity: round2(i.quantity * scalingFactor),
    unit: i.unit,
  }))

  return assembleRecipe({
    id: `${source}-${randomId()}`,
    name: recipe.recipeName,
    description: recipe.description,
    cuisine: recipe.cuisine,
    dietTags: recipe.dietTags,
    ingredients,
    instructions: recipe.instructions,
    prepTimeMinutes: recipe.preparationTime,
    cookTimeMinutes: recipe.cookingTime,
    servings: request.servings,
    availableIngredients: request.availableIngredients,
    // The model declares its own appliances; an unstated list resolves to
    // the honest stove baseline (never invented, never empty-inferred).
    equipment: recipe.equipment ?? ['stove'],
  })
}

/** Assemble the final recipe payload from a library fallback recipe. */
function buildRecipeFromFallback(
  recipe: FallbackRecipe,
  request: RecipeGenerateRequest,
): GeneratedRecipe {
  return assembleRecipe({
    id: `${recipe.id}-s${request.seed ?? 0}`,
    name: recipe.title,
    description: recipe.description,
    cuisine: CUISINE_LABELS[recipe.cuisine],
    dietTags: [...recipe.dietTags],
    ingredients: scaleFallbackIngredients(recipe, request.servings),
    instructions: [...recipe.steps],
    prepTimeMinutes: recipe.prepTimeMinutes,
    cookTimeMinutes: recipe.cookTimeMinutes,
    servings: request.servings,
    availableIngredients: request.availableIngredients,
    equipment: recipe.equipment,
  })
}

/**
 * Shared assembly: nutrition, cost and allergens are ALWAYS computed here.
 * Exported so the meal-plan generator reuses the exact same trusted pipeline.
 */
export function assembleRecipe(input: {
  id: string
  name: string
  description: string
  cuisine: string
  dietTags: string[]
  ingredients: Array<{ name: string; quantity: number; unit: string }>
  instructions: string[]
  prepTimeMinutes: number
  cookTimeMinutes: number
  servings: number
  availableIngredients: string[]
  /** Appliances needed; unstated resolves to the stove baseline. */
  equipment?: EquipmentId[]
}): GeneratedRecipe {
  const nutrition = computeNutrition(input.ingredients, input.servings)
  const cost = computeCost(input.ingredients, input.availableIngredients, input.servings)
  const allergens = checkAllergens(input.ingredients, [])

  const warnings = [...allergens.warnings]
  if (nutrition.unknownIngredients.length > 0) {
    warnings.push(
      `Nutrition estimate is partial: ${nutrition.unknownIngredients.length} ingredient(s) could not be matched to reference data.`,
    )
  }

  return {
    recipeId: input.id,
    recipeName: input.name,
    description: input.description,
    cuisine: input.cuisine,
    dietTags: input.dietTags,
    ingredients: cost.pricedIngredients,
    instructions: input.instructions,
    preparationTime: input.prepTimeMinutes,
    cookingTime: input.cookTimeMinutes,
    servings: input.servings,
    equipment: input.equipment ?? ['stove'],
    nutritionPerServing: nutrition.nutritionPerServing,
    estimatedCost: {
      total: cost.total,
      perServing: cost.perServing,
      currency: cost.currency,
      basis: 'estimated',
    },
    allergens: allergens.presentAllergenLabels,
    warnings,
  }
}

function successResponse(
  suggestions: RecipeSuggestion[],
  now: () => Date,
): GenerationOutcome {
  return {
    status: 200,
    body: {
      suggestions,
      generatedAt: now().toISOString(),
    } satisfies RecipeGenerateSuccess,
  }
}

function errorResponse(
  status: number,
  code: string,
  message: string,
): GenerationOutcome {
  return {
    status,
    body: {
      error: {
        code,
        message,
        details: [],
      },
    },
  }
}

function defaultRandomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}
