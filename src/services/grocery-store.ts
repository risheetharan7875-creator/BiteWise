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
  type GroceryLinePriceOverride,
  type GroceryLinePriceOverrideMap,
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
import type { GuestData, GuestGroceryLinePrice, GuestGroceryPriceOverride } from '@/types/guest'
import type { MealPlanDocument } from '@/types/firestore'
import type { RecipeRecord } from '@/types/recipe'

export interface GroceryStoreUser {
  user: User | null
  guestData: GuestData | null
}

/** Load every saved price override for the active session. */
interface LoadedPriceOverrides {
  overrides: GroceryPriceOverrideMap
  lineOverrides: GroceryLinePriceOverrideMap
}

/** Load both price override kinds with a single storage read. */
async function loadAllPriceOverrides({
  user,
  guestData,
}: GroceryStoreUser): Promise<LoadedPriceOverrides> {
  if (user) {
    const documents = await listUserGroceryPrices(user.uid)
    const overrides: GroceryPriceOverrideMap = {}
    const lineOverrides: GroceryLinePriceOverrideMap = {}
    for (const document of documents) {
      if (document.lineKey) {
        // Line-priced document (unknown item): needs the full line shape.
        if (
          document.totalPrice !== undefined &&
          document.quantity !== undefined &&
          document.unit !== undefined
        ) {
          lineOverrides[document.lineKey] = {
            lineKey: document.lineKey,
            estimatedPrice: document.totalPrice,
            quantity: document.quantity,
            unit: document.unit,
            currency: 'MYR',
            source: document.source,
            updatedAt: document.updatedAt,
          }
        }
        continue
      }
      overrides[document.ingredientId] = {
        ingredientId: document.ingredientId,
        pricePer100g: document.pricePer100g,
        currency: 'MYR',
        source: document.source,
        updatedAt: document.updatedAt,
      }
    }
    return { overrides, lineOverrides }
  }

  const data = readGuestData() ?? guestData
  const overrides: GroceryPriceOverrideMap = {}
  for (const override of data?.groceryPriceOverrides ?? []) {
    overrides[override.ingredientId] = { ...override, currency: 'MYR' }
  }
  const lineOverrides: GroceryLinePriceOverrideMap = {}
  for (const saved of data?.groceryLinePriceOverrides ?? []) {
    lineOverrides[saved.lineKey] = { ...saved, currency: 'MYR' }
  }
  return { overrides, lineOverrides }
}

export async function loadPriceOverrides(
  storeUser: GroceryStoreUser,
): Promise<GroceryPriceOverrideMap> {
  return (await loadAllPriceOverrides(storeUser)).overrides
}

/** Load the user's saved prices for non-catalogue grocery lines. */
export async function loadLinePriceOverrides(
  storeUser: GroceryStoreUser,
): Promise<GroceryLinePriceOverrideMap> {
  return (await loadAllPriceOverrides(storeUser)).lineOverrides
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

/**
 * Save the user's own total price for a non-catalogue grocery line.
 * The price covers `quantity` (in `unit`) — what they expect to pay in the
 * shop for the amount on the list.
 */
export async function saveLinePriceOverride(
  { user, guestData }: GroceryStoreUser,
  line: { key: string; name: string; quantity: number; unit: string },
  totalPrice: number,
  source: string,
): Promise<GroceryLinePriceOverride> {
  const now = new Date().toISOString()
  const override: GroceryLinePriceOverride = {
    lineKey: line.key,
    estimatedPrice: Math.max(0, Math.round(totalPrice * 100) / 100),
    quantity: line.quantity,
    unit: line.unit,
    currency: 'MYR',
    source,
    updatedAt: now,
  }

  if (user) {
    // Reuses the groceryPrices collection with the line key as the id:
    // the Firestore rules already allow owners to write their own documents.
    await saveUserGroceryPrice(user.uid, {
      id: line.key,
      ownerId: user.uid,
      ingredientId: line.key,
      pricePer100g: 0,
      currency: 'MYR',
      source,
      lineKey: line.key,
      totalPrice: override.estimatedPrice,
      quantity: line.quantity,
      unit: line.unit,
      createdAt: now,
      updatedAt: now,
    })
    return override
  }

  const data = readGuestData() ?? guestData
  if (!data) {
    throw new Error('No active session to save the price into.')
  }

  const stored: GuestGroceryLinePrice = {
    lineKey: override.lineKey,
    estimatedPrice: override.estimatedPrice,
    quantity: override.quantity,
    unit: override.unit,
    currency: 'MYR',
    source,
    updatedAt: now,
  }
  const updated = touchGuestData({
    ...data,
    groceryLinePriceOverrides: [
      stored,
      ...(data.groceryLinePriceOverrides ?? []).filter(
        (candidate) => candidate.lineKey !== override.lineKey,
      ),
    ],
  })
  if (!writeGuestData(updated)) {
    throw new Error('Could not save the price to local storage.')
  }
  return override
}

/** Remove a saved line price, returning the item to unpriced. */
export async function clearLinePriceOverride(
  { user, guestData }: GroceryStoreUser,
  lineKey: string,
): Promise<void> {
  if (user) {
    await deleteUserGroceryPrice(user.uid, lineKey)
    return
  }

  const data = readGuestData() ?? guestData
  if (!data) {
    return
  }
  const updated = touchGuestData({
    ...data,
    groceryLinePriceOverrides: (data.groceryLinePriceOverrides ?? []).filter(
      (candidate) => candidate.lineKey !== lineKey,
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

  const [recipes, { overrides, lineOverrides }] = await Promise.all([
    loadRecipes(storeUser),
    loadAllPriceOverrides(storeUser),
  ])
  return generateGroceryList(plannedInputsFromPlan(plan, recipes), overrides, lineOverrides)
}
