import { beforeEach, describe, expect, it } from 'vitest'

import {
  deleteFoodLog,
  loadFoodLogs,
  loadNutritionGoal,
  logManualFood,
  logRecipeMeal,
  saveNutritionGoal,
  targetsFromGoal,
} from '@/services/nutrition-service'
import { createEmptyGuestData, writeGuestData } from '@/services/guest-storage'
import type { RecipeRecord } from '@/types/recipe'

function fixtureRecipe(overrides: Partial<RecipeRecord> = {}): RecipeRecord {
  return {
    id: 'recipe-under-test',
    title: 'Planned Recipe',
    description: 'For the nutrition test.',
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

function readStored(): { foodLogs: unknown[]; nutritionGoals: unknown[] } {
  return JSON.parse(window.localStorage.getItem('bitewise_guest_v1') ?? '{}')
}

describe('nutrition goal persistence (guest mode)', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('saves the single active goal with computed targets and the profile', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)

    const goal = await saveNutritionGoal({ user: null, guestData }, {
      profile: {
        sex: 'male',
        age: 30,
        heightCm: 170,
        weightKg: 70,
        activityLevel: 'sedentary',
        goal: 'maintain',
      },
    })

    // BMR 1618 × 1.2 → 1942 kcal, protein 97 g, carbs 243 g, fat 65 g.
    expect(goal.dailyCalories).toBe(1942)
    expect(goal.dailyProtein).toBe(97)
    expect(goal.dailyCarbs).toBe(243)
    expect(goal.dailyFat).toBe(65)
    expect(goal.profile?.sex).toBe('male')

    const stored = readStored()
    expect(stored.nutritionGoals).toHaveLength(1)
  })

  it('replaces the existing goal instead of duplicating it', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)

    await saveNutritionGoal({ user: null, guestData }, {
      profile: {
        sex: 'female',
        age: 28,
        heightCm: 160,
        weightKg: 55,
        activityLevel: 'moderate',
        goal: 'maintain',
      },
    })
    const updated = await saveNutritionGoal({ user: null, guestData }, {
      profile: {
        sex: 'female',
        age: 28,
        heightCm: 160,
        weightKg: 55,
        activityLevel: 'moderate',
        goal: 'lose',
      },
    })

    const stored = readStored()
    expect(stored.nutritionGoals).toHaveLength(1)
    expect(updated.dailyCalories).toBeGreaterThan(0)

    const loaded = await loadNutritionGoal({ user: null, guestData })
    expect(loaded?.id).toBe('primary-goal')
    // lose multiplier applied: 1936 × 0.85 → 1646
    expect(loaded?.dailyCalories).toBe(1646)
  })

  it('rejects saving when there is no active session', async () => {
    await expect(
      saveNutritionGoal({ user: null, guestData: null }, {
        profile: {
          sex: 'male',
          age: 30,
          heightCm: 170,
          weightKg: 70,
          activityLevel: 'sedentary',
          goal: 'maintain',
        },
      }),
    ).rejects.toThrow('No active session')
  })

  it('targetsFromGoal keeps stored numbers and derives the rest of the profile', () => {
    const targets = targetsFromGoal(null)
    expect(targets).toBeNull()

    const fromGoal = targetsFromGoal({
      id: 'primary-goal',
      ownerId: '',
      dailyCalories: 1800,
      dailyProtein: 90,
      dailyCarbs: 200,
      dailyFat: 60,
      startDate: '2026-12-01',
      endDate: null,
      profile: {
        sex: 'female',
        age: 30,
        heightCm: 165,
        weightKg: 60,
        activityLevel: 'light',
        goal: 'maintain',
      },
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    })
    expect(fromGoal?.calories).toBe(1800)
    expect(fromGoal?.proteinGrams).toBe(90)
    expect(fromGoal?.bmr).toBeGreaterThan(0)
  })
})

describe('manual food logging (guest mode)', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('computes catalogue nutrition and persists the log', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)

    const result = await logManualFood({ user: null, guestData }, {
      date: '2026-12-02',
      mealSlot: 'breakfast',
      foodId: 'egg',
      quantity: 2,
      unit: 'piece',
    })

    expect(result.status).toBe('created')
    expect(result.log?.calories).toBe(143)
    expect(result.log?.description).toBe('Egg (2 piece)')
    expect(result.log?.source).toBe('manual')
    expect(result.log?.recipeId).toBeNull()

    const stored = readStored()
    expect(stored.foodLogs).toHaveLength(1)
  })

  it('rejects food that is not in the catalogue', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)

    const result = await logManualFood({ user: null, guestData }, {
      date: '2026-12-02',
      mealSlot: 'lunch',
      foodId: 'unicorn meat',
      quantity: 100,
      unit: 'g',
    })

    expect(result.status).toBe('unknown-food')
    expect(readStored().foodLogs).toHaveLength(0)
  })

  it('rejects logging without an active session', async () => {
    await expect(
      logManualFood({ user: null, guestData: null }, {
        date: '2026-12-02',
        mealSlot: 'lunch',
        foodId: 'egg',
        quantity: 2,
        unit: 'piece',
      }),
    ).rejects.toThrow('No active session')
  })
})

describe('meal confirmation and duplicate prevention (guest mode)', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('logs a confirmed meal scaled by the portions eaten', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)
    const recipe = fixtureRecipe()

    const result = await logRecipeMeal({ user: null, guestData }, {
      date: '2026-12-02',
      mealSlot: 'dinner',
      recipe: {
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        servingsPerRecipe: recipe.servings,
        perServing: {
          calories: recipe.calories,
          protein: recipe.protein,
          carbs: recipe.carbs,
          fat: recipe.fat,
        },
      },
      portions: 2,
    })

    expect(result.status).toBe('created')
    expect(result.log?.calories).toBe(600)
    expect(result.log?.protein).toBe(20)
    expect(result.log?.source).toBe('recipe')
    expect(result.log?.description).toBe('Planned Recipe (2 servings)')
  })

  it('prevents the same meal from being logged twice', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)
    const recipe = fixtureRecipe()
    const store = { user: null, guestData }
    const input = {
      date: '2026-12-02',
      mealSlot: 'dinner' as const,
      recipe: {
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        servingsPerRecipe: recipe.servings,
        perServing: {
          calories: recipe.calories,
          protein: recipe.protein,
          carbs: recipe.carbs,
          fat: recipe.fat,
        },
      },
      portions: 1,
    }

    const first = await logRecipeMeal(store, input)
    const second = await logRecipeMeal(store, input)

    expect(first.status).toBe('created')
    expect(second.status).toBe('duplicate')
    expect(second.log?.id).toBe(first.log?.id)
    expect(readStored().foodLogs).toHaveLength(1)
  })

  it('allows the same recipe in a different slot or on another day', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)
    const recipe = fixtureRecipe()
    const store = { user: null, guestData }
    const base = {
      recipe: {
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        servingsPerRecipe: recipe.servings,
        perServing: {
          calories: recipe.calories,
          protein: recipe.protein,
          carbs: recipe.carbs,
          fat: recipe.fat,
        },
      },
      portions: 1,
    }

    await logRecipeMeal(store, { ...base, date: '2026-12-02', mealSlot: 'dinner' })
    const otherSlot = await logRecipeMeal(store, { ...base, date: '2026-12-02', mealSlot: 'lunch' })
    const otherDay = await logRecipeMeal(store, { ...base, date: '2026-12-03', mealSlot: 'dinner' })

    expect(otherSlot.status).toBe('created')
    expect(otherDay.status).toBe('created')
    expect(readStored().foodLogs).toHaveLength(3)
  })
})

describe('food log loading and deletion (guest mode)', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('filters logs by the requested date range, newest first', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)
    const store = { user: null, guestData }
    const recipe = fixtureRecipe()
    const base = {
      recipe: {
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        servingsPerRecipe: recipe.servings,
        perServing: {
          calories: recipe.calories,
          protein: recipe.protein,
          carbs: recipe.carbs,
          fat: recipe.fat,
        },
      },
      portions: 1,
    }

    await logManualFood(store, {
      date: '2026-12-01',
      mealSlot: 'lunch',
      foodId: 'egg',
      quantity: 1,
      unit: 'piece',
    })
    await logRecipeMeal(store, { ...base, date: '2026-12-03', mealSlot: 'dinner' })
    await logRecipeMeal(store, { ...base, date: '2026-12-05', mealSlot: 'dinner' })

    const logs = await loadFoodLogs(store, '2026-12-02', '2026-12-31')
    expect(logs).toHaveLength(2)
    expect(logs[0].date).toBe('2026-12-05')
    expect(logs[1].date).toBe('2026-12-03')
  })

  it('deletes a food log entry', async () => {
    const guestData = createEmptyGuestData()
    writeGuestData(guestData)
    const store = { user: null, guestData }

    const created = await logManualFood(store, {
      date: '2026-12-02',
      mealSlot: 'lunch',
      foodId: 'egg',
      quantity: 1,
      unit: 'piece',
    })
    expect(created.log).not.toBeNull()

    await deleteFoodLog(store, created.log!.id)
    expect(readStored().foodLogs).toHaveLength(0)
  })
})
