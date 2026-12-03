/**
 * Recipe persistence service.
 *
 * Guests: recipes are stored in localStorage (versioned guest storage).
 * Registered users: recipes are stored in Firestore under users/{uid}/recipes.
 *
 * The RecipeRecord shape is compatible with both GuestRecipe and
 * RecipeDocument, so migration keeps working unchanged.
 */

import type { User } from 'firebase/auth'

import {
  isSubstitutionRole,
  type SubstitutionRecord,
} from '@shared/recipe-substitution'
import { isEquipmentId } from '@shared/student-mode'
import type { EquipmentId } from '@shared/types'

import {
  deleteUserRecipe,
  listUserRecipes,
  saveUserRecipe,
} from '@/services/firestore-service'
import {
  readGuestData,
  touchGuestData,
  writeGuestData,
} from '@/services/guest-storage'
import type { GuestData, GuestRecipe } from '@/types/guest'
import type { RecipeDocument } from '@/types/firestore'
import type { RecipeRecord } from '@/types/recipe'

export interface RecipeStoreUser {
  user: User | null
  guestData: GuestData | null
}

/** Read the full recipe list for the active session. */
export async function loadRecipes({ user, guestData }: RecipeStoreUser): Promise<RecipeRecord[]> {
  if (user) {
    const documents = await listUserRecipes(user.uid)
    return documents.map(recipeDocumentToRecord)
  }
  // localStorage is the source of truth for guests; the context copy can be stale.
  const data = readGuestData() ?? guestData
  if (data) {
    return data.recipes.map(guestRecipeToRecord)
  }
  return []
}

/** Find one recipe by id for the active session. */
export async function findRecipe(
  { user, guestData }: RecipeStoreUser,
  recipeId: string,
): Promise<RecipeRecord | null> {
  const recipes = await loadRecipes({ user, guestData })
  return recipes.find((r) => r.id === recipeId) ?? null
}

/** Persist a recipe for the active session. Returns the stored record. */
export async function saveRecipe(
  { user, guestData }: RecipeStoreUser,
  recipe: RecipeRecord,
): Promise<RecipeRecord> {
  if (user) {
    await saveUserRecipe(user.uid, recordToDocument(recipe, user.uid))
    return recipe
  }

  // localStorage is the source of truth; the context copy can be stale.
  const data = readGuestData() ?? guestData
  if (!data) {
    throw new Error('No active session to save the recipe into.')
  }

  const now = new Date().toISOString()
  const stored: GuestRecipe = { ...recordToGuest(recipe), createdAt: recipe.createdAt, updatedAt: now }

  const others = data.recipes.filter((r) => r.id !== recipe.id)
  const updated = touchGuestData({
    ...data,
    recipes: [stored, ...others],
  })

  if (!writeGuestData(updated)) {
    throw new Error('Could not save the recipe to local storage.')
  }

  return { ...recipe, updatedAt: now }
}

/** Remove a saved recipe for the active session. */
export async function removeRecipe(
  { user, guestData }: RecipeStoreUser,
  recipeId: string,
): Promise<void> {
  if (user) {
    await deleteUserRecipe(user.uid, recipeId)
    return
  }

  // localStorage is the source of truth; the context copy can be stale.
  const data = readGuestData() ?? guestData
  if (!data) {
    return
  }

  const updated = touchGuestData({
    ...data,
    recipes: data.recipes.filter((r) => r.id !== recipeId),
  })
  writeGuestData(updated)
}

/**
 * Sanitise raw substitution records from storage (guest localStorage can
 * hold anything). Entries with a valid shape survive; everything else is
 * dropped rather than trusted.
 */
function toSubstitutionRecords(
  raw: Array<{
    from?: unknown
    to?: unknown
    role?: unknown
    quantity?: unknown
    unit?: unknown
    at?: unknown
  }> | undefined,
): SubstitutionRecord[] {
  if (!Array.isArray(raw)) {
    return []
  }
  const records: SubstitutionRecord[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') {
      continue
    }
    const from = entry.from
    const to = entry.to
    const role = entry.role
    const quantity = entry.quantity
    const unit = entry.unit
    const at = entry.at
    if (
      typeof from !== 'string' ||
      typeof to !== 'string' ||
      typeof role !== 'string' ||
      !isSubstitutionRole(role) ||
      typeof quantity !== 'number' ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      typeof unit !== 'string' ||
      unit.trim().length === 0 ||
      typeof at !== 'string'
    ) {
      continue
    }
    records.push({ from, to, role, quantity, unit, at })
  }
  return records
}

function recordToGuest(recipe: RecipeRecord): GuestRecipe {
  return {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    servings: recipe.servings,
    prepTimeMinutes: recipe.prepTimeMinutes,
    cookTimeMinutes: recipe.cookTimeMinutes,
    source: recipe.source,
    estimatedCost: recipe.estimatedCost,
    calories: recipe.calories,
    protein: recipe.protein,
    carbs: recipe.carbs,
    fat: recipe.fat,
    createdAt: recipe.createdAt,
    updatedAt: recipe.updatedAt,
    cuisine: recipe.cuisine,
    dietTags: recipe.dietTags,
    allergens: recipe.allergens,
    warnings: recipe.warnings,
    costPerServing: recipe.costPerServing,
    generatedAt: recipe.generatedAt,
    equipment: recipe.equipment,
    substitutions: recipe.substitutions ?? [],
  }
}

/** Storage guard: only registry equipment ids survive a round-trip. */
function sanitiseEquipment(value: unknown): EquipmentId[] | undefined {
  if (!Array.isArray(value)) {
    return undefined
  }
  const valid = value.filter(isEquipmentId)
  return valid.length > 0 ? valid : undefined
}

function guestRecipeToRecord(recipe: GuestRecipe): RecipeRecord {
  return {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    servings: recipe.servings,
    prepTimeMinutes: recipe.prepTimeMinutes,
    cookTimeMinutes: recipe.cookTimeMinutes,
    source: recipe.source,
    estimatedCost: recipe.estimatedCost,
    calories: recipe.calories,
    protein: recipe.protein,
    carbs: recipe.carbs,
    fat: recipe.fat,
    createdAt: recipe.createdAt,
    updatedAt: recipe.updatedAt,
    cuisine: recipe.cuisine,
    dietTags: recipe.dietTags ?? [],
    allergens: recipe.allergens ?? [],
    warnings: recipe.warnings ?? [],
    costPerServing: recipe.costPerServing ?? 0,
    generatedAt: recipe.generatedAt ?? recipe.createdAt,
    equipment: sanitiseEquipment(recipe.equipment),
    substitutions: toSubstitutionRecords(recipe.substitutions),
  }
}

function recordToDocument(recipe: RecipeRecord, uid: string): RecipeDocument {
  return {
    id: recipe.id,
    ownerId: uid,
    title: recipe.title,
    description: recipe.description,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    servings: recipe.servings,
    prepTimeMinutes: recipe.prepTimeMinutes,
    cookTimeMinutes: recipe.cookTimeMinutes,
    source: recipe.source,
    estimatedCost: recipe.estimatedCost,
    calories: recipe.calories,
    protein: recipe.protein,
    carbs: recipe.carbs,
    fat: recipe.fat,
    createdAt: recipe.createdAt,
    updatedAt: recipe.updatedAt,
    cuisine: recipe.cuisine,
    dietTags: recipe.dietTags,
    allergens: recipe.allergens,
    warnings: recipe.warnings,
    costPerServing: recipe.costPerServing,
    generatedAt: recipe.generatedAt,
    equipment: recipe.equipment,
    substitutions: recipe.substitutions ?? [],
  }
}

function recipeDocumentToRecord(recipe: RecipeDocument): RecipeRecord {
  return {
    id: recipe.id,
    ownerId: recipe.ownerId,
    title: recipe.title,
    description: recipe.description,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    servings: recipe.servings,
    prepTimeMinutes: recipe.prepTimeMinutes,
    cookTimeMinutes: recipe.cookTimeMinutes,
    source: recipe.source,
    estimatedCost: recipe.estimatedCost,
    calories: recipe.calories,
    protein: recipe.protein,
    carbs: recipe.carbs,
    fat: recipe.fat,
    createdAt: recipe.createdAt,
    updatedAt: recipe.updatedAt,
    cuisine: recipe.cuisine,
    dietTags: recipe.dietTags ?? [],
    allergens: recipe.allergens ?? [],
    warnings: recipe.warnings ?? [],
    costPerServing: recipe.costPerServing ?? 0,
    generatedAt: recipe.generatedAt ?? recipe.createdAt,
    equipment: sanitiseEquipment(recipe.equipment),
    substitutions: toSubstitutionRecords(recipe.substitutions),
  }
}
