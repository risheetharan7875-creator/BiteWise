/**
 * Grocery catalogue, consolidation and cheaper-alternative logic.
 *
 * This module is pure: the Cloudflare Functions, the React frontend and
 * Vitest all use the same deterministic rules. Prices are MYR estimates
 * from the BiteWise catalogue — never live supermarket prices.
 */

import {
  INGREDIENTS,
  PRICE_LAST_UPDATED,
  PRICE_SOURCE,
  findIngredientMeta,
  normalizeName,
  type IngredientCategory,
  type IngredientMeta,
} from './ingredient-data'
import type {
  AllergenId,
  DietaryPreferenceId,
  SupportedCountry,
  SupportedCurrency,
} from './types'
import { convertToGrams, type QuantityInput } from './unit-conversion'

export const GROCERY_CATALOGUE_UNIT = '100 g'
export const USER_PRICE_SOURCE = 'Your saved BiteWise price estimate'

/** Public catalogue item shape required by the grocery catalogue spec. */
export interface GroceryCatalogueItem {
  itemId: string
  name: string
  category: IngredientCategory
  unit: string
  estimatedPrice: number
  pricePer100g: number
  currency: SupportedCurrency
  country: SupportedCountry
  source: string
  lastUpdated: string
  estimated: true
}

/** Starter Malaysian grocery catalogue, derived from the trusted ingredient data. */
export const GROCERY_CATALOGUE: GroceryCatalogueItem[] = INGREDIENTS.map((ingredient) => ({
  itemId: ingredient.id,
  name: ingredient.displayName,
  category: ingredient.category,
  unit: GROCERY_CATALOGUE_UNIT,
  estimatedPrice: ingredient.pricePer100g,
  pricePer100g: ingredient.pricePer100g,
  currency: 'MYR',
  country: 'MY',
  source: PRICE_SOURCE,
  lastUpdated: PRICE_LAST_UPDATED,
  estimated: true,
}))

const CATALOGUE_BY_ID = new Map(GROCERY_CATALOGUE.map((item) => [item.itemId, item]))

/** Look up a catalogue item by canonical ingredient id. */
export function findGroceryCatalogueItem(itemId: string): GroceryCatalogueItem | null {
  return CATALOGUE_BY_ID.get(itemId) ?? null
}

/** A user-edited price estimate for one catalogue item. */
export interface GroceryPriceOverride {
  ingredientId: string
  pricePer100g: number
  currency: SupportedCurrency
  source: string
  updatedAt: string
}

export type GroceryPriceOverrideMap = Record<string, GroceryPriceOverride>

/**
 * A user-entered price estimate for one grocery line whose item is not in
 * the catalogue. The price is a total for `quantity` (in `unit`) — the user
 * prices what they would actually buy, not a per-100 g reference value.
 */
export interface GroceryLinePriceOverride {
  lineKey: string
  /** MYR the user expects to pay for `quantity`. */
  estimatedPrice: number
  /** Quantity (in `unit`) the price applies to. */
  quantity: number
  unit: string
  currency: SupportedCurrency
  source: string
  updatedAt: string
}

export type GroceryLinePriceOverrideMap = Record<string, GroceryLinePriceOverride>

export interface GroceryRecipeInput {
  id: string
  title: string
  servings: number
  ingredients: Array<{ name: string; quantity: number; unit: string }>
}

export interface PlannedRecipeInput {
  recipe: GroceryRecipeInput
  /** Servings actually planned, which may differ from the recipe's base servings. */
  servings: number
}

export interface GroceryLine {
  /** Stable grouping key (canonical id, or normalised unknown name + unit). */
  key: string
  ingredientId: string | null
  name: string
  category: IngredientCategory | 'unknown'
  quantity: number
  unit: string
  /** Grams when the ingredient is in the trusted catalogue, otherwise null. */
  grams: number | null
  estimatedPrice: number
  currency: SupportedCurrency
  priceSource: string | null
  priceLastUpdated: string | null
  pricePer100g: number | null
  /** True when a quantity or price had to be approximated. */
  estimated: boolean
  /** True when the item is not in the trusted catalogue. */
  unknown: boolean
  /** True when the price came from the user's own line estimate, not catalogue data. */
  userPriced: boolean
  recipeIds: string[]
}

export interface GroceryList {
  lines: GroceryLine[]
  totalEstimatedCost: number
  currency: SupportedCurrency
  /** Unknown items that still have no price (user or catalogue). */
  unknownItemCount: number
  warnings: string[]
}

interface GroceryAccumulator {
  ingredientId: string | null
  meta: IngredientMeta | null
  name: string
  category: IngredientCategory | 'unknown'
  quantity: number
  unit: string
  grams: number | null
  estimated: boolean
  unknown: boolean
  recipeIds: Set<string>
}

/**
 * Build a consolidated grocery list from planned recipes.
 *
 * Known ingredients are converted to grams before merging, so `g`, `kg`,
 * `piece`, `cup`, `tbsp` and `tsp` combine correctly for the same item.
 * Unknown ingredients merge only when both the normalised name and the
 * unit match — incompatible units are never summed.
 */
export function generateGroceryList(
  planned: PlannedRecipeInput[],
  overrides: GroceryPriceOverrideMap = {},
  lineOverrides: GroceryLinePriceOverrideMap = {},
): GroceryList {
  const accumulators = new Map<string, GroceryAccumulator>()
  const warnings: string[] = []
  let estimatedQuantityCount = 0

  for (const entry of planned) {
    const scaledServings = entry.servings > 0 ? entry.servings : entry.recipe.servings
    const baseServings = entry.recipe.servings > 0 ? entry.recipe.servings : 1
    const factor = scaledServings / baseServings

    for (const ingredient of entry.recipe.ingredients) {
      const scaled: QuantityInput = {
        name: ingredient.name,
        quantity: round2(ingredient.quantity * factor),
        unit: ingredient.unit,
      }
      const converted = convertToGrams(scaled)

      if (converted.meta) {
        const meta = converted.meta
        const key = `item:${meta.id}`
        const existing = accumulators.get(key)
        if (existing) {
          existing.grams = round2((existing.grams ?? 0) + converted.grams)
          existing.quantity = existing.grams
          existing.estimated = existing.estimated || converted.estimated
          existing.recipeIds.add(entry.recipe.id)
        } else {
          accumulators.set(key, {
            ingredientId: meta.id,
            meta,
            name: meta.displayName,
            category: meta.category,
            quantity: round2(converted.grams),
            unit: 'g',
            grams: converted.grams,
            estimated: converted.estimated,
            unknown: false,
            recipeIds: new Set([entry.recipe.id]),
          })
        }
        if (converted.estimated) {
          estimatedQuantityCount += 1
        }
        continue
      }

      // Unknown item: keep it visible, but never merge incompatible units.
      const unit = normaliseUnit(ingredient.unit)
      const key = `unknown:${normalizeName(ingredient.name)}:${unit}`
      const existing = accumulators.get(key)
      if (existing) {
        existing.quantity = round2(existing.quantity + scaled.quantity)
        existing.recipeIds.add(entry.recipe.id)
      } else {
        accumulators.set(key, {
          ingredientId: null,
          meta: null,
          name: ingredient.name.trim(),
          category: 'unknown',
          quantity: round2(scaled.quantity),
          unit: unit || 'unit',
          grams: null,
          estimated: false,
          unknown: true,
          recipeIds: new Set([entry.recipe.id]),
        })
      }
    }
  }

  const lines: GroceryLine[] = [...accumulators.values()].map((accumulator) => {
    if (!accumulator.meta || accumulator.grams === null) {
      const key = accumulator.ingredientId
        ? `item:${accumulator.ingredientId}`
        : `unknown:${normalizeName(accumulator.name)}:${accumulator.unit}`
      const lineOverride = lineOverrides[key]
      if (lineOverride) {
        // The saved price is a total for the quantity at save time. If the
        // plan has since changed the quantity, scale the total linearly —
        // the user's per-unit estimate still applies to the same item.
        const scale =
          lineOverride.quantity > 0 && accumulator.quantity !== lineOverride.quantity
            ? accumulator.quantity / lineOverride.quantity
            : 1
        return {
          key,
          ingredientId: null,
          name: accumulator.name,
          category: 'unknown',
          quantity: accumulator.quantity,
          unit: accumulator.unit,
          grams: null,
          estimatedPrice: round2(lineOverride.estimatedPrice * scale),
          currency: 'MYR',
          priceSource: lineOverride.source,
          priceLastUpdated: lineOverride.updatedAt.slice(0, 10),
          pricePer100g: null,
          estimated: accumulator.estimated,
          unknown: true,
          userPriced: true,
          recipeIds: [...accumulator.recipeIds],
        }
      }
      return {
        key,
        ingredientId: null,
        name: accumulator.name,
        category: 'unknown',
        quantity: accumulator.quantity,
        unit: accumulator.unit,
        grams: null,
        estimatedPrice: 0,
        currency: 'MYR',
        priceSource: null,
        priceLastUpdated: null,
        pricePer100g: null,
        estimated: accumulator.estimated,
        unknown: true,
        userPriced: false,
        recipeIds: [...accumulator.recipeIds],
      }
    }

    const override = overrides[accumulator.meta.id]
    const pricePer100g = override ? override.pricePer100g : accumulator.meta.pricePer100g
    const priceSource = override ? override.source : PRICE_SOURCE
    const priceLastUpdated = override ? override.updatedAt.slice(0, 10) : PRICE_LAST_UPDATED

    return {
      key: `item:${accumulator.meta.id}`,
      ingredientId: accumulator.meta.id,
      name: accumulator.meta.displayName,
      category: accumulator.meta.category,
      quantity: round2(accumulator.grams),
      unit: 'g',
      grams: accumulator.grams,
      estimatedPrice: round2((accumulator.grams / 100) * pricePer100g),
      currency: 'MYR',
      priceSource,
      priceLastUpdated,
      pricePer100g,
      estimated: accumulator.estimated,
      unknown: false,
      userPriced: false,
      recipeIds: [...accumulator.recipeIds],
    }
  })

  lines.sort((a, b) => {
    if (a.unknown !== b.unknown) {
      return a.unknown ? 1 : -1
    }
    return a.name.localeCompare(b.name)
  })

  const totalEstimatedCost = round2(
    lines.reduce((total, line) => total + line.estimatedPrice, 0),
  )
  // Only unknown items WITHOUT a user price remain unpriced.
  const unpricedLines = lines.filter((line) => line.unknown && !line.userPriced)
  const unknownItemCount = unpricedLines.length

  if (unknownItemCount > 0) {
    const unpricedNames = unpricedLines.map((line) => line.name)
    const preview = unpricedNames.slice(0, 5).join(', ')
    const suffix =
      unpricedNames.length > 5 ? ` and ${unpricedNames.length - 5} more` : ''
    warnings.push(
      `${unknownItemCount} grocery item(s) are not in the BiteWise price catalogue (${preview}${suffix}). Enter your own price for them so their cost is included in the estimate.`,
    )
  }
  if (estimatedQuantityCount > 0) {
    warnings.push(
      'Some ingredient quantities were approximated from typical serving sizes because the recipe unit could not be converted exactly.',
    )
  }

  return {
    lines,
    totalEstimatedCost,
    currency: 'MYR',
    unknownItemCount,
    warnings,
  }
}

export interface CheaperAlternative {
  ingredientId: string
  name: string
  category: IngredientCategory
  pricePer100g: number
  savingsPer100g: number
  savingsPercent: number
  allergens: AllergenId[]
}

/**
 * Find cheaper catalogue items in the same category that respect the
 * user's allergies and vegetarian/vegan restrictions.
 */
export function findCheaperAlternatives(
  ingredientName: string,
  allergies: AllergenId[] = [],
  dietaryPreferences: DietaryPreferenceId[] = [],
  limit = 3,
): CheaperAlternative[] {
  const meta = findIngredientMeta(ingredientName)
  if (!meta) {
    return []
  }

  const candidates = INGREDIENTS.filter((candidate) => {
    if (candidate.id === meta.id) {
      return false
    }
    if (candidate.category !== meta.category) {
      return false
    }
    if (candidate.pricePer100g >= meta.pricePer100g) {
      return false
    }
    if (candidate.allergens.some((allergen) => allergies.includes(allergen))) {
      return false
    }
    return isIngredientDietCompatible(candidate, dietaryPreferences)
  })

  candidates.sort((a, b) => {
    if (a.pricePer100g !== b.pricePer100g) {
      return a.pricePer100g - b.pricePer100g
    }
    return a.displayName.localeCompare(b.displayName)
  })

  return candidates.slice(0, Math.max(0, limit)).map((candidate) => ({
    ingredientId: candidate.id,
    name: candidate.displayName,
    category: candidate.category,
    pricePer100g: candidate.pricePer100g,
    savingsPer100g: round2(meta.pricePer100g - candidate.pricePer100g),
    savingsPercent: Math.round(
      ((meta.pricePer100g - candidate.pricePer100g) / meta.pricePer100g) * 100,
    ),
    allergens: [...candidate.allergens],
  }))
}

const NON_VEGETARIAN_IDS = new Set([
  'chicken breast',
  'chicken thigh',
  'minced chicken',
  'beef',
  'mackerel',
  'canned sardines',
  'canned tuna',
  'prawns',
  'squid',
  'dried anchovies',
])

const NON_VEGAN_IDS = new Set([
  ...NON_VEGETARIAN_IDS,
  'egg',
  'milk',
  'butter',
  'cheddar cheese',
  'yogurt',
])

/** Dietary compatibility used by alternative suggestions. */
export function isIngredientDietCompatible(
  ingredient: IngredientMeta,
  dietaryPreferences: DietaryPreferenceId[],
): boolean {
  if (dietaryPreferences.includes('vegan') && NON_VEGAN_IDS.has(ingredient.id)) {
    return false
  }
  if (dietaryPreferences.includes('vegetarian') && NON_VEGETARIAN_IDS.has(ingredient.id)) {
    return false
  }
  // The starter catalogue contains no pork or alcohol items; halal is therefore
  // compatible with every item today, and the check stays explicit for clarity.
  return true
}

function normaliseUnit(unit: string): string {
  return (unit ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}
