/**
 * Food log calculations (Phase 5).
 *
 * All nutrition values are computed from the trusted BiteWise ingredient
 * catalogue (per 100 g reference values adapted from USDA FoodData Central
 * and MyFCD) or from per-serving values already computed and stored by the
 * application. Gemini is never asked for nutritional values.
 *
 * The structural type `FoodLogLike` matches both the guest storage shape
 * (GuestFoodLog) and the Firestore shape (FoodLogDocument), so the same
 * pure functions serve both persistence layers.
 *
 * Pure TypeScript: no React, no Cloudflare, no Firebase, no DOM.
 */

import { convertToGrams } from './unit-conversion'
import type { AllergenId, MealSlot } from './types'
import type { NutritionTargets } from './nutrition-targets'

/** Fields every food log record shares, regardless of storage layer. */
export interface FoodLogLike {
  id: string
  /** ISO date (YYYY-MM-DD) the food was eaten on. */
  date: string
  mealSlot: MealSlot
  description: string
  calories: number
  protein: number
  carbs: number
  fat: number
  source: 'manual' | 'recipe'
  recipeId: string | null
}

/** Per-serving nutrition values as stored on saved recipes. */
export interface PerServingNutrition {
  calories: number
  protein: number
  carbs: number
  fat: number
}

/** Result of the manual food portion calculator. */
export interface ManualPortionResult {
  /** False when the food id is not in the catalogue (nothing was computed). */
  found: boolean
  displayName: string
  /** Resolved grams for the requested portion. */
  grams: number
  /** True when the unit could not be converted exactly. */
  estimated: boolean
  calories: number
  protein: number
  carbs: number
  fat: number
  allergens: AllergenId[]
}

/** Totals for one or more food log entries. */
export interface NutritionTotals {
  calories: number
  protein: number
  carbs: number
  fat: number
  entryCount: number
}

/** One day of a zero-filled nutrition history series (ascending dates). */
export interface DailyNutrition {
  date: string
  calories: number
  protein: number
  carbs: number
  fat: number
  entryCount: number
}

export interface NutritionProgress {
  caloriesPercent: number
  proteinPercent: number
  carbsPercent: number
  fatPercent: number
  /** Whether calories are under, within or over the estimated target. */
  caloriesStatus: 'under' | 'within' | 'over'
}

/** Ratio bounds for the "within target" calorie band (±10%). */
export const CALORIE_WITHIN_MIN_RATIO = 0.9
export const CALORIE_WITHIN_MAX_RATIO = 1.1

/**
 * Portion calculator for manual food logging.
 * Converts a catalogue food + quantity + unit into grams and reference
 * nutrition values for that portion.
 */
export function computeManualPortion(
  foodId: string,
  quantity: number,
  unit: string,
): ManualPortionResult {
  const converted = convertToGrams({ name: foodId, quantity, unit })
  const meta = converted.meta

  if (!meta) {
    return {
      found: false,
      displayName: foodId,
      grams: 0,
      estimated: false,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      allergens: [],
    }
  }

  const factor = converted.grams / 100
  return {
    found: true,
    displayName: meta.displayName,
    grams: Math.round(converted.grams * 10) / 10,
    estimated: converted.estimated,
    calories: Math.round(meta.nutritionPer100g.calories * factor),
    protein: round1(meta.nutritionPer100g.protein * factor),
    carbs: round1(meta.nutritionPer100g.carbs * factor),
    fat: round1(meta.nutritionPer100g.fat * factor),
    allergens: meta.allergens,
  }
}

/**
 * Scale a saved recipe's stored per-serving nutrition by the number of
 * portions eaten. Portion is clamped to a positive number.
 */
export function computeRecipePortion(
  perServing: PerServingNutrition,
  portions: number,
): PerServingNutrition {
  const safePortions = Number.isFinite(portions) && portions > 0 ? portions : 1
  return {
    calories: Math.round(perServing.calories * safePortions),
    protein: round1(perServing.protein * safePortions),
    carbs: round1(perServing.carbs * safePortions),
    fat: round1(perServing.fat * safePortions),
  }
}

/** Sum nutrition across food log entries. */
export function summariseFoodLogs(logs: FoodLogLike[]): NutritionTotals {
  let calories = 0
  let protein = 0
  let carbs = 0
  let fat = 0

  for (const log of logs) {
    calories += log.calories
    protein += log.protein
    carbs += log.carbs
    fat += log.fat
  }

  return {
    calories: Math.round(calories),
    protein: round1(protein),
    carbs: round1(carbs),
    fat: round1(fat),
    entryCount: logs.length,
  }
}

/**
 * Build a zero-filled daily nutrition history for the `days` days ending on
 * `todayIso` (inclusive), ascending by date. Days without logs appear with
 * zero values so charts never show gaps.
 */
export function buildDailyNutritionHistory(
  logs: FoodLogLike[],
  days: number,
  todayIso: string,
): DailyNutrition[] {
  const safeDays = Number.isFinite(days) && days > 0 ? Math.floor(days) : 1
  const byDate = new Map<string, FoodLogLike[]>()
  for (const log of logs) {
    const existing = byDate.get(log.date)
    if (existing) {
      existing.push(log)
    } else {
      byDate.set(log.date, [log])
    }
  }

  const history: DailyNutrition[] = []
  for (let offset = safeDays - 1; offset >= 0; offset -= 1) {
    const date = addDaysIso(todayIso, -offset)
    const dayLogs = byDate.get(date) ?? []
    const totals = summariseFoodLogs(dayLogs)
    history.push({
      date,
      calories: totals.calories,
      protein: totals.protein,
      carbs: totals.carbs,
      fat: totals.fat,
      entryCount: totals.entryCount,
    })
  }
  return history
}

/**
 * Find an existing recipe-source log for the same date, slot and recipe.
 * Used to prevent accidental duplicate logging of a confirmed meal.
 */
export function findDuplicateMealLog<T extends FoodLogLike>(
  logs: T[],
  input: { date: string; slot: MealSlot; recipeId: string },
): T | null {
  return (
    logs.find(
      (log) =>
        log.source === 'recipe' &&
        log.recipeId === input.recipeId &&
        log.date === input.date &&
        log.mealSlot === input.slot,
    ) ?? null
  )
}

/** Whether a planned meal (date + slot + recipe) has already been eaten. */
export function isPlannedMealEaten(
  logs: FoodLogLike[],
  input: { date: string; slot: MealSlot; recipeId: string },
): boolean {
  return findDuplicateMealLog(logs, input) !== null
}

/** Compare totals against estimated targets, as percentages. */
export function nutritionProgress(
  totals: NutritionTotals,
  targets: Pick<NutritionTargets, 'calories' | 'proteinGrams' | 'carbGrams' | 'fatGrams'>,
): NutritionProgress {
  const caloriesPercent = usagePercent(totals.calories, targets.calories)
  const ratio =
    targets.calories > 0 ? totals.calories / targets.calories : totals.calories > 0 ? 1.1 : 0

  let caloriesStatus: NutritionProgress['caloriesStatus'] = 'within'
  if (ratio < CALORIE_WITHIN_MIN_RATIO) {
    caloriesStatus = 'under'
  } else if (ratio > CALORIE_WITHIN_MAX_RATIO) {
    caloriesStatus = 'over'
  }

  return {
    caloriesPercent,
    proteinPercent: usagePercent(totals.protein, targets.proteinGrams),
    carbsPercent: usagePercent(totals.carbs, targets.carbGrams),
    fatPercent: usagePercent(totals.fat, targets.fatGrams),
    caloriesStatus,
  }
}

/** Add (or subtract) whole days from an ISO date string. UTC-safe. */
export function addDaysIso(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function usagePercent(value: number, target: number): number {
  if (target <= 0) {
    return value > 0 ? 100 : 0
  }
  return Math.round((value / target) * 1000) / 10
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}
