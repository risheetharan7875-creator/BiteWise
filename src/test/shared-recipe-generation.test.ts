import { afterEach, describe, expect, it, vi } from 'vitest'

import { generateRecipe } from '@shared/recipe-generation'
import type { RecipeGenerateRequest } from '@shared/types'

const baseRequest: RecipeGenerateRequest = {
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

const env = { GEMINI_API_KEY: 'test-key', GEMINI_MODEL_NAME: 'gemini-test-model' }

/** A well-formed Gemini recipe payload. */
const geminiRecipePayload = {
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

function geminiHttpOk(payload: unknown): Response {
  return new Response(
    JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
    }),
    { status: 200 },
  )
}

function stubFetch(impl: typeof fetch): void {
  vi.stubGlobal('fetch', vi.fn(impl))
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('generateRecipe — Gemini success path', () => {
  it('returns source gemini for a valid response', async () => {
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))

    const outcome = await generateRecipe(baseRequest, env)

    expect(outcome.status).toBe(200)
    const body = outcome.body as unknown as {
      source: string
      recipe: Record<string, unknown>
    }
    expect(body.source).toBe('gemini')
    expect(body.recipe.recipeName).toBe('Test Egg Rice')
  })

  it('computes nutrition from reference data, never from Gemini', async () => {
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      recipe: { nutritionPerServing: { calories: number; basis: string } }
    }

    // 2 eggs (100 g → 143 kcal) + 150 g rice (547.5 kcal) = 690.5 / 2 servings
    expect(body.recipe.nutritionPerServing.calories).toBe(345)
    expect(body.recipe.nutritionPerServing.basis).toBe('reference-data')
  })

  it('computes cost from the catalogue and skips available ingredients', async () => {
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))

    const outcome = await generateRecipe(
      { ...baseRequest, availableIngredients: ['egg'] },
      env,
    )
    const body = outcome.body as {
      recipe: {
        ingredients: Array<{ name: string; isAvailable: boolean; estimatedPrice: number }>
        estimatedCost: { total: number; perServing: number; basis: string }
      }
    }

    const egg = body.recipe.ingredients.find((i) => i.name === 'Egg')
    const rice = body.recipe.ingredients.find((i) => i.name === 'White rice')

    expect(egg?.isAvailable).toBe(true)
    expect(egg?.estimatedPrice).toBe(0)
    expect(rice?.isAvailable).toBe(false)
    expect(body.recipe.estimatedCost.total).toBeCloseTo(0.9, 2) // 150 g rice @ RM0.60/100 g
    expect(body.recipe.estimatedCost.basis).toBe('estimated')
  })

  it('scales quantities when Gemini ignores the serving size', async () => {
    stubFetch(() =>
      Promise.resolve(geminiHttpOk({ ...geminiRecipePayload, servings: 4 })),
    )

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      recipe: { servings: number; ingredients: Array<{ name: string; quantity: number }> }
    }

    expect(body.recipe.servings).toBe(2)
    expect(body.recipe.ingredients.find((i) => i.name === 'Egg')?.quantity).toBe(1)
    expect(body.recipe.ingredients.find((i) => i.name === 'White rice')?.quantity).toBe(75)
  })

  it('carries the model-declared equipment tags on the generated recipe', async () => {
    stubFetch(() =>
      Promise.resolve(geminiHttpOk({ ...geminiRecipePayload, equipment: ['microwave'] })),
    )

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as { recipe: { equipment?: string[] } }

    expect(body.recipe.equipment).toEqual(['microwave'])
  })

  it('defaults to the stove baseline when the model states no equipment', async () => {
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as { recipe: { equipment?: string[] } }

    expect(body.recipe.equipment).toEqual(['stove'])
  })

  it('defaults to the stove baseline when the model invents unregistered appliances', async () => {
    stubFetch(() =>
      Promise.resolve(geminiHttpOk({ ...geminiRecipePayload, equipment: ['blender', 'stove'] })),
    )

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as { recipe: { equipment?: string[] } }

    expect(body.recipe.equipment).toEqual(['stove'])
  })

  it('does not send the API key in the request body', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))
    stubFetch(fetchMock as unknown as typeof fetch)

    await generateRecipe(baseRequest, env)

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(call[0]).toContain('gemini-test-model:generateContent')
    expect(JSON.stringify(call[1].body)).not.toContain('test-key')
  })
})

describe('generateRecipe — photograph resolution is disabled', () => {
  /**
   * Recipe photography was removed entirely (2026-12): no runtime
   * TheMealDB/Pexels resolution and no local dish library. Recipe cards
   * carry no images at all.
   */
  it('never calls a photo provider', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))
    stubFetch(fetchMock as unknown as typeof fetch)

    await generateRecipe(baseRequest, env)

    const urls = (fetchMock.mock.calls as unknown as Array<[string]>).map(([url]) => url)
    expect(urls.some((url) => url.includes('themealdb.com'))).toBe(false)
    expect(urls.some((url) => url.includes('api.pexels.com'))).toBe(false)
  })
})

describe('generateRecipe — fallback triggers', () => {
  it('falls back on Gemini HTTP 429', async () => {
    stubFetch(() => Promise.resolve(new Response('rate limited', { status: 429 })))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as { source: string }

    expect(outcome.status).toBe(200)
    expect(body.source).toBe('fallback')
  })

  it('falls back on Gemini HTTP 5xx', async () => {
    stubFetch(() => Promise.resolve(new Response('boom', { status: 503 })))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
  })

  it('falls back on invalid JSON in the Gemini response', async () => {
    stubFetch(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: 'this is { not json' }] } }],
          }),
          { status: 200 },
        ),
      ),
    )

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
  })

  it('falls back when the Gemini payload fails the schema', async () => {
    const invalid = { ...geminiRecipePayload, instructions: ['only one step'] }
    stubFetch(() => Promise.resolve(geminiHttpOk(invalid)))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
  })

  it('falls back on timeout', async () => {
    stubFetch(() => {
      const error = new Error('The operation was aborted')
      error.name = 'AbortError'
      return Promise.reject(error)
    })

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as { source: string; recipe: { warnings: string[] } }

    expect(body.source).toBe('fallback')
    expect(body.recipe.warnings.join(' ')).toContain('took too long')
  })

  it('falls back when GEMINI_API_KEY is not configured', async () => {
    const fetchMock = vi.fn()
    stubFetch(fetchMock as unknown as typeof fetch)

    const outcome = await generateRecipe(baseRequest, {})
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
    // No provider was contacted at all — the runtime photo lookup layer
    // was removed (2026-12), so nothing leaves the machine on fallback.
    expect(fetchMock.mock.calls).toHaveLength(0)
  })

  it('falls back when the recipe exceeds the requested cooking time', async () => {
    const slow = { ...geminiRecipePayload, preparationTime: 20, cookingTime: 40 }
    stubFetch(() => Promise.resolve(geminiHttpOk(slow)))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      source: string
      recipe: { preparationTime: number; cookingTime: number }
    }

    expect(body.source).toBe('fallback')
    expect(body.recipe.preparationTime + body.recipe.cookingTime).toBeLessThanOrEqual(
      baseRequest.maxCookingMinutes,
    )
  })
})

const groqEnv = {
  GEMINI_API_KEY: 'test-key',
  GEMINI_MODEL_NAME: 'gemini-test-model',
  GROQ_API_KEY: 'groq-test-key',
  GROQ_MODEL_NAME: 'groq-test-model',
}

/** OpenAI-style chat-completions response wrapper. */
function groqHttpOk(payload: unknown): Response {
  return new Response(
    JSON.stringify({
      choices: [{ message: { role: 'assistant', content: JSON.stringify(payload) } }],
    }),
    { status: 200 },
  )
}

describe('generateRecipe — Groq second rung', () => {
  it('uses Groq after a Gemini quota failure and labels the recipe groq', async () => {
    stubFetch((url: unknown) => {
      if (String(url).includes('groq.com')) {
        return Promise.resolve(groqHttpOk(geminiRecipePayload))
      }
      return Promise.resolve(new Response('rate limited', { status: 429 }))
    })

    const outcome = await generateRecipe(baseRequest, groqEnv)
    const body = outcome.body as { source: string; recipe: { recipeId: string } }

    expect(outcome.status).toBe(200)
    expect(body.source).toBe('groq')
    expect(body.recipe.recipeId).toMatch(/^groq-/)
  })

  it('still succeeds via Groq when Gemini is not configured', async () => {
    stubFetch((url: unknown) => {
      if (String(url).includes('groq.com')) {
        return Promise.resolve(groqHttpOk(geminiRecipePayload))
      }
      return Promise.resolve(new Response('unavailable', { status: 500 }))
    })

    const outcome = await generateRecipe(baseRequest, {
      GROQ_API_KEY: 'groq-test-key',
    })
    const body = outcome.body as { source: string }

    expect(body.source).toBe('groq')
  })

  it('falls back to the library when both providers fail', async () => {
    stubFetch(() => Promise.resolve(new Response('rate limited', { status: 429 })))

    const outcome = await generateRecipe(baseRequest, groqEnv)
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
  })

  it('does not call Groq after a Gemini timeout', async () => {
    const fetchMock = vi.fn(() => {
      const error = new Error('The operation was aborted')
      error.name = 'AbortError'
      return Promise.reject(error)
    })
    stubFetch(fetchMock as unknown as typeof fetch)

    const outcome = await generateRecipe(baseRequest, groqEnv)
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
    const urls = (fetchMock.mock.calls as unknown as Array<[string]>).map(([url]) => url)
    const aiUrls = urls.filter((url) => !url.includes('themealdb.com'))
    expect(aiUrls).toHaveLength(1)
    expect(aiUrls[0]).toContain('generativelanguage.googleapis.com')
  })

  it('does not retry Groq when the Gemini recipe fails the safety review', async () => {
    // Gemini answers with a recipe containing egg; the user is allergic.
    const fetchMock = vi.fn(() =>
      Promise.resolve(geminiHttpOk(geminiRecipePayload)),
    )
    stubFetch(fetchMock as unknown as typeof fetch)

    const outcome = await generateRecipe(
      { ...baseRequest, allergies: ['egg'] },
      groqEnv,
    )
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
    // One Gemini call, no Groq retry, no photo lookups.
    const urls = (fetchMock.mock.calls as unknown as Array<[string]>).map(([url]) => url)
    expect(urls.filter((url) => !url.includes('themealdb.com'))).toHaveLength(1)
    expect(urls.some((url) => url.includes('api.groq.com'))).toBe(false)
  })

  it('applies the same allergen safety review to Groq recipes', async () => {
    stubFetch(() => Promise.resolve(groqHttpOk(geminiRecipePayload)))

    const outcome = await generateRecipe(
      { ...baseRequest, allergies: ['egg'] },
      groqEnv,
    )
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
  })
})

describe('generateRecipe — deterministic allergen safety', () => {
  it('rejects a Gemini recipe that contains a declared allergen', async () => {
    // Recipe contains egg; user is allergic to egg.
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))

    const outcome = await generateRecipe(
      { ...baseRequest, allergies: ['egg'] },
      env,
    )
    const body = outcome.body as {
      source: string
      recipe: { allergens: string[] }
    }

    expect(body.source).toBe('fallback')
    expect(body.recipe.allergens).not.toContain('Egg')
  })

  it('rejects a Gemini recipe whose ingredient NAME matches a free-text allergy', async () => {
    // "banana" is not a registry allergen — only the name check catches it.
    const bananaRecipe = {
      ...geminiRecipePayload,
      ingredients: [
        { name: 'banana', quantity: 1, unit: 'piece' },
        { name: 'rolled oats', quantity: 50, unit: 'g' },
      ],
    }
    stubFetch(() => Promise.resolve(geminiHttpOk(bananaRecipe)))

    const outcome = await generateRecipe(
      { ...baseRequest, customAllergies: ['banana'] },
      env,
    )
    const body = outcome.body as {
      source: string
      recipe: { recipeName: string }
    }

    expect(body.source).toBe('fallback')
    expect(body.recipe.recipeName).not.toBe(bananaRecipe.recipeName)
  })

  it('surfaces the custom-allergy limits warning on every source', async () => {
    // Clean AI recipe: warning must still be present (gemini source).
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))
    const aiOutcome = await generateRecipe(
      { ...baseRequest, customAllergies: ['banana'] },
      env,
    )
    const aiBody = aiOutcome.body as {
      source: string
      recipe: { warnings: string[] }
    }
    expect(aiBody.source).toBe('gemini')
    expect(aiBody.recipe.warnings.join(' ')).toContain('custom allergies')

    // Fallback source: same warning.
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))
    const fallbackOutcome = await generateRecipe(
      { ...baseRequest, customAllergies: ['banana'] },
      env,
    )
    const fallbackBody = fallbackOutcome.body as {
      source: string
      recipe: { warnings: string[]; ingredients: Array<{ name: string }> }
    }
    expect(fallbackBody.source).toBe('fallback')
    expect(fallbackBody.recipe.warnings.join(' ')).toContain('custom allergies')
    for (const ingredient of fallbackBody.recipe.ingredients) {
      expect(ingredient.name.toLowerCase()).not.toContain('banana')
    }
  })

  it('adds no custom-allergy warning when none are declared', async () => {
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))
    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as { recipe: { warnings: string[] } }
    expect(body.recipe.warnings.join(' ')).not.toContain('custom allergies')
  })
})

describe('generateRecipe — fallback output properties', () => {
  it('labels fallback recipes with a library id and seed', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe(
      { ...baseRequest, seed: 3 },
      env,
    )
    const body = outcome.body as { source: string; recipe: { recipeId: string } }

    expect(body.source).toBe('fallback')
    expect(body.recipe.recipeId).toMatch(/^fallback-[\w-]+-s3$/)
  })

  it('computes fallback nutrition from reference data too', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      recipe: { nutritionPerServing: { calories: number }; estimatedCost: { currency: string } }
    }

    expect(body.recipe.nutritionPerServing.calories).toBeGreaterThan(0)
    expect(body.recipe.estimatedCost.currency).toBe('MYR')
  })
})
