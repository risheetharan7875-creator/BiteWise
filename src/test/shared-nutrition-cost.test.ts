import { describe, expect, it } from 'vitest'

import { computeCost } from '@shared/cost'
import { computeNutrition } from '@shared/nutrition'
import { convertToGrams } from '@shared/unit-conversion'

describe('unit-conversion', () => {
  it('converts grams directly', () => {
    expect(convertToGrams({ name: 'tofu', quantity: 250, unit: 'g' })).toEqual({
      meta: expect.anything(),
      grams: 250,
      estimated: false,
    })
  })

  it('converts kilograms', () => {
    expect(convertToGrams({ name: 'white rice', quantity: 1, unit: 'kg' }).grams).toBe(1000)
  })

  it('converts pieces via per-ingredient grams', () => {
    expect(convertToGrams({ name: 'egg', quantity: 2, unit: 'piece' }).grams).toBe(100)
    expect(convertToGrams({ name: 'garlic', quantity: 3, unit: 'clove' }).grams).toBe(9)
  })

  it('converts plural and alias forms of supported units', () => {
    expect(convertToGrams({ name: 'egg', quantity: 2, unit: 'pcs' }).grams).toBe(100)
    expect(convertToGrams({ name: 'egg', quantity: 2, unit: 'each' }).grams).toBe(100)
    expect(convertToGrams({ name: 'tofu', quantity: 250, unit: 'grams' }).grams).toBe(250)
    expect(convertToGrams({ name: 'tofu', quantity: 250, unit: 'gram' }).grams).toBe(250)
  })

  it('converts plural special measures to their singular gram weight', () => {
    // "cloves" resolves to the garlic clove measure (3 g each).
    expect(convertToGrams({ name: 'garlic', quantity: 4, unit: 'cloves' })).toEqual({
      meta: expect.anything(),
      grams: 12,
      estimated: false,
    })
    // "slices" resolves to the bread slice measure (28 g each).
    expect(convertToGrams({ name: 'bread', quantity: 2, unit: 'slice' }).grams).toBe(56)
    expect(convertToGrams({ name: 'bread', quantity: 2, unit: 'slices' }).grams).toBe(56)
  })

  it('converts tablespoon abbreviations as tablespoons, not teaspoons', () => {
    expect(convertToGrams({ name: 'soy sauce', quantity: 1, unit: 'tbs' }).grams).toBe(16)
    expect(convertToGrams({ name: 'soy sauce', quantity: 1, unit: 'tblsp' }).grams).toBe(16)
    expect(convertToGrams({ name: 'soy sauce', quantity: 2, unit: 'tsps' }).grams).toBe(10)
  })

  it('converts cups via per-ingredient grams', () => {
    expect(convertToGrams({ name: 'white rice', quantity: 1, unit: 'cup' }).grams).toBe(180)
  })

  it('converts tablespoons via per-ingredient grams', () => {
    expect(convertToGrams({ name: 'soy sauce', quantity: 1, unit: 'tbsp' }).grams).toBe(16)
    expect(convertToGrams({ name: 'cooking oil', quantity: 1, unit: 'tbsp' }).grams).toBe(14)
  })

  it('converts millilitres of liquids approximately to grams', () => {
    expect(convertToGrams({ name: 'milk', quantity: 250, unit: 'ml' }).grams).toBeCloseTo(250, 0)
  })

  it('falls back to a typical amount for exotic units and flags it', () => {
    const result = convertToGrams({ name: 'tofu', quantity: 1, unit: 'block' })
    expect(result.estimated).toBe(true)
    expect(result.grams).toBeGreaterThan(0)
  })

  it('returns zero grams for unknown ingredients', () => {
    const result = convertToGrams({ name: 'unicorn meat', quantity: 100, unit: 'g' })
    expect(result.meta).toBeNull()
    expect(result.grams).toBe(0)
  })
})

describe('computeNutrition', () => {
  it('sums reference values per serving', () => {
    // 2 eggs (100 g) + 150 g dry rice = 143 + 547.5 = 690.5 kcal total
    const result = computeNutrition(
      [
        { name: 'egg', quantity: 2, unit: 'piece' },
        { name: 'white rice', quantity: 150, unit: 'g' },
      ],
      2,
    )

    expect(result.nutritionPerServing.calories).toBe(345) // 690.5 / 2
    // 100 g egg (12.6 g) + 150 g rice (10.5 g) = 23.1 g protein / 2 servings
    expect(result.nutritionPerServing.protein).toBeCloseTo(11.6, 1)
    expect(result.nutritionPerServing.basis).toBe('reference-data')
    expect(result.unknownIngredients).toEqual([])
  })

  it('flags partial data when an ingredient is unknown', () => {
    const result = computeNutrition(
      [
        { name: 'egg', quantity: 1, unit: 'piece' },
        { name: 'mystery berry', quantity: 50, unit: 'g' },
      ],
      1,
    )

    expect(result.nutritionPerServing.basis).toBe('partial-reference-data')
    expect(result.unknownIngredients).toEqual(['mystery berry'])
  })
})

describe('computeCost', () => {
  it('prices only ingredients that are not already available', () => {
    const result = computeCost(
      [
        { name: 'egg', quantity: 2, unit: 'piece' },
        { name: 'tofu', quantity: 200, unit: 'g' },
      ],
      ['egg'],
      2,
    )

    const egg = result.pricedIngredients.find((i) => i.name === 'Egg')
    const tofu = result.pricedIngredients.find((i) => i.name === 'Firm tofu')

    expect(egg?.isAvailable).toBe(true)
    expect(egg?.estimatedPrice).toBe(0)
    expect(tofu?.isAvailable).toBe(false)
    expect(tofu?.estimatedPrice).toBeGreaterThan(0)
    expect(result.total).toBe(tofu?.estimatedPrice)
  })

  it('splits the total per serving', () => {
    const result = computeCost(
      [{ name: 'tofu', quantity: 300, unit: 'g' }], // 300g * RM0.60/100g = RM1.80
      [],
      3,
    )
    expect(result.total).toBe(1.8)
    expect(result.perServing).toBe(0.6)
  })

  it('lists unknown ingredients without a price', () => {
    const result = computeCost([{ name: 'mystery berry', quantity: 50, unit: 'g' }], [], 1)
    expect(result.unknownIngredients).toEqual(['mystery berry'])
    expect(result.pricedIngredients[0].priceSource).toBeNull()
  })

  it('carries the price source and last-updated metadata', () => {
    const result = computeCost([{ name: 'tofu', quantity: 100, unit: 'g' }], [], 1)
    expect(result.pricedIngredients[0].priceSource).toContain('BiteWise grocery catalogue')
    expect(result.pricedIngredients[0].priceLastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
