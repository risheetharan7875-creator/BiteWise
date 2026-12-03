/**
 * Application-side recipe record used by the UI layer.
 * Maps from the API's GeneratedRecipe into the persistence shape shared
 * by guest localStorage and Firestore.
 */

import type { EquipmentId, GeneratedRecipe, RecipeSource } from '@shared/types'
import type { SubstitutionRecord } from '@shared/recipe-substitution'

export interface RecipeRecord {
  id: string
  title: string
  description: string
  ingredients: Array<{ name: string; quantity: number; unit: string }>
  steps: string[]
  servings: number
  prepTimeMinutes: number
  cookTimeMinutes: number
  source: RecipeSource | 'manual'
  estimatedCost: number
  calories: number
  protein: number
  carbs: number
  fat: number
  cuisine?: string
  dietTags: string[]
  allergens: string[]
  warnings: string[]
  costPerServing: number
  generatedAt: string
  createdAt: string
  updatedAt: string
  ownerId?: string
  /**
   * Appliances the recipe needs (2026-12): trusted tags for library recipes,
   * self-declared registry-validated tags for AI recipes. Missing means the
   * stove default applies — see requiredEquipment in student-mode.
   */
  equipment?: EquipmentId[]
  /** Phase 6 C ingredient substitutions (user-picked replacements). */
  substitutions?: SubstitutionRecord[]
}

/** Convert an API recipe payload into a storable RecipeRecord. */
export function generatedRecipeToRecord(
  recipe: GeneratedRecipe,
  source: RecipeSource,
  generatedAt: string,
): RecipeRecord {
  const now = new Date().toISOString()
  return {
    id: recipe.recipeId,
    title: recipe.recipeName,
    description: recipe.description,
    ingredients: recipe.ingredients.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      unit: i.unit,
    })),
    steps: recipe.instructions,
    servings: recipe.servings,
    prepTimeMinutes: recipe.preparationTime,
    cookTimeMinutes: recipe.cookingTime,
    source,
    estimatedCost: recipe.estimatedCost.total,
    calories: recipe.nutritionPerServing.calories,
    protein: recipe.nutritionPerServing.protein,
    carbs: recipe.nutritionPerServing.carbohydrates,
    fat: recipe.nutritionPerServing.fat,
    cuisine: recipe.cuisine,
    dietTags: recipe.dietTags,
    allergens: recipe.allergens,
    warnings: recipe.warnings,
    costPerServing: recipe.estimatedCost.perServing,
    generatedAt,
    createdAt: now,
    updatedAt: now,
    equipment: recipe.equipment,
  }
}
