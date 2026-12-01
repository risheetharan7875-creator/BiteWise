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
  }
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
  }
}
