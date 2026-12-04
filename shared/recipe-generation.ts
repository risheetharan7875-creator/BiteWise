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
  scaleFallbackIngredients,
  selectFallbackRecipe,
  type FallbackRecipe,
} from './fallback-recipes'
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
 * Generate a recipe. Always returns a complete API response body plus the
 * HTTP status it should be sent with.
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

  const gemini = await generateRecipeWithGemini(request, env, fetchImpl)

  const customAllergies = request.customAllergies ?? []

  if (gemini.ok && gemini.recipe) {
    const review = reviewGeminiRecipe(gemini.recipe, request)
    if (review.passed) {
      const recipe = buildRecipeFromAi(
        gemini.recipe,
        request,
        randomId,
        'gemini',
      )
      return successResponse(
        appendCustomAllergyWarning(recipe, customAllergies),
        'gemini',
        now,
      )
    }
    // Failed safety validation → fall through to the labelled fallback.
  } else if (
    gemini.failureReason &&
    GROQ_RETRYABLE_FAILURES.includes(gemini.failureReason)
  ) {
    const groq = await generateRecipeWithGroq(request, env, fetchImpl)
    if (groq.ok && groq.recipe) {
      const review = reviewGeminiRecipe(groq.recipe, request)
      if (review.passed) {
        const recipe = buildRecipeFromAi(groq.recipe, request, randomId, 'groq')
        return successResponse(
          appendCustomAllergyWarning(recipe, customAllergies),
          'groq',
          now,
        )
      }
      // Failed safety validation → fall through to the labelled fallback.
    }
  }

  const fallback = selectFallbackRecipe(
    request.allergies,
    request.dietaryPreferences,
    request.cuisine,
    request.maxCookingMinutes,
    seed,
    undefined,
    undefined,
    customAllergies,
  )

  if (!fallback.recipe) {
    return errorResponse(
      422,
      'ALLERGEN_CONFLICT',
      'No safe recipe could be assembled for the selected allergies and dietary preferences. Please relax a restriction and try again.',
    )
  }

  const recipe = buildRecipeFromFallback(fallback.recipe, request)
  const body = successResponse(recipe, 'fallback', now).body as RecipeGenerateSuccess

  // Merge fallback-selection warnings (soft constraint relaxations).
  body.recipe.warnings = [...fallback.warnings, ...body.recipe.warnings]
  if (customAllergies.length > 0) {
    body.recipe.warnings.push(CUSTOM_ALLERGY_WARNING)
  }
  if (gemini.failureReason === 'timeout') {
    body.recipe.warnings.push(AI_TIMEOUT_HINT)
  }

  return { status: 200, body }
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
  recipe: GeneratedRecipe,
  source: 'gemini' | 'groq' | 'fallback',
  now: () => Date,
): GenerationOutcome {
  return {
    status: 200,
    body: {
      recipe,
      source,
      generatedAt: now().toISOString(),
    },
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
