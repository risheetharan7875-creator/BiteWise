import { describe, expect, it } from 'vitest'

import {
  findCheaperAlternatives,
  generateGroceryList,
  GROCERY_CATALOGUE,
  USER_PRICE_SOURCE,
} from '@shared/grocery'

function planned(
  id: string,
  servings: number,
  ingredients: Array<{ name: string; quantity: number; unit: string }>,
  baseServings = servings,
) {
  return {
    recipe: { id, title: id, servings: baseServings, ingredients },
    servings,
  }
}

describe('GROCERY_CATALOGUE', () => {
  it('marks every starter price as an estimate in MYR for Malaysia', () => {
    expect(GROCERY_CATALOGUE.length).toBeGreaterThan(0)
    for (const item of GROCERY_CATALOGUE) {
      expect(item.estimated).toBe(true)
      expect(item.currency).toBe('MYR')
      expect(item.country).toBe('MY')
      expect(item.source).toContain('estimate')
      expect(item.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })
})

describe('generateGroceryList', () => {
  it('combines the same catalogue item across recipes in grams', () => {
    const list = generateGroceryList([
      planned('r1', 2, [{ name: 'white rice', quantity: 100, unit: 'g' }]),
      planned('r2', 2, [{ name: 'white rice', quantity: 0.2, unit: 'kg' }]),
    ])

    expect(list.lines).toHaveLength(1)
    const rice = list.lines[0]
    expect(rice.name).toBe('White rice')
    expect(rice.quantity).toBe(300)
    expect(rice.unit).toBe('g')
    expect(rice.recipeIds.sort()).toEqual(['r1', 'r2'])
  })

  it('scales quantities to the planned servings before merging', () => {
    const list = generateGroceryList([
      planned('r1', 4, [{ name: 'white rice', quantity: 100, unit: 'g' }], 2),
    ])

    expect(list.lines[0].quantity).toBe(200)
  })

  it('never sums unknown ingredients with incompatible units', () => {
    const list = generateGroceryList([
      planned('r1', 1, [{ name: 'Saffron threads', quantity: 1, unit: 'g' }]),
      planned('r2', 1, [{ name: 'saffron threads', quantity: 2, unit: 'tbsp' }]),
    ])

    expect(list.lines).toHaveLength(2)
    expect(list.unknownItemCount).toBe(2)
    expect(list.totalEstimatedCost).toBe(0)
    expect(list.warnings.join(' ')).toContain('not in the BiteWise price catalogue')
  })

  it('names the unknown items in the catalogue warning so they are identifiable', () => {
    const list = generateGroceryList([
      planned('r1', 1, [
        { name: 'Saffron threads', quantity: 1, unit: 'g' },
        { name: 'Truffle oil', quantity: 10, unit: 'ml' },
      ]),
    ])

    const warning = list.warnings.join(' ')
    expect(warning).toContain('Saffron threads')
    expect(warning).toContain('Truffle oil')
  })

  it('prices an unknown item from the user own line estimate and includes it in the total', () => {
    const lineKey = 'unknown:saffron threads:tbsp'
    const list = generateGroceryList(
      [planned('r1', 1, [{ name: 'Saffron threads', quantity: 2, unit: 'tbsp' }])],
      {},
      {
        [lineKey]: {
          lineKey,
          estimatedPrice: 30,
          quantity: 2,
          unit: 'tbsp',
          currency: 'MYR',
          source: USER_PRICE_SOURCE,
          updatedAt: '2026-12-02T10:00:00.000Z',
        },
      },
    )

    const line = list.lines[0]
    expect(line.unknown).toBe(true)
    expect(line.userPriced).toBe(true)
    expect(line.estimatedPrice).toBe(30)
    expect(line.priceSource).toBe(USER_PRICE_SOURCE)
    expect(list.totalEstimatedCost).toBe(30)
    expect(list.unknownItemCount).toBe(0)
    expect(list.warnings).toEqual([])
  })

  it('scales the user line price when the planned quantity changes', () => {
    const lineKey = 'unknown:saffron threads:tbsp'
    // Saved RM 15 for 1 tbsp; the plan now needs 2 tbsp (2 servings of a
    // 1-serving recipe).
    const list = generateGroceryList(
      [planned('r1', 2, [{ name: 'Saffron threads', quantity: 1, unit: 'tbsp' }], 1)],
      {},
      {
        [lineKey]: {
          lineKey,
          estimatedPrice: 15,
          quantity: 1,
          unit: 'tbsp',
          currency: 'MYR',
          source: USER_PRICE_SOURCE,
          updatedAt: '2026-12-02T10:00:00.000Z',
        },
      },
    )

    const line = list.lines[0]
    expect(line.quantity).toBe(2)
    expect(line.estimatedPrice).toBe(30)
    expect(list.totalEstimatedCost).toBe(30)
    expect(list.unknownItemCount).toBe(0)
  })

  it('warns only for unknown items the user has not priced', () => {
    const lineKey = 'unknown:truffle oil:ml'
    const list = generateGroceryList(
      [
        planned('r1', 1, [
          { name: 'Saffron threads', quantity: 1, unit: 'g' },
          { name: 'Truffle oil', quantity: 10, unit: 'ml' },
        ]),
      ],
      {},
      {
        [lineKey]: {
          lineKey,
          estimatedPrice: 40,
          quantity: 10,
          unit: 'ml',
          currency: 'MYR',
          source: USER_PRICE_SOURCE,
          updatedAt: '2026-12-02T10:00:00.000Z',
        },
      },
    )

    expect(list.unknownItemCount).toBe(1)
    const warning = list.warnings.join(' ')
    expect(warning).toContain('Saffron threads')
    expect(warning).not.toContain('Truffle oil')
    // The priced unknown item still contributes to the total.
    expect(list.totalEstimatedCost).toBe(40)
  })

  it('merges unknown ingredients only when name and unit match', () => {
    const list = generateGroceryList([
      planned('r1', 1, [{ name: 'Saffron threads', quantity: 1, unit: 'g' }]),
      planned('r2', 1, [{ name: 'saffron  threads', quantity: 2, unit: 'G' }]),
    ])

    expect(list.lines).toHaveLength(1)
    expect(list.lines[0].quantity).toBe(3)
  })

  it('prices catalogue items from the trusted per-100 g estimate', () => {
    const list = generateGroceryList([
      planned('r1', 1, [{ name: 'white rice', quantity: 200, unit: 'g' }]),
    ])

    // White rice is RM 0.60 per 100 g → RM 1.20.
    expect(list.lines[0].estimatedPrice).toBe(1.2)
    expect(list.totalEstimatedCost).toBe(1.2)
    expect(list.lines[0].priceLastUpdated).toBeDefined()
  })

  it('prices every previously unpriced planner item instead of skipping it', () => {
    const list = generateGroceryList([
      planned('r1', 2, [
        { name: 'chicken pieces', quantity: 500, unit: 'g' },
        { name: 'frozen roti canai', quantity: 5, unit: 'piece' },
        { name: 'mung beans', quantity: 1, unit: 'cup' },
        { name: 'palm sugar', quantity: 2, unit: 'tbsp' },
        { name: 'sambal paste', quantity: 3, unit: 'tbsp' },
        { name: 'shrimp paste', quantity: 1, unit: 'tbsp' },
        { name: 'water', quantity: 500, unit: 'ml' },
      ]),
    ])

    expect(list.unknownItemCount).toBe(0)
    expect(list.warnings).toEqual([])
    // Nothing is silently free except water, which genuinely costs nothing.
    const unpriced = list.lines.filter((line) => line.estimatedPrice === 0)
    expect(unpriced.map((line) => line.name)).toEqual(['Water'])
    // Chicken pieces alias resolves to the priced chicken thigh entry.
    const chicken = list.lines.find((line) => line.name === 'Chicken thigh')
    expect(chicken?.estimatedPrice).toBeGreaterThan(0)
    // 5 frozen roti canai pieces at 90 g each → RM 0.90 per 100 g → RM 4.05.
    const roti = list.lines.find((line) => line.name === 'Frozen roti canai')
    expect(roti?.quantity).toBe(450)
    expect(roti?.estimatedPrice).toBe(4.05)
  })

  it('applies a user price override and labels its source', () => {
    const list = generateGroceryList(
      [planned('r1', 1, [{ name: 'white rice', quantity: 100, unit: 'g' }])],
      {
        'white rice': {
          ingredientId: 'white rice',
          pricePer100g: 2,
          currency: 'MYR',
          source: USER_PRICE_SOURCE,
          updatedAt: '2026-12-02T10:00:00.000Z',
        },
      },
    )

    expect(list.lines[0].estimatedPrice).toBe(2)
    expect(list.lines[0].priceSource).toBe(USER_PRICE_SOURCE)
    expect(list.lines[0].priceLastUpdated).toBe('2026-12-02')
  })

  it('returns an empty list when no meals are planned', () => {
    const list = generateGroceryList([])

    expect(list.lines).toEqual([])
    expect(list.totalEstimatedCost).toBe(0)
    expect(list.currency).toBe('MYR')
    expect(list.warnings).toEqual([])
  })
})

describe('findCheaperAlternatives', () => {
  it('only returns cheaper items from the same category', () => {
    const alternatives = findCheaperAlternatives('chicken breast')

    expect(alternatives.length).toBeGreaterThan(0)
    for (const alternative of alternatives) {
      expect(alternative.category).toBe('protein')
      expect(alternative.pricePer100g).toBeLessThan(1.8)
      expect(alternative.savingsPercent).toBeGreaterThan(0)
    }
  })

  it('excludes allergens declared by the user', () => {
    const alternatives = findCheaperAlternatives('chicken breast', ['egg'])

    expect(alternatives.every((alternative) => !alternative.allergens.includes('egg'))).toBe(true)
    expect(alternatives.map((alternative) => alternative.ingredientId)).not.toContain('egg')
  })

  it('respects vegetarian and vegan preferences', () => {
    const vegan = findCheaperAlternatives('chicken breast', [], ['vegan'])

    expect(vegan.map((alternative) => alternative.ingredientId)).not.toContain('egg')
    expect(vegan.map((alternative) => alternative.ingredientId)).not.toContain('chicken thigh')
    expect(vegan.every((alternative) => alternative.allergens !== undefined)).toBe(true)
  })

  it('returns no suggestions for an unknown ingredient', () => {
    expect(findCheaperAlternatives('saffron threads')).toEqual([])
  })
})
