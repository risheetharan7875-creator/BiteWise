/**
 * Student Survival Mode pure logic (Phase 6).
 *
 * Student Survival Mode is a LENS over the existing modules, never a parallel
 * system: the profile maps onto the existing meal-plan request, budget
 * document and recipe data. Everything here is deterministic and testable —
 * no AI, no network, no storage.
 *
 * Imported by the frontend AND (via meal-plan-generation) the Cloudflare
 * Functions — keep it pure.
 */

import { checkAllergens, checkCustomAllergens } from './allergen-check'
import { convertToGrams } from './unit-conversion'
import { CUISINE_IDS, EQUIPMENT_IDS } from './registries'
import type {
  AllergenId,
  CuisineId,
  EquipmentId,
  MealPlanGenerateRequest,
  StudentBudgetPresetId,
  StudentExperienceLevel,
} from './types'

/** Student profile shape shared by guest and Firestore storage. */
export interface StudentProfile {
  preset: StudentBudgetPresetId
  /** Custom weekly budget in MYR; used when preset is `custom`. */
  customWeeklyBudget: number
  equipment: EquipmentId[]
  experience: StudentExperienceLevel
  /**
   * Preferred cuisine for suggestions and student weeks.
   * Optional so profiles saved before the cuisine picker stay valid; a
   * missing value means "any cuisine" — the previous behaviour.
   */
  cuisine?: CuisineId
  /**
   * Free-text allergies beyond the allergen registry. Filtered by
   * conservative ingredient-name matching, exactly like the generator.
   */
  customAllergies?: string[]
  /**
   * Free-text kitchen equipment beyond the equipment registry.
   * Informational: passed to the AI prompt for student weeks; the
   * deterministic ranking cannot verify untagged appliances.
   */
  customEquipment?: string[]
  /** Maximum total (prep + cook) minutes per meal. */
  maxCookTimeMinutes: number
  allergies: AllergenId[]
}

export interface StudentBudgetPreset {
  id: StudentBudgetPresetId
  label: string
  weeklyAmount: number | null
}

/** Weekly budget presets in MYR. Estimates, never presented as limits of fact. */
export const STUDENT_BUDGET_PRESETS: StudentBudgetPreset[] = [
  { id: 'tight', label: 'Tight — RM 30 / week', weeklyAmount: 30 },
  { id: 'standard', label: 'Standard — RM 50 / week', weeklyAmount: 50 },
  { id: 'comfortable', label: 'Comfortable — RM 75 / week', weeklyAmount: 75 },
  { id: 'custom', label: 'Custom amount', weeklyAmount: null },
]

export const STUDENT_EXPERIENCE_LEVELS: StudentExperienceLevel[] = [
  'beginner',
  'some-experience',
  'confident',
]

/** Maximum cooking time options (prep + cook minutes) offered to students. */
export const STUDENT_MAX_COOK_TIME_OPTIONS: number[] = [10, 20, 30, 45, 60]

/** Recipes with at most this many steps count as beginner-friendly. */
export const BEGINNER_MAX_STEPS = 7

/** Recipes with at least this many servings count as batch-friendly. */
export const BATCH_MIN_SERVINGS = 4

/** Any recipe shape that carries equipment tags and timing. */
export interface StudentRecipeLike {
  steps: string[]
  prepTimeMinutes: number
  cookTimeMinutes: number
  servings: number
  /** Trusted equipment tags; missing means the stove default applies. */
  equipment?: EquipmentId[]
  /** Hand-authored one-pot tag (fallback library only). */
  onePot?: boolean
  /**
   * Cuisine label or registry id, when known. Used to honour the profile's
   * cuisine preference in suggestions; recipes without one are filtered out
   * whenever a specific cuisine is selected.
   */
  cuisine?: string
}

/** Default profile used before the user saves anything. */
export function createDefaultStudentProfile(): StudentProfile {
  return {
    preset: 'standard',
    customWeeklyBudget: 50,
    equipment: ['stove'],
    experience: 'beginner',
    maxCookTimeMinutes: 30,
    allergies: [],
    cuisine: 'any',
    customAllergies: [],
    customEquipment: [],
  }
}

/**
 * Equipment a recipe requires. Untagged recipes default to the stove — the
 * baseline of home cooking — and the UI must say so. `equipment: []` means
 * a genuinely no-cook recipe (nothing required).
 */
export function requiredEquipment(recipe: StudentRecipeLike): EquipmentId[] {
  if (recipe.equipment === undefined) {
    return ['stove']
  }
  return recipe.equipment
}

/**
 * A recipe is cookable only when EVERY piece of equipment it requires is in
 * the user's selection. Never recommend a method the user cannot cook.
 */
export function isRecipeCookableWith(
  recipe: StudentRecipeLike,
  equipment: EquipmentId[],
): boolean {
  return requiredEquipment(recipe).every((item) => equipment.includes(item))
}

/** Total prep + cook minutes. */
export function totalCookMinutes(recipe: StudentRecipeLike): number {
  return recipe.prepTimeMinutes + recipe.cookTimeMinutes
}

/** Fits the student's maximum cooking time (prep + cook). */
export function isWithinMaxCookTime(
  recipe: StudentRecipeLike,
  maxCookTimeMinutes: number,
): boolean {
  return totalCookMinutes(recipe) <= maxCookTimeMinutes
}

/** Beginner-friendly: few steps and quick. */
export function isBeginnerFriendly(recipe: StudentRecipeLike): boolean {
  return recipe.steps.length <= BEGINNER_MAX_STEPS && totalCookMinutes(recipe) <= 30
}

/** Batch-friendly: enough servings to cook once, eat twice. */
export function isBatchFriendly(recipe: StudentRecipeLike): boolean {
  return recipe.servings >= BATCH_MIN_SERVINGS
}

/** Weekly budget amount in MYR for the saved profile. */
export function studentWeeklyBudget(profile: StudentProfile): number {
  if (profile.preset === 'custom') {
    return Math.max(1, Math.round(profile.customWeeklyBudget))
  }
  const preset = STUDENT_BUDGET_PRESETS.find((candidate) => candidate.id === profile.preset)
  return preset?.weeklyAmount ?? 50
}

/**
 * Map a student profile onto the EXISTING meal-plan generation request.
 * Student plans reuse the same pipeline, budget-aware fallback and safety
 * review — only the inputs change.
 */
export function buildStudentMealPlanRequest(
  profile: StudentProfile,
  startDate: string,
  seed?: number,
): MealPlanGenerateRequest {
  return {
    startDate,
    days: 7,
    budget: studentWeeklyBudget(profile),
    currency: 'MYR',
    country: 'MY',
    servings: 2,
    goal: 'budget_focused',
    cuisine: profile.cuisine ?? 'any',
    allergies: [...profile.allergies],
    customAllergies: [...(profile.customAllergies ?? [])],
    mealsPerDay: 3,
    dietaryPreferences: [],
    equipment: [...profile.equipment],
    customEquipment: [...(profile.customEquipment ?? [])],
    seed,
  }
}

/** A ranked suggestion for the student page. */
export interface StudentSuggestion<T extends StudentRecipeLike> {
  recipe: T
  /** Lower is better; equal scores tie-break by title for stability. */
  score: number
  reasons: string[]
}

/**
 * True when a recipe matches the profile's cuisine preference. Matching is
 * label-based and case-insensitive: a saved AI recipe tagged "West African"
 * matches the `african` preference, "Chinese" matches `chinese`. Recipes
 * without any cuisine never match a specific preference.
 */
export function matchesStudentCuisine(
  recipeCuisine: string | undefined,
  cuisine: CuisineId,
): boolean {
  if (cuisine === 'any') {
    return true
  }
  if (!recipeCuisine) {
    return false
  }
  const wanted = cuisine.replace(/_/g, ' ').toLowerCase().trim()
  const have = recipeCuisine.replace(/_/g, ' ').toLowerCase().trim()
  return have.includes(wanted)
}

/**
 * Rank recipes for a student profile: HARD filters first (equipment,
 * maximum time, allergies — registry and free-text — cuisine preference,
 * vegetarian/vegan), then a deterministic score.
 *
 * Score (lower = better): cost per serving dominates, then total time and
 * step count. One-pot and batch-friendly recipes get a flat boost, and the
 * experience level scales how much step count matters.
 */
export function rankStudentRecipes<T extends StudentRecipeLike & { title: string }>(
  recipes: T[],
  profile: StudentProfile,
  costPerServing: (recipe: T) => number,
  ingredientNames: (recipe: T) => string[] = () => [],
): StudentSuggestion<T>[] {
  const suggestions: StudentSuggestion<T>[] = []
  const cuisine = profile.cuisine ?? 'any'
  const customAllergies = profile.customAllergies ?? []

  for (const recipe of recipes) {
    if (!isRecipeCookableWith(recipe, profile.equipment)) {
      continue
    }
    if (!isWithinMaxCookTime(recipe, profile.maxCookTimeMinutes)) {
      continue
    }
    if (!matchesStudentCuisine(recipe.cuisine, cuisine)) {
      continue
    }
    const names = ingredientNames(recipe)
    if (names.length > 0) {
      const allergenCheck = checkAllergens(
        names.map((name) => ({ name, quantity: 1, unit: 'g' })),
        profile.allergies,
      )
      if (allergenCheck.conflicts.length > 0) {
        continue
      }
      if (checkCustomAllergens(
        names.map((name) => ({ name, quantity: 1, unit: 'g' })),
        customAllergies,
      ).length > 0) {
        continue
      }
    }

    const cost = Math.max(0, costPerServing(recipe))
    const experienceWeight =
      profile.experience === 'beginner' ? 2 : profile.experience === 'some-experience' ? 1 : 0.5
    let score = cost + totalCookMinutes(recipe) * 0.02 + recipe.steps.length * experienceWeight
    if (recipe.onePot) {
      score -= 1
    }
    if (isBatchFriendly(recipe)) {
      score -= 0.5
    }

    const reasons: string[] = [`RM ${cost.toFixed(2)} / serving`]
    reasons.push(`${totalCookMinutes(recipe)} min total`)
    reasons.push(`${recipe.steps.length} steps`)
    if (recipe.onePot) {
      reasons.push('one-pot')
    }
    if (isBatchFriendly(recipe)) {
      reasons.push('batch-friendly')
    }
    if (isBeginnerFriendly(recipe)) {
      reasons.push('beginner-friendly')
    }

    suggestions.push({ recipe, score, reasons })
  }

  suggestions.sort((a, b) => {
    if (a.score !== b.score) {
      return a.score - b.score
    }
    return a.recipe.title.localeCompare(b.recipe.title)
  })
  return suggestions
}

/**
 * Catalogue-based cost estimate per serving for ranking suggestions.
 * Returns null when any ingredient is outside the trusted catalogue — an
 * unknown item must never look artificially cheap. Callers fall back to the
 * recipe's own saved cost estimate in that case.
 */
export function studentCostPerServing(
  ingredients: Array<{ name: string; quantity: number; unit: string }>,
  servings: number,
): number | null {
  if (servings <= 0) {
    return null
  }
  let total = 0
  for (const ingredient of ingredients) {
    const converted = convertToGrams(ingredient)
    if (!converted.meta) {
      return null
    }
    total += (converted.grams * converted.meta.pricePer100g) / 100
  }
  return Math.round((total / servings) * 100) / 100
}

/** Human labels for equipment ids (badge text). */
export function equipmentLabel(id: EquipmentId): string {
  switch (id) {
    case 'rice-cooker':
      return 'Rice cooker'
    case 'microwave':
      return 'Microwave'
    case 'stove':
      return 'Stove'
    case 'electric-kettle':
      return 'Electric kettle'
    case 'air-fryer':
      return 'Air fryer'
    case 'pressure-cooker':
      return 'Pressure cooker'
    case 'oven':
      return 'Oven'
  }
}

/** Validate an unknown persisted value as an EquipmentId (storage guard). */
export function isEquipmentId(value: unknown): value is EquipmentId {
  return typeof value === 'string' && (EQUIPMENT_IDS as readonly string[]).includes(value)
}

/** Validate an unknown persisted value as a CuisineId (storage guard). */
export function isCuisineId(value: unknown): value is CuisineId {
  return typeof value === 'string' && (CUISINE_IDS as readonly string[]).includes(value)
}

/**
 * Validate a persisted free-text list (custom allergies / equipment).
 * Storage guard only — API-level validation lives in request-schema.
 */
export function isCleanCustomEntry(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= 40 &&
    /^[a-zA-Z0-9\s\-'()]+$/.test(value.trim())
  )
}
