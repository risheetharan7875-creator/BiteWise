import { describe, expect, it, vi } from 'vitest'

import { generateMealPlan } from '@shared/meal-plan-generation'
import { FALLBACK_RECIPES } from '@shared/fallback-recipes'
import type { MealPlanGenerateRequest } from '@shared/types'

const baseRequest: MealPlanGenerateRequest = {
  startDate: '2026-12-07',
  days: 7,
  budget: 150,
  currency: 'MYR',
  country: 'MY',
  servings: 2,
  goal: 'balanced_eating',
  cuisine: 'any',
  allergies: [],
  mealsPerDay: 3,
  dietaryPreferences: [],
  seed: 0,
}

const env = { GEMINI_API_KEY: 'test-key', GEMINI_MODEL_NAME: 'gemini-test-model' }

const geminiRecipe = {
  recipeName: 'Egg Rice Bowl',
  description: 'A simple test bowl.',
  cuisine: 'Malaysian',
  dietTags: ['balanced'],
  ingredients: [
    { name: 'egg', quantity: 2, unit: 'piece' },
    { name: 'white rice', quantity: 150, unit: 'g' },
  ],
  instructions: ['Cook the rice.', 'Fry the egg.', 'Combine and serve.'],
  preparationTime: 5,
  cookingTime: 10,
  servings: 2,
}

function geminiPlanPayload(overrides: Record<string, unknown> = {}) {
  return {
    planName: 'Test week',
    recipes: [geminiRecipe],
    days: Array.from({ length: 7 }, (_, dayIndex) => ({
      dayIndex,
      meals: [
        { slot: 'breakfast', recipeIndex: 0, servings: 2 },
        { slot: 'lunch', recipeIndex: 0, servings: 2 },
        { slot: 'dinner', recipeIndex: 0, servings: 2 },
      ],
    })),
    ...overrides,
  }
}

function geminiHttpOk(payload: unknown): Response {
  return new Response(
    JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
    }),
    { status: 200 },
  )
}

describe('generateMealPlan — Gemini success path', () => {
  it('accepts a Gemini plan with 1-based dayIndex values by normalising them', async () => {
    const payload = geminiPlanPayload()
    payload.days = payload.days.map((day) => ({
      ...day,
      dayIndex: day.dayIndex + 1,
    }))

    const outcome = await generateMealPlan(baseRequest, env, {
      fetchImpl: () => Promise.resolve(geminiHttpOk(payload)),
    })

    const body = outcome.body as { source: string }
    expect(body.source).toBe('gemini')
  })

  it('returns a seven-day plan with the requested slots', async () => {
    const outcome = await generateMealPlan(baseRequest, env, {
      fetchImpl: () => Promise.resolve(geminiHttpOk(geminiPlanPayload())),
    })

    expect(outcome.status).toBe(200)
    const body = outcome.body as {
      source: string
      plan: {
        startDate: string
        endDate: string
        currency: string
        days: Array<{ date: string; meals: Array<{ slot: string; recipeId: string | null }> }>
        estimatedWeeklyCost: number
        nutritionPerDay: Array<{ calories: number }>
      }
    }

    expect(body.source).toBe('gemini')
    expect(body.plan.startDate).toBe('2026-12-07')
    expect(body.plan.endDate).toBe('2026-12-13')
    expect(body.plan.currency).toBe('MYR')
    expect(body.plan.days).toHaveLength(7)
    expect(body.plan.days[0].meals.map((meal) => meal.slot)).toEqual([
      'breakfast',
      'lunch',
      'dinner',
      'snack',
    ])
    expect(body.plan.days[0].meals[3].recipeId).toBeNull()
    expect(body.plan.days[6].date).toBe('2026-12-13')
    expect(body.plan.estimatedWeeklyCost).toBeGreaterThan(0)
    expect(body.plan.nutritionPerDay).toHaveLength(7)
    expect(body.plan.nutritionPerDay[0].calories).toBeGreaterThan(0)
  })

  it('scales Gemini ingredient quantities to the requested servings', async () => {
    const payload = geminiPlanPayload({
      recipes: [{ ...geminiRecipe, servings: 4 }],
    })
    const outcome = await generateMealPlan(
      { ...baseRequest, servings: 2 },
      env,
      { fetchImpl: () => Promise.resolve(geminiHttpOk(payload)) },
    )
    const body = outcome.body as {
      plan: { recipes: Array<{ ingredients: Array<{ name: string; quantity: number }> }> }
    }

    const egg = body.plan.recipes[0].ingredients.find((item) => item.name === 'Egg')
    const rice = body.plan.recipes[0].ingredients.find((item) => item.name === 'White rice')
    expect(egg?.quantity).toBe(1)
    expect(rice?.quantity).toBe(75)
  })
})

describe('generateMealPlan — deterministic safety review', () => {
  it('falls back when a Gemini recipe contains a declared allergen', async () => {
    const outcome = await generateMealPlan(
      { ...baseRequest, allergies: ['egg'] },
      env,
      { fetchImpl: () => Promise.resolve(geminiHttpOk(geminiPlanPayload())) },
    )
    const body = outcome.body as {
      source: string
      plan: { recipes: Array<{ allergens: string[] }> }
    }

    expect(body.source).toBe('fallback')
    expect(
      body.plan.recipes.some((recipe) => recipe.allergens.includes('Egg')),
    ).toBe(false)
  })

  it('falls back when Gemini returns the wrong number of days', async () => {
    const payload = geminiPlanPayload({ days: geminiPlanPayload().days.slice(0, 3) })
    const outcome = await generateMealPlan(baseRequest, env, {
      fetchImpl: () => Promise.resolve(geminiHttpOk(payload)),
    })
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
  })

  it('falls back when a day is missing a requested slot', async () => {
    const payload = geminiPlanPayload()
    payload.days[0].meals = payload.days[0].meals.filter(
      (meal) => meal.slot !== 'dinner',
    )
    const outcome = await generateMealPlan(baseRequest, env, {
      fetchImpl: () => Promise.resolve(geminiHttpOk(payload)),
    })
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
  })

  it('falls back when a recipe ingredient NAME matches a free-text allergy', async () => {
    // "banana" is not a registry allergen — only the name check catches it.
    const payload = geminiPlanPayload({
      recipes: [
        {
          ...geminiRecipe,
          ingredients: [
            { name: 'banana', quantity: 1, unit: 'piece' },
            { name: 'rolled oats', quantity: 50, unit: 'g' },
          ],
        },
      ],
    })
    const outcome = await generateMealPlan(
      { ...baseRequest, customAllergies: ['banana'] },
      env,
      { fetchImpl: () => Promise.resolve(geminiHttpOk(payload)) },
    )
    const body = outcome.body as {
      source: string
      plan: { recipes: Array<{ ingredients: Array<{ name: string }> }>; warnings: string[] }
    }

    expect(body.source).toBe('fallback')
    for (const recipe of body.plan.recipes) {
      for (const ingredient of recipe.ingredients) {
        expect(ingredient.name.toLowerCase()).not.toContain('banana')
      }
    }
  })

  it('surfaces the custom-allergy limits warning on the AI success path', async () => {
    const outcome = await generateMealPlan(
      { ...baseRequest, customAllergies: ['banana'] },
      env,
      { fetchImpl: () => Promise.resolve(geminiHttpOk(geminiPlanPayload())) },
    )
    const body = outcome.body as {
      source: string
      plan: { warnings: string[] }
    }
    expect(body.source).toBe('gemini')
    expect(body.plan.warnings.join(' ')).toContain('custom allergies')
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

describe('generateMealPlan — Groq second rung', () => {
  it('uses Groq after a Gemini quota failure and labels the plan groq', async () => {
    const outcome = await generateMealPlan(baseRequest, groqEnv, {
      fetchImpl: (url: unknown) => {
        if (String(url).includes('groq.com')) {
          return Promise.resolve(groqHttpOk(geminiPlanPayload()))
        }
        return Promise.resolve(new Response('rate limited', { status: 429 }))
      },
    })
    const body = outcome.body as { source: string; plan: { days: unknown[] } }

    expect(outcome.status).toBe(200)
    expect(body.source).toBe('groq')
    expect(body.plan.days).toHaveLength(7)
  })

  it('falls back to the library when both providers fail', async () => {
    const outcome = await generateMealPlan(baseRequest, groqEnv, {
      fetchImpl: () => Promise.resolve(new Response('rate limited', { status: 429 })),
    })
    const body = outcome.body as { source: string; plan: { warnings: string[] } }

    expect(outcome.status).toBe(200)
    expect(body.source).toBe('fallback')
    expect(body.plan.warnings.join(' ')).toContain('library plan was used')
  })

  it('tries Groq when the Gemini plan fails the day/slot shape review', async () => {
    // Gemini returns a 6-day plan (shape rejection) — Groq then returns a
    // valid 7-day plan.
    const malformed = { ...geminiPlanPayload() }
    malformed.days = malformed.days.slice(0, 6)

    const outcome = await generateMealPlan(baseRequest, groqEnv, {
      fetchImpl: (url: unknown) => {
        if (String(url).includes('groq.com')) {
          return Promise.resolve(groqHttpOk(geminiPlanPayload()))
        }
        return Promise.resolve(geminiHttpOk(malformed))
      },
    })
    const body = outcome.body as { source: string }

    expect(body.source).toBe('groq')
  })

  it('does not call Groq after a Gemini timeout', async () => {
    const fetchMock = vi.fn(() => {
      const error = new Error('The operation was aborted')
      error.name = 'AbortError'
      return Promise.reject(error)
    })

    const outcome = await generateMealPlan(baseRequest, groqEnv, {
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
    // One Gemini call, no Groq retry, no photo lookups.
    const urls = (fetchMock.mock.calls as unknown as Array<[string]>).map(([url]) => url)
    const aiUrls = urls.filter((url) => !url.includes('themealdb.com'))
    expect(aiUrls).toHaveLength(1)
    expect(aiUrls[0]).toContain('generativelanguage.googleapis.com')
  })

  it('applies the same safety review to Groq plans', async () => {
    // The Groq plan contains egg while the user is allergic to egg.
    const outcome = await generateMealPlan(
      { ...baseRequest, allergies: ['egg'] },
      groqEnv,
      { fetchImpl: () => Promise.resolve(groqHttpOk(geminiPlanPayload())) },
    )
    const body = outcome.body as { source: string }

    expect(body.source).toBe('fallback')
  })
})

describe('generateMealPlan — fallback path', () => {
  it('uses the library without calling Gemini when the key is missing', async () => {
    const fetchMock = vi.fn()
    const outcome = await generateMealPlan(baseRequest, {}, {
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    const body = outcome.body as {
      source: string
      plan: { days: unknown[]; recipes: unknown[]; warnings: string[] }
    }

    expect(outcome.status).toBe(200)
    expect(body.source).toBe('fallback')
    expect(body.plan.days).toHaveLength(7)
    expect(body.plan.recipes.length).toBeGreaterThan(0)
    expect(body.plan.warnings.join(' ')).toContain('library plan was used')
    // No provider was contacted at all — the runtime photo lookup layer
    // was removed (2026-12), so nothing leaves the machine on fallback.
    expect(fetchMock.mock.calls).toHaveLength(0)
  })

  it('is deterministic for the same seed', async () => {
    const deps = {
      fetchImpl: () => Promise.resolve(new Response('unavailable', { status: 500 })),
    }
    const first = await generateMealPlan(baseRequest, env, deps)
    const second = await generateMealPlan(baseRequest, env, deps)
    const firstBody = first.body as {
      plan: { days: Array<{ meals: Array<{ recipeId: string | null }> }> }
    }
    const secondBody = second.body as typeof firstBody

    expect(firstBody.plan.days).toEqual(secondBody.plan.days)
  })

  it('respects vegetarian preferences in the fallback plan', async () => {
    const outcome = await generateMealPlan(
      { ...baseRequest, dietaryPreferences: ['vegetarian'] },
      {},
    )
    const body = outcome.body as {
      source: string
      plan: {
        recipes: Array<{ dietTags: string[]; allergens: string[] }>
      }
    }

    expect(body.source).toBe('fallback')
    for (const recipe of body.plan.recipes) {
      expect(recipe.dietTags).toContain('vegetarian')
    }
  })

  it('adds an over-budget warning when the plan exceeds the budget', async () => {
    const outcome = await generateMealPlan(
      { ...baseRequest, budget: 1 },
      {},
    )
    const body = outcome.body as {
      plan: { estimatedWeeklyCost: number; warnings: string[] }
    }

    expect(body.plan.estimatedWeeklyCost).toBeGreaterThan(1)
    expect(body.plan.warnings.join(' ')).toContain('over the RM 1.00')
  })

  it('never mixes estimated cost with a non-MYR currency', async () => {
    const outcome = await generateMealPlan(baseRequest, {})
    const body = outcome.body as {
      plan: { currency: string; estimatedWeeklyCost: number }
    }

    expect(body.plan.currency).toBe('MYR')
    expect(Number.isFinite(body.plan.estimatedWeeklyCost)).toBe(true)
  })

  it('only proposes equipment-compatible recipes to a stove-less student', async () => {
    const outcome = await generateMealPlan(
      { ...baseRequest, equipment: ['rice-cooker', 'microwave'] },
      {},
    )
    const body = outcome.body as {
      source: string
      plan: { recipes: Array<{ recipeId: string }> }
    }

    expect(body.source).toBe('fallback')
    expect(body.plan.recipes.length).toBeGreaterThan(0)
    for (const recipe of body.plan.recipes) {
      const libraryRecipe = FALLBACK_RECIPES.find((candidate) =>
        recipe.recipeId.startsWith(`${candidate.id}-plan-`),
      )
      expect(libraryRecipe, recipe.recipeId).toBeDefined()
      const required = libraryRecipe?.equipment ?? ['stove']
      for (const item of required) {
        expect(
          ['rice-cooker', 'microwave'],
          `${recipe.recipeId}: ${item}`,
        ).toContain(item)
      }
    }
  })
})

describe('generateMealPlan — equipment constraints (Phase 6)', () => {
  it('warns honestly that AI recipes cannot be equipment-verified', async () => {
    const outcome = await generateMealPlan(
      { ...baseRequest, equipment: ['rice-cooker'] },
      env,
      { fetchImpl: () => Promise.resolve(geminiHttpOk(geminiPlanPayload())) },
    )
    const body = outcome.body as {
      source: string
      plan: { warnings: string[] }
    }

    expect(outcome.status).toBe(200)
    expect(body.source).toBe('gemini')
    expect(body.plan.warnings.join(' ')).toContain('cannot verify AI cooking methods')
  })

  it('adds no equipment warning for a stove-only student', async () => {
    const outcome = await generateMealPlan(
      { ...baseRequest, equipment: ['stove'] },
      env,
      { fetchImpl: () => Promise.resolve(geminiHttpOk(geminiPlanPayload())) },
    )
    const body = outcome.body as { plan: { warnings: string[] } }

    expect(outcome.status).toBe(200)
    expect(body.plan.warnings.join(' ')).not.toContain('equipment')
  })

  it('adds no equipment warning when no equipment was provided', async () => {
    const outcome = await generateMealPlan(baseRequest, env, {
      fetchImpl: () => Promise.resolve(geminiHttpOk(geminiPlanPayload())),
    })
    const body = outcome.body as { plan: { warnings: string[] } }

    expect(outcome.status).toBe(200)
    expect(body.plan.warnings.join(' ')).not.toContain('equipment')
  })
})

describe('generateMealPlan — photograph resolution is disabled', () => {
  /**
   * Recipe photography was removed entirely (2026-12): no runtime
   * TheMealDB/Pexels resolution and no local dish library. Plan recipe
   * cards carry no images at all.
   */
  it('never calls a photo provider', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(geminiHttpOk(geminiPlanPayload())))

    const outcome = await generateMealPlan(
      baseRequest,
      env,
      { fetchImpl: fetchMock as unknown as typeof fetch },
    )
    const body = outcome.body as { plan: { recipes: unknown[] } }

    expect(body.plan.recipes).toHaveLength(1)
    const urls = (fetchMock.mock.calls as unknown as Array<[string]>).map(([url]) => url)
    expect(urls.some((url) => url.includes('themealdb.com'))).toBe(false)
    expect(urls.some((url) => url.includes('api.pexels.com'))).toBe(false)
  })
})
