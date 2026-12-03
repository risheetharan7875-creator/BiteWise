/**
 * Client for POST /api/meal-plans/generate.
 *
 * The response is validated with Zod BEFORE any plan is displayed or saved.
 * The Firebase ID token is sent when available so signed-in users get the
 * higher rate limit; guests send no Authorization header.
 */

import { z } from 'zod'
import type { User } from 'firebase/auth'

import { EQUIPMENT_IDS } from '@shared/registries'
import type {
  AllergenId,
  CuisineId,
  DietaryPreferenceId,
  EquipmentId,
  FitnessGoalId,
  GeneratedMealPlan,
  RecipeSource,
} from '@shared/types'

export interface MealPlanGenerationInput {
  startDate: string
  days: number
  budget: number
  servings: number
  goal: FitnessGoalId
  cuisine: CuisineId
  allergies: AllergenId[]
  /** Free-text allergies beyond the allergen registry. */
  customAllergies?: string[]
  mealsPerDay: number
  dietaryPreferences: DietaryPreferenceId[]
  /** Kitchen equipment the user owns (Student Survival Mode, Phase 6). */
  equipment?: EquipmentId[]
  /** Free-text kitchen equipment beyond the equipment registry. */
  customEquipment?: string[]
  seed?: number
}

export interface MealPlanGenerationResult {
  ok: boolean
  plan?: GeneratedMealPlan
  source?: RecipeSource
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

const recipeSchema = z.object({
  recipeId: z.string().min(1),
  recipeName: z.string().min(1),
  description: z.string().min(1),
  cuisine: z.string().min(1),
  dietTags: z.array(z.string()),
  ingredients: z.array(ingredientSchema).min(1),
  instructions: z.array(z.string().min(1)).min(1),
  preparationTime: z.number().nonnegative(),
  cookingTime: z.number().nonnegative(),
  servings: z.number().positive(),
  nutritionPerServing: nutritionSchema,
  estimatedCost: costSchema,
  allergens: z.array(z.string()),
  warnings: z.array(z.string()),
  /** Registry equipment ids (2026-12); sanitised again on persistence. */
  equipment: z.array(z.enum(EQUIPMENT_IDS)).optional(),
})

const slotSchema = z.enum(['breakfast', 'lunch', 'dinner', 'snack'])

const responseSchema = z.object({
  plan: z.object({
    planId: z.string().min(1),
    planName: z.string().min(1),
    startDate: z.string().min(1),
    endDate: z.string().min(1),
    days: z
      .array(
        z.object({
          date: z.string().min(1),
          meals: z.array(
            z.object({
              slot: slotSchema,
              recipeId: z.string().nullable(),
              servings: z.number().nonnegative(),
            }),
          ),
        }),
      )
      .min(1),
    recipes: z.array(recipeSchema),
    estimatedWeeklyCost: z.number().nonnegative(),
    currency: z.literal('MYR'),
    nutritionPerDay: z.array(
      z.object({
        date: z.string().min(1),
        calories: z.number().nonnegative(),
        protein: z.number().nonnegative(),
        carbohydrates: z.number().nonnegative(),
        fat: z.number().nonnegative(),
      }),
    ),
    warnings: z.array(z.string()),
  }),
  source: z.enum(['gemini', 'groq', 'fallback']),
  generatedAt: z.string().min(1),
})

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
      return 'The meal-plan request was rejected. Please check your inputs and try again.'
    case 401:
      return 'Your session could not be verified. Please sign in again.'
    case 422:
      return 'No safe meal plan could be made with these restrictions. Try relaxing an allergy or diet filter.'
    case 429:
      return 'Too many meal plans were generated right now. Please wait a little and try again.'
    case 503:
      return 'The meal-plan service is temporarily unavailable. Please try again shortly.'
    default:
      return 'The meal-plan service could not be reached. Please try again.'
  }
}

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

export async function requestMealPlanGeneration(
  input: MealPlanGenerationInput,
  user: User | null,
): Promise<MealPlanGenerationResult> {
  const idToken = await getIdToken(user)

  let response: Response
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (idToken) {
      headers.Authorization = `Bearer ${idToken}`
    }
    response = await fetch('/api/meal-plans/generate', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        startDate: input.startDate,
        days: input.days,
        budget: input.budget,
        currency: 'MYR',
        country: 'MY',
        servings: input.servings,
        goal: input.goal,
        cuisine: input.cuisine,
        allergies: input.allergies,
        customAllergies: input.customAllergies ?? [],
        mealsPerDay: input.mealsPerDay,
        dietaryPreferences: input.dietaryPreferences,
        ...(input.equipment && input.equipment.length > 0
          ? { equipment: input.equipment }
          : {}),
        customEquipment: input.customEquipment ?? [],
        ...(input.seed !== undefined ? { seed: input.seed } : {}),
      }),
    })
  } catch {
    return {
      ok: false,
      error:
        'The meal-plan service could not be reached. Check your connection and try again.',
    }
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    return {
      ok: false,
      error: 'The meal-plan service returned an unreadable response. Please try again.',
    }
  }

  if (!response.ok) {
    return { ok: false, error: describeApiError(body, response.status) }
  }

  const parsed = responseSchema.safeParse(body)
  if (!parsed.success) {
    return {
      ok: false,
      error: 'The meal-plan service returned an unexpected response format. Please try again.',
    }
  }

  return {
    ok: true,
    plan: parsed.data.plan,
    source: parsed.data.source,
    generatedAt: parsed.data.generatedAt,
  }
}
