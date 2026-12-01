import { afterEach, describe, expect, it, vi } from 'vitest'

import { requestRecipeGeneration } from '@/services/recipe-api'

const validApiBody = {
  recipe: {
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
  },
  source: 'gemini',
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
  it('returns the recipe for a valid response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify(validApiBody), { status: 200 }))),
    )

    const result = await requestRecipeGeneration(input, null)

    expect(result.ok).toBe(true)
    expect(result.source).toBe('gemini')
    expect(result.recipe?.recipeName).toBe('Test Recipe')
    expect(result.generatedAt).toBe('2026-12-02T00:00:00.000Z')
  })

  it('rejects a malformed success response before display', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ recipe: { recipeName: 'no id' }, source: 'gemini' }), {
            status: 200,
          }),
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
        Promise.resolve(new Response(JSON.stringify({ ...validApiBody, source: 'chatgpt' }), {
          status: 200,
        })),
      ),
    )

    const result = await requestRecipeGeneration(input, null)
    expect(result.ok).toBe(false)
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
