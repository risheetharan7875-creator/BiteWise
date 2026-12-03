import { describe, expect, it } from 'vitest'

import { checkAllergens, checkCustomAllergens } from '@shared/allergen-check'
import { findIngredientMeta } from '@shared/ingredient-data'

describe('allergen-check', () => {
  describe('findIngredientMeta (alias matching)', () => {
    it('matches canonical ids', () => {
      expect(findIngredientMeta('egg')?.id).toBe('egg')
      expect(findIngredientMeta('white rice')?.id).toBe('white rice')
    })

    it('matches aliases case-insensitively', () => {
      expect(findIngredientMeta('Telur')?.id).toBe('egg')
      expect(findIngredientMeta('Ikan Bilis')?.id).toBe('dried anchovies')
      expect(findIngredientMeta('KANGKUNG')?.id).toBe('water spinach')
    })

    it('matches simple plurals', () => {
      expect(findIngredientMeta('eggs')?.id).toBe('egg')
      expect(findIngredientMeta('tomatoes')?.id).toBe('tomato')
      expect(findIngredientMeta('prawns')?.id).toBe('prawns')
    })

    it('returns null for unknown ingredients', () => {
      expect(findIngredientMeta('dragon fruit')).toBeNull()
      expect(findIngredientMeta('')).toBeNull()
    })

    it('resolves every previously unpriced planner item', () => {
      // Names reported as "not in the catalogue" from a live generated plan.
      expect(findIngredientMeta('chicken pieces')?.id).toBe('chicken thigh')
      expect(findIngredientMeta('frozen roti canai')?.id).toBe('frozen roti canai')
      expect(findIngredientMeta('mung beans')?.id).toBe('mung beans')
      expect(findIngredientMeta('palm sugar')?.id).toBe('palm sugar')
      expect(findIngredientMeta('sambal paste')?.id).toBe('sambal paste')
      expect(findIngredientMeta('shrimp paste')?.id).toBe('shrimp paste')
      expect(findIngredientMeta('water')?.id).toBe('water')
    })

    it('tags the new shellfish- and wheat-containing items conservatively', () => {
      expect(findIngredientMeta('sambal paste')?.allergens).toContain('shellfish')
      expect(findIngredientMeta('shrimp paste')?.allergens).toContain('shellfish')
      expect(findIngredientMeta('frozen roti canai')?.allergens).toContain('wheat')
      expect(findIngredientMeta('frozen roti canai')?.allergens).toContain('milk')
      expect(findIngredientMeta('belacan')?.id).toBe('shrimp paste')
      expect(findIngredientMeta('gula melaka')?.id).toBe('palm sugar')
    })
  })

  describe('checkAllergens', () => {
    it('detects allergens from structured metadata', () => {
      const result = checkAllergens(
        [
          { name: 'egg', quantity: 2, unit: 'piece' },
          { name: 'milk', quantity: 200, unit: 'ml' },
        ],
        [],
      )

      expect(result.presentAllergenLabels).toContain('Egg')
      expect(result.presentAllergenLabels).toContain('Milk & dairy')
      expect(result.conflicts).toEqual([])
    })

    it('flags user allergies that conflict with ingredients', () => {
      const result = checkAllergens(
        [
          { name: 'peanuts', quantity: 30, unit: 'g' },
          { name: 'tofu', quantity: 200, unit: 'g' },
        ],
        ['peanut', 'soy'],
      )

      expect(result.conflicts).toEqual(['peanut', 'soy'])
    })

    it('treats unknown ingredients as unsafe — warning, never silent', () => {
      const result = checkAllergens(
        [{ name: 'mystery berry', quantity: 50, unit: 'g' }],
        [],
      )

      expect(result.hasUnknownIngredients).toBe(true)
      expect(result.warnings.join(' ')).toContain('not in the BiteWise allergen database')
    })

    it('includes the cross-contamination warning when allergens are present', () => {
      const result = checkAllergens([{ name: 'egg', quantity: 1, unit: 'piece' }], [])
      expect(result.warnings.join(' ')).toContain('cross-contamination')
    })

    it('returns no warnings for clean ingredients without user allergies', () => {
      const result = checkAllergens(
        [
          { name: 'white rice', quantity: 150, unit: 'g' },
          { name: 'spinach', quantity: 100, unit: 'g' },
        ],
        [],
      )
      expect(result.warnings).toEqual([])
      expect(result.presentAllergenLabels).toEqual([])
    })

    it('soy sauce carries both soy and wheat allergens', () => {
      const result = checkAllergens([{ name: 'kicap', quantity: 1, unit: 'tbsp' }], [])
      expect(result.presentAllergenLabels).toContain('Soy')
      expect(result.presentAllergenLabels).toContain('Wheat / gluten')
    })
  })

  describe('checkCustomAllergens (free-text allergies)', () => {
    const ingredients = (names: string[]) =>
      names.map((name) => ({ name, quantity: 1, unit: 'g' }))

    it('matches ingredient names case-insensitively', () => {
      expect(checkCustomAllergens(ingredients(['Banana']), ['banana'])).toEqual(['banana'])
    })

    it('matches conservatively by substring — "corn" disqualifies "corn flour"', () => {
      expect(checkCustomAllergens(ingredients(['corn flour', 'egg']), ['corn'])).toEqual([
        'corn',
      ])
    })

    it('returns no conflicts for unrelated terms', () => {
      expect(checkCustomAllergens(ingredients(['egg', 'white rice']), ['banana'])).toEqual([])
    })

    it('checks every custom term independently', () => {
      const conflicts = checkCustomAllergens(
        ingredients(['banana', 'avocado', 'egg']),
        ['banana', 'avocado'],
      )
      expect(conflicts).toEqual(['banana', 'avocado'])
    })

    it('returns empty for an empty custom list', () => {
      expect(checkCustomAllergens(ingredients(['egg']), [])).toEqual([])
    })
  })
})
