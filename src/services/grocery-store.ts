/**
 * Grocery list persistence and assembly.
 *
 * Price overrides follow the same guest/Firestore split as every other
 * Phase 4 record. Grocery lines themselves are always derived from the
 * current plan — they are never stored as a second source of truth.
 */

import type { User } from 'firebase/auth'

import {
  generateGroceryList,
  type GroceryList,
  type GroceryPriceOverride,
  type GroceryPriceOverrideMap,
  type PlannedRecipeInput,
} from '@shared/grocery'

import {
  deleteUserGroceryPrice,
  listUserGroceryPrices,
  saveUserGroceryPrice,
} from '@/services/firestore-service'
import {
  readGuestData,
  touchGuestData,
  writeGuestData,
} from '@/services/guest-storage'
import { loadRecipes } from '@/services/recipe-store'
import type { GuestData, GuestGroceryPriceOverride } from '@/types/guest'
import type { MealPlanDocument } from '@/types/firestore'
import type { RecipeRecord } from '@/types/recipe'

export interface GroceryStoreUser {
  user: User | null
  guestData: GuestData | null
}

/** Load every saved price override for the active session. */
export async function loadPriceOverrides({
  user,
  guestData,
}: GroceryStoreUser): Promise<GroceryPriceOverrideMap> {
  if (user) {
    const documents = await listUserGroceryPrices(user.uid)
    const map: GroceryPriceOverrideMap = {}
    for (const document of documents) {
      map[document.ingredientId] = {
        ingredientId: document.ingredientId,
        pricePer100g: document.pricePer100g,
        currency: 'MYR',
        source: document.source,
        updatedAt: document.updatedAt,
      }
    }
    return map
  }

  const data = readGuestData() ?? guestData
  const map: GroceryPriceOverrideMap = {}
  for (const override of data?.groceryPriceOverrides ?? []) {
    map[override.ingredientId] = { ...override, currency: 'MYR' }
  }
  return map
}

/** Save one user-edited price estimate (MYR per 100 g). */
export async function savePriceOverride(
  { user, guestData }: GroceryStoreUser,
  ingredientId: string,
  pricePer100g: number,
  source: string,
): Promise<GroceryPriceOverride> {
  const now = new Date().toISOString()
  const override: GroceryPriceOverride = {
    ingredientId,
    pricePer100g: Math.max(0, Math.round(pricePer100g * 100) / 100),
    currency: 'MYR',
    source,
    updatedAt: now,
  }

  if (user) {
    await saveUserGroceryPrice(user.uid, {
      id: ingredientId,
      ownerId: user.uid,
      ingredientId,
      pricePer100g: override.pricePer100g,
      currency: 'MYR',
      source,
      createdAt: now,
      updatedAt: now,
    })
    return override
  }

  const data = readGuestData() ?? guestData
  if (!data) {
    throw new Error('No active session to save the price into.')
  }

  const stored: GuestGroceryPriceOverride = {
    ingredientId,
    pricePer100g: override.pricePer100g,
    currency: 'MYR',
    source,
    updatedAt: now,
  }
  const updated = touchGuestData({
    ...data,
    groceryPriceOverrides: [
      stored,
      ...(data.groceryPriceOverrides ?? []).filter(
        (candidate) => candidate.ingredientId !== ingredientId,
      ),
    ],
  })
  if (!writeGuestData(updated)) {
    throw new Error('Could not save the price to local storage.')
  }
  return override
}

/** Remove a price override, restoring the catalogue estimate. */
export async function clearPriceOverride(
  { user, guestData }: GroceryStoreUser,
  ingredientId: string,
): Promise<void> {
  if (user) {
    await deleteUserGroceryPrice(user.uid, ingredientId)
    return
  }

  const data = readGuestData() ?? guestData
  if (!data) {
    return
  }
  const updated = touchGuestData({
    ...data,
    groceryPriceOverrides: (data.groceryPriceOverrides ?? []).filter(
      (candidate) => candidate.ingredientId !== ingredientId,
    ),
  })
  writeGuestData(updated)
}

/** Flatten a saved plan into the grocery list's recipe inputs. */
export function plannedInputsFromPlan(
  plan: MealPlanDocument,
  recipes: RecipeRecord[],
): PlannedRecipeInput[] {
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const inputs: PlannedRecipeInput[] = []

  for (const day of plan.days) {
    for (const meal of day.meals) {
      if (!meal.recipeId) {
        continue
      }
      const recipe = byId.get(meal.recipeId)
      if (!recipe) {
        continue
      }
      inputs.push({
        recipe: {
          id: recipe.id,
          title: recipe.title,
          servings: recipe.servings,
          ingredients: recipe.ingredients,
        },
        servings: meal.servings,
      })
    }
  }

  return inputs
}

/** Build the consolidated grocery list for a plan using saved overrides. */
export async function buildGroceryListForPlan(
  storeUser: GroceryStoreUser,
  plan: MealPlanDocument | null,
): Promise<GroceryList> {
  if (!plan) {
    return {
      lines: [],
      totalEstimatedCost: 0,
      currency: 'MYR',
      unknownItemCount: 0,
      warnings: [],
    }
  }

  const [recipes, overrides] = await Promise.all([
    loadRecipes(storeUser),
    loadPriceOverrides(storeUser),
  ])
  return generateGroceryList(plannedInputsFromPlan(plan, recipes), overrides)
}
