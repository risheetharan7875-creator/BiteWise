/**
 * Estimated daily calorie and macronutrient targets (Phase 5).
 *
 * Targets are computed deterministically from user-entered profile values
 * using the Mifflin-St Jeor resting metabolic rate equation and standard
 * activity multipliers. This is application-owned arithmetic — Gemini is
 * never asked for nutritional values.
 *
 * The results are ESTIMATES for guidance only, not medical advice, and
 * every surface that displays them must say so.
 *
 * Pure TypeScript: no React, no Cloudflare, no Firebase, no DOM.
 */

import type { MealSlot } from './types'

/** Biological sex used by the BMR equation. */
export type NutritionSex = 'male' | 'female'

/** Daily activity level multipliers (standard Mifflin-St Jeor factors). */
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active'

/** What the user wants the calorie target to aim for. */
export type NutritionGoal = 'maintain' | 'lose' | 'gain'

export interface NutritionProfileInput {
  sex: NutritionSex
  /** Years, clamped to PROFILE_AGE bounds. */
  age: number
  /** Centimetres, clamped to PROFILE_HEIGHT bounds. */
  heightCm: number
  /** Kilograms, clamped to PROFILE_WEIGHT bounds. */
  weightKg: number
  activityLevel: ActivityLevel
  goal: NutritionGoal
}

export interface NutritionTargets {
  /** Estimated daily calorie target, whole kcal. */
  calories: number
  /** Estimated daily protein target, whole grams. */
  proteinGrams: number
  /** Estimated daily carbohydrate target, whole grams. */
  carbGrams: number
  /** Estimated daily fat target, whole grams. */
  fatGrams: number
  /** Resting metabolic rate estimate before activity. */
  bmr: number
  /** Total daily energy expenditure estimate before goal adjustment. */
  tdee: number
  sex: NutritionSex
  age: number
  heightCm: number
  weightKg: number
  activityLevel: ActivityLevel
  goal: NutritionGoal
  /** Identifies the formula so the UI can label the estimate honestly. */
  method: 'mifflin-st-jeor'
}

export const NUTRITION_PROFILE_AGE_MIN = 15
export const NUTRITION_PROFILE_AGE_MAX = 90
export const NUTRITION_PROFILE_HEIGHT_MIN = 120
export const NUTRITION_PROFILE_HEIGHT_MAX = 220
export const NUTRITION_PROFILE_WEIGHT_MIN = 30
export const NUTRITION_PROFILE_WEIGHT_MAX = 200

/** Safety floors below which calorie targets are never set (kcal/day). */
export const CALORIE_FLOOR_FEMALE = 1200
export const CALORIE_FLOOR_MALE = 1500
export const CALORIE_CEILING = 4000

/** Whole-kcal rounding. */
export const ACTIVITY_LEVELS: Array<{ id: ActivityLevel; label: string; factor: number }> = [
  { id: 'sedentary', label: 'Sedentary (little or no exercise)', factor: 1.2 },
  { id: 'light', label: 'Lightly active (light exercise 1–3 days/week)', factor: 1.375 },
  { id: 'moderate', label: 'Moderately active (moderate exercise 3–5 days/week)', factor: 1.55 },
  { id: 'active', label: 'Very active (hard exercise 6–7 days/week)', factor: 1.725 },
]

export const ACTIVITY_LEVEL_IDS = ['sedentary', 'light', 'moderate', 'active'] as const

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
}

/** Calorie multiplier and macro energy split per goal. Splits sum to 1. */
export const NUTRITION_GOAL_SETTINGS: Record<
  NutritionGoal,
  { label: string; calorieMultiplier: number; carbs: number; protein: number; fat: number }
> = {
  maintain: {
    label: 'Maintain weight',
    calorieMultiplier: 1,
    carbs: 0.5,
    protein: 0.2,
    fat: 0.3,
  },
  lose: {
    label: 'Lose weight',
    calorieMultiplier: 0.85,
    carbs: 0.4,
    protein: 0.3,
    fat: 0.3,
  },
  gain: {
    label: 'Gain weight / build muscle',
    calorieMultiplier: 1.1,
    carbs: 0.5,
    protein: 0.25,
    fat: 0.25,
  },
}

export const NUTRITION_GOALS: Array<{ id: NutritionGoal; label: string }> = [
  { id: 'maintain', label: 'Maintain weight' },
  { id: 'lose', label: 'Lose weight' },
  { id: 'gain', label: 'Gain weight / build muscle' },
]

export const NUTRITION_GOAL_IDS = ['maintain', 'lose', 'gain'] as const

/** Portion units offered by the manual food log portion calculator. */
export const FOOD_PORTION_UNITS = ['g', 'kg', 'ml', 'piece', 'cup', 'tbsp', 'tsp'] as const

export type FoodPortionUnit = (typeof FOOD_PORTION_UNITS)[number]

/** Meal slots available when logging food. Reuses the planner's slots. */
export const FOOD_LOG_SLOTS: Array<{ id: MealSlot; label: string }> = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snack', label: 'Snack' },
]

/** Energy per gram factors used to convert macro energy splits into grams. */
const KCAL_PER_G_PROTEIN = 4
const KCAL_PER_G_CARB = 4
const KCAL_PER_G_FAT = 9

/**
 * Mifflin-St Jeor resting metabolic rate.
 * male:   10·kg + 6.25·cm − 5·age + 5
 * female: 10·kg + 6.25·cm − 5·age − 161
 */
export function calculateBmr(
  sex: NutritionSex,
  weightKg: number,
  heightCm: number,
  age: number,
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return Math.round(sex === 'male' ? base + 5 : base - 161)
}

/**
 * Compute estimated daily targets from a profile.
 * Invalid or out-of-range values are clamped to the documented bounds so
 * the function is total and never produces NaN.
 */
export function calculateNutritionTargets(input: NutritionProfileInput): NutritionTargets {
  const sex: NutritionSex = input.sex === 'male' ? 'male' : 'female'
  const age = clamp(Math.round(input.age), NUTRITION_PROFILE_AGE_MIN, NUTRITION_PROFILE_AGE_MAX)
  const heightCm = clamp(
    Math.round(input.heightCm),
    NUTRITION_PROFILE_HEIGHT_MIN,
    NUTRITION_PROFILE_HEIGHT_MAX,
  )
  const weightKg = clamp(
    Math.round(input.weightKg),
    NUTRITION_PROFILE_WEIGHT_MIN,
    NUTRITION_PROFILE_WEIGHT_MAX,
  )
  const activityLevel: ActivityLevel = ACTIVITY_LEVEL_IDS.includes(
    input.activityLevel as (typeof ACTIVITY_LEVEL_IDS)[number],
  )
    ? input.activityLevel
    : 'sedentary'
  const goal: NutritionGoal = NUTRITION_GOAL_IDS.includes(
    input.goal as (typeof NUTRITION_GOAL_IDS)[number],
  )
    ? input.goal
    : 'maintain'

  const bmr = calculateBmr(sex, weightKg, heightCm, age)
  const tdee = Math.round(bmr * ACTIVITY_FACTORS[activityLevel])

  const floor = sex === 'male' ? CALORIE_FLOOR_MALE : CALORIE_FLOOR_FEMALE
  const calories = clamp(Math.round(tdee * NUTRITION_GOAL_SETTINGS[goal].calorieMultiplier), floor, CALORIE_CEILING)

  const settings = NUTRITION_GOAL_SETTINGS[goal]
  const proteinGrams = Math.round((calories * settings.protein) / KCAL_PER_G_PROTEIN)
  const carbGrams = Math.round((calories * settings.carbs) / KCAL_PER_G_CARB)
  const fatGrams = Math.round((calories * settings.fat) / KCAL_PER_G_FAT)

  return {
    calories,
    proteinGrams,
    carbGrams,
    fatGrams,
    bmr,
    tdee,
    sex,
    age,
    heightCm,
    weightKg,
    activityLevel,
    goal,
    method: 'mifflin-st-jeor',
  }
}

/** Label shown wherever targets appear, so estimates are never silent. */
export const NUTRITION_ESTIMATE_DISCLAIMER =
  'Targets are rough estimates from the Mifflin-St Jeor formula using your profile values. They are general guidance, not medical advice — consult a professional for personal dietary needs.'

/** Data source label for food log nutrition estimates. */
export const FOOD_LOG_DATA_SOURCE =
  'BiteWise reference food data (per 100 g values adapted from USDA FoodData Central and MyFCD)'

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min
  }
  return Math.min(max, Math.max(min, value))
}
