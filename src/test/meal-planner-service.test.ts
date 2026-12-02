import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  addRecipeToMealPlan,
  createEmptyWeekPlan,
  getWeekStart,
  loadMealPlan,
  saveMealPlan,
  updatePlannedMeal,
  updatePlannedServings,
} from '@/services/meal-planner-service'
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

describe('planner slot operations', () => {
  it('creates a seven-day, four-slot empty plan', () => {
    const plan = createEmptyWeekPlan('2026-12-07', 'plan-test')

    expect(plan.days).toHaveLength(7)
    expect(plan.days[0].date).toBe('2026-12-07')
    expect(plan.days[6].date).toBe('2026-12-13')
    expect(plan.days[0].meals.map((meal) => meal.slot)).toEqual([
      'breakfast',
      'lunch',
      'dinner',
      'snack',
    ])
    expect(plan.days.every((day) => day.meals.every((meal) => meal.recipeId === null))).toBe(true)
  })

  it('adds, replaces and removes a meal without mutating the original plan', () => {
    const plan = createEmptyWeekPlan('2026-12-07', 'plan-test')
    const added = updatePlannedMeal(plan, '2026-12-08', 'dinner', 'recipe-a', 3)
    const replaced = updatePlannedMeal(added, '2026-12-08', 'dinner', 'recipe-b', 2)
    const removed = updatePlannedMeal(replaced, '2026-12-08', 'dinner', null, 1)

    expect(plan.days[1].meals[2].recipeId).toBeNull()
    expect(added.days[1].meals[2].recipeId).toBe('recipe-a')
    expect(added.days[1].meals[2].servings).toBe(3)
    expect(replaced.days[1].meals[2].recipeId).toBe('recipe-b')
    expect(removed.days[1].meals[2].recipeId).toBeNull()
  })

  it('changes servings for an existing meal and keeps the recipe', () => {
    const plan = updatePlannedMeal(
      createEmptyWeekPlan('2026-12-07', 'plan-test'),
      '2026-12-07',
      'breakfast',
      'recipe-a',
      2,
    )
    const adjusted = updatePlannedServings(plan, '2026-12-07', 'breakfast', 5)

    expect(adjusted.days[0].meals[0].recipeId).toBe('recipe-a')
    expect(adjusted.days[0].meals[0].servings).toBe(5)
  })

  it('never stores fewer than one serving', () => {
    const plan = updatePlannedMeal(
      createEmptyWeekPlan('2026-12-07', 'plan-test'),
      '2026-12-07',
      'snack',
      'recipe-a',
      0,
    )

    expect(plan.days[0].meals[3].servings).toBe(1)
  })
})

describe('meal-plan persistence (guest mode)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
  })

  it('saves and reloads a plan after a refresh', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)
    const updated = updatePlannedMeal(
      createEmptyWeekPlan('2026-12-07', 'plan-2026-12-07'),
      '2026-12-09',
      'lunch',
      'recipe-a',
      4,
    )

    await saveMealPlan({ user: null, guestData }, updated)
    const reloaded = await loadMealPlan({ user: null, guestData: null }, '2026-12-07')

    expect(reloaded).not.toBeNull()
    expect(reloaded?.days[2].meals[1].recipeId).toBe('recipe-a')
    expect(reloaded?.days[2].meals[1].servings).toBe(4)
  })

  it('re-reads localStorage instead of trusting a stale guestData copy', async () => {
    const stale = createEmptyGuestData()
    writeGuestData(createEmptyGuestData())

    const plan = createEmptyWeekPlan('2026-12-07', 'plan-2026-12-07')
    await saveMealPlan({ user: null, guestData: stale }, plan)

    const stored = JSON.parse(window.localStorage.getItem('bitewise_guest_v1') ?? '{}')
    expect(stored.mealPlans).toHaveLength(1)
  })

  it('replaces a different plan id for the same week instead of duplicating it', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)

    await saveMealPlan(
      { user: null, guestData },
      createEmptyWeekPlan('2026-12-07', 'plan-generated-one'),
    )
    await saveMealPlan(
      { user: null, guestData },
      createEmptyWeekPlan('2026-12-07', 'plan-generated-two'),
    )

    const stored = JSON.parse(window.localStorage.getItem('bitewise_guest_v1') ?? '{}')
    expect(stored.mealPlans).toHaveLength(1)
    expect(stored.mealPlans[0].id).toBe('plan-generated-two')
  })

  it('throws when there is no active guest session', async () => {
    await expect(
      saveMealPlan(
        { user: null, guestData: null },
        createEmptyWeekPlan('2026-12-07', 'plan-2026-12-07'),
      ),
    ).rejects.toThrow('No active session')
  })
})
