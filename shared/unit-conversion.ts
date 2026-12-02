/**
 * Deterministic unit conversion for ingredient quantities.
 * Pure functions shared by the API and (indirectly) the frontend.
 */

import {
  findIngredientMeta,
  type IngredientMeta,
} from './ingredient-data'
import type { MeasureUnit } from './types'

export interface QuantityInput {
  name: string
  quantity: number
  unit: string
}

export interface ConvertedQuantity {
  meta: IngredientMeta | null
  /** Resolved grams. Zero when the ingredient is unknown. */
  grams: number
  /** True when the quantity fell back to a typical amount. */
  estimated: boolean
}

const MASS_UNITS: Record<string, number> = {
  g: 1,
  gram: 1,
  grams: 1,
  gr: 1,
  kg: 1000,
  kilogram: 1000,
  kilograms: 1000,
}

const VOLUME_UNITS: Record<string, number> = {
  ml: 1,
  millilitre: 1,
  milliliter: 1,
  millilitres: 1,
  milliliters: 1,
  l: 1000,
  litre: 1000,
  liter: 1000,
  litres: 1000,
  liters: 1000,
}

const PIECE_UNITS = new Set(['piece', 'pieces', 'pc', 'pcs', 'whole', 'unit', 'units', 'each'])

const SPOON_UNITS = new Set([
  'tbsp',
  'tbsps',
  'tbs',
  'tblsp',
  'tablespoon',
  'tablespoons',
  'tsp',
  'tsps',
  'teaspoon',
  'teaspoons',
])
/** Units that count as tablespoons (everything else in SPOON_UNITS is a teaspoon). */
const TABLESPOON_PATTERN = /^(tbsp|tbsps|tbs|tblsp|tablespoon)/
const CUP_UNITS = new Set(['cup', 'cups'])

/**
 * Convert a {name, quantity, unit} triple into grams using the
 * ingredient catalogue. Unknown units fall back to the ingredient's
 * typical amount and are flagged as estimates.
 */
export function convertToGrams(input: QuantityInput): ConvertedQuantity {
  const meta = findIngredientMeta(input.name)
  if (!meta) {
    return { meta: null, grams: 0, estimated: false }
  }

  const unit = (input.unit ?? '').trim().toLowerCase()
  const quantity = Number.isFinite(input.quantity) && input.quantity > 0 ? input.quantity : 0

  if (quantity <= 0) {
    return { meta, grams: meta.defaultGrams, estimated: true }
  }

  if (unit === '' || unit === 'to taste' || unit === 'pinch' || unit === 'a pinch') {
    return { meta, grams: meta.defaultGrams, estimated: true }
  }

  if (MASS_UNITS[unit] !== undefined) {
    return { meta, grams: quantity * MASS_UNITS[unit], estimated: false }
  }

  // Liquids: treat ml as grams (density ≈ 1 for water, milk, oils, sauces).
  if (VOLUME_UNITS[unit] !== undefined) {
    const measure = meta.measureGrams
    const hasExplicitVolume =
      measure.ml !== undefined || measure.cup !== undefined || measure.tbsp !== undefined
    if (hasExplicitVolume || meta.category === 'condiment' || meta.category === 'pantry') {
      // Volume-measured pantry/condiment items are calibrated per ml.
      const gramsPerMl = inferGramsPerMl(meta)
      return { meta, grams: quantity * VOLUME_UNITS[unit] * gramsPerMl, estimated: false }
    }
    return { meta, grams: meta.defaultGrams, estimated: true }
  }

  if (PIECE_UNITS.has(unit)) {
    const pieceGrams = meta.measureGrams.piece
    if (pieceGrams !== undefined) {
      return { meta, grams: quantity * pieceGrams, estimated: false }
    }
    return { meta, grams: meta.defaultGrams, estimated: true }
  }

  if (CUP_UNITS.has(unit)) {
    const cupGrams = meta.measureGrams.cup
    if (cupGrams !== undefined) {
      return { meta, grams: quantity * cupGrams, estimated: false }
    }
    return { meta, grams: meta.defaultGrams, estimated: true }
  }

  if (SPOON_UNITS.has(unit)) {
    const isTablespoon = TABLESPOON_PATTERN.test(unit)
    const spoonGrams = isTablespoon ? meta.measureGrams.tbsp : meta.measureGrams.tsp
    if (spoonGrams !== undefined) {
      return { meta, grams: quantity * spoonGrams, estimated: false }
    }
    return { meta, grams: meta.defaultGrams, estimated: true }
  }

  // Clove / slice / stalk / sprig and other exotic units. A plural form
  // ("cloves", "slices") resolves to the singular measure.
  const special = meta.measureGrams[unit as MeasureUnit]
  if (special !== undefined) {
    return { meta, grams: quantity * special, estimated: false }
  }
  if (unit.endsWith('s')) {
    const singular = meta.measureGrams[unit.slice(0, -1) as MeasureUnit]
    if (singular !== undefined) {
      return { meta, grams: quantity * singular, estimated: false }
    }
  }

  return { meta, grams: meta.defaultGrams, estimated: true }
}

/** Approximate grams per ml for volume-measured ingredients. */
function inferGramsPerMl(meta: IngredientMeta): number {
  const tbsp = meta.measureGrams.tbsp
  if (tbsp !== undefined) {
    return tbsp / 15
  }
  const cup = meta.measureGrams.cup
  if (cup !== undefined) {
    return cup / 240
  }
  if (meta.measureGrams.ml !== undefined) {
    return meta.measureGrams.ml
  }
  return 1
}
