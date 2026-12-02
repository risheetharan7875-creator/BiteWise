/**
 * Nutrition goal and food log persistence for Phase 5.
 *
 * Guests use the versioned localStorage document. Registered users use the
 * nutritionGoals/foodLogs Firestore subcollections. All nutrition values
 * are computed by the application from trusted reference data before they
 * reach this layer; nothing here asks an AI provider.
 *
 * A planned meal is never logged automatically — recipe-source food logs
 * are only created by the explicit "I ate this meal" confirmation, and
 * duplicate confirmations for the same date, slot and recipe are rejected.
 */

import type { User } from 'firebase/auth'

import {
  listUserFoodLogs,
  listUserNutritionGoals,
  saveUserFoodLog,
  saveUserNutritionGoal,
  deleteUserFoodLog,
} from '@/services/firestore-service'
import {
  computeManualPortion,
  computeRecipePortion,
  findDuplicateMealLog,
  type PerServingNutrition,
} from '@shared/food-log'
import {
  calculateNutritionTargets,
  type NutritionProfileInput,
  type NutritionTargets,
} from '@shared/nutrition-targets'
import type { MealSlot } from '@shared/types'
import {
  generateGuestId,
  readGuestData,
  touchGuestData,
  writeGuestData,
} from '@/services/guest-storage'
import type { GuestData, GuestFoodLog, GuestNutritionGoal } from '@/types/guest'
import type { FoodLogDocument, NutritionGoalDocument } from '@/types/firestore'

export interface NutritionStoreUser {
  user: User | null
  guestData: GuestData | null
}

/** Minimal recipe fields needed to log a meal from a saved recipe. */
export interface LogRecipeInput {
  recipeId: string
  recipeTitle: string
  servingsPerRecipe: number
  perServing: PerServingNutrition
}

/** Draft for the single active nutrition goal (profile + computed targets). */
export interface NutritionGoalDraft {
  profile: NutritionProfileInput
  startDate?: string
}

/** Result of the explicit "I ate this meal" confirmation. */
export interface LogMealResult {
  status: 'created' | 'duplicate'
  log: FoodLogDocument | null
}

/** Result of a manual food log attempt. */
export interface LogFoodResult {
  status: 'created' | 'unknown-food'
  log: FoodLogDocument | null
}

/** Most recent (single active) nutrition goal for the session. */
export async function loadNutritionGoal({
  user,
  guestData,
}: NutritionStoreUser): Promise<NutritionGoalDocument | null> {
  if (user) {
    const goals = await listUserNutritionGoals(user.uid)
    return goals[0] ?? null
  }
  const data = readGuestData() ?? guestData
  const goal = data?.nutritionGoals[0]
  return goal ? guestGoalToDocument(goal) : null
}

/** Create or replace the single active nutrition goal. */
export async function saveNutritionGoal(
  { user, guestData }: NutritionStoreUser,
  draft: NutritionGoalDraft,
): Promise<NutritionGoalDocument> {
  const now = new Date().toISOString()
  const targets = calculateNutritionTargets(draft.profile)
  const goal: NutritionGoalDocument = {
    id: 'primary-goal',
    ownerId: user?.uid ?? '',
    dailyCalories: targets.calories,
    dailyProtein: targets.proteinGrams,
    dailyCarbs: targets.carbGrams,
    dailyFat: targets.fatGrams,
    startDate: draft.startDate ?? now.slice(0, 10),
    endDate: null,
    profile: draft.profile,
    method: targets.method,
    createdAt: now,
    updatedAt: now,
  }

  if (user) {
    const existing = await listUserNutritionGoals(user.uid)
    const previous = existing.find((candidate) => candidate.id === goal.id)
    await saveUserNutritionGoal(user.uid, {
      ...goal,
      createdAt: previous?.createdAt ?? now,
    })
    return goal
  }

  const data = readGuestData() ?? guestData
  if (!data) {
    throw new Error('No active session to save the nutrition goal into.')
  }

  const previous = data.nutritionGoals.find((candidate) => candidate.id === goal.id)
  const stored: GuestNutritionGoal = {
    id: goal.id,
    dailyCalories: goal.dailyCalories,
    dailyProtein: goal.dailyProtein,
    dailyCarbs: goal.dailyCarbs,
    dailyFat: goal.dailyFat,
    startDate: goal.startDate,
    endDate: null,
    profile: goal.profile,
    method: goal.method,
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
  }
  const updated = touchGuestData({
    ...data,
    nutritionGoals: [
      stored,
      ...data.nutritionGoals.filter((candidate) => candidate.id !== stored.id),
    ],
  })
  if (!writeGuestData(updated)) {
    throw new Error('Could not save the nutrition goal to local storage.')
  }
  return goal
}

/** Targets of the saved goal, or null when the user has not set one. */
export function targetsFromGoal(goal: NutritionGoalDocument | null): NutritionTargets | null {
  if (!goal) {
    return null
  }
  const profile: NutritionProfileInput = goal.profile ?? {
    sex: 'male',
    age: 30,
    heightCm: 170,
    weightKg: 70,
    activityLevel: 'sedentary',
    goal: 'maintain',
  }
  const recomputed = calculateNutritionTargets(profile)
  // Prefer the stored target numbers; recompute only the profile-derived
  // fields (bmr/tdee) for display.
  return {
    ...recomputed,
    calories: goal.dailyCalories,
    proteinGrams: goal.dailyProtein,
    carbGrams: goal.dailyCarbs,
    fatGrams: goal.dailyFat,
  }
}

/** Food logs within an inclusive ISO date range (newest first). */
export async function loadFoodLogs(
  { user, guestData }: NutritionStoreUser,
  startDate: string,
  endDate: string,
): Promise<FoodLogDocument[]> {
  if (user) {
    return listUserFoodLogs(user.uid, startDate, endDate)
  }
  const data = readGuestData() ?? guestData
  const logs = (data?.foodLogs ?? [])
    .filter((log) => log.date >= startDate && log.date <= endDate)
    .map(guestLogToDocument)
  logs.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  return logs
}

/** Log a manual food entry computed from the trusted catalogue. */
export async function logManualFood(
  store: NutritionStoreUser,
  input: {
    date: string
    mealSlot: MealSlot
    foodId: string
    quantity: number
    unit: string
  },
): Promise<LogFoodResult> {
  const portion = computeManualPortion(input.foodId, input.quantity, input.unit)
  if (!portion.found) {
    return { status: 'unknown-food', log: null }
  }

  const description = buildDescription(portion.displayName, input.quantity, input.unit)
  const log = await persistFoodLog(store, {
    date: input.date,
    mealSlot: input.mealSlot,
    description,
    calories: portion.calories,
    protein: portion.protein,
    carbs: portion.carbs,
    fat: portion.fat,
    source: 'manual',
    recipeId: null,
  })
  return { status: 'created', log }
}

/**
 * Confirm that a meal was eaten ("I ate this meal").
 * Rejects duplicates for the same date, slot and recipe so one planned
 * meal can never be logged twice by accident.
 */
export async function logRecipeMeal(
  store: NutritionStoreUser,
  input: {
    date: string
    mealSlot: MealSlot
    recipe: LogRecipeInput
    /** Portions eaten (e.g. the plan's serving count, or a custom portion). */
    portions: number
  },
): Promise<LogMealResult> {
  const existing = await loadFoodLogs(store, input.date, input.date)
  const duplicate = findDuplicateMealLog(existing, {
    date: input.date,
    slot: input.mealSlot,
    recipeId: input.recipe.recipeId,
  })
  if (duplicate) {
    return { status: 'duplicate', log: duplicate }
  }

  const scaled = computeRecipePortion(input.recipe.perServing, input.portions)
  const portionLabel =
    input.portions === 1 ? '1 serving' : `${round1Label(input.portions)} servings`
  const log = await persistFoodLog(store, {
    date: input.date,
    mealSlot: input.mealSlot,
    description: `${input.recipe.recipeTitle} (${portionLabel})`,
    calories: scaled.calories,
    protein: scaled.protein,
    carbs: scaled.carbs,
    fat: scaled.fat,
    source: 'recipe',
    recipeId: input.recipe.recipeId,
  })
  return { status: 'created', log }
}

/** Remove a food log entry. */
export async function deleteFoodLog(
  { user, guestData }: NutritionStoreUser,
  logId: string,
): Promise<void> {
  if (user) {
    await deleteUserFoodLog(user.uid, logId)
    return
  }
  const data = readGuestData() ?? guestData
  if (!data) {
    return
  }
  const updated = touchGuestData({
    ...data,
    foodLogs: data.foodLogs.filter((log) => log.id !== logId),
  })
  writeGuestData(updated)
}

async function persistFoodLog(
  { user, guestData }: NutritionStoreUser,
  entry: Omit<FoodLogDocument, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<FoodLogDocument> {
  const now = new Date().toISOString()
  const log: FoodLogDocument = {
    id: `log-${generateGuestId()}`,
    ownerId: user?.uid ?? '',
    ...entry,
    createdAt: now,
    updatedAt: now,
  }

  if (user) {
    await saveUserFoodLog(user.uid, log)
    return log
  }

  const data = readGuestData() ?? guestData
  if (!data) {
    throw new Error('No active session to save the food log into.')
  }

  const stored: GuestFoodLog = {
    id: log.id,
    date: log.date,
    mealSlot: log.mealSlot,
    description: log.description,
    calories: log.calories,
    protein: log.protein,
    carbs: log.carbs,
    fat: log.fat,
    source: log.source,
    recipeId: log.recipeId,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
  }
  const updated = touchGuestData({
    ...data,
    foodLogs: [stored, ...data.foodLogs],
  })
  if (!writeGuestData(updated)) {
    throw new Error('Could not save the food log to local storage.')
  }
  return log
}

function guestGoalToDocument(goal: GuestNutritionGoal): NutritionGoalDocument {
  return {
    id: goal.id,
    ownerId: '',
    dailyCalories: goal.dailyCalories,
    dailyProtein: goal.dailyProtein,
    dailyCarbs: goal.dailyCarbs,
    dailyFat: goal.dailyFat,
    startDate: goal.startDate,
    endDate: goal.endDate,
    profile: goal.profile,
    method: goal.method,
    createdAt: goal.createdAt,
    updatedAt: goal.updatedAt,
  }
}

function guestLogToDocument(log: GuestFoodLog): FoodLogDocument {
  return {
    id: log.id,
    ownerId: '',
    date: log.date,
    mealSlot: log.mealSlot,
    description: log.description,
    calories: log.calories,
    protein: log.protein,
    carbs: log.carbs,
    fat: log.fat,
    source: log.source,
    recipeId: log.recipeId,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
  }
}

function buildDescription(name: string, quantity: number, unit: string): string {
  const quantityLabel = Number.isInteger(quantity) ? String(quantity) : round1Label(quantity)
  return `${name} (${quantityLabel} ${unit})`
}

function round1Label(value: number): string {
  return (Math.round(value * 10) / 10).toString()
}
