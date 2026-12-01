import { beforeEach, describe, expect, it, vi } from 'vitest'

import { addRecipeToMealPlan, getWeekStart } from '@/services/meal-planner-service'
import { createEmptyGuestData, writeGuestData } from '@/services/guest-storage'
import type { RecipeRecord } from '@/types/recipe'

function fixtureRecipe(overrides: Partial<RecipeRecord> = {}): RecipeRecord {
  return {
    id: 'recipe-under-test',
    title: 'Planned Recipe',
    description: 'For the planner test.',
    ingredients: [{ name: 'Egg', quantity: 2, unit: 'piece' }],
    steps: ['Step one.', 'Step two.'],
    servings: 2,
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    source: 'fallback',
    estimatedCost: 1.5,
    calories: 300,
    protein: 10,
    carbs: 40,
    fat: 8,
    dietTags: [],
    allergens: [],
    warnings: [],
    costPerServing: 0.75,
    generatedAt: '2026-12-02T00:00:00.000Z',
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
    ...overrides,
  }
}

describe('getWeekStart', () => {
  it('returns the Monday of the week', () => {
    // 2026-12-02 is a Wednesday → Monday is 2026-11-30.
    expect(getWeekStart(new Date('2026-12-02T12:00:00'))).toBe('2026-11-30')
  })

  it('returns the same Monday for a Sunday', () => {
    // 2026-11-29 is a Sunday → Monday is 2026-11-23.
    expect(getWeekStart(new Date('2026-11-29T09:00:00'))).toBe('2026-11-23')
  })
})

describe('addRecipeToMealPlan (guest mode)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
  })

  it('creates a plan and fills the Monday dinner slot first', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)

    const result = await addRecipeToMealPlan({ user: null, guestData }, fixtureRecipe())

    expect(result.ok).toBe(true)
    expect(result.slotLabel).toBe('Monday dinner')

    const stored = JSON.parse(window.localStorage.getItem('bitewise_guest_v1') ?? '{}')
    expect(stored.mealPlans).toHaveLength(1)
    const monday = stored.mealPlans[0].days[0]
    const dinner = monday.meals.find((m: { slot: string }) => m.slot === 'dinner')
    expect(dinner.recipeId).toBe('recipe-under-test')
    expect(dinner.servings).toBe(2)
  })

  it('fills subsequent free slots on repeated adds', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)

    const first = await addRecipeToMealPlan({ user: null, guestData }, fixtureRecipe())
    const second = await addRecipeToMealPlan(
      { user: null, guestData },
      fixtureRecipe({ id: 'recipe-second', title: 'Second' }),
    )

    expect(first.slotLabel).toBe('Monday dinner')
    expect(second.slotLabel).toBe('Tuesday dinner')
  })

  it('reuses the existing plan for the same week', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)

    await addRecipeToMealPlan({ user: null, guestData }, fixtureRecipe())
    await addRecipeToMealPlan({ user: null, guestData }, fixtureRecipe())

    const stored = JSON.parse(window.localStorage.getItem('bitewise_guest_v1') ?? '{}')
    expect(stored.mealPlans).toHaveLength(1)
  })

  it('fails gracefully when there is no guest session', async () => {
    const result = await addRecipeToMealPlan({ user: null, guestData: null }, fixtureRecipe())
    expect(result.ok).toBe(false)
    expect(result.error).toBeDefined()
  })
})
