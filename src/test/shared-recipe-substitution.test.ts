import { describe, expect, it } from 'vitest'

import {
  SUBSTITUTION_ROLES,
  findPlansUsingRecipe,
  isSubstitutionRole,
  listSubstitutionCandidates,
  substituteIngredient,
  substitutionRoleLabel,
} from '@shared/recipe-substitution'
import { INGREDIENTS } from '@shared/ingredient-data'

describe('recipe substitution (Phase 6 C)', () => {
  describe('role registry', () => {
    it('offers exactly the nine catalogue categories as roles', () => {
      expect(SUBSTITUTION_ROLES.map((role) => role.id).sort()).toEqual([
        'condiment',
        'dairy',
        'fruit',
        'grain',
        'herb',
        'legume',
        'pantry',
        'protein',
        'vegetable',
      ])
    })

    it('recognises valid roles and rejects anything else', () => {
      expect(isSubstitutionRole('protein')).toBe(true)
      expect(isSubstitutionRole('garnish')).toBe(false)
      expect(isSubstitutionRole('')).toBe(false)
    })

    it('labels roles for display', () => {
      expect(substitutionRoleLabel('protein')).toBe('Protein')
      expect(substitutionRoleLabel('legume')).toBe('Legume')
    })
  })

  describe('listSubstitutionCandidates', () => {
    it('returns only items of the picked role, ranked cheapest first', () => {
      const candidates = listSubstitutionCandidates('protein')
      expect(candidates.length).toBeGreaterThan(0)
      for (const candidate of candidates) {
        expect(candidate.category).toBe('protein')
      }
      const prices = candidates.map((candidate) => candidate.pricePer100g)
      expect([...prices].sort((a, b) => a - b)).toEqual(prices)
      // Cheapest known proteins in the catalogue.
      expect(candidates[0].id).toBe('tempeh')
      expect(candidates[1].id).toBe('tofu')
    })

    it('excludes items carrying an allergen the user declared', () => {
      const candidates = listSubstitutionCandidates('protein', ['egg'])
      expect(candidates.map((candidate) => candidate.id)).not.toContain('egg')
      // Without the allergy the item is present.
      expect(
        listSubstitutionCandidates('protein').map((candidate) => candidate.id),
      ).toContain('egg')
    })

    it('excludes non-vegetarian and non-vegan items per the diet preference', () => {
      const vegetarian = listSubstitutionCandidates('protein', [], ['vegetarian'])
      expect(vegetarian.map((candidate) => candidate.id)).not.toContain('chicken breast')

      const vegan = listSubstitutionCandidates('protein', [], ['vegan'])
      expect(vegan.map((candidate) => candidate.id)).not.toContain('chicken breast')
      expect(vegan.map((candidate) => candidate.id)).not.toContain('egg')
      expect(vegan.map((candidate) => candidate.id)).toContain('tofu')
    })

    it('matches the catalogue counts (no item invented or dropped)', () => {
      for (const role of SUBSTITUTION_ROLES) {
        const expected = INGREDIENTS.filter((meta) => meta.category === role.id).length
        expect(listSubstitutionCandidates(role.id).length).toBe(expected)
      }
    })

    it('breaks price ties by display name (deterministic order)', () => {
      const candidates = listSubstitutionCandidates('vegetable')
      const names = candidates.map((candidate) => candidate.displayName)
      // Garlic and red chili both cost RM 2.00 per 100 g — the display name
      // decides, so repeated calls always produce the same order.
      expect(names.indexOf('Garlic')).toBeGreaterThan(-1)
      expect(names.indexOf('Red chili')).toBeGreaterThan(names.indexOf('Garlic'))
      expect(candidates).toEqual(listSubstitutionCandidates('vegetable'))
    })
  })

  describe('substituteIngredient', () => {
    const baseInput = {
      servings: 2,
      ingredientIndex: 0,
      replacementName: 'egg',
      replacementQuantity: 2,
      replacementUnit: 'piece',
      role: 'protein' as const,
      allergies: [] as Array<'egg'>,
      dietaryPreferences: [] as Array<'vegetarian'>,
      at: '2026-12-02T10:00:00.000Z',
    }

    it('replaces the ingredient and recomputes cost, nutrition and allergens from the catalogue', () => {
      const result = substituteIngredient({
        ...baseInput,
        ingredients: [
          { name: 'quail eggs', quantity: 4, unit: 'piece' },
          { name: 'White rice', quantity: 1, unit: 'cup' },
        ],
      })

      expect(result.ok).toBe(true)
      if (!result.ok) {
        return
      }
      // The replacement is the catalogue item with the user's quantity.
      expect(result.ingredients).toEqual([
        { name: 'Egg', quantity: 2, unit: 'piece' },
        { name: 'White rice', quantity: 1, unit: 'cup' },
      ])
      // Hand-computed from the catalogue: egg 2 piece = 100 g, rice 1 cup = 180 g.
      // calories: (143 + 3.6 × 365) / 2 = 400
      expect(result.calories).toBe(400)
      // protein: (12.6 + 3.6 × 7) / 2 = 12.6
      expect(result.protein).toBe(12.6)
      // carbs: (0.7 + 3.6 × 80) / 2 = 72.4 (rounded to 1 decimal)
      expect(result.carbs).toBe(72.4)
      // fat: (9.5 + 3.6 × 0.7) / 2 = 5.4
      expect(result.fat).toBe(5.4)
      // cost: 1.00 (egg) + 1.08 (rice) = 2.08 total, 1.04 per serving.
      expect(result.estimatedCost).toBe(2.08)
      expect(result.costPerServing).toBe(1.04)
      expect(result.allergens).toEqual(['Egg'])
      expect(result.unknownIngredients).toEqual([])

      expect(result.substitution).toEqual({
        from: 'quail eggs',
        to: 'Egg',
        role: 'protein',
        quantity: 2,
        unit: 'piece',
        at: '2026-12-02T10:00:00.000Z',
      })
    })

    it('records the substitution honestly in the warnings', () => {
      const result = substituteIngredient({
        ...baseInput,
        ingredients: [{ name: 'quail eggs', quantity: 4, unit: 'piece' }],
      })
      expect(result.ok).toBe(true)
      if (!result.ok) {
        return
      }
      expect(result.warnings).toContainEqual(
        expect.stringContaining('quail eggs → Egg'),
      )
      expect(
        result.warnings.some((warning) =>
          warning.includes('does not claim the two ingredients are equivalent'),
        ),
      ).toBe(true)
    })

    it('flags ingredients that are still outside the catalogue', () => {
      const result = substituteIngredient({
        ...baseInput,
        ingredients: [
          { name: 'quail eggs', quantity: 4, unit: 'piece' },
          { name: 'dragon fruit', quantity: 100, unit: 'g' },
        ],
      })
      expect(result.ok).toBe(true)
      if (!result.ok) {
        return
      }
      expect(result.unknownIngredients).toEqual(['dragon fruit'])
      expect(result.warnings.some((warning) => warning.includes('not in the BiteWise allergen database'))).toBe(true)
    })

    it('trims the unit before storing it', () => {
      const result = substituteIngredient({
        ...baseInput,
        ingredients: [{ name: 'quail eggs', quantity: 4, unit: 'piece' }],
        replacementUnit: '  piece ',
      })
      expect(result.ok).toBe(true)
      if (!result.ok) {
        return
      }
      expect(result.substitution.unit).toBe('piece')
      expect(result.ingredients[0].unit).toBe('piece')
    })

    it('blocks the replacement when it conflicts with declared allergies', () => {
      const result = substituteIngredient({
        ...baseInput,
        ingredients: [{ name: 'quail eggs', quantity: 4, unit: 'piece' }],
        allergies: ['egg'],
      })
      expect(result.ok).toBe(false)
      if (result.ok) {
        return
      }
      expect(result.reason).toBe('allergen-conflict')
      expect(result.message).toContain('Egg')
      expect(result.message).toContain('blocked')
    })

    it('blocks the replacement when it conflicts with the diet preference', () => {
      const result = substituteIngredient({
        ...baseInput,
        ingredients: [{ name: 'quail eggs', quantity: 4, unit: 'piece' }],
        replacementName: 'chicken breast',
        dietaryPreferences: ['vegetarian'],
      })
      expect(result.ok).toBe(false)
      if (result.ok) {
        return
      }
      expect(result.reason).toBe('diet-conflict')
    })

    it('blocks replacements outside the catalogue instead of guessing', () => {
      const result = substituteIngredient({
        ...baseInput,
        ingredients: [{ name: 'quail eggs', quantity: 4, unit: 'piece' }],
        replacementName: 'unicorn meat',
      })
      expect(result.ok).toBe(false)
      if (result.ok) {
        return
      }
      expect(result.reason).toBe('unknown-replacement')
      expect(result.message).toContain('not in the BiteWise catalogue')
    })

    it('blocks ingredient indexes outside the recipe', () => {
      for (const ingredientIndex of [-1, 5]) {
        const result = substituteIngredient({
          ...baseInput,
          ingredients: [{ name: 'quail eggs', quantity: 4, unit: 'piece' }],
          ingredientIndex,
        })
        expect(result.ok).toBe(false)
        if (!result.ok) {
          expect(result.reason).toBe('invalid-index')
        }
      }
    })

    it('blocks unusable quantities', () => {
      for (const replacementQuantity of [0, -2, Number.NaN]) {
        const result = substituteIngredient({
          ...baseInput,
          ingredients: [{ name: 'quail eggs', quantity: 4, unit: 'piece' }],
          replacementQuantity,
        })
        expect(result.ok).toBe(false)
        if (!result.ok) {
          expect(result.reason).toBe('invalid-quantity')
        }
      }
    })

    it('blocks an empty unit', () => {
      const result = substituteIngredient({
        ...baseInput,
        ingredients: [{ name: 'quail eggs', quantity: 4, unit: 'piece' }],
        replacementUnit: '   ',
      })
      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.reason).toBe('invalid-unit')
      }
    })

    it('uses the current timestamp when none is provided', () => {
      const before = new Date().toISOString()
      const result = substituteIngredient({
        ...baseInput,
        ingredients: [{ name: 'quail eggs', quantity: 4, unit: 'piece' }],
        at: undefined,
      })
      const after = new Date().toISOString()
      expect(result.ok).toBe(true)
      if (!result.ok) {
        return
      }
      expect(result.substitution.at >= before).toBe(true)
      expect(result.substitution.at <= after).toBe(true)
    })
  })

  describe('findPlansUsingRecipe', () => {
    const plans = [
      {
        id: 'plan-a',
        name: 'Week one',
        days: [
          {
            date: '2026-12-01',
            meals: [{ recipeId: 'recipe-1' }, { recipeId: 'recipe-2' }],
          },
          {
            date: '2026-12-02',
            meals: [{ recipeId: 'recipe-1' }, { recipeId: null }],
          },
          {
            date: '2026-12-03',
            meals: [{ recipeId: 'recipe-2' }],
          },
        ],
      },
      {
        id: 'plan-b',
        name: 'Week two',
        days: [
          {
            date: '2026-12-08',
            meals: [{ recipeId: 'recipe-3' }],
          },
        ],
      },
    ]

    it('lists every plan that cooks the recipe, with the dates', () => {
      expect(findPlansUsingRecipe(plans, 'recipe-1')).toEqual([
        { planId: 'plan-a', planName: 'Week one', dates: ['2026-12-01', '2026-12-02'] },
      ])
    })

    it('returns an empty list for recipes no plan uses', () => {
      expect(findPlansUsingRecipe(plans, 'recipe-9')).toEqual([])
    })
  })
})
