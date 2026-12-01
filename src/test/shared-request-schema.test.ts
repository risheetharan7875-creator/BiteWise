import { describe, expect, it } from 'vitest'

import { recipeGenerateRequestSchema, toFieldDetails } from '@shared/request-schema'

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
})
