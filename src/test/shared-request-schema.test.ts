import { describe, expect, it } from 'vitest'

import {
  mealPlanGenerateRequestSchema,
  recipeGenerateRequestSchema,
  toFieldDetails,
} from '@shared/request-schema'

const validRequest = {
  availableIngredients: ['egg', 'rice'],
  purchasableIngredients: [],
  allergies: [],
  dietaryPreferences: [],
  cuisine: 'any',
  fitnessGoal: 'balanced_eating',
  maxCookingMinutes: 30,
  servings: 2,
}

describe('recipeGenerateRequestSchema', () => {
  it('accepts a valid request', () => {
    const result = recipeGenerateRequestSchema.safeParse(validRequest)
    expect(result.success).toBe(true)
  })

  it('rejects an empty available ingredients list', () => {
    const result = recipeGenerateRequestSchema.safeParse({
      ...validRequest,
      availableIngredients: [],
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      const details = toFieldDetails(result.error)
      expect(details[0].field).toBe('availableIngredients')
    }
  })

  it('rejects missing available ingredients', () => {
    const withoutIngredients = { ...validRequest } as Partial<typeof validRequest>
    delete withoutIngredients.availableIngredients
    const result = recipeGenerateRequestSchema.safeParse(withoutIngredients)
    expect(result.success).toBe(false)
  })

  it('rejects unknown allergies', () => {
    const result = recipeGenerateRequestSchema.safeParse({
      ...validRequest,
      allergies: ['latex'],
    })
    expect(result.success).toBe(false)
  })

  it('rejects unknown cuisines and goals', () => {
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, cuisine: 'martian' }).success,
    ).toBe(false)
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, fitnessGoal: 'get_huge' }).success,
    ).toBe(false)
  })

  it('rejects out-of-range servings', () => {
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, servings: 0 }).success,
    ).toBe(false)
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, servings: 13 }).success,
    ).toBe(false)
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, servings: 2.5 }).success,
    ).toBe(false)
  })

  it('rejects cooking times outside the options', () => {
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, maxCookingMinutes: 22 }).success,
    ).toBe(false)
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, maxCookingMinutes: 500 }).success,
    ).toBe(false)
  })

  it('rejects ingredient names with unsupported characters', () => {
    const result = recipeGenerateRequestSchema.safeParse({
      ...validRequest,
      availableIngredients: ['egg<script>alert(1)</script>'],
    })
    expect(result.success).toBe(false)
  })

  it('rejects too many ingredients', () => {
    const result = recipeGenerateRequestSchema.safeParse({
      ...validRequest,
      availableIngredients: Array.from({ length: 31 }, (_, i) => `ingredient ${i}`),
    })
    expect(result.success).toBe(false)
  })

  it('defaults country and currency when omitted', () => {
    const result = recipeGenerateRequestSchema.parse(validRequest)
    expect(result.country).toBe('MY')
    expect(result.currency).toBe('MYR')
  })

  it('accepts an optional bounded seed', () => {
    expect(recipeGenerateRequestSchema.safeParse({ ...validRequest, seed: 5 }).success).toBe(true)
    expect(recipeGenerateRequestSchema.safeParse({ ...validRequest, seed: 5000 }).success).toBe(
      false,
    )
  })

  it('accepts weight_gain and rejects the removed heart_health goal', () => {
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, fitnessGoal: 'weight_gain' })
        .success,
    ).toBe(true)
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, fitnessGoal: 'heart_health' })
        .success,
    ).toBe(false)
  })

  it('accepts African cuisine', () => {
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, cuisine: 'african' }).success,
    ).toBe(true)
  })

  it('defaults customAllergies to an empty list when omitted', () => {
    const parsed = recipeGenerateRequestSchema.parse(validRequest)
    expect(parsed.customAllergies).toEqual([])
  })

  it('accepts clean free-text custom allergies', () => {
    const result = recipeGenerateRequestSchema.safeParse({
      ...validRequest,
      customAllergies: ['banana', 'avocado'],
    })
    expect(result.success).toBe(true)
  })

  it('rejects custom allergies with unsupported characters or excessive length', () => {
    expect(
      recipeGenerateRequestSchema.safeParse({
        ...validRequest,
        customAllergies: ['banana<script>'],
      }).success,
    ).toBe(false)
    expect(
      recipeGenerateRequestSchema.safeParse({
        ...validRequest,
        customAllergies: ['a'.repeat(41)],
      }).success,
    ).toBe(false)
  })

  it('rejects more than ten custom allergies', () => {
    const result = recipeGenerateRequestSchema.safeParse({
      ...validRequest,
      customAllergies: Array.from({ length: 11 }, (_, i) => `allergy ${i}`),
    })
    expect(result.success).toBe(false)
  })

  it('defaults recipeCount to one when omitted (pre-existing clients)', () => {
    const parsed = recipeGenerateRequestSchema.parse(validRequest)
    expect(parsed.recipeCount).toBe(1)
  })

  it('accepts a recipeCount between one and ten and rejects anything else (2026-12-05 custom count)', () => {
    expect(recipeGenerateRequestSchema.safeParse({ ...validRequest, recipeCount: 1 }).success).toBe(true)
    expect(recipeGenerateRequestSchema.safeParse({ ...validRequest, recipeCount: 4 }).success).toBe(true)
    expect(recipeGenerateRequestSchema.safeParse({ ...validRequest, recipeCount: 10 }).success).toBe(true)
    expect(recipeGenerateRequestSchema.safeParse({ ...validRequest, recipeCount: 0 }).success).toBe(false)
    expect(recipeGenerateRequestSchema.safeParse({ ...validRequest, recipeCount: 11 }).success).toBe(false)
    expect(recipeGenerateRequestSchema.safeParse({ ...validRequest, recipeCount: 2.5 }).success).toBe(false)
  })

  it('accepts a clean optional dish name', () => {
    const result = recipeGenerateRequestSchema.safeParse({
      ...validRequest,
      dishName: "Aglio e Olio, Tom Yum (Vegan-style)",
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.dishName).toBe("Aglio e Olio, Tom Yum (Vegan-style)")
    }
  })

  it('trims a whitespace-padded dish name', () => {
    const result = recipeGenerateRequestSchema.parse({
      ...validRequest,
      dishName: '  nasi lemak  ',
    })
    expect(result.dishName).toBe('nasi lemak')
  })

  it('rejects dish names with unsupported characters or excessive length', () => {
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, dishName: 'nasi <lemak>' }).success,
    ).toBe(false)
    expect(
      recipeGenerateRequestSchema.safeParse({
        ...validRequest,
        dishName: 'a'.repeat(81),
      }).success,
    ).toBe(false)
    expect(
      recipeGenerateRequestSchema.safeParse({ ...validRequest, dishName: '   ' }).success,
    ).toBe(false)
  })
})

const validMealPlanRequest = {
  startDate: '2026-12-07',
  days: 7,
  budget: 150,
  servings: 2,
  goal: 'balanced_eating',
  cuisine: 'any',
  allergies: [],
  mealsPerDay: 3,
  dietaryPreferences: [],
}

describe('mealPlanGenerateRequestSchema', () => {
  it('accepts a valid weekly request and defaults MYR/MY', () => {
    const result = mealPlanGenerateRequestSchema.safeParse(validMealPlanRequest)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.currency).toBe('MYR')
      expect(result.data.country).toBe('MY')
    }
  })

  it('rejects real-calendar-date violations', () => {
    expect(
      mealPlanGenerateRequestSchema.safeParse({
        ...validMealPlanRequest,
        startDate: '2026-02-30',
      }).success,
    ).toBe(false)
    expect(
      mealPlanGenerateRequestSchema.safeParse({
        ...validMealPlanRequest,
        startDate: '07-12-2026',
      }).success,
    ).toBe(false)
  })

  it('rejects durations outside one to seven days', () => {
    expect(
      mealPlanGenerateRequestSchema.safeParse({ ...validMealPlanRequest, days: 0 }).success,
    ).toBe(false)
    expect(
      mealPlanGenerateRequestSchema.safeParse({ ...validMealPlanRequest, days: 8 }).success,
    ).toBe(false)
  })

  it('rejects out-of-range budgets and servings', () => {
    expect(
      mealPlanGenerateRequestSchema.safeParse({ ...validMealPlanRequest, budget: 0 }).success,
    ).toBe(false)
    expect(
      mealPlanGenerateRequestSchema.safeParse({ ...validMealPlanRequest, servings: 0 }).success,
    ).toBe(false)
    expect(
      mealPlanGenerateRequestSchema.safeParse({ ...validMealPlanRequest, mealsPerDay: 5 })
        .success,
    ).toBe(false)
  })

  it('rejects unknown allergies, cuisines, goals and diets', () => {
    expect(
      mealPlanGenerateRequestSchema.safeParse({
        ...validMealPlanRequest,
        allergies: ['latex'],
      }).success,
    ).toBe(false)
    expect(
      mealPlanGenerateRequestSchema.safeParse({
        ...validMealPlanRequest,
        cuisine: 'martian',
      }).success,
    ).toBe(false)
    expect(
      mealPlanGenerateRequestSchema.safeParse({
        ...validMealPlanRequest,
        goal: 'get_huge',
      }).success,
    ).toBe(false)
    expect(
      mealPlanGenerateRequestSchema.safeParse({
        ...validMealPlanRequest,
        dietaryPreferences: ['carnivore'],
      }).success,
    ).toBe(false)
  })

  it('only accepts MYR and MY for now', () => {
    expect(
      mealPlanGenerateRequestSchema.safeParse({
        ...validMealPlanRequest,
        currency: 'USD',
      }).success,
    ).toBe(false)
    expect(
      mealPlanGenerateRequestSchema.safeParse({
        ...validMealPlanRequest,
        country: 'US',
      }).success,
    ).toBe(false)
  })

  it('defaults customAllergies and customEquipment to empty lists', () => {
    const parsed = mealPlanGenerateRequestSchema.parse(validMealPlanRequest)
    expect(parsed.customAllergies).toEqual([])
    expect(parsed.customEquipment).toEqual([])
  })

  it('accepts clean free-text custom allergies and equipment', () => {
    const result = mealPlanGenerateRequestSchema.safeParse({
      ...validMealPlanRequest,
      customAllergies: ['banana'],
      customEquipment: ['toaster oven', "blender (hand-held)"],
    })
    expect(result.success).toBe(true)
  })

  it('rejects junk custom allergies and equipment', () => {
    expect(
      mealPlanGenerateRequestSchema.safeParse({
        ...validMealPlanRequest,
        customAllergies: ['banana<script>'],
      }).success,
    ).toBe(false)
    expect(
      mealPlanGenerateRequestSchema.safeParse({
        ...validMealPlanRequest,
        customEquipment: ['oven!'],
      }).success,
    ).toBe(false)
  })

  it('rejects more than eight custom equipment items', () => {
    const result = mealPlanGenerateRequestSchema.safeParse({
      ...validMealPlanRequest,
      customEquipment: Array.from({ length: 9 }, (_, i) => `appliance ${i}`),
    })
    expect(result.success).toBe(false)
  })
})
