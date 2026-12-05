/**
 * Groq API client for Cloudflare Pages Functions. The secondary AI rung.
 *
 * The chain is Gemini (primary) → Groq (secondary) → BiteWise library
 * fallback. The API key lives ONLY in the Cloudflare secret GROQ_API_KEY
 * and is never exposed to the frontend. This module is imported exclusively
 * by the Functions layer and by tests with an injected fetch, mirroring
 * `gemini.ts`.
 *
 * Groq exposes an OpenAI-compatible Chat Completions API. Responses are
 * parsed into the same Zod schemas used for Gemini output, so the safety
 * review and app-owned nutrition/cost/allergen computation apply unchanged.
 */

import {
  buildMealPlanPrompt,
  buildPrompt,
  geminiMealPlanSchema,
  geminiRecipeBatchSchema,
  normalizeMealPlanDayIndices,
  type GeminiFailureReason,
  type GeminiMealPlan,
  type GeminiRecipe,
} from './gemini'
import { RECIPE_COUNT_MAX } from './registries'
import type {
  MealPlanGenerateRequest,
  RecipeGenerateRequest,
} from './types'

export interface GroqEnv {
  GROQ_API_KEY?: string
  GROQ_MODEL_NAME?: string
}

/**
 * Free-tier-friendly default: `openai/gpt-oss-120b` is a production Groq
 * model (30 requests/min, 1,000 requests/day on the free tier) with
 * reliable instruction following on long structured outputs. The smaller
 * 20b model was observed producing malformed meal-plan JSON.
 */
export const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b'
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions'
export const GROQ_TIMEOUT_MS = 12_000

export type GroqFailureReason = GeminiFailureReason
export type GroqResult = {
  ok: boolean
  /** Every distinct recipe the model produced (2026-12-05 expansion). */
  recipes?: GeminiRecipe[]
  failureReason?: GroqFailureReason
}
export type GroqMealPlanResult = {
  ok: boolean
  plan?: GeminiMealPlan
  failureReason?: GroqFailureReason
}

/** System prompt describing the exact JSON contract for recipe suggestions. */
const RECIPE_SYSTEM_PROMPT = [
  'You are a home-cooking assistant for an app that generates affordable recipes.',
  'Reply with ONLY a single JSON object and nothing else. No markdown fences, no explanation.',
  'The JSON object must have exactly this shape:',
  '{"recipes": [recipe objects]}. The "recipes" array holds as many distinct',
  'recipes as the user asked for.',
  'Each recipe object has the shape {"recipeName": string, "description": string,',
  '"cuisine": string, "dietTags": string[], "ingredients": [{"name": string,',
  '"quantity": number, "unit": string}], "instructions": string[],',
  '"preparationTime": integer minutes, "cookingTime": integer minutes,',
  '"servings": integer, "equipment": string[]}.',
  '"instructions" in every recipe MUST be a JSON ARRAY of separate step strings,',
  'for example ["Chop the onion.", "Fry the egg.", "Serve with rice."]. Never one long string.',
  'When several recipes are requested they must be clearly different dishes or',
  'clearly different versions of the requested dish. Never repeat a recipe.',
  'The user prompt groups the ingredients into a cooking hierarchy. Anchor each',
  'recipe on ONE tier-1 centerpiece protein. You do NOT need to use every',
  'ingredient: pick the combination that makes the best, tastiest dish and',
  'ignore ingredients that do not fit. Vary the dish format across recipes',
  '(soups, curries, stir-fries, braises, grills, bakes); do not default to',
  'fried rice or rice bowls. When no cuisine is specified, mix cuisines.',
  'Quantities must be realistic. Units must be simple (g, ml, piece, cup, tbsp, tsp).',
  'Every ingredient must have a specific measurable quantity. Never "to taste", "a pinch" or "as needed".',
  'Write the name, description and instructions as plain natural sentences. Never use em-dashes (—) anywhere; use full stops or commas instead.',
].join(' ')

/** System prompt describing the exact JSON contract for a meal plan. */
const MEAL_PLAN_SYSTEM_PROMPT = [
  'You are a meal-planning assistant for an app that generates affordable weekly plans.',
  'Reply with ONLY a single JSON object and nothing else. No markdown fences, no explanation.',
  'The JSON object must have exactly this shape:',
  '{"planName": string, "recipes": [recipe objects], "days": [{"dayIndex": integer,',
  '"meals": [{"slot": "breakfast"|"lunch"|"dinner"|"snack", "recipeIndex": integer,',
  '"servings": integer}]}]}.',
  'Each recipe object has the shape {"recipeName", "description", "cuisine", "dietTags",',
  '"ingredients": [{"name", "quantity", "unit"}], "instructions", "preparationTime",',
  '"cookingTime", "servings"}. recipeIndex refers to the zero-based index in "recipes".',
  '"dayIndex" is ZERO-BASED: the first day is 0 and the last day is days-1.',
  '"instructions" in every recipe MUST be a JSON ARRAY of separate step strings,',
  'for example ["Chop the onion.", "Fry the egg."]. Never one long string.',
  'The top-level reply MUST be a single JSON OBJECT with exactly the keys',
  '"planName", "recipes" and "days". Not an array.',
  'Every recipe MUST include ALL fields: recipeName, description, cuisine,',
  'dietTags, ingredients, instructions, preparationTime, cookingTime, servings.',
  'Quantities must be realistic. Units must be simple (g, ml, piece, cup, tbsp, tsp).',
  'Every ingredient must have a specific measurable quantity. Never "to taste", "a pinch" or "as needed".',
  'Write every recipe name, description and instruction as plain natural sentences. Never use em-dashes (—) anywhere; use full stops or commas instead.',
].join(' ')

/**
 * Some models (observed with gpt-oss) serialise "instructions" as one
 * newline- or number-delimited string instead of an array of steps. Split
 * such strings into steps before schema validation so a usable recipe is
 * not rejected for a formatting quirk.
 */
/** Clamp a number to the schema's own integer bounds (0 stays usable). */
function clampInt(value: unknown, min: number, max: number): unknown {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.min(max, Math.max(min, Math.round(value)))
  }
  return value
}

function coerceRecipeInstructions(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) {
    return value
  }
  const record = value as Record<string, unknown>
  if (typeof record.instructions === 'string') {
    const steps = record.instructions
      .replace(/\r/g, '\n')
      .split(/\n+|\s+(?=\d+[.)]\s)/)
      .map((step) => step.replace(/^\s*\d+[.)]\s*/, '').trim())
      .filter((step) => step.length > 0)
      .slice(0, 30)
    record.instructions = steps
  } else if (Array.isArray(record.instructions)) {
    // Models occasionally emit empty or whitespace-only steps; drop them so
    // a usable recipe is not rejected for padding noise.
    record.instructions = record.instructions
      .map((step) => (typeof step === 'string' ? step.trim() : step))
      .filter((step) => typeof step === 'string' && step.length > 0)
      .slice(0, 30)
  }
  // Clamp numeric fields to the schema's own bounds: models occasionally
  // emit cookingTime 0 ("no cooking") or absurd durations, and a clamped
  // value is more useful than rejecting an otherwise good recipe.
  record.cookingTime = clampInt(record.cookingTime, 1, 240)
  record.preparationTime = clampInt(record.preparationTime, 0, 240)
  record.servings = clampInt(record.servings, 1, 12)
  return value
}

/**
 * Call Groq chat completions with JSON mode for recipe suggestions.
 * `fetchImpl` is injected so tests never hit the network.
 */
export async function generateRecipeWithGroq(
  request: RecipeGenerateRequest,
  env: GroqEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<GroqResult> {
  const apiKey = env.GROQ_API_KEY
  if (!apiKey || apiKey.trim() === '') {
    return { ok: false, failureReason: 'not-configured' }
  }

  const model = env.GROQ_MODEL_NAME?.trim() || DEFAULT_GROQ_MODEL

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), GROQ_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetchImpl(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: RECIPE_SYSTEM_PROMPT },
          { role: 'user', content: `${buildPrompt(request)} Reply with only the JSON object holding the recipes array.` },
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' },
        reasoning_effort: 'low',
        // Generous completion budget: several recipes in one reply (up to
        // ten with the custom suggestion count) can exceed a smaller cap
        // and truncate the JSON mid-string.
        max_tokens: 8000,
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

  const text = await extractText(response)
  if (text === null) {
    return { ok: false, failureReason: mapStatusToFailure(response.status) }
  }

  const recipe = parseRecipeText(text)
  return recipe
}

/**
 * Call Groq chat completions with JSON mode for a meal plan.
 * Injected fetch keeps tests offline.
 */
export async function generateMealPlanWithGroq(
  request: MealPlanGenerateRequest,
  env: GroqEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<GroqMealPlanResult> {
  const apiKey = env.GROQ_API_KEY
  if (!apiKey || apiKey.trim() === '') {
    return { ok: false, failureReason: 'not-configured' }
  }

  const model = env.GROQ_MODEL_NAME?.trim() || DEFAULT_GROQ_MODEL

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), GROQ_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetchImpl(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: MEAL_PLAN_SYSTEM_PROMPT },
          {
            role: 'user',
            content: `${buildMealPlanPrompt(request)} Keep the recipe pool to at most 6 distinct recipes; every recipe MUST include ALL fields (recipeName, description, cuisine, dietTags, ingredients, instructions, preparationTime, cookingTime, servings, equipment). Reply with only the JSON object.`,
          },
        ],
        temperature: 0.6,
        // Explicit generous completion budget: the default cap truncates
        // long meal-plan JSON mid-string (observed in production).
        max_tokens: 6000,
        // JSON mode is deliberately NOT used for meal plans: with long
        // structured outputs the small model intermittently fails Groq's
        // own json_validate check, which returns HTTP 400 before we can
        // parse (and salvage) the text ourselves.
        reasoning_effort: 'low',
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

  const text = await extractText(response)
  if (text === null) {
    return {
      ok: false,
      failureReason: mapStatusToFailure(response.status),
    }
  }

  const plan = parseMealPlanText(text, request.days)
  return plan
}

/** Read the assistant message content out of a chat completions body. */
async function extractText(response: Response): Promise<string | null> {
  if (response.status === 429) {
    return null
  }
  if (response.status >= 500) {
    return null
  }
  if (!response.ok) {
    // 4xx other than 429: bad request/model. Treat as invalid response.
    return null
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    return null
  }

  if (typeof payload !== 'object' || payload === null) {
    return null
  }
  const choices = (payload as { choices?: unknown }).choices
  if (!Array.isArray(choices) || choices.length === 0) {
    return null
  }
  const message = (choices[0] as { message?: unknown }).message
  if (typeof message !== 'object' || message === null) {
    return null
  }
  const content = (message as { content?: unknown }).content
  if (typeof content !== 'string' || content.trim() === '') {
    return null
  }
  return content
}

/** Map a non-OK Groq status to the shared failure-reason vocabulary. */
function mapStatusToFailure(status: number): GroqFailureReason {
  if (status === 429) {
    return 'http-429'
  }
  if (status >= 500) {
    return 'http-5xx'
  }
  return 'invalid-json'
}

/** Strip markdown fences some models add despite JSON mode, then parse. */
function stripFences(text: string): string {
  const trimmed = text.trim()
  if (trimmed.startsWith('```')) {
    const withoutFirst = trimmed.replace(/^```(?:json)?\s*/i, '')
    return withoutFirst.replace(/```\s*$/, '')
  }
  return trimmed
}

function parseRecipeText(text: string): GroqResult {
  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(stripFences(text))
  } catch {
    return { ok: false, failureReason: 'invalid-json' }
  }

  // Normalise both accepted shapes: the requested {"recipes": [...]}
  // wrapper and a bare single-recipe object. Coerce each recipe's quirky
  // fields before schema validation.
  if (typeof parsedJson === 'object' && parsedJson !== null) {
    const record = parsedJson as Record<string, unknown>
    if (Array.isArray(record.recipes)) {
      record.recipes = record.recipes
        .slice(0, RECIPE_COUNT_MAX)
        .map((recipe) => coerceRecipeInstructions(recipe))
    } else if (typeof record.recipeName === 'string') {
      parsedJson = { recipes: [coerceRecipeInstructions(record)] }
    }
  }

  const batch = geminiRecipeBatchSchema.safeParse(parsedJson)
  if (!batch.success) {
    return { ok: false, failureReason: 'schema-rejected' }
  }
  return { ok: true, recipes: batch.data.recipes }
}

function parseMealPlanText(text: string, days: number): GroqMealPlanResult {
  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(stripFences(text))
  } catch {
    return { ok: false, failureReason: 'invalid-json' }
  }

  if (typeof parsedJson === 'object' && parsedJson !== null) {
    const record = parsedJson as { recipes?: unknown }
    if (Array.isArray(record.recipes)) {
      record.recipes = record.recipes.map((recipe) => coerceRecipeInstructions(recipe))
    }
    parsedJson = normalizeMealPlanDayIndices(parsedJson, days)
  }

  const plan = geminiMealPlanSchema.safeParse(parsedJson)
  if (!plan.success) {
    return { ok: false, failureReason: 'schema-rejected' }
  }
  return { ok: true, plan: plan.data }
}
