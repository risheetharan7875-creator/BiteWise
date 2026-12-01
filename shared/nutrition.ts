/**
 * Nutrition estimation from reference data.
 * Application-owned calculation — Gemini values are never used.
 */

import type { QuantityInput } from './unit-conversion'
import { convertToGrams } from './unit-conversion'
import type { NutritionPerServing } from './types'

export interface NutritionComputation {
  nutritionPerServing: NutritionPerServing
  /** Names of ingredients missing from the reference catalogue. */
  unknownIngredients: string[]
  /** Names of ingredients whose quantity had to be estimated. */
  estimatedQuantities: string[]
}

/**
 * Sum reference nutrition across all ingredients and divide by servings.
 * Rounding: calories to whole numbers, macros to 1 decimal place.
 */
export function computeNutrition(
  ingredients: QuantityInput[],
  servings: number,
): NutritionComputation {
  const safeServings = servings > 0 ? servings : 1
  let calories = 0
  let protein = 0
  let carbs = 0
  let fat = 0
  const unknownIngredients: string[] = []
  const estimatedQuantities: string[] = []

  for (const ingredient of ingredients) {
    const converted = convertToGrams(ingredient)
    if (!converted.meta) {
      unknownIngredients.push(ingredient.name)
      continue
    }
    if (converted.estimated) {
      estimatedQuantities.push(ingredient.name)
    }
    const factor = converted.grams / 100
    calories += converted.meta.nutritionPer100g.calories * factor
    protein += converted.meta.nutritionPer100g.protein * factor
    carbs += converted.meta.nutritionPer100g.carbs * factor
    fat += converted.meta.nutritionPer100g.fat * factor
  }

  return {
    nutritionPerServing: {
      calories: Math.round(calories / safeServings),
      protein: round1(protein / safeServings),
      carbohydrates: round1(carbs / safeServings),
      fat: round1(fat / safeServings),
      basis: unknownIngredients.length > 0 ? 'partial-reference-data' : 'reference-data',
    },
    unknownIngredients,
    estimatedQuantities,
  }
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}
