/**
 * Server-side request validation for POST /api/recipes/generate.
 * Zod is the security boundary — client validation is convenience only.
 */

import { z } from 'zod'

import {
  ALLERGEN_IDS,
  COOKING_TIME_OPTIONS,
  CUISINE_IDS,
  DIETARY_PREFERENCE_IDS,
  FITNESS_GOAL_IDS,
  INGREDIENTS_MAX,
  INGREDIENTS_MIN,
  INGREDIENT_NAME_MAX_LENGTH,
  SERVINGS_MAX,
  SERVINGS_MIN,
} from './registries'

const ingredientName = z
  .string()
  .trim()
  .min(1, 'Ingredient name cannot be empty.')
  .max(
    INGREDIENT_NAME_MAX_LENGTH,
    `Ingredient name must be at most ${INGREDIENT_NAME_MAX_LENGTH} characters.`,
  )
  .refine((value) => /^[a-zA-Z0-9\s\-'()]+$/.test(value), {
    message: 'Ingredient name contains unsupported characters.',
  })

export const recipeGenerateRequestSchema = z.object({
  availableIngredients: z
    .array(ingredientName)
    .min(INGREDIENTS_MIN, `Provide at least ${INGREDIENTS_MIN} available ingredient.`)
    .max(INGREDIENTS_MAX, `At most ${INGREDIENTS_MAX} available ingredients are allowed.`),
  purchasableIngredients: z
    .array(ingredientName)
    .max(INGREDIENTS_MAX, `At most ${INGREDIENTS_MAX} purchasable ingredients are allowed.`),
  allergies: z
    .array(z.enum(ALLERGEN_IDS))
    .max(ALLERGEN_IDS.length, 'Too many allergies selected.'),
  dietaryPreferences: z
    .array(z.enum(DIETARY_PREFERENCE_IDS))
    .max(DIETARY_PREFERENCE_IDS.length, 'Too many dietary preferences selected.'),
  cuisine: z.enum(CUISINE_IDS),
  fitnessGoal: z.enum(FITNESS_GOAL_IDS),
  maxCookingMinutes: z
    .number()
    .int('Cooking time must be a whole number of minutes.')
    .refine((value) => COOKING_TIME_OPTIONS.includes(value), {
      message: 'Cooking time must be one of the offered options.',
    }),
  servings: z
    .number()
    .int('Servings must be a whole number.')
    .min(SERVINGS_MIN, `Servings must be at least ${SERVINGS_MIN}.`)
    .max(SERVINGS_MAX, `Servings must be at most ${SERVINGS_MAX}.`),
  country: z.literal('MY').default('MY'),
  currency: z.literal('MYR').default('MYR'),
  seed: z.number().int().min(0).max(1000).optional(),
})

/** Convert a ZodError into the API's field-level error details. */
export function toFieldDetails(
  error: z.ZodError,
): Array<{ field: string; message: string }> {
  return error.issues.map((issue) => ({
    field: issue.path.map(String).join('.') || 'body',
    message: issue.message,
  }))
}

export type RecipeGenerateRequestParsed = z.infer<typeof recipeGenerateRequestSchema>
