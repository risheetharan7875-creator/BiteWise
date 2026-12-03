/**
 * Deterministic allergen validation.
 *
 * Allergen decisions are ALWAYS made here from structured ingredient
 * metadata — never taken from Gemini. Unknown ingredients are never
 * treated as safe.
 */

import { findIngredientMeta, normalizeName } from './ingredient-data'
import { ALLERGENS } from './registries'
import { CROSS_CONTAMINATION_WARNING } from './registries'
import type { AllergenId } from './types'
import type { QuantityInput } from './unit-conversion'

const ALLERGEN_LABELS: Record<string, string> = Object.fromEntries(
  ALLERGENS.map((a) => [a.id, a.label]),
)

export interface AllergenCheckResult {
  /** Human-readable allergen labels present in the ingredient list. */
  presentAllergenLabels: string[]
  /** True when at least one ingredient was not found in the catalogue. */
  hasUnknownIngredients: boolean
  /** User-selected allergens that conflict with the ingredient list. */
  conflicts: AllergenId[]
  /** Warnings to surface in the recipe response. */
  warnings: string[]
}

/**
 * Check a list of recipe ingredients against the allergen registry and
 * the user's declared allergies. Deterministic: same inputs, same output.
 */
export function checkAllergens(
  ingredients: QuantityInput[],
  userAllergies: AllergenId[],
): AllergenCheckResult {
  const present = new Set<string>()
  let hasUnknown = false

  for (const ingredient of ingredients) {
    const meta = findIngredientMeta(ingredient.name)
    if (!meta) {
      hasUnknown = true
      continue
    }
    for (const allergen of meta.allergens) {
      present.add(allergen)
    }
  }

  const conflicts = userAllergies.filter((allergy) => present.has(allergy))

  const warnings: string[] = []
  if (present.size > 0 || hasUnknown || userAllergies.length > 0) {
    warnings.push(CROSS_CONTAMINATION_WARNING)
  }
  if (hasUnknown) {
    warnings.push(
      'Some ingredients are not in the BiteWise allergen database and could not be checked. Verify them against the product label.',
    )
  }

  const presentAllergenLabels = [...present]
    .filter((id) => ALLERGEN_LABELS[id] !== undefined)
    .map((id) => ALLERGEN_LABELS[id])
    .sort()

  return { presentAllergenLabels, hasUnknownIngredients: hasUnknown, conflicts, warnings }
}

/** Compute the allergen labels contained in an ingredient list (no user context). */
export function deriveAllergenLabels(ingredients: string[]): string[] {
  return checkAllergens(
    ingredients.map((name) => ({ name, quantity: 1, unit: 'g' })),
    [],
  ).presentAllergenLabels
}

/**
 * Check free-text (non-registry) allergies against an ingredient list.
 *
 * Users report allergies the registry does not know ("so many unexpected
 * allergies being found"). Those terms cannot be resolved through catalogue
 * metadata, so the deterministic fallback is a conservative name match: a
 * custom allergy conflicts when any ingredient NAME contains the term
 * (case-insensitive, normalised). This errs on the safe side — "corn"
 * disqualifies "corn flour" — and every response carries
 * CUSTOM_ALLERGY_WARNING explaining the limits of the check.
 */
export function checkCustomAllergens(
  ingredients: QuantityInput[],
  customAllergies: string[],
): string[] {
  if (customAllergies.length === 0) {
    return []
  }
  const conflicts: string[] = []
  for (const term of customAllergies) {
    const needle = normalizeName(term).toLowerCase()
    if (needle === '') {
      continue
    }
    const matched = ingredients.some((ingredient) =>
      normalizeName(ingredient.name).toLowerCase().includes(needle),
    )
    if (matched) {
      conflicts.push(term)
    }
  }
  return conflicts
}

/** Normalise a user-typed ingredient name for deduplication. */
export function canonicalIngredientName(name: string): string {
  const meta = findIngredientMeta(name)
  return meta ? meta.displayName : normalizeName(name)
}
