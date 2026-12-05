/**
 * Gemini API client for Cloudflare Pages Functions.
 *
 * The API key lives ONLY in the Cloudflare secret GEMINI_API_KEY and is
 * never exposed to the frontend. This module is imported exclusively by
 * the Functions layer and by tests with an injected fetch.
 */

import { z } from 'zod'

import { groupIngredientsByRole } from './ingredient-roles'
import { EQUIPMENT_IDS, RECIPE_COUNT_MAX } from './registries'
import type {
  DietaryPreferenceId,
  MealPlanGenerateRequest,
  MealSlot,
  RecipeGenerateRequest,
} from './types'

export interface GeminiEnv {
  GEMINI_API_KEY?: string
  GEMINI_MODEL_NAME?: string
}

/**
 * Free-tier-friendly default: Flash-Lite models allow ~500 requests/day on
 * the Gemini API free tier versus ~20/day for full Flash models, and are
 * well suited to structured recipe/meal-plan generation.
 */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite'
const GEMINI_ENDPOINT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'
export const GEMINI_TIMEOUT_MS = 12_000

/** Structured recipe shape we ask Gemini to produce. */
export const geminiRecipeSchema = z.object({
  recipeName: z.string().min(1).max(120),
  description: z.string().min(1).max(600),
  cuisine: z.string().min(1).max(60),
  dietTags: z.array(z.string().min(1).max(40)).max(8).catch([]),
  ingredients: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        quantity: z.number().positive(),
        unit: z.string().min(1).max(30),
      }),
    )
    .min(1)
    .max(40),
  instructions: z.array(z.string().min(1).max(800)).min(3).max(30),
  preparationTime: z.number().int().min(0).max(240),
  cookingTime: z.number().int().min(1).max(240),
  servings: z.number().int().min(1).max(12),
  /**
   * Appliances the recipe needs, stated by the model itself and validated
   * against the registry (2026-12). Missing or junk values fall back to
   * undefined, which the caller resolves to the honest stove default.
   */
  equipment: z
    .array(z.enum(EQUIPMENT_IDS))
    .max(4)
    .optional()
    .catch(undefined),
})

export type GeminiRecipe = z.infer<typeof geminiRecipeSchema>

/**
 * One generation call asks for several distinct recipes (2026-12-05
 * multi-suggestion expansion). Models occasionally answer with a single
 * bare recipe object instead of the requested wrapper; both shapes are
 * accepted by normalising before validation.
 */
export const geminiRecipeBatchSchema = z.object({
  recipes: z
    .array(geminiRecipeSchema)
    .min(1)
    .max(RECIPE_COUNT_MAX),
})

export type GeminiRecipeBatch = z.infer<typeof geminiRecipeBatchSchema>

/**
 * Wrap a bare single-recipe answer into the batch shape and cap the array
 * length. Any genuinely malformed payload is left untouched so the strict
 * schema rejects it.
 */
export function normalizeRecipeBatch(parsed: unknown): unknown {
  if (typeof parsed !== 'object' || parsed === null) {
    return parsed
  }
  const record = parsed as Record<string, unknown>
  if (Array.isArray(record.recipes)) {
    return { recipes: record.recipes.slice(0, RECIPE_COUNT_MAX) }
  }
  if (typeof record.recipeName === 'string') {
    return { recipes: [record] }
  }
  return parsed
}

/** Reasons a Gemini attempt fails and falls back. */
export type GeminiFailureReason =
  | 'not-configured'
  | 'http-429'
  | 'http-5xx'
  | 'timeout'
  | 'network-error'
  | 'invalid-json'
  | 'schema-rejected'

export interface GeminiRecipesResult {
  ok: boolean
  recipes?: GeminiRecipe[]
  failureReason?: GeminiFailureReason
}

/** Build the natural-language prompt from a validated request. */
export function buildPrompt(request: RecipeGenerateRequest): string {
  const count = Math.min(Math.max(request.recipeCount ?? 1, 1), RECIPE_COUNT_MAX)
  const parts: string[] = []
  if (count > 1) {
    parts.push(
      `Create ${count} distinct original home-cooking recipes.`,
      'The recipes must be clearly different from each other: different main ingredients, techniques or accompaniments. Never submit near-identical dishes.',
    )
  } else {
    parts.push('Create ONE original home-cooking recipe.')
  }
  if (request.dishName) {
    if (count > 1) {
      parts.push(
        `The user wants to cook this specific dish: ${request.dishName}. Every recipe must be a version of that exact dish, varied honestly in approach (for example a quicker version and a more traditional version), using the ingredients listed below.`,
      )
    } else {
      parts.push(
        `The user wants to cook this specific dish: ${request.dishName}. The recipe must be that exact dish, adapted honestly to the ingredients listed below.`,
      )
    }
  }

  // Ingredient hierarchy (2026-12-05): the user's ingredients, grouped into
  // the fixed cooking tiers, so the model anchors the dish on a protein
  // instead of trying to use everything at once.
  const roleGroups = groupIngredientsByRole(request.availableIngredients)
  if (roleGroups.length > 0) {
    parts.push('The cook already has these ingredients, sorted into a cooking hierarchy:')
    for (const group of roleGroups) {
      parts.push(`- ${group.label}: ${group.names.join(', ')}.`)
    }
  } else {
    parts.push(
      `Available ingredients the cook already has: ${request.availableIngredients.join(', ')}.`,
    )
  }
  if (request.purchasableIngredients.length > 0) {
    const purchasableGroups = groupIngredientsByRole(request.purchasableIngredients)
    parts.push('The cook is willing to buy these if needed, sorted the same way:')
    for (const group of purchasableGroups) {
      parts.push(`- ${group.label}: ${group.names.join(', ')}.`)
    }
  }

  parts.push(
    'INGREDIENT HIERARCHY RULES: build each recipe around ONE centerpiece protein from tier 1 (or one complementary pair) as the anchor of the dish. The base staples, fats, aromatics, seasonings and garnishes exist to support that centerpiece.',
    'You do NOT need to use every ingredient, even if the cook listed many. Choose the combination that makes the best, tastiest, most coherent dish for the requested criteria, and ignore ingredients that do not fit. Never build a dish whose only purpose is to use up many ingredients at once.',
    'VARY THE DISH FORMAT across the recipes: soups, curries, stews, stir-fries, grilled or pan-seared dishes, braises, salads, steamed dishes, omelettes, frittatas, bakes. Do not default to fried rice or rice bowls; at most one of the recipes may be a fried-rice or rice-bowl format.',
    'Prefer using the available ingredients first, and buy at most one or two purchasable items per recipe when they genuinely improve the dish.',
    'You may add common pantry basics (salt, pepper, oil, water) but keep the recipe affordable.',
  )
  if (request.cuisine === 'any') {
    if (count > 1) {
      parts.push(
        'CUISINE VARIETY: no specific cuisine was chosen, so the suggestions must be a MIX of different world cuisines: each recipe should come from a different cuisine that suits the ingredients. Never return several recipes of the same cuisine.',
      )
    } else {
      parts.push(
        'No specific cuisine was chosen, so choose the world cuisine that suits these ingredients best.',
      )
    }
  } else {
    parts.push(`Cuisine style: ${request.cuisine}.`)
  }
  if (request.allergies.length > 0) {
    parts.push(
      `STRICT ALLERGY REQUIREMENT: the recipe must NOT contain any of these allergens: ${request.allergies.join(', ')}.`,
    )
  }
  if (request.customAllergies && request.customAllergies.length > 0) {
    parts.push(
      `STRICT CUSTOM ALLERGY REQUIREMENT: the user is also allergic to: ${request.customAllergies.join(', ')}. The recipe must NOT contain these ingredients or anything made from them.`,
    )
  }
  if (request.dietaryPreferences.length > 0) {
    parts.push(`Dietary preferences: ${request.dietaryPreferences.join(', ')}.`)
  }
  parts.push(
    `Nutrition goal: ${request.fitnessGoal.replace(/_/g, ' ')}.`,
    `The total preparation plus cooking time must be at most ${request.maxCookingMinutes} minutes.`,
    `The recipe must serve exactly ${request.servings} people.`,
    'Quantities must be realistic and use simple units (g, ml, piece, cup, tbsp, tsp).',
    'Every ingredient must have a specific measurable quantity. Never "to taste", "a pinch" or "as needed".',
    'Use plain supermarket ingredient names an everyday cook would recognise.',
    'Write the name, description and instructions as plain natural sentences. Never use em-dashes (—) anywhere; use full stops or commas instead.',
    'Instructions must be numbered steps of 1-3 sentences each, written for a beginner cook.',
    `Reply as a single JSON object of the shape {"recipes": [recipe objects]} holding ${count} recipe object(s).`,
    `EQUIPMENT DECLARATION: include an "equipment" array listing every kitchen appliance the recipe needs, using ONLY these exact values: ${EQUIPMENT_IDS.join(', ')}. A recipe cooked in a pot or pan on a hob is ["stove"]. A no-cook recipe is an empty array. Never invent other appliance names.`,
  )
  return parts.join(' ')
}

/** Recipe-object property map shared by the recipe and meal-plan response schemas. */
const GEMINI_RECIPE_RESPONSE_PROPERTIES = {
  recipeName: { type: 'STRING' },
  description: { type: 'STRING' },
  cuisine: { type: 'STRING' },
  dietTags: { type: 'ARRAY', items: { type: 'STRING' } },
  ingredients: {
    type: 'ARRAY',
    items: {
      type: 'OBJECT',
      properties: {
        name: { type: 'STRING' },
        quantity: { type: 'NUMBER' },
        unit: { type: 'STRING' },
      },
      required: ['name', 'quantity', 'unit'],
    },
  },
  instructions: { type: 'ARRAY', items: { type: 'STRING' } },
  preparationTime: { type: 'INTEGER' },
  cookingTime: { type: 'INTEGER' },
  servings: { type: 'INTEGER' },
  equipment: {
    type: 'ARRAY',
    items: { type: 'STRING', enum: [...EQUIPMENT_IDS] },
  },
} as const

const GEMINI_RECIPE_RESPONSE_REQUIRED = [
  'recipeName',
  'description',
  'cuisine',
  'ingredients',
  'instructions',
  'preparationTime',
  'cookingTime',
  'servings',
] as const

/**
 * Call Gemini generateContent with a JSON response schema.
 * `fetchImpl` is injected so tests never hit the network.
 * Returns every distinct recipe the model produced (2026-12-05
 * multi-suggestion expansion); safety review happens in the orchestrator.
 */
export async function generateRecipeWithGemini(
  request: RecipeGenerateRequest,
  env: GeminiEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<GeminiRecipesResult> {
  const apiKey = env.GEMINI_API_KEY
  if (!apiKey || apiKey.trim() === '') {
    return { ok: false, failureReason: 'not-configured' }
  }

  const model = env.GEMINI_MODEL_NAME?.trim() || DEFAULT_GEMINI_MODEL
  const url = `${GEMINI_ENDPOINT_BASE}/${encodeURIComponent(model)}:generateContent`
  const prompt = buildPrompt(request)

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              recipes: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: GEMINI_RECIPE_RESPONSE_PROPERTIES,
                  required: [...GEMINI_RECIPE_RESPONSE_REQUIRED],
                },
              },
            },
            required: ['recipes'],
          },
        },
      }),
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { ok: false, failureReason: 'timeout' }
    }
    return { ok: false, failureReason: 'network-error' }
  } finally {
    clearTimeout(timeout)
  }

  if (response.status === 429) {
    return { ok: false, failureReason: 'http-429' }
  }
  if (response.status >= 500) {
    return { ok: false, failureReason: 'http-5xx' }
  }
  if (!response.ok) {
    // 4xx other than 429: bad request/model. Treat as invalid response.
    return { ok: false, failureReason: 'invalid-json' }
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    return { ok: false, failureReason: 'invalid-json' }
  }

  const text = extractText(payload)
  if (text === null) {
    return { ok: false, failureReason: 'invalid-json' }
  }

  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(text)
  } catch {
    return { ok: false, failureReason: 'invalid-json' }
  }

  const batch = geminiRecipeBatchSchema.safeParse(normalizeRecipeBatch(parsedJson))
  if (!batch.success) {
    return { ok: false, failureReason: 'schema-rejected' }
  }

  return { ok: true, recipes: batch.data.recipes }
}

/** Pull the first text part out of a generateContent response body. */
function extractText(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) {
    return null
  }
  const candidates = (payload as { candidates?: unknown }).candidates
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return null
  }
  const content = (candidates[0] as { content?: unknown }).content
  if (typeof content !== 'object' || content === null) {
    return null
  }
  const parts = (content as { parts?: unknown }).parts
  if (!Array.isArray(parts) || parts.length === 0) {
    return null
  }
  for (const part of parts) {
    if (
      typeof part === 'object' &&
      part !== null &&
      typeof (part as { text?: unknown }).text === 'string'
    ) {
      return (part as { text: string }).text
    }
  }
  return null
}

/** Map a dietary preference to prompt-friendly wording. */
export function describeDietaryPreference(pref: DietaryPreferenceId): string {
  return pref.replace(/_/g, ' ')
}

// ---------------------------------------------------------------------------
// Meal-plan generation (Phase 4)
//
// Gemini proposes a pool of recipes and day/slot assignments. The Functions
// layer then validates every assignment and recomputes allergens, nutrition
// and cost from trusted data. Gemini never owns those numbers.
// ---------------------------------------------------------------------------

export const GEMINI_MEAL_PLAN_RECIPE_POOL_MAX = 10

export const geminiMealPlanSchema = z.object({
  planName: z.string().min(1).max(120),
  recipes: z.array(geminiRecipeSchema).min(1).max(GEMINI_MEAL_PLAN_RECIPE_POOL_MAX),
  days: z
    .array(
      z.object({
        /** Zero-based index within the requested plan window. */
        dayIndex: z.number().int().min(0).max(6),
        meals: z
          .array(
            z.object({
              slot: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
              /** Index into the `recipes` pool. */
              recipeIndex: z.number().int().min(0),
              servings: z.number().int().min(1).max(12),
            }),
          )
          .min(1)
          .max(4),
      }),
    )
    .min(1)
    .max(7),
})

export type GeminiMealPlan = z.infer<typeof geminiMealPlanSchema>

export interface GeminiMealPlanResult {
  ok: boolean
  plan?: GeminiMealPlan
  failureReason?: GeminiFailureReason
}

const MEAL_SLOT_ENUM: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack']

/** Build the meal-plan prompt from a validated request. */
export function buildMealPlanPrompt(request: MealPlanGenerateRequest): string {
  const parts: string[] = [
    `Create a ${request.days}-day home-cooking meal plan starting ${request.startDate}.`,
    `The plan must include exactly ${request.mealsPerDay} meals per day.`,
    `Each meal serves ${request.servings} people.`,
    `The total grocery budget for the whole plan is MYR ${request.budget.toFixed(2)}; keep ingredient choices affordable.`,
    `Nutrition goal: ${request.goal.replace(/_/g, ' ')}.`,
    `Cuisine style: ${request.cuisine === 'any' ? 'cook-friendly, any style' : request.cuisine}.`,
  ]
  if (request.allergies.length > 0) {
    parts.push(
      `STRICT ALLERGY REQUIREMENT: no recipe may contain any of these allergens: ${request.allergies.join(', ')}.`,
    )
  }
  if (request.customAllergies && request.customAllergies.length > 0) {
    parts.push(
      `STRICT CUSTOM ALLERGY REQUIREMENT: the user is also allergic to: ${request.customAllergies.join(', ')}. No recipe may contain these ingredients or anything made from them.`,
    )
  }
  if (request.dietaryPreferences.length > 0) {
    parts.push(`Dietary preferences: ${request.dietaryPreferences.join(', ')}.`)
  }
  if (request.equipment && request.equipment.length > 0) {
    const labels = request.equipment
      .map((item) => (item === 'stove' ? 'stove/hob' : item.replace(/-/g, ' ')))
      .join(', ')
    const extra = request.customEquipment ?? []
    const customLabels = extra.length > 0 ? `, ${extra.join(', ')}` : ''
    parts.push(
      `STRICT EQUIPMENT REQUIREMENT: the user ONLY has a ${labels}${customLabels}. Every recipe must be cookable with nothing else. No blender and no appliance outside that list.`,
    )
  } else if (request.customEquipment && request.customEquipment.length > 0) {
    parts.push(
      `EQUIPMENT NOTE: the user also owns a ${request.customEquipment.join(', ')}. Prefer recipes that use it when helpful.`,
    )
  }
  parts.push(
    `Return a pool of at most ${GEMINI_MEAL_PLAN_RECIPE_POOL_MAX} distinct recipes and then assign them to days.`,
    `Number days with a zero-based dayIndex: the first day is 0 and the last day is ${request.days - 1}.`,
    `Every day must list exactly ${request.mealsPerDay} meal(s) with slots in this order: ${MEAL_SLOT_ENUM.slice(0, request.mealsPerDay).join(', ')}. Do not add any other slot.`,
    'Use simple units (g, ml, piece, cup, tbsp, tsp) and realistic quantities.',
    'Every ingredient must have a specific measurable quantity. Never "to taste", "a pinch" or "as needed".',
    'Use plain supermarket ingredient names an everyday cook would recognise.',
    'Write every recipe name, description and instruction as plain natural sentences. Never use em-dashes (—) anywhere; use full stops or commas instead.',
    'Recipe instructions must be an array of numbered beginner-friendly steps.',
    `Each recipe MUST also declare an "equipment" array listing every kitchen appliance it needs, using ONLY these exact values: ${EQUIPMENT_IDS.join(', ')}. A recipe cooked in a pot or pan on a hob is ["stove"]. A no-cook recipe is an empty array. Never invent other appliance names.`,
  )
  return parts.join(' ')
}

/**
 * Shift purely 1-based dayIndex values down to the 0-based indices the
 * schema expects. Models frequently number days 1..N despite the prompt.
 * Anything that is not cleanly 1-based is left untouched. The strict
 * schema and deterministic review then reject genuinely malformed plans.
 */
export function normalizeMealPlanDayIndices(parsed: unknown, days: number): unknown {
  if (typeof parsed !== 'object' || parsed === null) {
    return parsed
  }
  const record = parsed as { days?: unknown }
  if (!Array.isArray(record.days) || record.days.length !== days) {
    return parsed
  }

  const indices: number[] = []
  for (const day of record.days) {
    if (typeof day !== 'object' || day === null) {
      return parsed
    }
    const index = (day as { dayIndex?: unknown }).dayIndex
    if (typeof index !== 'number' || !Number.isInteger(index)) {
      return parsed
    }
    indices.push(index)
  }

  const unique = new Set(indices)
  if (unique.size !== indices.length) {
    return parsed
  }
  const oneBased = indices.every((index) => index >= 1 && index <= days)
  const zeroBased = indices.every((index) => index >= 0 && index < days)
  if (oneBased && !zeroBased) {
    record.days = record.days.map((day) => {
      const copy = { ...(day as Record<string, unknown>) }
      copy.dayIndex = (day as { dayIndex: number }).dayIndex - 1
      return copy
    })
  }
  return parsed
}

/**
 * Call Gemini for a structured meal plan. Injected fetch keeps tests offline.
 */
export async function generateMealPlanWithGemini(
  request: MealPlanGenerateRequest,
  env: GeminiEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<GeminiMealPlanResult> {
  const apiKey = env.GEMINI_API_KEY
  if (!apiKey || apiKey.trim() === '') {
    return { ok: false, failureReason: 'not-configured' }
  }

  const model = env.GEMINI_MODEL_NAME?.trim() || DEFAULT_GEMINI_MODEL
  const url = `${GEMINI_ENDPOINT_BASE}/${encodeURIComponent(model)}:generateContent`
  const prompt = buildMealPlanPrompt(request)

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.6,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              planName: { type: 'STRING' },
              recipes: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: GEMINI_RECIPE_RESPONSE_PROPERTIES,
                  required: [...GEMINI_RECIPE_RESPONSE_REQUIRED],
                },
              },
              days: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    dayIndex: { type: 'INTEGER' },
                    meals: {
                      type: 'ARRAY',
                      items: {
                        type: 'OBJECT',
                        properties: {
                          slot: { type: 'STRING', enum: MEAL_SLOT_ENUM },
                          recipeIndex: { type: 'INTEGER' },
                          servings: { type: 'INTEGER' },
                        },
                        required: ['slot', 'recipeIndex', 'servings'],
                      },
                    },
                  },
                  required: ['dayIndex', 'meals'],
                },
              },
            },
            required: ['planName', 'recipes', 'days'],
          },
        },
      }),
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { ok: false, failureReason: 'timeout' }
    }
    return { ok: false, failureReason: 'network-error' }
  } finally {
    clearTimeout(timeout)
  }

  if (response.status === 429) {
    return { ok: false, failureReason: 'http-429' }
  }
  if (response.status >= 500) {
    return { ok: false, failureReason: 'http-5xx' }
  }
  if (!response.ok) {
    return { ok: false, failureReason: 'invalid-json' }
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    return { ok: false, failureReason: 'invalid-json' }
  }

  const text = extractText(payload)
  if (text === null) {
    return { ok: false, failureReason: 'invalid-json' }
  }

  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(text)
  } catch {
    return { ok: false, failureReason: 'invalid-json' }
  }

  const plan = geminiMealPlanSchema.safeParse(
    normalizeMealPlanDayIndices(parsedJson, request.days),
  )
  if (!plan.success) {
    return { ok: false, failureReason: 'schema-rejected' }
  }

  return { ok: true, plan: plan.data }
}
