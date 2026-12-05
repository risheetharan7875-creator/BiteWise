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

  it('describes the multi-recipe JSON contract in the system prompt', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(groqHttpOk(recipePayload)))

    await generateRecipeWithGroq(recipeRequest, env, fetchMock as unknown as typeof fetch)

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const body = JSON.parse(String(call[1].body)) as {
      messages: Array<{ role: string; content: string }>
      max_tokens: number
    }
    expect(body.messages[0].content).toContain('"recipes": [recipe objects]')
    // The 2026-12-05 hierarchy expansion steers Groq the same way as Gemini.
    expect(body.messages[0].content).toContain('cooking hierarchy')
    expect(body.messages[0].content).toContain('You do NOT need to use every')
    expect(body.messages[0].content).toContain('fried rice or rice bowls')
    // Several recipes need a generous completion budget so the JSON is
    // never truncated mid-string.
    expect(body.max_tokens).toBeGreaterThanOrEqual(8000)
  })

  it('groups the user ingredients into the cooking hierarchy in the user prompt', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(groqHttpOk(recipePayload)))

    await generateRecipeWithGroq(
      {
        ...recipeRequest,
        availableIngredients: ['prawns', 'egg noodles', 'garlic', 'fish sauce'],
      },
      env,
      fetchMock as unknown as typeof fetch,
    )

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const body = JSON.parse(String(call[1].body)) as {
      messages: Array<{ role: string; content: string }>
    }
    expect(body.messages[1].content).toContain('sorted into a cooking hierarchy')
    expect(body.messages[1].content).toContain('Centerpiece proteins')
    expect(body.messages[1].content).toContain('INGREDIENT HIERARCHY RULES')
  })

  it('passes the requested dish name and suggestion count into the prompt', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(groqHttpOk(recipePayload)))

    await generateRecipeWithGroq(
      { ...recipeRequest, dishName: 'nasi lemak', recipeCount: 3 },
      env,
      fetchMock as unknown as typeof fetch,
    )

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const body = JSON.parse(String(call[1].body)) as {
      messages: Array<{ role: string; content: string }>
    }
    expect(body.messages[1].content).toContain('nasi lemak')
    expect(body.messages[1].content).toContain('Create 3 distinct')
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
    expect(result.recipes?.[0].recipeName).toBe('Test Egg Rice')
  })

  it('returns every recipe when the model replies with the recipes wrapper', async () => {
    const second = { ...recipePayload, recipeName: 'Test Egg Fried Rice' }

    const result = await generateRecipeWithGroq(recipeRequest, env, () =>
      Promise.resolve(groqHttpOk({ recipes: [recipePayload, second] })),
    )

    expect(result.ok).toBe(true)
    expect(result.recipes).toHaveLength(2)
    expect(result.recipes?.[0].recipeName).toBe('Test Egg Rice')
    expect(result.recipes?.[1].recipeName).toBe('Test Egg Fried Rice')
  })

  it('caps the batch at the registry maximum of ten recipes (2026-12-05 custom count)', async () => {
    const recipes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((index) => ({
      ...recipePayload,
      recipeName: `Test Recipe ${index}`,
    }))

    const result = await generateRecipeWithGroq(recipeRequest, env, () =>
      Promise.resolve(groqHttpOk({ recipes })),
    )

    expect(result.ok).toBe(true)
    expect(result.recipes).toHaveLength(10)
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
    expect(result.recipes?.[0].recipeName).toBe('Test Egg Rice')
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
    expect(result.recipes?.[0].instructions).toEqual([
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
