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
      suggestions: Array<{ source: string; recipe: Record<string, unknown> }>
    }
    expect(body.suggestions).toHaveLength(1)
    expect(body.suggestions[0].source).toBe('gemini')
    expect(body.suggestions[0].recipe.recipeName).toBe('Test Egg Rice')
  })

  it('computes nutrition from reference data, never from Gemini', async () => {
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      suggestions: Array<{
        recipe: { nutritionPerServing: { calories: number; basis: string } }
      }>
    }

    // 2 eggs (100 g → 143 kcal) + 150 g rice (547.5 kcal) = 690.5 / 2 servings
    expect(body.suggestions[0].recipe.nutritionPerServing.calories).toBe(345)
    expect(body.suggestions[0].recipe.nutritionPerServing.basis).toBe('reference-data')
  })

  it('computes cost from the catalogue and skips available ingredients', async () => {
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))

    const outcome = await generateRecipe(
      { ...baseRequest, availableIngredients: ['egg'] },
      env,
    )
    const body = outcome.body as {
      suggestions: Array<{
        recipe: {
          ingredients: Array<{ name: string; isAvailable: boolean; estimatedPrice: number }>
          estimatedCost: { total: number; perServing: number; basis: string }
        }
      }>
    }

    const egg = body.suggestions[0].recipe.ingredients.find((i) => i.name === 'Egg')
    const rice = body.suggestions[0].recipe.ingredients.find((i) => i.name === 'White rice')

    expect(egg?.isAvailable).toBe(true)
    expect(egg?.estimatedPrice).toBe(0)
    expect(rice?.isAvailable).toBe(false)
    expect(body.suggestions[0].recipe.estimatedCost.total).toBeCloseTo(0.9, 2) // 150 g rice @ RM0.60/100 g
    expect(body.suggestions[0].recipe.estimatedCost.basis).toBe('estimated')
  })

  it('scales quantities when Gemini ignores the serving size', async () => {
    stubFetch(() =>
      Promise.resolve(geminiHttpOk({ ...geminiRecipePayload, servings: 4 })),
    )

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      suggestions: Array<{
        recipe: { servings: number; ingredients: Array<{ name: string; quantity: number }> }
      }>
    }

    expect(body.suggestions[0].recipe.servings).toBe(2)
    expect(body.suggestions[0].recipe.ingredients.find((i) => i.name === 'Egg')?.quantity).toBe(1)
    expect(body.suggestions[0].recipe.ingredients.find((i) => i.name === 'White rice')?.quantity).toBe(75)
  })

  it('carries the model-declared equipment tags on the generated recipe', async () => {
    stubFetch(() =>
      Promise.resolve(geminiHttpOk({ ...geminiRecipePayload, equipment: ['microwave'] })),
    )

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      suggestions: Array<{ recipe: { equipment?: string[] } }>
    }

    expect(body.suggestions[0].recipe.equipment).toEqual(['microwave'])
  })

  it('defaults to the stove baseline when the model states no equipment', async () => {
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      suggestions: Array<{ recipe: { equipment?: string[] } }>
    }

    expect(body.suggestions[0].recipe.equipment).toEqual(['stove'])
  })

  it('defaults to the stove baseline when the model invents unregistered appliances', async () => {
    stubFetch(() =>
      Promise.resolve(geminiHttpOk({ ...geminiRecipePayload, equipment: ['blender', 'stove'] })),
    )

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      suggestions: Array<{ recipe: { equipment?: string[] } }>
    }

    expect(body.suggestions[0].recipe.equipment).toEqual(['stove'])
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

describe('generateRecipe — multiple suggestions (2026-12-05 expansion)', () => {
  const secondRecipePayload = {
    ...geminiRecipePayload,
    recipeName: 'Test Egg Fried Rice',
    ingredients: [
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'white rice', quantity: 200, unit: 'g' },
    ],
  }

  const thirdRecipePayload = {
    ...geminiRecipePayload,
    recipeName: 'Test Egg Porridge',
    ingredients: [
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'white rice', quantity: 120, unit: 'g' },
    ],
  }

  it('returns every distinct AI recipe when the model answers with a batch', async () => {
    stubFetch(() =>
      Promise.resolve(
        geminiHttpOk({
          recipes: [geminiRecipePayload, secondRecipePayload, thirdRecipePayload],
        }),
      ),
    )

    const outcome = await generateRecipe({ ...baseRequest, recipeCount: 3 }, env)
    const body = outcome.body as {
      suggestions: Array<{ source: string; recipe: { recipeName: string; recipeId: string } }>
    }

    expect(outcome.status).toBe(200)
    expect(body.suggestions).toHaveLength(3)
    for (const suggestion of body.suggestions) {
      expect(suggestion.source).toBe('gemini')
      expect(suggestion.recipe.recipeId).toMatch(/^gemini-/)
    }
    expect(body.suggestions.map((s) => s.recipe.recipeName)).toEqual([
      'Test Egg Rice',
      'Test Egg Fried Rice',
      'Test Egg Porridge',
    ])
  })

  it('accepts a single bare recipe object from the model as a one-item batch', async () => {
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))

    const outcome = await generateRecipe({ ...baseRequest, recipeCount: 3 }, env)
    const body = outcome.body as {
      suggestions: Array<{ source: string; recipe: { recipeName: string } }>
    }

    // One AI recipe plus two library top-ups.
    expect(body.suggestions).toHaveLength(3)
    expect(body.suggestions[0].source).toBe('gemini')
    expect(body.suggestions[0].recipe.recipeName).toBe('Test Egg Rice')
    expect(body.suggestions[1].source).toBe('fallback')
    expect(body.suggestions[2].source).toBe('fallback')
  })

  it('tops up unfilled slots from the library with honest per-suggestion sources', async () => {
    stubFetch(() =>
      Promise.resolve(geminiHttpOk({ recipes: [geminiRecipePayload] })),
    )

    const outcome = await generateRecipe({ ...baseRequest, recipeCount: 3 }, env)
    const body = outcome.body as {
      suggestions: Array<{ source: string; recipe: { recipeId: string } }>
    }

    expect(body.suggestions).toHaveLength(3)
    expect(body.suggestions.map((s) => s.source)).toEqual(['gemini', 'fallback', 'fallback'])
    const ids = body.suggestions.map((s) => s.recipe.recipeId)
    expect(new Set(ids).size).toBe(3)
  })

  it('caps the suggestion count when the model returns more recipes than requested', async () => {
    stubFetch(() =>
      Promise.resolve(
        geminiHttpOk({
          recipes: [
            geminiRecipePayload,
            secondRecipePayload,
            thirdRecipePayload,
            { ...geminiRecipePayload, recipeName: 'Test Egg Omelette' },
            { ...geminiRecipePayload, recipeName: 'Test Egg Soup' },
          ],
        }),
      ),
    )

    const outcome = await generateRecipe({ ...baseRequest, recipeCount: 2 }, env)
    const body = outcome.body as {
      suggestions: Array<{ recipe: { recipeName: string } }>
    }

    expect(body.suggestions).toHaveLength(2)
  })

  it('deduplicates AI recipes that repeat the same name', async () => {
    stubFetch(() =>
      Promise.resolve(
        geminiHttpOk({
          recipes: [geminiRecipePayload, { ...geminiRecipePayload, cookingTime: 12 }],
        }),
      ),
    )

    const outcome = await generateRecipe({ ...baseRequest, recipeCount: 2 }, env)
    const body = outcome.body as {
      suggestions: Array<{ source: string; recipe: { recipeName: string } }>
    }

    expect(body.suggestions).toHaveLength(2)
    expect(body.suggestions[0].source).toBe('gemini')
    // The repeat was replaced by a library recipe, not a duplicate.
    expect(body.suggestions[1].source).toBe('fallback')
  })

  it('drops only the unsafe AI recipe and tops up the rest', async () => {
    // "peanut butter" is not a catalogue item, so only the free-text
    // custom-allergy name check catches it (registry allergy matching
    // works through catalogue metadata).
    const unsafeRecipe = {
      ...secondRecipePayload,
      ingredients: [
        { name: 'peanut butter', quantity: 30, unit: 'g' },
        { name: 'white rice', quantity: 150, unit: 'g' },
      ],
    }
    stubFetch(() =>
      Promise.resolve(geminiHttpOk({ recipes: [unsafeRecipe, geminiRecipePayload] })),
    )

    const outcome = await generateRecipe(
      { ...baseRequest, customAllergies: ['peanut'], recipeCount: 2 },
      env,
    )
    const body = outcome.body as {
      suggestions: Array<{
        source: string
        recipe: { recipeName: string; allergens: string[] }
      }>
    }

    expect(body.suggestions).toHaveLength(2)
    // The safe AI recipe comes first; the unsafe one was dropped.
    expect(body.suggestions[0].recipe.recipeName).toBe('Test Egg Rice')
    expect(body.suggestions[0].source).toBe('gemini')
    expect(body.suggestions[1].source).toBe('fallback')
    for (const suggestion of body.suggestions) {
      expect(suggestion.recipe.recipeName).not.toBe('Test Egg Fried Rice')
    }
  })

  it('rotates the fallback top-ups when the seed changes', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const first = await generateRecipe({ ...baseRequest, recipeCount: 3, seed: 0 }, env)
    const second = await generateRecipe({ ...baseRequest, recipeCount: 3, seed: 1 }, env)

    const firstBody = first.body as { suggestions: Array<{ recipe: { recipeId: string } }> }
    const secondBody = second.body as { suggestions: Array<{ recipe: { recipeId: string } }> }

    expect(firstBody.suggestions).toHaveLength(3)
    expect(secondBody.suggestions).toHaveLength(3)
    const firstIds = new Set(firstBody.suggestions.map((s) => s.recipe.recipeId))
    const secondIds = new Set(secondBody.suggestions.map((s) => s.recipe.recipeId))
    expect([...firstIds].filter((id) => secondIds.has(id)).length).toBeLessThan(3)
  })

  it('returns a 422 error only when no safe recipe exists at all', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    // Every ingredient name contains at least one vowel, so declaring the
    // vowels themselves as custom allergies deterministically conflicts
    // with every library recipe and empties the hard-filtered pool.
    const outcome = await generateRecipe(
      {
        ...baseRequest,
        customAllergies: ['a', 'e', 'i', 'o', 'u'],
      },
      env,
    )

    expect(outcome.status).toBe(422)
    const body = outcome.body as { error: { code: string } }
    expect(body.error.code).toBe('ALLERGEN_CONFLICT')
  })
})

describe('generateRecipe — specific dish steering (2026-12-05 expansion)', () => {
  it('tells the AI the exact dish the user wants', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))
    stubFetch(fetchMock as unknown as typeof fetch)

    await generateRecipe(
      { ...baseRequest, dishName: 'nasi lemak', recipeCount: 2 },
      env,
    )

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const bodyText = JSON.stringify(call[1].body)
    expect(bodyText).toContain('nasi lemak')
    expect(bodyText).toContain('specific dish')
  })

  it('selects library fallbacks whose titles match the requested dish', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe(
      { ...baseRequest, dishName: 'rendang', recipeCount: 3 },
      env,
    )
    const body = outcome.body as {
      suggestions: Array<{
        source: string
        recipe: { recipeName: string; recipeId: string }
      }>
    }

    expect(body.suggestions.length).toBeGreaterThanOrEqual(1)
    for (const suggestion of body.suggestions) {
      expect(suggestion.source).toBe('fallback')
      expect(suggestion.recipe.recipeName.toLowerCase()).toContain('rendang')
    }
  })

  it('warns honestly when the dish has no library match', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe(
      { ...baseRequest, dishName: 'quixotic zephyr bake', recipeCount: 2 },
      env,
    )
    const body = outcome.body as {
      suggestions: Array<{
        recipe: { recipeName: string; warnings: string[] }
      }>
    }

    expect(body.suggestions).toHaveLength(2)
    for (const suggestion of body.suggestions) {
      expect(suggestion.recipe.warnings.join(' ')).toContain(
        'No BiteWise library recipe matched',
      )
      expect(suggestion.recipe.recipeName.toLowerCase()).not.toContain('quixotic')
    }
  })
})

describe('generateRecipe — ingredient hierarchy and variety steering (2026-12-05)', () => {
  it('sends the user ingredients grouped into the cooking hierarchy', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))
    stubFetch(fetchMock as unknown as typeof fetch)

    await generateRecipe(
      {
        ...baseRequest,
        availableIngredients: ['chicken breast', 'white rice', 'garlic', 'soy sauce', 'coriander'],
      },
      env,
    )

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const bodyText = JSON.stringify(call[1].body)
    expect(bodyText).toContain('sorted into a cooking hierarchy')
    expect(bodyText).toContain('Centerpiece proteins')
    expect(bodyText).toContain('Base and structural staples')
    expect(bodyText).toContain('Seasonings and condiments')
    expect(bodyText).toContain('INGREDIENT HIERARCHY RULES')
    expect(bodyText).toContain('You do NOT need to use every ingredient')
  })

  it('tells the AI to vary dish formats away from fried rice and rice bowls', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))
    stubFetch(fetchMock as unknown as typeof fetch)

    await generateRecipe({ ...baseRequest, recipeCount: 3 }, env)

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const bodyText = JSON.stringify(call[1].body)
    expect(bodyText).toContain('VARY THE DISH FORMAT')
    expect(bodyText).toContain('fried rice or rice bowls')
  })

  it('tells the AI to mix cuisines when no cuisine is chosen', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))
    stubFetch(fetchMock as unknown as typeof fetch)

    await generateRecipe({ ...baseRequest, cuisine: 'any', recipeCount: 3 }, env)

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const bodyText = JSON.stringify(call[1].body)
    expect(bodyText).toContain('CUISINE VARIETY')
  })

  it('asks for one cuisine style when a cuisine is chosen', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))
    stubFetch(fetchMock as unknown as typeof fetch)

    await generateRecipe({ ...baseRequest, cuisine: 'thai', recipeCount: 3 }, env)

    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const bodyText = JSON.stringify(call[1].body)
    expect(bodyText).toContain('Cuisine style: thai')
    expect(bodyText).not.toContain('CUISINE VARIETY')
  })

  it('rotates cuisines across fallback suggestions when cuisine is any', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe({ ...baseRequest, recipeCount: 4 }, env)
    const body = outcome.body as {
      suggestions: Array<{ recipe: { cuisine: string } }>
    }

    expect(body.suggestions).toHaveLength(4)
    const cuisines = body.suggestions.map((s) => s.recipe.cuisine)
    expect(new Set(cuisines).size).toBe(4)
  })

  it('allows repeated cuisines when a specific cuisine is requested', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe(
      { ...baseRequest, cuisine: 'japanese', recipeCount: 3 },
      env,
    )
    const body = outcome.body as {
      suggestions: Array<{ recipe: { cuisine: string } }>
    }

    expect(body.suggestions).toHaveLength(3)
    for (const suggestion of body.suggestions) {
      expect(suggestion.recipe.cuisine).toBe('Japanese')
    }
  })

  it('suggests at most one fried-rice or rice-bowl format per set from the library', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe({ ...baseRequest, recipeCount: 4 }, env)
    const body = outcome.body as {
      suggestions: Array<{ recipe: { recipeName: string } }>
    }

    expect(body.suggestions).toHaveLength(4)
    const riceFormatCount = body.suggestions.filter((s) =>
      /\b(fried rice|rice bowl|nasi goreng)\b/i.test(s.recipe.recipeName),
    ).length
    expect(riceFormatCount).toBeLessThanOrEqual(1)
  })

  it('does not apply variety steering when a specific dish is named', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe(
      { ...baseRequest, dishName: 'rendang', recipeCount: 3 },
      env,
    )
    const body = outcome.body as {
      suggestions: Array<{
        recipe: { recipeName: string; cuisine: string }
      }>
    }

    // Every suggestion is the requested dish even though the pool is a
    // single cuisine: the dish filter outranks the variety steering.
    expect(body.suggestions.length).toBeGreaterThanOrEqual(1)
    for (const suggestion of body.suggestions) {
      expect(suggestion.recipe.recipeName.toLowerCase()).toContain('rendang')
    }
  })

  it('prefers library recipes built around the user\'s tier-1 centerpiece', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe(
      {
        ...baseRequest,
        availableIngredients: ['chicken breast', 'garlic', 'onion'],
        recipeCount: 3,
      },
      env,
    )
    const body = outcome.body as {
      suggestions: Array<{
        recipe: { ingredients: Array<{ name: string; isAvailable: boolean }> }
      }>
    }

    expect(body.suggestions).toHaveLength(3)
    for (const suggestion of body.suggestions) {
      const hasChicken = suggestion.recipe.ingredients.some(
        (ingredient) => ingredient.name.toLowerCase() === 'chicken breast',
      )
      expect(hasChicken).toBe(true)
    }
  })

  it('fills a custom count of up to ten suggestions from the library', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe({ ...baseRequest, recipeCount: 10 }, env)
    const body = outcome.body as {
      suggestions: Array<{ recipe: { recipeId: string } }>
    }

    expect(body.suggestions).toHaveLength(10)
    const ids = body.suggestions.map((s) => s.recipe.recipeId)
    expect(new Set(ids).size).toBe(10)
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
    const body = outcome.body as { suggestions: Array<{ source: string }> }

    expect(outcome.status).toBe(200)
    expect(body.suggestions[0].source).toBe('fallback')
  })

  it('falls back on Gemini HTTP 5xx', async () => {
    stubFetch(() => Promise.resolve(new Response('boom', { status: 503 })))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as { suggestions: Array<{ source: string }> }

    expect(body.suggestions[0].source).toBe('fallback')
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
    const body = outcome.body as { suggestions: Array<{ source: string }> }

    expect(body.suggestions[0].source).toBe('fallback')
  })

  it('falls back when the Gemini payload fails the schema', async () => {
    const invalid = { ...geminiRecipePayload, instructions: ['only one step'] }
    stubFetch(() => Promise.resolve(geminiHttpOk(invalid)))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as { suggestions: Array<{ source: string }> }

    expect(body.suggestions[0].source).toBe('fallback')
  })

  it('falls back on timeout', async () => {
    stubFetch(() => {
      const error = new Error('The operation was aborted')
      error.name = 'AbortError'
      return Promise.reject(error)
    })

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      suggestions: Array<{ source: string; recipe: { warnings: string[] } }>
    }

    expect(body.suggestions[0].source).toBe('fallback')
    expect(body.suggestions[0].recipe.warnings.join(' ')).toContain('took too long')
  })

  it('falls back when GEMINI_API_KEY is not configured', async () => {
    const fetchMock = vi.fn()
    stubFetch(fetchMock as unknown as typeof fetch)

    const outcome = await generateRecipe(baseRequest, {})
    const body = outcome.body as { suggestions: Array<{ source: string }> }

    expect(body.suggestions[0].source).toBe('fallback')
    // No provider was contacted at all — the runtime photo lookup layer
    // was removed (2026-12), so nothing leaves the machine on fallback.
    expect(fetchMock.mock.calls).toHaveLength(0)
  })

  it('falls back when the recipe exceeds the requested cooking time', async () => {
    const slow = { ...geminiRecipePayload, preparationTime: 20, cookingTime: 40 }
    stubFetch(() => Promise.resolve(geminiHttpOk(slow)))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      suggestions: Array<{
        source: string
        recipe: { preparationTime: number; cookingTime: number }
      }>
    }

    expect(body.suggestions[0].source).toBe('fallback')
    expect(
      body.suggestions[0].recipe.preparationTime + body.suggestions[0].recipe.cookingTime,
    ).toBeLessThanOrEqual(baseRequest.maxCookingMinutes)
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
    const body = outcome.body as {
      suggestions: Array<{ source: string; recipe: { recipeId: string } }>
    }

    expect(outcome.status).toBe(200)
    expect(body.suggestions[0].source).toBe('groq')
    expect(body.suggestions[0].recipe.recipeId).toMatch(/^groq-/)
  })

  it('fills the whole set from Groq when the model returns a batch', async () => {
    stubFetch((url: unknown) => {
      if (String(url).includes('groq.com')) {
        return Promise.resolve(
          groqHttpOk({
            recipes: [
              geminiRecipePayload,
              { ...geminiRecipePayload, recipeName: 'Test Egg Fried Rice' },
            ],
          }),
        )
      }
      return Promise.resolve(new Response('rate limited', { status: 429 }))
    })

    const outcome = await generateRecipe({ ...baseRequest, recipeCount: 2 }, groqEnv)
    const body = outcome.body as {
      suggestions: Array<{ source: string; recipe: { recipeName: string } }>
    }

    expect(body.suggestions).toHaveLength(2)
    for (const suggestion of body.suggestions) {
      expect(suggestion.source).toBe('groq')
    }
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
    const body = outcome.body as { suggestions: Array<{ source: string }> }

    expect(body.suggestions[0].source).toBe('groq')
  })

  it('falls back to the library when both providers fail', async () => {
    stubFetch(() => Promise.resolve(new Response('rate limited', { status: 429 })))

    const outcome = await generateRecipe(baseRequest, groqEnv)
    const body = outcome.body as { suggestions: Array<{ source: string }> }

    expect(body.suggestions[0].source).toBe('fallback')
  })

  it('does not call Groq after a Gemini timeout', async () => {
    const fetchMock = vi.fn(() => {
      const error = new Error('The operation was aborted')
      error.name = 'AbortError'
      return Promise.reject(error)
    })
    stubFetch(fetchMock as unknown as typeof fetch)

    const outcome = await generateRecipe(baseRequest, groqEnv)
    const body = outcome.body as { suggestions: Array<{ source: string }> }

    expect(body.suggestions[0].source).toBe('fallback')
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
    const body = outcome.body as { suggestions: Array<{ source: string }> }

    expect(body.suggestions[0].source).toBe('fallback')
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
    const body = outcome.body as { suggestions: Array<{ source: string }> }

    expect(body.suggestions[0].source).toBe('fallback')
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
      suggestions: Array<{
        source: string
        recipe: { allergens: string[] }
      }>
    }

    expect(body.suggestions[0].source).toBe('fallback')
    expect(body.suggestions[0].recipe.allergens).not.toContain('Egg')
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
      suggestions: Array<{
        source: string
        recipe: { recipeName: string }
      }>
    }

    expect(body.suggestions[0].source).toBe('fallback')
    expect(body.suggestions[0].recipe.recipeName).not.toBe(bananaRecipe.recipeName)
  })

  it('surfaces the custom-allergy limits warning on every source', async () => {
    // Clean AI recipe: warning must still be present (gemini source).
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))
    const aiOutcome = await generateRecipe(
      { ...baseRequest, customAllergies: ['banana'] },
      env,
    )
    const aiBody = aiOutcome.body as {
      suggestions: Array<{ source: string; recipe: { warnings: string[] } }>
    }
    expect(aiBody.suggestions[0].source).toBe('gemini')
    expect(aiBody.suggestions[0].recipe.warnings.join(' ')).toContain('custom allergies')

    // Fallback source: same warning.
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))
    const fallbackOutcome = await generateRecipe(
      { ...baseRequest, customAllergies: ['banana'] },
      env,
    )
    const fallbackBody = fallbackOutcome.body as {
      suggestions: Array<{
        source: string
        recipe: { warnings: string[]; ingredients: Array<{ name: string }> }
      }>
    }
    expect(fallbackBody.suggestions[0].source).toBe('fallback')
    expect(fallbackBody.suggestions[0].recipe.warnings.join(' ')).toContain('custom allergies')
    for (const suggestion of fallbackBody.suggestions) {
      for (const ingredient of suggestion.recipe.ingredients) {
        expect(ingredient.name.toLowerCase()).not.toContain('banana')
      }
    }
  })

  it('adds no custom-allergy warning when none are declared', async () => {
    stubFetch(() => Promise.resolve(geminiHttpOk(geminiRecipePayload)))
    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      suggestions: Array<{ recipe: { warnings: string[] } }>
    }
    expect(body.suggestions[0].recipe.warnings.join(' ')).not.toContain('custom allergies')
  })
})

describe('generateRecipe — fallback output properties', () => {
  it('labels fallback recipes with a library id and seed', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe(
      { ...baseRequest, seed: 3 },
      env,
    )
    const body = outcome.body as {
      suggestions: Array<{ source: string; recipe: { recipeId: string } }>
    }

    expect(body.suggestions[0].source).toBe('fallback')
    expect(body.suggestions[0].recipe.recipeId).toMatch(/^fallback-[\w-]+-s3$/)
  })

  it('computes fallback nutrition from reference data too', async () => {
    stubFetch(() => Promise.resolve(new Response('unavailable', { status: 500 })))

    const outcome = await generateRecipe(baseRequest, env)
    const body = outcome.body as {
      suggestions: Array<{
        recipe: { nutritionPerServing: { calories: number }; estimatedCost: { currency: string } }
      }>
    }

    expect(body.suggestions[0].recipe.nutritionPerServing.calories).toBeGreaterThan(0)
    expect(body.suggestions[0].recipe.estimatedCost.currency).toBe('MYR')
  })
})
