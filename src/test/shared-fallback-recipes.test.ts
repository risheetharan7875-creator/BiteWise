import { describe, expect, it } from 'vitest'

import {
  FALLBACK_RECIPES,
  scaleFallbackIngredients,
  selectFallbackRecipe,
} from '@shared/fallback-recipes'
import { findIngredientMeta } from '@shared/ingredient-data'
import { DIETARY_PREFERENCE_IDS, CUISINE_IDS } from '@shared/registries'
import { convertToGrams } from '@shared/unit-conversion'

describe('fallback recipe library consistency', () => {
  it('has at least 10 recipes', () => {
    expect(FALLBACK_RECIPES.length).toBeGreaterThanOrEqual(10)
  })

  it('uses only ingredients that exist in the trusted catalogue', () => {
    for (const recipe of FALLBACK_RECIPES) {
      for (const ingredient of recipe.ingredients) {
        expect(findIngredientMeta(ingredient.name), `${recipe.id}: ${ingredient.name}`).not.toBeNull()
      }
    }
  })

  it('has full step-by-step instructions', () => {
    for (const recipe of FALLBACK_RECIPES) {
      expect(recipe.steps.length, recipe.id).toBeGreaterThanOrEqual(3)
      for (const step of recipe.steps) {
        expect(step.length, recipe.id).toBeGreaterThan(10)
      }
    }
  })

  it('uses only registered cuisines and diet tags', () => {
    for (const recipe of FALLBACK_RECIPES) {
      expect(CUISINE_IDS).toContain(recipe.cuisine)
      for (const tag of recipe.dietTags) {
        expect(DIETARY_PREFERENCE_IDS).toContain(tag)
      }
    }
  })

  it('has positive nutrition reachable for every recipe', () => {
    for (const recipe of FALLBACK_RECIPES) {
      const totalGrams = recipe.ingredients.reduce(
        (sum, ingredient) => sum + convertToGrams(ingredient).grams,
        0,
      )
      expect(totalGrams, recipe.id).toBeGreaterThan(0)
    }
  })
})

describe('selectFallbackRecipe', () => {
  it('filters recipes that conflict with user allergies', () => {
    const { recipe } = selectFallbackRecipe(['egg'], [], 'any', 120, 0)
    expect(recipe).not.toBeNull()
    if (recipe) {
      for (const ingredient of recipe.ingredients) {
        expect(findIngredientMeta(ingredient.name)?.allergens).not.toContain('egg')
      }
    }
  })

  it('honours vegetarian preference as a hard constraint', () => {
    const { recipe } = selectFallbackRecipe([], ['vegetarian'], 'any', 240, 0)
    expect(recipe).not.toBeNull()
    expect(recipe?.dietTags).toContain('vegetarian')
  })

  it('honours vegan preference as a hard constraint', () => {
    const { recipe } = selectFallbackRecipe([], ['vegan'], 'any', 240, 3)
    expect(recipe).not.toBeNull()
    expect(recipe?.dietTags).toContain('vegan')
  })

  it('prefers cuisine matches', () => {
    const { recipe } = selectFallbackRecipe([], [], 'indian', 240, 0)
    expect(recipe?.cuisine).toBe('indian')
  })

  it('warns when the cuisine could not be matched', () => {
    const { recipe, warnings } = selectFallbackRecipe([], [], 'mexican', 240, 0)
    expect(recipe).not.toBeNull()
    expect(recipe?.cuisine).not.toBe('mexican')
    expect(warnings.join(' ')).toContain('cuisine')
  })

  it('warns when no recipe fits the time limit', () => {
    // The quickest library recipe totals 5 minutes, so 4 can never fit.
    const { warnings } = selectFallbackRecipe([], [], 'any', 4, 0)
    expect(warnings.join(' ')).toContain('longer than the cooking time')
  })

  it('rotates deterministically with the seed', () => {
    const allSeeds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((seed) =>
      selectFallbackRecipe([], [], 'any', 240, seed).recipe?.id,
    )
    const unique = new Set(allSeeds)
    expect(unique.size).toBeGreaterThan(1)
    // Determinism: same seed, same recipe.
    expect(selectFallbackRecipe([], [], 'any', 240, 4).recipe?.id).toBe(
      selectFallbackRecipe([], [], 'any', 240, 4).recipe?.id,
    )
  })

  it('excludes fish-containing recipes for a fish allergy', () => {
    const { recipe } = selectFallbackRecipe(['fish'], [], 'any', 240, 0)
    if (recipe) {
      for (const ingredient of recipe.ingredients) {
        expect(findIngredientMeta(ingredient.name)?.allergens).not.toContain('fish')
      }
    }
  })
})

describe('scaleFallbackIngredients', () => {
  it('scales quantities linearly with servings', () => {
    const recipe = FALLBACK_RECIPES.find((r) => r.id === 'fallback-tomato-egg')
    if (!recipe) {
      throw new Error('fixture recipe missing')
    }
    const scaled = scaleFallbackIngredients(recipe, recipe.baseServings * 2)
    expect(scaled[0].quantity).toBeCloseTo(recipe.ingredients[0].quantity * 2, 5)
  })
})
