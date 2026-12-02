import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createEmptyGuestData,
  writeGuestData,
} from '@/services/guest-storage'
import { loadRecipes, removeRecipe, saveRecipe } from '@/services/recipe-store'
import type { RecipeRecord } from '@/types/recipe'

function fixtureRecipe(overrides: Partial<RecipeRecord> = {}): RecipeRecord {
  return {
    id: 'fallback-test-1-s0',
    title: 'Test Recipe',
    description: 'A saved test recipe.',
    ingredients: [{ name: 'Egg', quantity: 2, unit: 'piece' }],
    steps: ['Beat.', 'Cook.', 'Serve.'],
    servings: 2,
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    source: 'fallback',
    estimatedCost: 1.8,
    calories: 345,
    protein: 9.8,
    carbs: 61,
    fat: 5.1,
    cuisine: 'Malaysian',
    dietTags: ['balanced'],
    allergens: ['Egg'],
    warnings: [],
    costPerServing: 0.9,
    generatedAt: '2026-12-02T00:00:00.000Z',
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
    ...overrides,
  }
}

describe('recipe-store (guest mode)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
  })

  it('saves a recipe into guest storage', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)

    await saveRecipe({ user: null, guestData }, fixtureRecipe())

    const stored = JSON.parse(
      window.localStorage.getItem('bitewise_guest_v1') ?? '{}',
    )
    expect(stored.recipes).toHaveLength(1)
    expect(stored.recipes[0].title).toBe('Test Recipe')
  })

  it('prepends newer recipes and replaces by id', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)

    await saveRecipe({ user: null, guestData }, fixtureRecipe({ id: 'recipe-a' }))
    await saveRecipe({ user: null, guestData }, fixtureRecipe({ id: 'recipe-b' }))
    await saveRecipe(
      { user: null, guestData },
      fixtureRecipe({ id: 'recipe-a', title: 'Updated A' }),
    )

    const recipes = await loadRecipes({ user: null, guestData })
    expect(recipes).toHaveLength(2)
    expect(recipes[0].title).toBe('Updated A')
    expect(recipes[0].id).toBe('recipe-a')
  })

  it('loads saved recipes from guest storage', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)
    await saveRecipe({ user: null, guestData }, fixtureRecipe())

    const recipes = await loadRecipes({ user: null, guestData })
    expect(recipes).toHaveLength(1)
    expect(recipes[0].calories).toBe(345)
    expect(recipes[0].source).toBe('fallback')
  })

  it('removes a saved recipe', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)
    await saveRecipe({ user: null, guestData }, fixtureRecipe())

    await removeRecipe({ user: null, guestData }, 'fallback-test-1-s0')

    const recipes = await loadRecipes({ user: null, guestData })
    expect(recipes).toHaveLength(0)
  })

  it('returns an empty list when there is no session', async () => {
    const recipes = await loadRecipes({ user: null, guestData: null })
    expect(recipes).toEqual([])
  })

  it('round-trips substitution records through guest storage', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)

    const recipe = fixtureRecipe({
      ingredients: [{ name: 'quail eggs', quantity: 4, unit: 'piece' }],
      substitutions: [
        {
          from: 'quail eggs',
          to: 'Egg',
          role: 'protein',
          quantity: 2,
          unit: 'piece',
          at: '2026-12-02T10:00:00.000Z',
        },
      ],
    })
    await saveRecipe({ user: null, guestData }, recipe)

    const loaded = await loadRecipes({ user: null, guestData })
    expect(loaded[0].substitutions).toEqual([
      {
        from: 'quail eggs',
        to: 'Egg',
        role: 'protein',
        quantity: 2,
        unit: 'piece',
        at: '2026-12-02T10:00:00.000Z',
      },
    ])
  })

  it('defaults a missing substitutions field to an empty list', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)
    await saveRecipe({ user: null, guestData }, fixtureRecipe())

    // Simulate a pre-Phase-6-C payload written before the field existed.
    const stored = JSON.parse(
      window.localStorage.getItem('bitewise_guest_v1') ?? '{}',
    )
    delete stored.recipes[0].substitutions
    window.localStorage.setItem('bitewise_guest_v1', JSON.stringify(stored))

    const loaded = await loadRecipes({ user: null, guestData })
    expect(loaded[0].substitutions).toEqual([])
  })

  it('drops corrupt substitution entries instead of trusting them', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)
    await saveRecipe({ user: null, guestData }, fixtureRecipe())

    const stored = JSON.parse(
      window.localStorage.getItem('bitewise_guest_v1') ?? '{}',
    )
    stored.recipes[0].substitutions = [
      {
        from: 'quail eggs',
        to: 'Egg',
        role: 'protein',
        quantity: 2,
        unit: 'piece',
        at: '2026-12-02T10:00:00.000Z',
      },
      { from: 42, to: 'Egg', role: 'protein', quantity: 2, unit: 'piece', at: 'x' },
      'not-an-object',
      {
        from: 'mystery',
        to: 'Egg',
        role: 'garnish',
        quantity: 1,
        unit: 'piece',
        at: '2026-12-02T10:00:00.000Z',
      },
    ]
    window.localStorage.setItem('bitewise_guest_v1', JSON.stringify(stored))

    const loaded = await loadRecipes({ user: null, guestData })
    expect(loaded[0].substitutions).toEqual([
      {
        from: 'quail eggs',
        to: 'Egg',
        role: 'protein',
        quantity: 2,
        unit: 'piece',
        at: '2026-12-02T10:00:00.000Z',
      },
    ])
  })
})
