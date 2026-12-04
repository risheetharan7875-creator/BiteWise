/**
 * Client for POST /api/recipes/generate.
 *
 * The response is validated with Zod BEFORE any result is displayed.
 * The Firebase ID token is sent when available so signed-in users get
 * the higher rate limit; guests send no Authorization header.
 */

import { z } from 'zod'
import type { User } from 'firebase/auth'

import { EQUIPMENT_IDS } from '@shared/registries'
import type {
  AllergenId,
  CuisineId,
  DietaryPreferenceId,
  FitnessGoalId,
  RecipeSuggestion,
} from '@shared/types'

export interface RecipeGenerationInput {
  availableIngredients: string[]
  purchasableIngredients: string[]
  allergies: AllergenId[]
  /** Free-text allergies beyond the allergen registry. */
  customAllergies?: string[]
  dietaryPreferences: DietaryPreferenceId[]
  cuisine: CuisineId
  fitnessGoal: FitnessGoalId
  maxCookingMinutes: number
  servings: number
  seed?: number
  /** Optional name of the specific dish the user wants to cook. */
  dishName?: string
  /** How many distinct recipe suggestions to request (2026-12-05). */
  recipeCount?: number
}

export interface RecipeGenerationResult {
  ok: boolean
  suggestions?: RecipeSuggestion[]
  generatedAt?: string
  error?: string
}

const nutritionSchema = z.object({
  calories: z.number().nonnegative(),
  protein: z.number().nonnegative(),
  carbohydrates: z.number().nonnegative(),
  fat: z.number().nonnegative(),
  basis: z.enum(['reference-data', 'partial-reference-data']),
})

const costSchema = z.object({
  total: z.number().nonnegative(),
  perServing: z.number().nonnegative(),
  currency: z.literal('MYR'),
  basis: z.literal('estimated'),
})

const ingredientSchema = z.object({
  name: z.string().min(1),
  quantity: z.number().nonnegative(),
  unit: z.string().min(1),
  isAvailable: z.boolean(),
  estimatedPrice: z.number().nonnegative(),
  currency: z.literal('MYR'),
  priceSource: z.string().nullable(),
  priceLastUpdated: z.string().nullable(),
})

const responseSchema = z.object({
  suggestions: z
    .array(
      z.object({
        recipe: z.object({
          recipeId: z.string().min(1),
          recipeName: z.string().min(1),
          description: z.string().min(1),
          cuisine: z.string().min(1),
          dietTags: z.array(z.string()),
          ingredients: z.array(ingredientSchema).min(1),
          instructions: z.array(z.string().min(1)).min(1),
          preparationTime: z.number().nonnegative(),
          cookingTime: z.number().positive(),
          servings: z.number().positive(),
          nutritionPerServing: nutritionSchema,
          estimatedCost: costSchema,
          allergens: z.array(z.string()),
          warnings: z.array(z.string()),
          /** Registry equipment ids (2026-12); sanitised again on persistence. */
          equipment: z.array(z.enum(EQUIPMENT_IDS)).optional(),
        }),
        source: z.enum(['gemini', 'groq', 'fallback']),
      }),
    )
    .min(1),
  generatedAt: z.string().min(1),
})

/** Human-readable error for API error bodies. */
function describeApiError(body: unknown, status: number): string {
  if (
    typeof body === 'object' &&
    body !== null &&
    typeof (body as { error?: unknown }).error === 'object' &&
    (body as { error: { message?: unknown } }).error !== null
  ) {
    const message = (body as { error: { message?: unknown } }).error.message
    if (typeof message === 'string' && message.length > 0) {
      return message
    }
  }
  switch (status) {
    case 400:
      return 'The recipe request was rejected. Please check your inputs and try again.'
    case 401:
      return 'Your session could not be verified. Please sign in again.'
    case 429:
      return 'Too many recipe generations right now. Please wait a little and try again.'
    case 422:
      return 'No safe recipe could be made with these restrictions. Try relaxing an allergy or diet filter.'
    case 503:
      return 'The recipe service is temporarily unavailable. Please try again shortly.'
    default:
      return 'The recipe service could not be reached. Please try again.'
  }
}

/** Get a fresh Firebase ID token for the authenticated rate bucket. */
async function getIdToken(user: User | null): Promise<string | null> {
  if (!user) {
    return null
  }
  try {
    return await user.getIdToken()
  } catch {
    return null
  }
}

/**
 * Call the recipe generation API.
 * Returns { ok: false, error } on network, validation or API errors.
 */
export async function requestRecipeGeneration(
  input: RecipeGenerationInput,
  user: User | null,
): Promise<RecipeGenerationResult> {
  const idToken = await getIdToken(user)

  let response: Response
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (idToken) {
      headers.Authorization = `Bearer ${idToken}`
    }
    response = await fetch('/api/recipes/generate', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        availableIngredients: input.availableIngredients,
        purchasableIngredients: input.purchasableIngredients,
        allergies: input.allergies,
        customAllergies: input.customAllergies ?? [],
        dietaryPreferences: input.dietaryPreferences,
        cuisine: input.cuisine,
        fitnessGoal: input.fitnessGoal,
        maxCookingMinutes: input.maxCookingMinutes,
        servings: input.servings,
        country: 'MY',
        currency: 'MYR',
        ...(input.seed !== undefined ? { seed: input.seed } : {}),
        ...(input.dishName !== undefined && input.dishName.trim() !== ''
          ? { dishName: input.dishName.trim() }
          : {}),
        ...(input.recipeCount !== undefined ? { recipeCount: input.recipeCount } : {}),
      }),
    })
  } catch {
    return {
      ok: false,
      error:
        'The recipe service could not be reached. Check your connection and try again.',
    }
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    return {
      ok: false,
      error: 'The recipe service returned an unreadable response. Please try again.',
    }
  }

  if (!response.ok) {
    return { ok: false, error: describeApiError(body, response.status) }
  }

  const parsed = responseSchema.safeParse(body)
  if (!parsed.success) {
    return {
      ok: false,
      error: 'The recipe service returned an unexpected response format. Please try again.',
    }
  }

  return {
    ok: true,
    suggestions: parsed.data.suggestions,
    generatedAt: parsed.data.generatedAt,
  }
}
