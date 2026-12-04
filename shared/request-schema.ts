/**
 * Server-side request validation for POST /api/recipes/generate.
 * Zod is the security boundary — client validation is convenience only.
 */

import { z } from 'zod'

import {
  ASSISTANT_HISTORY_MAX,
  ASSISTANT_HISTORY_TEXT_MAX_LENGTH,
  ASSISTANT_QUESTION_MAX_LENGTH,
  ASSISTANT_QUESTION_MIN_LENGTH,
} from './assistant'
import {
  ALLERGEN_IDS,
  BUDGET_AMOUNT_MAX,
  BUDGET_AMOUNT_MIN,
  COOKING_TIME_OPTIONS,
  CUISINE_IDS,
  CUSTOM_ALLERGIES_MAX,
  CUSTOM_ALLERGY_NAME_MAX_LENGTH,
  CUSTOM_EQUIPMENT_MAX,
  CUSTOM_EQUIPMENT_NAME_MAX_LENGTH,
  DISH_NAME_MAX_LENGTH,
  DIETARY_PREFERENCE_IDS,
  EQUIPMENT_IDS,
  FITNESS_GOAL_IDS,
  INGREDIENTS_MAX,
  INGREDIENTS_MIN,
  INGREDIENT_NAME_MAX_LENGTH,
  MEALS_PER_DAY_MAX,
  MEALS_PER_DAY_MIN,
  MEAL_PLAN_DAYS_MAX,
  MEAL_PLAN_DAYS_MIN,
  RECIPE_COUNT_MAX,
  RECIPE_COUNT_MIN,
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

/** Free-text allergy entry (beyond the allergen registry). */
const customAllergyName = z
  .string()
  .trim()
  .min(1, 'Custom allergy cannot be empty.')
  .max(
    CUSTOM_ALLERGY_NAME_MAX_LENGTH,
    `Custom allergy must be at most ${CUSTOM_ALLERGY_NAME_MAX_LENGTH} characters.`,
  )
  .refine((value) => /^[a-zA-Z\s\-']+$/.test(value), {
    message: 'Custom allergy contains unsupported characters.',
  })

/** Free-text kitchen equipment entry (beyond the equipment registry). */
const customEquipmentName = z
  .string()
  .trim()
  .min(1, 'Custom equipment cannot be empty.')
  .max(
    CUSTOM_EQUIPMENT_NAME_MAX_LENGTH,
    `Custom equipment must be at most ${CUSTOM_EQUIPMENT_NAME_MAX_LENGTH} characters.`,
  )
  .refine((value) => /^[a-zA-Z0-9\s\-'()]+$/.test(value), {
    message: 'Custom equipment contains unsupported characters.',
  })

/**
 * Optional specific-dish name (2026-12-05 expansion). Letters, spaces and
 * modest punctuation only; the string is echoed into AI prompts, so the
 * charset is kept conservative.
 */
const dishName = z
  .string()
  .trim()
  .min(1, 'Dish name cannot be empty when provided.')
  .max(DISH_NAME_MAX_LENGTH, `Dish name must be at most ${DISH_NAME_MAX_LENGTH} characters.`)
  .refine((value) => /^[a-zA-Z0-9\s\-'(),.]+$/.test(value), {
    message: 'Dish name contains unsupported characters.',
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
  customAllergies: z
    .array(customAllergyName)
    .max(CUSTOM_ALLERGIES_MAX, `At most ${CUSTOM_ALLERGIES_MAX} custom allergies are allowed.`)
    .default([]),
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
  /** Optional specific dish the user wants to cook (2026-12-05 expansion). */
  dishName: dishName.optional(),
  /**
   * How many distinct recipe suggestions to return. Defaults to 1 for
   * pre-existing clients (2026-12-05 expansion).
   */
  recipeCount: z
    .number()
    .int('Recipe count must be a whole number.')
    .min(RECIPE_COUNT_MIN, `Recipe count must be at least ${RECIPE_COUNT_MIN}.`)
    .max(RECIPE_COUNT_MAX, `Recipe count must be at most ${RECIPE_COUNT_MAX}.`)
    .default(RECIPE_COUNT_MIN),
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

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a YYYY-MM-DD date.')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  }, 'Use a real calendar date.')

/** Server-side validation for POST /api/meal-plans/generate. */
export const mealPlanGenerateRequestSchema = z.object({
  startDate: isoDate,
  days: z
    .number()
    .int('Days must be a whole number.')
    .min(MEAL_PLAN_DAYS_MIN, `Plan at least ${MEAL_PLAN_DAYS_MIN} day.`)
    .max(MEAL_PLAN_DAYS_MAX, `At most ${MEAL_PLAN_DAYS_MAX} days can be planned.`),
  budget: z
    .number()
    .finite('Budget must be a number.')
    .min(BUDGET_AMOUNT_MIN, `Budget must be at least RM ${BUDGET_AMOUNT_MIN}.`)
    .max(BUDGET_AMOUNT_MAX, `Budget must be at most RM ${BUDGET_AMOUNT_MAX}.`),
  currency: z.literal('MYR').default('MYR'),
  country: z.literal('MY').default('MY'),
  servings: z
    .number()
    .int('Servings must be a whole number.')
    .min(SERVINGS_MIN, `Servings must be at least ${SERVINGS_MIN}.`)
    .max(SERVINGS_MAX, `Servings must be at most ${SERVINGS_MAX}.`),
  goal: z.enum(FITNESS_GOAL_IDS),
  cuisine: z.enum(CUISINE_IDS),
  allergies: z
    .array(z.enum(ALLERGEN_IDS))
    .max(ALLERGEN_IDS.length, 'Too many allergies selected.'),
  customAllergies: z
    .array(customAllergyName)
    .max(CUSTOM_ALLERGIES_MAX, `At most ${CUSTOM_ALLERGIES_MAX} custom allergies are allowed.`)
    .default([]),
  mealsPerDay: z
    .number()
    .int('Meals per day must be a whole number.')
    .min(MEALS_PER_DAY_MIN, `Plan at least ${MEALS_PER_DAY_MIN} meal per day.`)
    .max(MEALS_PER_DAY_MAX, `At most ${MEALS_PER_DAY_MAX} meals per day are supported.`),
  dietaryPreferences: z
    .array(z.enum(DIETARY_PREFERENCE_IDS))
    .max(DIETARY_PREFERENCE_IDS.length, 'Too many dietary preferences selected.'),
  equipment: z
    .array(z.enum(EQUIPMENT_IDS))
    .max(EQUIPMENT_IDS.length, 'Too many equipment items selected.')
    .optional(),
  customEquipment: z
    .array(customEquipmentName)
    .max(CUSTOM_EQUIPMENT_MAX, `At most ${CUSTOM_EQUIPMENT_MAX} custom equipment items are allowed.`)
    .default([]),
  seed: z.number().int().min(0).max(100000).optional(),
})

export type MealPlanGenerateRequestParsed = z.infer<typeof mealPlanGenerateRequestSchema>

// ---------------------------------------------------------------------------
// POST /api/assistant/ask (Phase 7)
// ---------------------------------------------------------------------------

/** Server-side validation for POST /api/assistant/ask. */
export const assistantAskRequestSchema = z.object({
  question: z
    .string()
    .trim()
    .min(
      ASSISTANT_QUESTION_MIN_LENGTH,
      `Question must be at least ${ASSISTANT_QUESTION_MIN_LENGTH} characters.`,
    )
    .max(
      ASSISTANT_QUESTION_MAX_LENGTH,
      `Question must be at most ${ASSISTANT_QUESTION_MAX_LENGTH} characters.`,
    ),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z
          .string()
          .trim()
          .min(1, 'History text cannot be empty.')
          .max(
            ASSISTANT_HISTORY_TEXT_MAX_LENGTH,
            `History text must be at most ${ASSISTANT_HISTORY_TEXT_MAX_LENGTH} characters.`,
          ),
      }),
    )
    .max(ASSISTANT_HISTORY_MAX, `At most ${ASSISTANT_HISTORY_MAX} history entries are allowed.`)
    .default([]),
})

export type AssistantAskRequestParsed = z.infer<typeof assistantAskRequestSchema>
