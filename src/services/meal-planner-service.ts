/**
 * Meal planner integration for the recipe generator.
 *
 * "Add recipe to meal planner" places a saved recipe into the next free
 * dinner slot of the current week's plan (Monday–Sunday). The plan is
 * created on demand and persisted to guest storage or Firestore.
 */

import type { User } from 'firebase/auth'

import {
  listUserMealPlans,
  saveUserMealPlan,
} from '@/services/firestore-service'
import {
  readGuestData,
  touchGuestData,
  writeGuestData,
} from '@/services/guest-storage'
import type { GuestData, GuestMealPlan } from '@/types/guest'
import type { MealPlanDocument } from '@/types/firestore'
import type { RecipeRecord } from '@/types/recipe'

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

function createEmptyPlan(startISO: string, id: string): MealPlanDocument {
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
      plan = createEmptyPlan(weekStart, `plan-${weekStart}`)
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
      ...createEmptyPlan(weekStart, `plan-${weekStart}`),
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
