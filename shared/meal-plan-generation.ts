/**
 * Weekly meal-plan generation orchestration.
 *
 * Flow: validate → Gemini recipe pool + assignments → Groq (secondary rung)
 * → app-owned safety review → app-owned nutrition/cost/allergen computation
 * → deterministic library fallback when both AI rungs are unavailable or
 * produce an unsafe plan.
 *
 * The Groq rung is tried only when Gemini fails with a retryable failure
 * (quota, server error, misconfiguration, bad output) — never after a
 * Gemini timeout, so a single request can never wait two full AI timeouts.
 *
 * Pure and dependency-injected so the whole pipeline is testable in Vitest.
 */

import { checkAllergens, checkCustomAllergens } from './allergen-check'
import {
  scaleFallbackIngredients,
  selectFallbackRecipe,
  type FallbackRecipe,
} from './fallback-recipes'
import {
  generateMealPlanWithGemini,
  type GeminiEnv,
  type GeminiFailureReason,
  type GeminiMealPlan,
} from './gemini'
import { generateMealPlanWithGroq, type GroqEnv } from './groq'
import { isIngredientDietCompatible } from './grocery'
import { findIngredientMeta } from './ingredient-data'
import { assembleRecipe } from './recipe-generation'
import {
  CUISINE_LABELS,
  CUSTOM_ALLERGY_WARNING,
  MEAL_SLOT_IDS,
} from './registries'
import { budgetStatus } from './budget'
import type {
  ApiErrorBody,
  DietaryPreferenceId,
  GeneratedMealPlan,
  GeneratedRecipe,
  MealPlanGenerateRequest,
  MealPlanGenerateSuccess,
  MealPlanNutritionDay,
  PlannedDay,
  PlannedMeal,
} from './types'

export interface MealPlanGenerationOutcome {
  status: number
  body: MealPlanGenerateSuccess | ApiErrorBody
}

interface GenerateDeps {
  fetchImpl?: typeof fetch
  now?: () => Date
  randomId?: () => string
}

const GEMINI_FALLBACK_WARNING =
  'The AI meal planner was unavailable, so a BiteWise library plan was used instead.'

/**
 * Failure reasons that trigger the Groq second rung. A Gemini timeout is
 * deliberately excluded: retrying after a full timeout could double the
 * user-facing latency. Safety-review rejections also do not retry.
 */
const GROQ_RETRYABLE_FAILURES: ReadonlyArray<GeminiFailureReason> = [
  'not-configured',
  'http-429',
  'http-5xx',
  'network-error',
  'invalid-json',
  'schema-rejected',
]

/**
 * Generate a complete meal plan. Always returns a full API response body and
 * the HTTP status it should be sent with.
 */
export async function generateMealPlan(
  request: MealPlanGenerateRequest,
  env: GeminiEnv & GroqEnv,
  deps: GenerateDeps = {},
): Promise<MealPlanGenerationOutcome> {
  const now = deps.now ?? (() => new Date())
  const randomId = deps.randomId ?? defaultRandomId
  const fetchImpl = deps.fetchImpl ?? fetch
  const seed = request.seed ?? 0
  const planId = `plan-${request.startDate}-${randomId()}`

  const gemini = await generateMealPlanWithGemini(request, env, fetchImpl)

  let geminiReview: PlanReview | null = null

  if (gemini.ok && gemini.plan) {
    geminiReview = reviewGeminiMealPlan(gemini.plan, request)
    if (geminiReview.passed) {
      const plan = buildPlanFromGemini(gemini.plan, request, planId, seed)
      return successResponse(plan, 'gemini', now)
    }
  }

  // Retryable transport/schema failures always get the Groq rung. A Gemini
  // plan that failed only a day/slot SHAPE review also gets it — that is a
  // malformed answer, not an unsafe one. Genuine safety rejections
  // (allergen or diet conflicts) do NOT retry: the deterministic fallback
  // applies instead.
  const SAFETY_REVIEW_REASONS: ReadonlyArray<PlanReview['reason']> = ['allergen', 'diet']
  const geminiFailureRetryable =
    !gemini.ok &&
    gemini.failureReason !== undefined &&
    GROQ_RETRYABLE_FAILURES.includes(gemini.failureReason)
  const geminiShapeRejected =
    gemini.ok &&
    geminiReview !== null &&
    !geminiReview.passed &&
    geminiReview.reason !== null &&
    !SAFETY_REVIEW_REASONS.includes(geminiReview.reason)

  if (geminiFailureRetryable || geminiShapeRejected) {
    const groq = await generateMealPlanWithGroq(request, env, fetchImpl)
    if (groq.ok && groq.plan) {
      const review = reviewGeminiMealPlan(groq.plan, request)
      if (review.passed) {
        const plan = buildPlanFromGemini(groq.plan, request, planId, seed)
        return successResponse(plan, 'groq', now)
      }
    }
  }

  const fallback = buildBudgetAwareLibraryPlan(request, planId, seed)
  if (!fallback) {
    return errorResponse(
      422,
      'NO_SAFE_PLAN',
      'No safe meal plan could be assembled for the selected allergies and dietary preferences. Please relax a restriction and try again.',
    )
  }

  if (gemini.failureReason === 'timeout') {
    fallback.warnings.unshift(
      'The AI service took too long, so a BiteWise library plan was used instead.',
    )
  } else {
    fallback.warnings.unshift(GEMINI_FALLBACK_WARNING)
  }

  return successResponse(fallback, 'fallback', now)
}

interface PlanReview {
  passed: boolean
  reason: 'day-count' | 'allergen' | 'diet' | 'day-shape' | 'recipe-index' | null
}

/**
 * No server-side photograph is attached to plan recipes (2026-12):
 * recipe photography was removed from the app entirely, and the
 * `imageUrl` field no longer exists on plan recipes.
 */

/**
 * Deterministic safety review of Gemini output.
 * Allergens and vegetarian/vegan are hard constraints. The day/slot shape
 * must exactly match the request before anything is shown to the user.
 */
export function reviewGeminiMealPlan(
  plan: GeminiMealPlan,
  request: MealPlanGenerateRequest,
): PlanReview {
  if (plan.days.length !== request.days) {
    return { passed: false, reason: 'day-count' }
  }

  for (const recipe of plan.recipes) {
    const allergenCheck = checkAllergens(recipe.ingredients, request.allergies)
    if (allergenCheck.conflicts.length > 0) {
      return { passed: false, reason: 'allergen' }
    }
    // Free-text allergies: conservative ingredient-name match.
    if (checkCustomAllergens(recipe.ingredients, request.customAllergies ?? []).length > 0) {
      return { passed: false, reason: 'allergen' }
    }
    if (!ingredientsRespectDiet(recipe.ingredients, request.dietaryPreferences)) {
      return { passed: false, reason: 'diet' }
    }
  }

  const expectedSlots = MEAL_SLOT_IDS.slice(0, request.mealsPerDay)
  const seenDays = new Set<number>()

  for (const day of plan.days) {
    if (day.dayIndex < 0 || day.dayIndex >= request.days || seenDays.has(day.dayIndex)) {
      return { passed: false, reason: 'day-shape' }
    }
    seenDays.add(day.dayIndex)

    if (day.meals.length !== request.mealsPerDay) {
      return { passed: false, reason: 'day-shape' }
    }
    const slots = new Set(day.meals.map((meal) => meal.slot))
    if (slots.size !== expectedSlots.length) {
      return { passed: false, reason: 'day-shape' }
    }
    for (const slot of expectedSlots) {
      if (!slots.has(slot)) {
        return { passed: false, reason: 'day-shape' }
      }
    }
    for (const meal of day.meals) {
      if (meal.recipeIndex < 0 || meal.recipeIndex >= plan.recipes.length) {
        return { passed: false, reason: 'recipe-index' }
      }
    }
  }

  return { passed: seenDays.size === request.days, reason: null }
}

function buildPlanFromGemini(
  plan: GeminiMealPlan,
  request: MealPlanGenerateRequest,
  planId: string,
  seed: number,
): GeneratedMealPlan {
  const recipes: GeneratedRecipe[] = plan.recipes.map((recipe, index) => {
    const scalingFactor = recipe.servings > 0 ? request.servings / recipe.servings : 1
    return assembleRecipe({
      id: `${planId}-r${index}-s${seed}`,
      name: recipe.recipeName,
      description: recipe.description,
      cuisine: recipe.cuisine,
      dietTags: recipe.dietTags,
      ingredients: recipe.ingredients.map((ingredient) => ({
        name: ingredient.name,
        quantity: round2(ingredient.quantity * scalingFactor),
        unit: ingredient.unit,
      })),
      instructions: recipe.instructions,
      prepTimeMinutes: recipe.preparationTime,
      cookTimeMinutes: recipe.cookingTime,
      servings: request.servings,
      availableIngredients: [],
      // The model declares its own appliances; unstated resolves to stove.
      equipment: recipe.equipment ?? ['stove'],
    })
  })

  const byIndex = new Map(plan.days.map((day) => [day.dayIndex, day]))
  const days: PlannedDay[] = Array.from({ length: request.days }, (_, dayIndex) => {
    const source = byIndex.get(dayIndex)
    const meals: PlannedMeal[] = MEAL_SLOT_IDS.map((slot) => {
      const assignment = source?.meals.find((meal) => meal.slot === slot)
      return {
        slot,
        recipeId: assignment ? recipes[assignment.recipeIndex]?.recipeId ?? null : null,
        servings: assignment?.servings ?? request.servings,
      }
    })
    return { date: addDays(request.startDate, dayIndex), meals }
  })

  return finalisePlan({
    planId,
    planName: plan.planName,
    request,
    days,
    recipes,
    warnings: buildAiEquipmentWarnings(request),
  })
}

/**
 * Equipment constraints are deterministic for the library fallback but
 * CANNOT be verified for AI output — the models carry no trusted equipment
 * tags. Say so honestly instead of implying verification. Free-text custom
 * equipment can never be verified either way.
 */
function buildAiEquipmentWarnings(request: MealPlanGenerateRequest): string[] {
  const hasCustom = (request.customEquipment ?? []).length > 0
  if (
    (!request.equipment || request.equipment.length === 0) &&
    !hasCustom
  ) {
    return []
  }
  const hasStove = request.equipment?.includes('stove') ?? false
  if (hasStove && request.equipment?.length === 1 && !hasCustom) {
    return []
  }
  return [
    'These AI-generated recipes were asked to respect your equipment, but BiteWise cannot verify AI cooking methods. Check each recipe against the equipment you own.',
  ]
}

/**
 * Try a small set of deterministic rotations and keep the first plan that
 * fits the budget, otherwise the cheapest plan found. This is how the budget
 * influences fallback suggestions without introducing randomness.
 */
function buildBudgetAwareLibraryPlan(
  request: MealPlanGenerateRequest,
  planId: string,
  seed: number,
): GeneratedMealPlan | null {
  const attempts = 8
  let cheapest: GeneratedMealPlan | null = null

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const candidate = buildPlanFromLibrary(request, planId, seed + attempt)
    if (!candidate) {
      return null
    }
    if (!cheapest || candidate.estimatedWeeklyCost < cheapest.estimatedWeeklyCost) {
      cheapest = candidate
    }
    if (candidate.estimatedWeeklyCost <= request.budget) {
      return candidate
    }
  }

  return cheapest
}

function buildPlanFromLibrary(
  request: MealPlanGenerateRequest,
  planId: string,
  seed: number,
): GeneratedMealPlan | null {
  const slots = MEAL_SLOT_IDS.slice(0, request.mealsPerDay)
  const uniqueRecipes = new Map<string, GeneratedRecipe>()
  const warnings: string[] = []
  const selectedBySlotSeed = new Map<number, FallbackRecipe>()

  for (let dayIndex = 0; dayIndex < request.days; dayIndex += 1) {
    for (let slotIndex = 0; slotIndex < slots.length; slotIndex += 1) {
      const rotation = seed + dayIndex * 4 + slotIndex
      if (selectedBySlotSeed.has(rotation)) {
        continue
      }
      const selection = selectFallbackRecipe(
        request.allergies,
        request.dietaryPreferences,
        request.cuisine,
        Number.MAX_SAFE_INTEGER,
        rotation,
        undefined,
        request.equipment,
        request.customAllergies ?? [],
      )
      if (!selection.recipe) {
        return null
      }
      selectedBySlotSeed.set(rotation, selection.recipe)
      for (const warning of selection.warnings) {
        if (!warnings.includes(warning)) {
          warnings.push(warning)
        }
      }
    }
  }

  const days: PlannedDay[] = Array.from({ length: request.days }, (_, dayIndex) => {
    const date = addDays(request.startDate, dayIndex)
    const meals: PlannedMeal[] = MEAL_SLOT_IDS.map((slot, slotIndex) => {
      if (slotIndex >= slots.length) {
        return { slot, recipeId: null, servings: request.servings }
      }
      const rotation = seed + dayIndex * 4 + slotIndex
      const fallbackRecipe = selectedBySlotSeed.get(rotation)
      if (!fallbackRecipe) {
        return { slot, recipeId: null, servings: request.servings }
      }
      let recipe = uniqueRecipes.get(fallbackRecipe.id)
      if (!recipe) {
        recipe = assembleRecipe({
          id: `${fallbackRecipe.id}-plan-${seed}`,
          name: fallbackRecipe.title,
          description: fallbackRecipe.description,
          cuisine: CUISINE_LABELS[fallbackRecipe.cuisine] ?? fallbackRecipe.cuisine,
          dietTags: [...fallbackRecipe.dietTags],
          ingredients: scaleFallbackIngredients(fallbackRecipe, request.servings),
          instructions: [...fallbackRecipe.steps],
          prepTimeMinutes: fallbackRecipe.prepTimeMinutes,
          cookTimeMinutes: fallbackRecipe.cookTimeMinutes,
          servings: request.servings,
          availableIngredients: [],
          equipment: fallbackRecipe.equipment,
        })
        uniqueRecipes.set(fallbackRecipe.id, recipe)
      }
      return { slot, recipeId: recipe.recipeId, servings: request.servings }
    })
    return { date, meals }
  })

  const planName =
    request.cuisine === 'any'
      ? 'BiteWise budget meal plan'
      : `${CUISINE_LABELS[request.cuisine] ?? request.cuisine} meal plan`

  return finalisePlan({
    planId,
    planName,
    request,
    days,
    recipes: [...uniqueRecipes.values()],
    warnings,
  })
}

/** Compute totals, nutrition and budget warnings in one shared place. */
function finalisePlan(input: {
  planId: string
  planName: string
  request: MealPlanGenerateRequest
  days: PlannedDay[]
  recipes: GeneratedRecipe[]
  warnings: string[]
}): GeneratedMealPlan {
  const byId = new Map(input.recipes.map((recipe) => [recipe.recipeId, recipe]))
  let estimatedWeeklyCost = 0

  const nutritionPerDay: MealPlanNutritionDay[] = input.days.map((day) => {
    let calories = 0
    let protein = 0
    let carbohydrates = 0
    let fat = 0

    for (const meal of day.meals) {
      const recipe = meal.recipeId ? byId.get(meal.recipeId) : null
      if (!recipe) {
        continue
      }
      const servings = meal.servings > 0 ? meal.servings : 1
      const scale = servings / (recipe.servings > 0 ? recipe.servings : 1)
      estimatedWeeklyCost += recipe.estimatedCost.total * scale
      calories += recipe.nutritionPerServing.calories * servings
      protein += recipe.nutritionPerServing.protein * servings
      carbohydrates += recipe.nutritionPerServing.carbohydrates * servings
      fat += recipe.nutritionPerServing.fat * servings
    }

    return {
      date: day.date,
      calories: round1(calories),
      protein: round1(protein),
      carbohydrates: round1(carbohydrates),
      fat: round1(fat),
    }
  })

  const total = round2(estimatedWeeklyCost)
  const warnings = [...input.warnings]
  if ((input.request.customAllergies ?? []).length > 0) {
    warnings.push(CUSTOM_ALLERGY_WARNING)
  }
  const status = budgetStatus(total, input.request.budget)
  if (status === 'over') {
    warnings.push(
      `Estimated grocery cost RM ${total.toFixed(2)} is over the RM ${input.request.budget.toFixed(2)} plan budget by RM ${(total - input.request.budget).toFixed(2)}.`,
    )
  } else if (status === 'near_limit') {
    warnings.push(
      `Estimated grocery cost RM ${total.toFixed(2)} is close to the RM ${input.request.budget.toFixed(2)} plan budget.`,
    )
  }

  return {
    planId: input.planId,
    planName: input.planName,
    startDate: input.request.startDate,
    endDate: addDays(input.request.startDate, input.request.days - 1),
    days: input.days,
    recipes: input.recipes,
    estimatedWeeklyCost: total,
    currency: 'MYR',
    nutritionPerDay,
    warnings: unique(warnings),
  }
}

/** True when recognised ingredients respect vegetarian/vegan preferences. */
export function ingredientsRespectDiet(
  ingredients: Array<{ name: string; quantity: number; unit: string }>,
  dietaryPreferences: DietaryPreferenceId[],
): boolean {
  for (const ingredient of ingredients) {
    const meta = findIngredientMeta(ingredient.name)
    if (!meta) {
      continue
    }
    if (!isIngredientDietCompatible(meta, dietaryPreferences)) {
      return false
    }
  }
  return true
}

function successResponse(
  plan: GeneratedMealPlan,
  source: 'gemini' | 'groq' | 'fallback',
  now: () => Date,
): MealPlanGenerationOutcome {
  return {
    status: 200,
    body: {
      plan,
      source,
      generatedAt: now().toISOString(),
    },
  }
}

function errorResponse(
  status: number,
  code: string,
  message: string,
): MealPlanGenerationOutcome {
  return {
    status,
    body: { error: { code, message, details: [] } },
  }
}

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}

function defaultRandomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}
