/**
 * Controlled registries for the recipe generator.
 * Shared between the server (validation) and the client (form options),
 * so both sides always agree on the allowed values.
 */

import type {
  AllergenId,
  BudgetPeriod,
  CuisineId,
  DietaryPreferenceId,
  EquipmentId,
  FitnessGoalId,
  MealSlot,
} from './types'

export interface RegistryOption<T extends string> {
  id: T
  label: string
}

/** Kitchen equipment selectable in Student Survival Mode (Phase 6). */
export const EQUIPMENT_OPTIONS: RegistryOption<EquipmentId>[] = [
  { id: 'rice-cooker', label: 'Rice cooker' },
  { id: 'microwave', label: 'Microwave' },
  { id: 'stove', label: 'Stove / hob' },
  { id: 'electric-kettle', label: 'Electric kettle' },
  { id: 'air-fryer', label: 'Air fryer' },
  { id: 'pressure-cooker', label: 'Pressure cooker' },
  { id: 'oven', label: 'Oven / toaster oven' },
]

export const EQUIPMENT_IDS = [
  'rice-cooker',
  'microwave',
  'stove',
  'electric-kettle',
  'air-fryer',
  'pressure-cooker',
  'oven',
] as const

/** Major allergens relevant to Malaysian home cooking. */
export const ALLERGENS: RegistryOption<AllergenId>[] = [
  { id: 'milk', label: 'Milk & dairy' },
  { id: 'egg', label: 'Egg' },
  { id: 'peanut', label: 'Peanut' },
  { id: 'tree_nut', label: 'Tree nuts' },
  { id: 'soy', label: 'Soy' },
  { id: 'wheat', label: 'Wheat / gluten' },
  { id: 'fish', label: 'Fish' },
  { id: 'shellfish', label: 'Shellfish / crustaceans' },
  { id: 'sesame', label: 'Sesame' },
  { id: 'mustard', label: 'Mustard' },
  { id: 'mollusc', label: 'Molluscs (clams, oysters, squid)' },
]

export const ALLERGEN_IDS = [
  'milk',
  'egg',
  'peanut',
  'tree_nut',
  'soy',
  'wheat',
  'fish',
  'shellfish',
  'sesame',
  'mustard',
  'mollusc',
] as const

export const DIETARY_PREFERENCES: RegistryOption<DietaryPreferenceId>[] = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'halal', label: 'Halal' },
  { id: 'high_protein', label: 'High protein' },
  { id: 'budget', label: 'Budget friendly' },
]

export const DIETARY_PREFERENCE_IDS = [
  'balanced',
  'vegetarian',
  'vegan',
  'halal',
  'high_protein',
  'budget',
] as const

export const FITNESS_GOALS: RegistryOption<FitnessGoalId>[] = [
  { id: 'balanced_eating', label: 'Balanced eating' },
  { id: 'weight_loss', label: 'Weight loss' },
  { id: 'muscle_gain', label: 'Muscle gain' },
  { id: 'weight_gain', label: 'Weight gain' },
  { id: 'budget_focused', label: 'Budget focused' },
]

export const FITNESS_GOAL_IDS = [
  'balanced_eating',
  'weight_loss',
  'muscle_gain',
  'weight_gain',
  'budget_focused',
] as const

export const CUISINES: RegistryOption<CuisineId>[] = [
  { id: 'any', label: 'Any cuisine' },
  { id: 'malaysian', label: 'Malaysian' },
  { id: 'malay', label: 'Malay' },
  { id: 'chinese', label: 'Chinese' },
  { id: 'indian', label: 'Indian' },
  { id: 'thai', label: 'Thai' },
  { id: 'indonesian', label: 'Indonesian' },
  { id: 'italian', label: 'Italian' },
  { id: 'mexican', label: 'Mexican' },
  { id: 'japanese', label: 'Japanese' },
  { id: 'korean', label: 'Korean' },
  { id: 'western', label: 'Western' },
  { id: 'middle_eastern', label: 'Middle Eastern' },
  { id: 'african', label: 'African' },
]

export const CUISINE_IDS = [
  'any',
  'malaysian',
  'malay',
  'chinese',
  'indian',
  'thai',
  'indonesian',
  'italian',
  'mexican',
  'japanese',
  'korean',
  'western',
  'middle_eastern',
  'african',
] as const

/** Labels used when describing a recipe's cuisine in human text. */
export const CUISINE_LABELS: Record<CuisineId, string> = CUISINES.reduce(
  (acc, c) => {
    acc[c.id] = c.label
    return acc
  },
  {} as Record<CuisineId, string>,
)

/** Cooking time ceiling options in minutes. */
export const COOKING_TIME_OPTIONS: number[] = [15, 20, 30, 45, 60, 90, 120]

/** Minimum/maximum servings accepted by the API. */
export const SERVINGS_MIN = 1
export const SERVINGS_MAX = 12

/** Ingredient count bounds accepted by the API. */
export const INGREDIENTS_MIN = 1
export const INGREDIENTS_MAX = 30

/** How long a single string ingredient name may be. */
export const INGREDIENT_NAME_MAX_LENGTH = 60

/** Canonical meal slots in display order. */
export const MEAL_SLOTS: RegistryOption<MealSlot>[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snack', label: 'Snack' },
]

export const MEAL_SLOT_IDS = ['breakfast', 'lunch', 'dinner', 'snack'] as const

export const MEAL_SLOT_LABELS: Record<MealSlot, string> = MEAL_SLOTS.reduce(
  (acc, slot) => {
    acc[slot.id] = slot.label
    return acc
  },
  {} as Record<MealSlot, string>,
)

/** Meal-plan generation bounds. */
export const MEAL_PLAN_DAYS_MIN = 1
export const MEAL_PLAN_DAYS_MAX = 7
export const MEALS_PER_DAY_MIN = 1
export const MEALS_PER_DAY_MAX = 4

/** Budget bounds in MYR. */
export const BUDGET_AMOUNT_MIN = 1
export const BUDGET_AMOUNT_MAX = 100000
export const HOUSEHOLD_SIZE_MIN = 1
export const HOUSEHOLD_SIZE_MAX = 20

/** Budget periods accepted by the planner. */
export const BUDGET_PERIODS: RegistryOption<BudgetPeriod>[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
]

export const BUDGET_PERIOD_IDS = ['daily', 'weekly', 'monthly'] as const

/** Up to how many recipes Gemini may return for a meal plan in one call. */
export const MEAL_PLAN_GEMINI_POOL_MAX = 10

/** How long the optional "specific dish" name may be. */
export const DISH_NAME_MAX_LENGTH = 80

/**
 * How many recipe suggestions one generation request may ask for. The
 * 2026-12-05 expansion raised the ceiling from 4 to 10 so the form's
 * "Custom" count option can offer more than the presets.
 */
export const RECIPE_COUNT_MIN = 1
export const RECIPE_COUNT_MAX = 10

/** Suggestion-count presets offered in the recipe generator form. */
export const RECIPE_COUNT_OPTIONS: number[] = [2, 3, 4]

/** Up to how many free-text allergies a user may add beyond the registry. */
export const CUSTOM_ALLERGIES_MAX = 10

/** Maximum length of one free-text allergy entry. */
export const CUSTOM_ALLERGY_NAME_MAX_LENGTH = 40

/** Up to how many free-text kitchen equipment items a student may add. */
export const CUSTOM_EQUIPMENT_MAX = 8

/** Maximum length of one free-text equipment entry. */
export const CUSTOM_EQUIPMENT_NAME_MAX_LENGTH = 40

/** Universal warning shown whenever allergens are relevant. */
export const CROSS_CONTAMINATION_WARNING =
  'Allergen information is estimated from BiteWise reference data. Always check product packaging and cross-contamination risks before cooking.'

/** Warning shown whenever free-text (non-registry) allergies are active. */
export const CUSTOM_ALLERGY_WARNING =
  'Your custom allergies are matched against recipe ingredient names and passed to the AI as strict requirements. BiteWise cannot detect hidden sources of an ingredient. Always check product packaging before cooking.'
