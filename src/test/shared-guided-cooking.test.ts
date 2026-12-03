import { describe, expect, it } from 'vitest'

import {
  buildMeasureGuide,
  stepCookingTips,
  stepImpliedMinutes,
  stripStepNumbering,
} from '@shared/guided-cooking'

describe('stepImpliedMinutes', () => {
  it('reads plain minute statements', () => {
    expect(stepImpliedMinutes('Simmer for 20 minutes.')).toBe(20)
    expect(stepImpliedMinutes('Cook 3 mins, stirring.')).toBe(3)
    expect(stepImpliedMinutes('Fry for 1 minute on each side.')).toBe(1)
  })

  it('converts hours to minutes', () => {
    expect(stepImpliedMinutes('Marinate for 1 hour.')).toBe(60)
    expect(stepImpliedMinutes('Rest the dough 2 hrs.')).toBe(120)
  })

  it('rounds decimals up to whole minutes and floors sub-minute values', () => {
    expect(stepImpliedMinutes('Bake for 1.5 hours.')).toBe(90)
    expect(stepImpliedMinutes('Steep for 0.2 minutes.')).toBe(1)
  })

  it('returns null when the step states no time', () => {
    expect(stepImpliedMinutes('Serve immediately.')).toBeNull()
    expect(stepImpliedMinutes('Let it set for 30 seconds.')).toBeNull()
    expect(stepImpliedMinutes('Season with soy sauce.')).toBeNull()
    expect(stepImpliedMinutes('')).toBeNull()
  })

  it('uses the first time mentioned in the step text', () => {
    expect(stepImpliedMinutes('Boil for 2 minutes less than the 10 minutes on the packet.')).toBe(2)
  })
})

describe('stripStepNumbering', () => {
  it('removes a leading numeric prefix that would double the UI counter', () => {
    expect(stripStepNumbering('2. Heat the oil in a pan.')).toBe('Heat the oil in a pan.')
    expect(stripStepNumbering('1) Chop the garlic.')).toBe('Chop the garlic.')
    expect(stripStepNumbering('3: Bake until golden.')).toBe('Bake until golden.')
    expect(stripStepNumbering('Step 4: Serve warm.')).toBe('Serve warm.')
    expect(stripStepNumbering(' 5. Stir the pot.')).toBe('Stir the pot.')
  })

  it('leaves quantities and unnumbered steps untouched', () => {
    expect(stripStepNumbering('2 cups of water')).toBe('2 cups of water')
    expect(stripStepNumbering('Boil 2 eggs for 6 minutes.')).toBe('Boil 2 eggs for 6 minutes.')
    expect(stripStepNumbering('Mince the garlic.')).toBe('Mince the garlic.')
    expect(stripStepNumbering('')).toBe('')
  })
})

describe('stepCookingTips', () => {
  it('matches tips by keyword, case-insensitively', () => {
    const tips = stepCookingTips('Mince the garlic and slice the chili.')
    expect(tips).toHaveLength(2)
    expect(tips[0]).toContain('Chilies can sting')
    expect(tips[1]).toContain('knuckles guide the knife')
  })

  it('caps the number of tips per step', () => {
    // Chop + chili + garlic + boil would match four rules; only two surface.
    const tips = stepCookingTips(
      'Chop the chili, mince the garlic, and boil the water for the noodles.',
    )
    expect(tips.length).toBeLessThanOrEqual(2)
  })

  it('is deterministic — the same wording gives the same tips', () => {
    const step = 'Heat the oil in a wok until shimmering, then stir-fry over high heat.'
    expect(stepCookingTips(step)).toEqual(stepCookingTips(step))
    expect(stepCookingTips(step).length).toBeGreaterThan(0)
  })

  it('returns an empty list (no tip) when no keyword matches', () => {
    expect(stepCookingTips('Serve with extra lime wedges on the side.')).toEqual([])
  })
})

describe('buildMeasureGuide', () => {
  it('builds catalogue conversions for a measured ingredient', () => {
    const guide = buildMeasureGuide([{ name: 'soy sauce', quantity: 1, unit: 'tbsp' }])
    expect(guide).toHaveLength(1)
    expect(guide[0].inCatalogue).toBe(true)
    expect(guide[0].recipeGrams).not.toBeNull()
    expect(guide[0].estimated).toBe(false)
    const units = guide[0].conversions.map((conversion) => conversion.unit)
    // Household measures first.
    expect(units).toEqual(expect.arrayContaining(['tsp', 'tbsp']))
    expect(units.indexOf('tsp')).toBeLessThan(units.indexOf('tbsp'))
    for (const conversion of guide[0].conversions) {
      expect(conversion.gramsPerUnit).toBeGreaterThan(0)
    }
  })

  it('flags unknown ingredients honestly instead of guessing', () => {
    const guide = buildMeasureGuide([{ name: 'quail eggs', quantity: 6, unit: 'piece' }])
    expect(guide[0].inCatalogue).toBe(false)
    expect(guide[0].recipeGrams).toBeNull()
    expect(guide[0].conversions).toEqual([])
  })

  it('marks estimated gram conversions for fuzzy units', () => {
    const guide = buildMeasureGuide([{ name: 'spinach', quantity: 2, unit: 'handful' }])
    // "handful" is not a known unit — the catalogue default is used.
    expect(guide[0].inCatalogue).toBe(true)
    expect(guide[0].estimated).toBe(true)
    expect(guide[0].recipeGrams).not.toBeNull()
  })

  it('converts piece quantities via the catalogue', () => {
    const guide = buildMeasureGuide([{ name: 'egg', quantity: 2, unit: 'piece' }])
    expect(guide[0].inCatalogue).toBe(true)
    // One egg is 50 g in the catalogue.
    expect(guide[0].recipeGrams).toBe(100)
    expect(guide[0].estimated).toBe(false)
    expect(guide[0].conversions.map((c) => c.unit)).toContain('piece')
  })

  it('handles plural and alias ingredient names', () => {
    const guide = buildMeasureGuide([{ name: 'eggs', quantity: 1, unit: 'piece' }])
    expect(guide[0].inCatalogue).toBe(true)
    expect(guide[0].recipeGrams).toBe(50)
  })
})
