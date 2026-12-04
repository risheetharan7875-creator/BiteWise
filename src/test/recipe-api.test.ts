import { afterEach, describe, expect, it, vi } from 'vitest'

import { requestRecipeGeneration } from '@/services/recipe-api'

const validRecipe = {
  recipeId: 'gemini-test',
  recipeName: 'Test Recipe',
  description: 'A test recipe.',
  cuisine: 'Malaysian',
  dietTags: ['balanced'],
  ingredients: [
    {
      name: 'Egg',
      quantity: 2,
      unit: 'piece',
      isAvailable: true,
      estimatedPrice: 0,
      currency: 'MYR',
      priceSource: null,
      priceLastUpdated: null,
    },
  ],
  instructions: ['Beat the eggs.', 'Cook them.', 'Serve.'],
  preparationTime: 5,
  cookingTime: 10,
  servings: 2,
  nutritionPerServing: {
    calories: 200,
    protein: 12,
    carbohydrates: 10,
    fat: 8,
    basis: 'reference-data',
  },
  estimatedCost: {
    total: 3.5,
    perServing: 1.75,
    currency: 'MYR',
    basis: 'estimated',
  },
  allergens: ['Egg'],
  warnings: ['Always check product packaging.'],
}

const validApiBody = {
  suggestions: [
    { recipe: validRecipe, source: 'gemini' },
    {
      recipe: { ...validRecipe, recipeId: 'fallback-test', recipeName: 'Test Fallback' },
      source: 'fallback',
    },
  ],
  generatedAt: '2026-12-02T00:00:00.000Z',
}

const input = {
  availableIngredients: ['egg'],
  purchasableIngredients: [],
  allergies: [],
  dietaryPreferences: [],
  cuisine: 'any' as const,
  fitnessGoal: 'balanced_eating' as const,
  maxCookingMinutes: 30,
  servings: 2,
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('requestRecipeGeneration', () => {
  it('returns every suggestion for a valid response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify(validApiBody), { status: 200 }))),
    )

    const result = await requestRecipeGeneration(input, null)

    expect(result.ok).toBe(true)
    expect(result.suggestions).toHaveLength(2)
    expect(result.suggestions?.[0].source).toBe('gemini')
    expect(result.suggestions?.[0].recipe.recipeName).toBe('Test Recipe')
    expect(result.suggestions?.[1].source).toBe('fallback')
    expect(result.suggestions?.[1].recipe.recipeName).toBe('Test Fallback')
    expect(result.generatedAt).toBe('2026-12-02T00:00:00.000Z')
  })

  it('rejects an empty suggestion list before display', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(new Response(JSON.stringify({ suggestions: [] }), { status: 200 })),
      ),
    )

    const result = await requestRecipeGeneration(input, null)

    expect(result.ok).toBe(false)
    expect(result.error).toContain('unexpected response format')
  })

  it('rejects a malformed success response before display', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              suggestions: [{ recipe: { recipeName: 'no id' }, source: 'gemini' }],
            }),
            { status: 200 },
          ),
        ),
      ),
    )

    const result = await requestRecipeGeneration(input, null)

    expect(result.ok).toBe(false)
    expect(result.error).toContain('unexpected response format')
  })

  it('rejects an unknown source label', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              ...validApiBody,
              suggestions: [
                { recipe: validRecipe, source: 'chatgpt' },
              ],
            }),
            { status: 200 },
          ),
        ),
      ),
    )

    const result = await requestRecipeGeneration(input, null)
    expect(result.ok).toBe(false)
  })

  it('sends the dish name, suggestion count and seed when provided', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify(validApiBody), { status: 200 })),
    )
    vi.stubGlobal('fetch', fetchMock)

    await requestRecipeGeneration(
      { ...input, dishName: 'nasi lemak', recipeCount: 3, seed: 5 },
      null,
    )

    const init = (fetchMock as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as {
      headers: Record<string, string>
      body: string
    }
    const body = JSON.parse(init.body) as Record<string, unknown>
    expect(body.dishName).toBe('nasi lemak')
    expect(body.recipeCount).toBe(3)
    expect(body.seed).toBe(5)
  })

  it('omits the dish name when it is blank', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify(validApiBody), { status: 200 })),
    )
    vi.stubGlobal('fetch', fetchMock)

    await requestRecipeGeneration({ ...input, dishName: '   ' }, null)

    const init = (fetchMock as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as {
      body: string
    }
    const body = JSON.parse(init.body) as Record<string, unknown>
    expect('dishName' in body).toBe(false)
  })

  it('surfaces API error messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              error: { code: 'RATE_LIMITED', message: 'Too many requests.', details: [] },
            }),
            { status: 429 },
          ),
        ),
      ),
    )

    const result = await requestRecipeGeneration(input, null)

    expect(result.ok).toBe(false)
    expect(result.error).toBe('Too many requests.')
  })

  it('handles network failures gracefully', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('offline'))),
    )

    const result = await requestRecipeGeneration(input, null)

    expect(result.ok).toBe(false)
    expect(result.error).toContain('could not be reached')
  })

  it('sends no Authorization header for guests', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify(validApiBody), { status: 200 })),
    )
    vi.stubGlobal('fetch', fetchMock)

    await requestRecipeGeneration(input, null)

    const init = (fetchMock as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as {
      headers: Record<string, string>
    }
    expect(init.headers.Authorization).toBeUndefined()
    expect(init.headers['Content-Type']).toBe('application/json')
  })
})
