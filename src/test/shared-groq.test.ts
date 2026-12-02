import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  DEFAULT_GROQ_MODEL,
  generateMealPlanWithGroq,
  generateRecipeWithGroq,
  GROQ_TIMEOUT_MS,
} from '@shared/groq'
import type { MealPlanGenerateRequest, RecipeGenerateRequest } from '@shared/types'

const recipeRequest: RecipeGenerateRequest = {
  availableIngredients: ['egg', 'white rice'],
  purchasableIngredients: [],
  allergies: [],
  dietaryPreferences: [],
  cuisine: 'any',
  fitnessGoal: 'balanced_eating',
  maxCookingMinutes: 30,
  servings: 2,
  country: 'MY',
  currency: 'MYR',
}

const mealPlanRequest: MealPlanGenerateRequest = {
  startDate: '2026-12-07',
  days: 7,
  mealsPerDay: 4,
  servings: 2,
  budget: 150,
  goal: 'balanced_eating',
  cuisine: 'any',
  allergies: [],
  dietaryPreferences: [],
  country: 'MY',
  currency: 'MYR',
}

const env = { GROQ_API_KEY: 'test-key', GROQ_MODEL_NAME: 'groq-test-model' }

/** A well-formed recipe payload matching the shared Zod schema. */
const recipePayload = {
  recipeName: 'Test Egg Rice',
  description: 'A simple test recipe.',
  cuisine: 'Malaysian',
  dietTags: ['balanced'],
  ingredients: [
    { name: 'egg', quantity: 2, unit: 'piece' },
    { name: 'white rice', quantity: 150, unit: 'g' },
  ],
  instructions: ['Beat the eggs.', 'Fry the rice.', 'Combine and serve.'],
  preparationTime: 5,
  cookingTime: 10,
  servings: 2,
}

function groqHttpOk(payload: unknown): Response {
  return new Response(
    JSON.stringify({
      choices: [{ message: { role: 'assistant', content: JSON.stringify(payload) } }],
    }),
    { status: 200 },
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('generateRecipeWithGroq — request shape', () => {
  it('calls the Groq chat completions endpoint with the configured model', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(groqHttpOk(recipePayload)))

    await generateRecipeWithGroq(recipeRequest, env, fetchMock as unknown as typeof fetch)

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(call[0]).toBe('https://api.groq.com/openai/v1/chat/completions')
    expect(JSON.stringify(call[1].body)).toContain('groq-test-model')
    expect(JSON.stringify(call[1].body)).toContain('json_object')
  })

  it('authorises with the API key in the Authorization header only', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(groqHttpOk(recipePayload)))

    await generateRecipeWithGroq(recipeRequest, env, fetchMock as unknown as typeof fetch)

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const headers = call[1].headers as Record<string, string>
    expect(headers.Authorization).toBe('Bearer test-key')
    expect(JSON.stringify(call[1].body)).not.toContain('test-key')
  })

  it('defaults to the free-tier model when GROQ_MODEL_NAME is unset', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(groqHttpOk(recipePayload)))

    await generateRecipeWithGroq(recipeRequest, { GROQ_API_KEY: 'test-key' }, fetchMock as unknown as typeof fetch)

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(JSON.stringify(call[1].body)).toContain(DEFAULT_GROQ_MODEL)
  })
})

describe('generateRecipeWithGroq — responses', () => {
  it('returns a validated recipe for a well-formed response', async () => {
    const result = await generateRecipeWithGroq(recipeRequest, env, () =>
      Promise.resolve(groqHttpOk(recipePayload)),
    )

    expect(result.ok).toBe(true)
    expect(result.recipe?.recipeName).toBe('Test Egg Rice')
  })

  it('strips markdown fences around the JSON payload', async () => {
    const fenced = new Response(
      JSON.stringify({
        choices: [
          { message: { role: 'assistant', content: `\`\`\`json\n${JSON.stringify(recipePayload)}\n\`\`\`` } },
        ],
      }),
      { status: 200 },
    )

    const result = await generateRecipeWithGroq(recipeRequest, env, () =>
      Promise.resolve(fenced),
    )

    expect(result.ok).toBe(true)
    expect(result.recipe?.recipeName).toBe('Test Egg Rice')
  })

  it('fails with http-429 on rate limiting', async () => {
    const result = await generateRecipeWithGroq(recipeRequest, env, () =>
      Promise.resolve(new Response('rate limited', { status: 429 })),
    )

    expect(result.ok).toBe(false)
    expect(result.failureReason).toBe('http-429')
  })

  it('fails with http-5xx on server errors', async () => {
    const result = await generateRecipeWithGroq(recipeRequest, env, () =>
      Promise.resolve(new Response('boom', { status: 503 })),
    )

    expect(result.ok).toBe(false)
    expect(result.failureReason).toBe('http-5xx')
  })

  it('fails with invalid-json when the content is not JSON', async () => {
    const notJson = new Response(
      JSON.stringify({
        choices: [{ message: { role: 'assistant', content: 'this is { not json' } }],
      }),
      { status: 200 },
    )

    const result = await generateRecipeWithGroq(recipeRequest, env, () =>
      Promise.resolve(notJson),
    )

    expect(result.ok).toBe(false)
    expect(result.failureReason).toBe('invalid-json')
  })

  it('fails with schema-rejected when the payload violates the schema', async () => {
    const invalid = { ...recipePayload, instructions: ['only one step'] }

    const result = await generateRecipeWithGroq(recipeRequest, env, () =>
      Promise.resolve(groqHttpOk(invalid)),
    )

    expect(result.ok).toBe(false)
    expect(result.failureReason).toBe('schema-rejected')
  })

  it('coerces instructions written as a single string into a step array', async () => {
    const stringInstructions = {
      ...recipePayload,
      instructions: 'Beat the eggs.\n2. Fry the rice. 3. Combine and serve.',
    }

    const result = await generateRecipeWithGroq(recipeRequest, env, () =>
      Promise.resolve(groqHttpOk(stringInstructions)),
    )

    expect(result.ok).toBe(true)
    expect(result.recipe?.instructions).toEqual([
      'Beat the eggs.',
      'Fry the rice.',
      'Combine and serve.',
    ])
  })

  it('fails with timeout when the request is aborted', async () => {
    const result = await generateRecipeWithGroq(recipeRequest, env, () => {
      const error = new Error('The operation was aborted')
      error.name = 'AbortError'
      return Promise.reject(error)
    })

    expect(result.ok).toBe(false)
    expect(result.failureReason).toBe('timeout')
  })

  it('fails with not-configured without calling fetch when the key is missing', async () => {
    const fetchMock = vi.fn()

    const result = await generateRecipeWithGroq(recipeRequest, {}, fetchMock as unknown as typeof fetch)

    expect(result.ok).toBe(false)
    expect(result.failureReason).toBe('not-configured')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('uses a bounded timeout', () => {
    expect(GROQ_TIMEOUT_MS).toBeLessThanOrEqual(12_000)
  })
})

describe('generateMealPlanWithGroq — responses', () => {
  const planPayload = {
    planName: 'Test week',
    recipes: [recipePayload],
    days: [
      {
        dayIndex: 0,
        meals: [
          { slot: 'breakfast', recipeIndex: 0, servings: 2 },
          { slot: 'lunch', recipeIndex: 0, servings: 2 },
          { slot: 'dinner', recipeIndex: 0, servings: 2 },
          { slot: 'snack', recipeIndex: 0, servings: 2 },
        ],
      },
    ],
  }

  it('returns a validated plan for a well-formed response', async () => {
    const result = await generateMealPlanWithGroq(mealPlanRequest, env, () =>
      Promise.resolve(groqHttpOk(planPayload)),
    )

    expect(result.ok).toBe(true)
    expect(result.plan?.planName).toBe('Test week')
  })

  it('fails with schema-rejected when days are missing', async () => {
    const invalid = { planName: 'Test week', recipes: [recipePayload] }

    const result = await generateMealPlanWithGroq(mealPlanRequest, env, () =>
      Promise.resolve(groqHttpOk(invalid)),
    )

    expect(result.ok).toBe(false)
    expect(result.failureReason).toBe('schema-rejected')
  })

  it('normalises 1-based dayIndex values from the model', async () => {
    const sevenDays = Array.from({ length: 7 }, (_, dayIndex) => ({
      dayIndex,
      meals: [
        { slot: 'breakfast', recipeIndex: 0, servings: 2 },
        { slot: 'lunch', recipeIndex: 0, servings: 2 },
        { slot: 'dinner', recipeIndex: 0, servings: 2 },
        { slot: 'snack', recipeIndex: 0, servings: 2 },
      ],
    }))
    const oneBased = {
      ...planPayload,
      days: sevenDays.map((day) => ({ ...day, dayIndex: day.dayIndex + 1 })),
    }

    const result = await generateMealPlanWithGroq(mealPlanRequest, env, () =>
      Promise.resolve(groqHttpOk(oneBased)),
    )

    expect(result.ok).toBe(true)
    expect(result.plan?.days.map((day) => day.dayIndex)).toEqual([0, 1, 2, 3, 4, 5, 6])
  })

  it('fails with not-configured without calling fetch when the key is missing', async () => {
    const fetchMock = vi.fn()

    const result = await generateMealPlanWithGroq(mealPlanRequest, {}, fetchMock as unknown as typeof fetch)

    expect(result.ok).toBe(false)
    expect(result.failureReason).toBe('not-configured')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
