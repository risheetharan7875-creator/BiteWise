/**
 * Recipe ingredient substitution (Phase 6 C).
 *
 * Pure, deterministic logic for the user-driven substitution flow:
 * - listing catalogue candidates for a user-picked ingredient role,
 *   filtered by the plan's allergies and dietary preferences,
 * - applying a chosen replacement and recomputing the recipe's cost,
 *   nutrition and allergens from the trusted catalogue,
 * - recording what was substituted so the UI can label it honestly.
 *
 * Nothing here calls AI and nothing invents data. The ROLE and the
 * REPLACEMENT are always the user's choices — BiteWise never guesses
 * whether "quail eggs" is the protein or a garnish, and never claims
 * the replacement is equivalent to the original.
 */

import { deriveAllergenLabels } from './allergen-check'
import { computeCost } from './cost'
import {
  INGREDIENTS,
  findIngredientMeta,
  type IngredientCategory,
} from './ingredient-data'
export type { IngredientCategory }
import { isIngredientDietCompatible } from './grocery'
import { computeNutrition } from './nutrition'
import { ALLERGENS, CROSS_CONTAMINATION_WARNING } from './registries'
import type { AllergenId, DietaryPreferenceId } from './types'

/** The roles a user can assign to an ingredient (the catalogue categories). */
export const SUBSTITUTION_ROLES: ReadonlyArray<{
  id: IngredientCategory
  label: string
}> = [
  { id: 'protein', label: 'Protein' },
  { id: 'vegetable', label: 'Vegetable' },
  { id: 'grain', label: 'Grain' },
  { id: 'dairy', label: 'Dairy' },
  { id: 'legume', label: 'Legume' },
  { id: 'pantry', label: 'Pantry' },
  { id: 'condiment', label: 'Condiment' },
  { id: 'herb', label: 'Herb' },
  { id: 'fruit', label: 'Fruit' },
]

const ROLE_IDS = new Set<string>(SUBSTITUTION_ROLES.map((role) => role.id))

/** True when the value is one of the nine user-pickable roles. */
export function isSubstitutionRole(role: string): role is IngredientCategory {
  return ROLE_IDS.has(role)
}

/** Human label for a role id (the id itself when unknown). */
export function substitutionRoleLabel(role: IngredientCategory): string {
  return SUBSTITUTION_ROLES.find((candidate) => candidate.id === role)?.label ?? role
}

/** One substitution as stored on the recipe. */
export interface SubstitutionRecord {
  /** Ingredient name as it appeared in the recipe before the swap. */
  from: string
  /** Catalogue display name chosen as the replacement. */
  to: string
  /** The role the USER assigned to the ingredient. */
  role: IngredientCategory
  quantity: number
  unit: string
  /** ISO-8601 timestamp of the substitution. */
  at: string
}

/** A catalogue item offered as a replacement candidate. */
export interface SubstitutionCandidate {
  id: string
  displayName: string
  category: IngredientCategory
  allergens: AllergenId[]
  /** Estimated MYR per 100 g — a labelled estimate, never a live price. */
  pricePer100g: number
}

/**
 * Catalogue items in the user-picked role that are safe for the plan's
 * allergies and dietary preferences, ranked by price per 100 g
 * (cheapest first, display name as the deterministic tie-break).
 */
export function listSubstitutionCandidates(
  role: IngredientCategory,
  allergies: AllergenId[] = [],
  dietaryPreferences: DietaryPreferenceId[] = [],
): SubstitutionCandidate[] {
  return INGREDIENTS.filter((meta) => {
    if (meta.category !== role) {
      return false
    }
    if (meta.allergens.some((allergen) => allergies.includes(allergen))) {
      return false
    }
    return isIngredientDietCompatible(meta, dietaryPreferences)
  })
    .map((meta) => ({
      id: meta.id,
      displayName: meta.displayName,
      category: meta.category,
      allergens: [...meta.allergens],
      pricePer100g: meta.pricePer100g,
    }))
    .sort((a, b) => {
      if (a.pricePer100g !== b.pricePer100g) {
        return a.pricePer100g - b.pricePer100g
      }
      return a.displayName.localeCompare(b.displayName)
    })
}

/** Ingredient quantity as written in a recipe. */
export interface SubstitutionIngredient {
  name: string
  quantity: number
  unit: string
}

export interface SubstituteIngredientInput {
  ingredients: SubstitutionIngredient[]
  servings: number
  /** Index of the ingredient being replaced. */
  ingredientIndex: number
  /** Catalogue item the user picked (id or display name). */
  replacementName: string
  replacementQuantity: number
  replacementUnit: string
  /** The role the user assigned to the original ingredient. */
  role: IngredientCategory
  /** Allergies from the plan(s) that cook this recipe. */
  allergies: AllergenId[]
  /** Dietary preferences from the plan(s) that cook this recipe. */
  dietaryPreferences: DietaryPreferenceId[]
  /** Timestamp recorded on the substitution record; defaults to now. */
  at?: string
}

export type SubstituteIngredientResult =
  | {
      ok: false
      reason:
        | 'invalid-index'
        | 'unknown-replacement'
        | 'allergen-conflict'
        | 'diet-conflict'
        | 'invalid-quantity'
        | 'invalid-unit'
      message: string
    }
  | {
      ok: true
      /** Ingredient list with the replacement applied. */
      ingredients: SubstitutionIngredient[]
      substitution: SubstitutionRecord
      /** Recomputed from the trusted catalogue. */
      estimatedCost: number
      costPerServing: number
      calories: number
      protein: number
      carbs: number
      fat: number
      /** Recomputed allergen labels (catalogue-derived). */
      allergens: string[]
      warnings: string[]
      /** Names of ingredients still missing from the catalogue, if any. */
      unknownIngredients: string[]
    }

const ALLERGEN_LABELS: Record<string, string> = Object.fromEntries(
  ALLERGENS.map((allergen) => [allergen.id, allergen.label]),
)

function allergenLabel(id: AllergenId): string {
  return ALLERGEN_LABELS[id] ?? id
}

/**
 * Apply a user-chosen substitution and recompute the recipe from the
 * trusted catalogue. The result is BLOCKED (never silently applied)
 * when the replacement conflicts with the plan's allergies or dietary
 * preferences, when it is not a catalogue item, or when the quantity
 * or unit is unusable.
 */
export function substituteIngredient(
  input: SubstituteIngredientInput,
): SubstituteIngredientResult {
  const {
    ingredients,
    servings,
    ingredientIndex,
    replacementName,
    replacementQuantity,
    replacementUnit,
    role,
    allergies,
    dietaryPreferences,
  } = input

  if (
    !Number.isInteger(ingredientIndex) ||
    ingredientIndex < 0 ||
    ingredientIndex >= ingredients.length
  ) {
    return {
      ok: false,
      reason: 'invalid-index',
      message: 'That ingredient is not part of this recipe.',
    }
  }

  const meta = findIngredientMeta(replacementName)
  if (!meta) {
    return {
      ok: false,
      reason: 'unknown-replacement',
      message: `"${replacementName}" is not in the BiteWise catalogue, so its cost, nutrition and allergens cannot be verified.`,
    }
  }

  const conflictAllergens = meta.allergens.filter((allergen) =>
    allergies.includes(allergen),
  )
  if (conflictAllergens.length > 0) {
    return {
      ok: false,
      reason: 'allergen-conflict',
      message: `${meta.displayName} is tagged ${conflictAllergens
        .map(allergenLabel)
        .join(', ')} in the BiteWise catalogue, which conflicts with your plan's allergies. The substitution was blocked.`,
    }
  }

  if (!isIngredientDietCompatible(meta, dietaryPreferences)) {
    return {
      ok: false,
      reason: 'diet-conflict',
      message: `${meta.displayName} is not compatible with your plan's dietary preferences. The substitution was blocked.`,
    }
  }

  if (!Number.isFinite(replacementQuantity) || replacementQuantity <= 0) {
    return {
      ok: false,
      reason: 'invalid-quantity',
      message: 'Enter a quantity greater than zero for the replacement.',
    }
  }

  const unit = (replacementUnit ?? '').trim()
  if (unit.length === 0) {
    return {
      ok: false,
      reason: 'invalid-unit',
      message: 'Choose a unit for the replacement.',
    }
  }

  const original = ingredients[ingredientIndex]
  const replacement: SubstitutionIngredient = {
    name: meta.displayName,
    quantity: replacementQuantity,
    unit,
  }
  const updated = ingredients.map((ingredient, index) =>
    index === ingredientIndex ? replacement : ingredient,
  )

  const cost = computeCost(updated, [], servings)
  const nutrition = computeNutrition(updated, servings)
  const allergens = deriveAllergenLabels(updated.map((ingredient) => ingredient.name))

  const warnings: string[] = []
  if (allergens.length > 0 || cost.unknownIngredients.length > 0 || allergies.length > 0) {
    warnings.push(CROSS_CONTAMINATION_WARNING)
  }
  if (cost.unknownIngredients.length > 0) {
    warnings.push(
      'Some ingredients are not in the BiteWise allergen database and could not be checked. Verify them against the product label.',
    )
  }
  warnings.push(
    `This recipe contains your substitution (${original.name} → ${meta.displayName}). BiteWise does not claim the two ingredients are equivalent.`,
  )

  return {
    ok: true,
    ingredients: updated,
    substitution: {
      from: original.name,
      to: meta.displayName,
      role,
      quantity: replacementQuantity,
      unit,
      at: input.at ?? new Date().toISOString(),
    },
    estimatedCost: cost.total,
    costPerServing: cost.perServing,
    calories: nutrition.nutritionPerServing.calories,
    protein: nutrition.nutritionPerServing.protein,
    carbs: nutrition.nutritionPerServing.carbohydrates,
    fat: nutrition.nutritionPerServing.fat,
    allergens,
    warnings,
    unknownIngredients: cost.unknownIngredients,
  }
}

/** A saved plan that references a recipe, with the dates it is cooked. */
export interface PlanRecipeReference {
  planId: string
  planName: string
  /** Dates (ISO) on which the plan schedules the recipe. */
  dates: string[]
}

/**
 * Find every plan that schedules the recipe. Pure input shape so guest
 * and Firestore plans both work unchanged.
 */
export function findPlansUsingRecipe(
  plans: ReadonlyArray<{
    id: string
    name: string
    days: ReadonlyArray<{
      date: string
      meals: ReadonlyArray<{ recipeId: string | null }>
    }>
  }>,
  recipeId: string,
): PlanRecipeReference[] {
  return plans.flatMap((plan) => {
    const dates = plan.days
      .filter((day) => day.meals.some((meal) => meal.recipeId === recipeId))
      .map((day) => day.date)
    if (dates.length === 0) {
      return []
    }
    return [{ planId: plan.id, planName: plan.name, dates }]
  })
}
