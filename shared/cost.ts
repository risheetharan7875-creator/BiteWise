/**
 * Cost estimation from the grocery catalogue.
 * Application-owned calculation — Gemini values are never used.
 * Prices are manual MYR estimates, not live supermarket prices.
 */

import { PRICE_LAST_UPDATED, PRICE_SOURCE } from './ingredient-data'
import type { RecipeIngredientResult, SupportedCurrency } from './types'
import type { QuantityInput } from './unit-conversion'
import { convertToGrams } from './unit-conversion'

export interface CostComputation {
  /** Per-ingredient price lines for the response. */
  pricedIngredients: RecipeIngredientResult[]
  total: number
  perServing: number
  currency: SupportedCurrency
  /** Names of ingredients missing from the catalogue. */
  unknownIngredients: string[]
}

/**
 * Estimate the cost of a recipe.
 *
 * Ingredients the user already has (availableIngredients) are priced at
 * zero because no purchase is needed. Everything else is priced from
 * the catalogue. Prices are rounded to 2 decimals at the end.
 */
export function computeCost(
  ingredients: QuantityInput[],
  availableIngredients: string[],
  servings: number,
): CostComputation {
  const safeServings = servings > 0 ? servings : 1
  const available = new Set(availableIngredients.map((name) => name.trim().toLowerCase()))

  let total = 0
  const unknownIngredients: string[] = []
  const pricedIngredients: RecipeIngredientResult[] = []

  for (const ingredient of ingredients) {
    const converted = convertToGrams(ingredient)
    const isAvailable =
      available.has(ingredient.name.trim().toLowerCase()) ||
      (converted.meta !== null &&
        (available.has(converted.meta.id) ||
          available.has(converted.meta.displayName.toLowerCase())))

    let estimatedPrice = 0
    let priceSource: string | null = null
    let priceLastUpdated: string | null = null

    if (!converted.meta) {
      unknownIngredients.push(ingredient.name)
    } else if (!isAvailable) {
      estimatedPrice = round2((converted.grams / 100) * converted.meta.pricePer100g)
      priceSource = PRICE_SOURCE
      priceLastUpdated = PRICE_LAST_UPDATED
    }

    if (!isAvailable) {
      total += estimatedPrice
    }

    pricedIngredients.push({
      name: converted.meta ? converted.meta.displayName : ingredient.name,
      quantity: ingredient.quantity,
      unit: ingredient.unit,
      isAvailable,
      estimatedPrice,
      currency: 'MYR',
      priceSource,
      priceLastUpdated,
    })
  }

  return {
    pricedIngredients,
    total: round2(total),
    perServing: round2(total / safeServings),
    currency: 'MYR',
    unknownIngredients,
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}
