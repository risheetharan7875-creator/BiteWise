/**
 * Meal planner integration for the recipe generator.
 *
 * "Add recipe to meal planner" places a saved recipe into the next free
 * dinner slot of the current week's plan (Monday–Sunday). The plan is
 * created on demand and persisted to guest storage or Firestore.
 */

import type { User } from 'firebase/auth'

import type { GeneratedMealPlan, MealSlot, RecipeSource } from '@shared/types'

import {
  deleteUserMealPlan,
  listUserMealPlans,
  saveUserMealPlan,
} from '@/services/firestore-service'
import {
  readGuestData,
  touchGuestData,
  writeGuestData,
} from '@/services/guest-storage'
import { saveRecipe } from '@/services/recipe-store'
import type { GuestData, GuestMealPlan } from '@/types/guest'
import type { MealPlanDocument } from '@/types/firestore'
import { generatedRecipeToRecord, type RecipeRecord } from '@/types/recipe'

export interface MealPlannerStoreUser {
  user: User | null
  guestData: GuestData | null
}

export interface AddToPlannerResult {
  ok: boolean
  /** e.g. "Tuesday dinner" — describes where the recipe landed. */
  slotLabel?: string
  error?: string
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

/** ISO date (YYYY-MM-DD) of the Monday of the week containing `date`. */
export function getWeekStart(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const day = d.getUTCDay() === 0 ? 7 : d.getUTCDay() // Monday = 1 ... Sunday = 7
  d.setUTCDate(d.getUTCDate() - (day - 1))
  return d.toISOString().slice(0, 10)
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Create a seven-day plan with four empty canonical slots per day. */
export function createEmptyWeekPlan(startISO: string, id: string): MealPlanDocument {
  const now = new Date().toISOString()
  return {
    id,
    ownerId: '',
    name: 'This week',
    startDate: startISO,
    days: Array.from({ length: 7 }, (_, index) => ({
      date: addDays(startISO, index),
      meals: (['breakfast', 'lunch', 'dinner', 'snack'] as const).map((slot) => ({
        slot,
        recipeId: null,
        servings: 1,
      })),
    })),
    createdAt: now,
    updatedAt: now,
  }
}

/**
 * Add a recipe to the current week's meal plan in the next free dinner slot.
 * Falls back to the first free lunch slot, then any free slot.
 */
export async function addRecipeToMealPlan(
  { user, guestData }: MealPlannerStoreUser,
  recipe: RecipeRecord,
): Promise<AddToPlannerResult> {
  const weekStart = getWeekStart(new Date())

  if (user) {
    const plans = await listUserMealPlans(user.uid)
    let plan = plans.find((p) => p.startDate === weekStart)
    if (!plan) {
      plan = createEmptyWeekPlan(weekStart, `plan-${weekStart}`)
    }
    const updated = placeRecipe(plan, recipe)
    if (!updated) {
      return { ok: false, error: 'This week already has no free meal slots.' }
    }
    const { slotLabel, ...planWithoutLabel } = updated
    await saveUserMealPlan(user.uid, { ...planWithoutLabel, ownerId: user.uid })
    return { ok: true, slotLabel }
  }

  // localStorage is the source of truth; the context copy can be stale.
  const data = readGuestData() ?? guestData
  if (!data) {
    return { ok: false, error: 'No active session for the meal planner.' }
  }

  let plan = data.mealPlans.find((p) => p.startDate === weekStart)
  if (!plan) {
    plan = {
      ...createEmptyWeekPlan(weekStart, `plan-${weekStart}`),
      createdAt: new Date().toISOString(),
    } as GuestMealPlan
  }

  const updated = placeRecipe(plan, recipe)
  if (!updated) {
    return { ok: false, error: 'This week already has no free meal slots.' }
  }

  const { slotLabel, ...planWithoutLabel } = updated
  const others = data.mealPlans.filter((p) => p.id !== planWithoutLabel.id)
  const nextData = touchGuestData({
    ...data,
    mealPlans: [{ ...planWithoutLabel, updatedAt: new Date().toISOString() }, ...others],
  })

  if (!writeGuestData(nextData)) {
    return { ok: false, error: 'Could not save the meal plan to local storage.' }
  }

  return { ok: true, slotLabel }
}

interface PlacementResult {
  slotLabel: string
}

interface PlanShape {
  days: Array<{
    date: string
    meals: Array<{
      slot: 'breakfast' | 'lunch' | 'dinner' | 'snack'
      recipeId: string | null
      servings: number
    }>
  }>
  updatedAt: string
}

/** Find the next free dinner (then lunch, then any) slot and fill it. */
function placeRecipe<T extends PlanShape>(
  plan: T,
  recipe: RecipeRecord,
): (T & PlacementResult) | null {
  const priority: Array<'dinner' | 'lunch' | 'breakfast' | 'snack'> = [
    'dinner',
    'lunch',
    'breakfast',
    'snack',
  ]

  // Clone the plan so the caller's object is never mutated.
  const days = plan.days.map((day) => ({
    date: day.date,
    meals: day.meals.map((meal) => ({ ...meal })),
  }))

  for (const slot of priority) {
    for (let dayIndex = 0; dayIndex < days.length; dayIndex += 1) {
      const day = days[dayIndex]
      const meal = day.meals.find((m) => m.slot === slot && m.recipeId === null)
      if (meal) {
        meal.recipeId = recipe.id
        meal.servings = recipe.servings
        const dayName = DAY_NAMES[dayIndex] ?? day.date
        return {
          ...plan,
          days,
          slotLabel: `${dayName} ${slot}`,
          updatedAt: new Date().toISOString(),
        } as T & PlacementResult
      }
    }
  }

  return null
}

// ---------------------------------------------------------------------------
// Phase 4 planner operations
// ---------------------------------------------------------------------------

export interface PlannerStoreUser {
  user: User | null
  guestData: GuestData | null
}

/** Load the plan that starts on the given ISO date, if one exists. */
export async function loadMealPlan(
  { user, guestData }: PlannerStoreUser,
  startISO: string,
): Promise<MealPlanDocument | null> {
  if (user) {
    const plans = await listUserMealPlans(user.uid)
    return plans.find((plan) => plan.startDate === startISO) ?? null
  }
  const data = readGuestData() ?? guestData
  if (!data) {
    return null
  }
  const plan = data.mealPlans.find((candidate) => candidate.startDate === startISO)
  return plan ? (plan as MealPlanDocument) : null
}

/**
 * Load every saved plan for the active session. Used by the recipe
 * editor to show which plans cook a recipe before a substitution is
 * applied (the edit applies to the recipe everywhere).
 */
export async function listMealPlans(
  { user, guestData }: PlannerStoreUser,
): Promise<MealPlanDocument[]> {
  if (user) {
    return listUserMealPlans(user.uid)
  }
  const data = readGuestData() ?? guestData
  if (!data) {
    return []
  }
  return data.mealPlans.map((plan) => plan as MealPlanDocument)
}

/** Persist a plan for the active session. */
export async function saveMealPlan(
  { user, guestData }: PlannerStoreUser,
  plan: MealPlanDocument,
): Promise<void> {
  const now = new Date().toISOString()
  if (user) {
    // One plan per week: remove a previous generated plan for the same start
    // date before writing the replacement.
    const existing = await listUserMealPlans(user.uid)
    for (const candidate of existing) {
      if (candidate.id !== plan.id && candidate.startDate === plan.startDate) {
        await deleteUserMealPlan(user.uid, candidate.id)
      }
    }
    await saveUserMealPlan(user.uid, {
      ...plan,
      ownerId: user.uid,
      updatedAt: now,
    })
    return
  }

  const data = readGuestData() ?? guestData
  if (!data) {
    throw new Error('No active session to save the meal plan into.')
  }

  const existing = data.mealPlans.find((candidate) => candidate.id === plan.id)
  const guestPlan: GuestMealPlan = {
    id: plan.id,
    name: plan.name,
    startDate: plan.startDate,
    days: plan.days,
    allergies: plan.allergies,
    dietaryPreferences: plan.dietaryPreferences,
    createdAt: existing?.createdAt ?? plan.createdAt ?? now,
    updatedAt: now,
  }

  const updated = touchGuestData({
    ...data,
    mealPlans: [
      guestPlan,
      ...data.mealPlans.filter(
        (candidate) =>
          candidate.id !== plan.id && candidate.startDate !== plan.startDate,
      ),
    ],
  })
  if (!writeGuestData(updated)) {
    throw new Error('Could not save the meal plan to local storage.')
  }
}

/** Clone a plan with one slot replaced (or cleared when recipeId is null). */
export function updatePlannedMeal(
  plan: MealPlanDocument,
  date: string,
  slot: MealSlot,
  recipeId: string | null,
  servings: number,
): MealPlanDocument {
  return {
    ...plan,
    days: plan.days.map((day) =>
      day.date !== date
        ? day
        : {
            ...day,
            meals: day.meals.map((meal) =>
              meal.slot === slot
                ? { ...meal, recipeId, servings: Math.max(1, Math.floor(servings)) }
                : meal,
            ),
          },
    ),
    updatedAt: new Date().toISOString(),
  }
}

/** Clone a plan with a changed serving count for one slot. */
export function updatePlannedServings(
  plan: MealPlanDocument,
  date: string,
  slot: MealSlot,
  servings: number,
): MealPlanDocument {
  return updatePlannedMeal(
    plan,
    date,
    slot,
    plan.days
      .find((day) => day.date === date)
      ?.meals.find((meal) => meal.slot === slot)?.recipeId ?? null,
    servings,
  )
}

/**
 * Persist a generated plan and every recipe it references.
 * Recipes are stored first so the plan never points at missing data.
 */
export async function saveGeneratedMealPlan(
  storeUser: PlannerStoreUser,
  plan: GeneratedMealPlan,
  source: RecipeSource,
  generatedAt: string,
  restrictions: { allergies: string[]; dietaryPreferences: string[] } = {
    allergies: [],
    dietaryPreferences: [],
  },
): Promise<void> {
  for (const recipe of plan.recipes) {
    await saveRecipe(
      storeUser,
      generatedRecipeToRecord(recipe, source, generatedAt),
    )
  }

  const now = new Date().toISOString()
  await saveMealPlan(storeUser, {
    id: plan.planId,
    ownerId: storeUser.user?.uid ?? '',
    name: plan.planName,
    startDate: plan.startDate,
    days: plan.days.map((day) => ({
      date: day.date,
      meals: day.meals.map((meal) => ({
        slot: meal.slot,
        recipeId: meal.recipeId,
        servings: meal.servings,
      })),
    })),
    allergies: restrictions.allergies,
    dietaryPreferences: restrictions.dietaryPreferences,
    createdAt: now,
    updatedAt: now,
  })
}
