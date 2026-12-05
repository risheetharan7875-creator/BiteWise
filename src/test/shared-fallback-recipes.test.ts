import { describe, expect, it } from 'vitest'

import {
  FALLBACK_RECIPES,
  isRiceDishFormat,
  scaleFallbackIngredients,
  selectFallbackRecipe,
  type FallbackRecipe,
} from '@shared/fallback-recipes'
import { findIngredientMeta, INGREDIENTS } from '@shared/ingredient-data'
import {
  ALLERGEN_IDS,
  DIETARY_PREFERENCE_IDS,
  CUISINE_IDS,
  EQUIPMENT_IDS,
} from '@shared/registries'
import { convertToGrams } from '@shared/unit-conversion'

/**
 * Catalogue ingredients that disqualify a recipe from the vegetarian label
 * (eggs and dairy are allowed) and from the vegan label (added below).
 * The lists mirror the trusted catalogue's ingredient categories.
 */
const MEAT_FISH_INGREDIENTS = new Set([
  'chicken breast',
  'chicken thigh',
  'minced chicken',
  'beef',
  'mackerel',
  'canned sardines',
  'canned tuna',
  'prawns',
  'squid',
  'dried anchovies',
  'shrimp paste',
  'fish sauce',
  'oyster sauce',
  'sambal paste',
])

const VEGAN_DISQUALIFIERS = new Set([
  ...MEAT_FISH_INGREDIENTS,
  'egg',
  'milk',
  'butter',
  'cheddar cheese',
  'yogurt',
  'egg noodles',
  'frozen roti canai',
])

/** Shellfish-carrying condiments conservatively kept out of halal-labelled recipes. */
const HALAL_DISQUALIFIERS = new Set(['oyster sauce', 'shrimp paste', 'sambal paste'])

function recipeIngredientNames(recipe: FallbackRecipe): string[] {
  return recipe.ingredients.map((ingredient) => ingredient.name)
}

function ingredientsCarryingAllergen(
  recipe: FallbackRecipe,
  allergen: string,
): string[] {
  return recipe.ingredients
    .map((ingredient) => ingredient.name)
    .filter((name) => findIngredientMeta(name)?.allergens.includes(allergen as never))
}

describe('fallback recipe library consistency', () => {
  it('is a 6500-recipe library (2026-12-05 expansion to 500 per cuisine)', () => {
    expect(FALLBACK_RECIPES.length).toBeGreaterThanOrEqual(6490)
    expect(FALLBACK_RECIPES.length).toBeLessThanOrEqual(6510)
  })

  it('has unique recipe ids', () => {
    const ids = FALLBACK_RECIPES.map((recipe) => recipe.id)
    expect(new Set(ids).size).toBe(ids.length)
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

  it('has at least four ingredients, a title and a description', () => {
    for (const recipe of FALLBACK_RECIPES) {
      expect(recipe.ingredients.length, recipe.id).toBeGreaterThanOrEqual(4)
      expect(recipe.title.length, recipe.id).toBeGreaterThan(5)
      expect(recipe.description.length, recipe.id).toBeGreaterThan(20)
    }
  })

  it('uses only registered cuisines and diet tags', () => {
    for (const recipe of FALLBACK_RECIPES) {
      expect(CUISINE_IDS, recipe.id).toContain(recipe.cuisine)
      for (const tag of recipe.dietTags) {
        expect(DIETARY_PREFERENCE_IDS, recipe.id).toContain(tag)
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

  it('keeps every recipe between 5 and 120 minutes total', () => {
    // The lower bound protects the "no recipe fits the time limit" warning
    // behaviour exercised below; 120 is the longest offered time option.
    for (const recipe of FALLBACK_RECIPES) {
      const total = recipe.prepTimeMinutes + recipe.cookTimeMinutes
      expect(total, recipe.id).toBeGreaterThanOrEqual(5)
      expect(total, recipe.id).toBeLessThanOrEqual(120)
    }
  })

  it('labels vegetarian and vegan recipes consistently with their ingredients', () => {
    for (const recipe of FALLBACK_RECIPES) {
      const names = recipeIngredientNames(recipe)

      if (recipe.dietTags.includes('vegetarian')) {
        for (const name of names) {
          expect(MEAT_FISH_INGREDIENTS.has(name), `${recipe.id}: ${name} is not vegetarian`).toBe(false)
        }
      }

      if (recipe.dietTags.includes('vegan')) {
        expect(recipe.dietTags, `${recipe.id}: vegan implies vegetarian`).toContain('vegetarian')
        for (const name of names) {
          expect(VEGAN_DISQUALIFIERS.has(name), `${recipe.id}: ${name} is not vegan`).toBe(false)
        }
      }
    }
  })

  it('keeps shellfish condiments out of halal-labelled recipes', () => {
    for (const recipe of FALLBACK_RECIPES) {
      if (recipe.dietTags.includes('halal')) {
        for (const name of recipeIngredientNames(recipe)) {
          expect(HALAL_DISQUALIFIERS.has(name), `${recipe.id}: ${name} is not halal-safe`).toBe(false)
        }
      }
    }
  })
})

describe('fallback recipe library coverage', () => {
  it('offers exactly 500 recipes for every cuisine (2026-12-05 expansion)', () => {
    const offeredCuisines = CUISINE_IDS.filter((cuisine) => cuisine !== 'any')
    for (const cuisine of offeredCuisines) {
      const count = FALLBACK_RECIPES.filter((recipe) => recipe.cuisine === cuisine).length
      expect(count, `cuisine ${cuisine}`).toBe(500)
    }
  })

  it('covers every offered cuisine with at least five recipes', () => {
    const offeredCuisines = CUISINE_IDS.filter((cuisine) => cuisine !== 'any')
    for (const cuisine of offeredCuisines) {
      const count = FALLBACK_RECIPES.filter((recipe) => recipe.cuisine === cuisine).length
      expect(count, `cuisine ${cuisine}`).toBeGreaterThanOrEqual(5)
    }
  })

  it('offers enough vegetarian, vegan, halal and high-protein options', () => {
    const count = (tag: string) =>
      FALLBACK_RECIPES.filter((recipe) => recipe.dietTags.includes(tag as never)).length

    expect(count('vegetarian')).toBeGreaterThanOrEqual(30)
    expect(count('vegan')).toBeGreaterThanOrEqual(20)
    expect(count('halal')).toBeGreaterThanOrEqual(20)
    expect(count('high_protein')).toBeGreaterThanOrEqual(15)
  })

  it('keeps at least ten recipes available for every single allergen', () => {
    for (const allergen of ALLERGEN_IDS) {
      const safe = FALLBACK_RECIPES.filter(
        (recipe) => ingredientsCarryingAllergen(recipe, allergen).length === 0,
      )
      expect(safe.length, `allergen ${allergen}`).toBeGreaterThanOrEqual(10)
    }
  })

  it('keeps vegan options available even under common double allergies', () => {
    const combos: Array<[string, string]> = [
      ['soy', 'wheat'],
      ['egg', 'milk'],
      ['peanut', 'tree_nut'],
      ['fish', 'shellfish'],
    ]
    for (const [first, second] of combos) {
      const safe = FALLBACK_RECIPES.filter((recipe) => {
        if (!recipe.dietTags.includes('vegan')) {
          return false
        }
        return (
          ingredientsCarryingAllergen(recipe, first).length === 0 &&
          ingredientsCarryingAllergen(recipe, second).length === 0
        )
      })
      expect(safe.length, `vegan + ${first} + ${second}`).toBeGreaterThanOrEqual(3)
    }
  })

  it('uses the trusted catalogue broadly (most ingredients referenced)', () => {
    const used = new Set(FALLBACK_RECIPES.flatMap(recipeIngredientNames))
    const unused = INGREDIENTS.filter((meta) => !used.has(meta.id))
    // Only a small residue of catalogue items (protein cuts, exotic herbs)
    // may stay unused by the hand-authored library.
    expect(unused.length).toBeLessThanOrEqual(12)
  })
})

describe('fallback library — equipment and one-pot tags (Phase 6)', () => {
  it('declares equipment explicitly on every recipe (2026-12 completeness)', () => {
    // The library is hand-authored, so tags are honest curation: no recipe
    // may rely on the "missing means stove" default any more.
    for (const recipe of FALLBACK_RECIPES) {
      expect(recipe.equipment, recipe.id).toBeDefined()
      expect(Array.isArray(recipe.equipment), recipe.id).toBe(true)
    }
  })

  it('uses only valid equipment ids in equipment tags', () => {
    for (const recipe of FALLBACK_RECIPES) {
      expect(Array.isArray(recipe.equipment), recipe.id).toBe(true)
      for (const item of recipe.equipment) {
        expect(EQUIPMENT_IDS, `${recipe.id}: ${item}`).toContain(item)
      }
    }
  })

  it('offers at least ten recipes cookable with each appliance alone', () => {
    // Every appliance except the stove needs recipes tagged with ONLY that
    // appliance, so a student owning just it still gets a real choice of
    // suggestions, not a single lonely recipe (2026-12 student-survival
    // requirement: at least ten per equipment choice).
    for (const appliance of EQUIPMENT_IDS) {
      if (appliance === 'stove') {
        continue
      }
      const count = FALLBACK_RECIPES.filter(
        (recipe) =>
          recipe.equipment !== undefined &&
          recipe.equipment.length === 1 &&
          recipe.equipment[0] === appliance,
      ).length
      expect(count, `appliance ${appliance}`).toBeGreaterThanOrEqual(10)
    }
  })

  it('tags at least fifteen one-pot recipes', () => {
    const count = FALLBACK_RECIPES.filter((recipe) => recipe.onePot === true).length
    expect(count).toBeGreaterThanOrEqual(15)
  })
})

describe('selectFallbackRecipe — equipment constraint', () => {
  it('never suggests a recipe whose equipment the user lacks', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const { recipe } = selectFallbackRecipe(
        [],
        [],
        'any',
        240,
        seed,
        undefined,
        ['rice-cooker', 'microwave'],
      )
      expect(recipe, `seed ${seed}`).not.toBeNull()
      if (recipe) {
        const required = recipe.equipment ?? ['stove']
        for (const item of required) {
          expect(['rice-cooker', 'microwave'], `${recipe.id}: ${item}`).toContain(item)
        }
      }
    }
  })

  it('suggests the rice cooker recipes to a rice-cooker-only student', () => {
    const { recipe } = selectFallbackRecipe(
      [],
      [],
      'any',
      240,
      0,
      undefined,
      ['rice-cooker'],
    )
    expect(recipe).not.toBeNull()
    // Seed 0 can land on a genuinely no-cook library recipe (tagged []);
    // it and the rice-cooker recipes are both honestly cookable with only
    // a rice cooker.
    const required = recipe?.equipment ?? ['stove']
    for (const item of required) {
      expect(['rice-cooker'], `${recipe?.id}: ${item}`).toContain(item)
    }

    // Across the deterministic rotation, rice-cooker recipes must surface.
    let sawRiceCooker = false
    for (let seed = 0; seed < 40 && !sawRiceCooker; seed += 1) {
      const selection = selectFallbackRecipe([], [], 'any', 240, seed, undefined, [
        'rice-cooker',
      ])
      sawRiceCooker = selection.recipe?.equipment?.includes('rice-cooker') ?? false
    }
    expect(sawRiceCooker).toBe(true)
  })

  it('excludes untagged (stove-default) recipes when the user has no stove', () => {
    const selection = selectFallbackRecipe(
      [],
      [],
      'any',
      240,
      0,
      undefined,
      ['rice-cooker', 'microwave', 'electric-kettle', 'air-fryer', 'pressure-cooker'],
    )
    // With all non-stove appliances available, the result must never be an
    // untagged recipe (those default to requiring a stove).
    expect(selection.recipe?.equipment).toBeDefined()
  })

  it('applies no equipment filtering when equipment is not provided', () => {
    const { recipe } = selectFallbackRecipe([], [], 'any', 240, 0)
    expect(recipe).not.toBeNull()
  })

  it('keeps allergen and equipment filters working together', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const { recipe } = selectFallbackRecipe(
        ['egg', 'milk'],
        ['vegetarian'],
        'any',
        240,
        seed,
        undefined,
        ['air-fryer', 'microwave'],
      )
      expect(recipe, `seed ${seed}`).not.toBeNull()
      if (recipe) {
        const required = recipe.equipment ?? ['stove']
        for (const item of required) {
          expect(['air-fryer', 'microwave'], `${recipe.id}: ${item}`).toContain(item)
        }
        expect(recipe.dietTags).toContain('vegetarian')
        for (const ingredient of recipe.ingredients) {
          const allergens = findIngredientMeta(ingredient.name)?.allergens ?? []
          expect(allergens, `${recipe.id}: ${ingredient.name}`).not.toContain('egg')
          expect(allergens, `${recipe.id}: ${ingredient.name}`).not.toContain('milk')
        }
      }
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

  it('matches every offered cuisine without a warning', () => {
    const offeredCuisines = CUISINE_IDS.filter((cuisine) => cuisine !== 'any')
    for (const cuisine of offeredCuisines) {
      const { recipe, warnings } = selectFallbackRecipe([], [], cuisine, 240, 0)
      expect(recipe, `cuisine ${cuisine}`).not.toBeNull()
      expect(recipe?.cuisine).toBe(cuisine)
      expect(warnings.join(' '), `cuisine ${cuisine}`).not.toContain('cuisine')
    }
  })

  it('warns when the cuisine could not be matched in the pool', () => {
    // With the full library every cuisine is covered, so the soft-relax
    // warning is exercised against a deliberately narrow pool.
    const mexican = FALLBACK_RECIPES.find((r) => r.id === 'fallback-tomato-egg')
    const chinese = FALLBACK_RECIPES.find((r) => r.id === 'fallback-garlic-egg-fried-rice')
    if (!mexican || !chinese) {
      throw new Error('fixture recipes missing')
    }

    const { recipe, warnings } = selectFallbackRecipe([], [], 'mexican', 240, 0, [
      mexican,
      chinese,
    ])

    expect(recipe).not.toBeNull()
    expect(recipe?.cuisine).not.toBe('mexican')
    expect(warnings.join(' ')).toContain('cuisine')
  })

  it('warns when no recipe fits the time limit', () => {
    // The quickest library recipes total 5 minutes, so 4 can never fit.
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

  it('hard-filters recipes whose ingredient names match a free-text allergy', () => {
    // "banana" is not a registry allergen — only name matching catches it.
    for (let seed = 0; seed < 20; seed += 1) {
      const { recipe } = selectFallbackRecipe(
        [],
        [],
        'any',
        240,
        seed,
        undefined,
        undefined,
        ['banana'],
      )
      expect(recipe, `seed ${seed}`).not.toBeNull()
      if (recipe) {
        for (const ingredient of recipe.ingredients) {
          expect(ingredient.name.toLowerCase(), `${recipe.id}: ${ingredient.name}`).not.toContain(
            'banana',
          )
        }
      }
    }
  })

  it('still serves African cuisine recipes from the library', () => {
    const african = FALLBACK_RECIPES.filter((recipe) => recipe.cuisine === 'african')
    expect(african.length).toBeGreaterThanOrEqual(5)
    const { recipe } = selectFallbackRecipe([], [], 'african', 240, 0)
    expect(recipe?.cuisine).toBe('african')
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

describe('main-ingredient steering (2026-12-05 hierarchy expansion)', () => {
  it('recognises the fried-rice and rice-bowl formats', () => {
    expect(isRiceDishFormat('Simple Egg Fried Rice')).toBe(true)
    expect(isRiceDishFormat('Nasi Goreng Kampung')).toBe(true)
    expect(isRiceDishFormat('Chicken Rice Bowl with Broccoli')).toBe(true)
    expect(isRiceDishFormat('Tomato Egg Stir Fry')).toBe(false)
    expect(isRiceDishFormat('Nasi Lemak with Fresh Sambal')).toBe(false)
  })

  it('prefers recipes containing the user\'s centerpiece ingredient, without warnings', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const { recipe, warnings } = selectFallbackRecipe(
        [],
        [],
        'any',
        240,
        seed,
        undefined,
        undefined,
        [],
        ['chicken breast'],
      )
      expect(recipe, `seed ${seed}`).not.toBeNull()
      expect(warnings, `seed ${seed}`).toHaveLength(0)
      if (recipe) {
        expect(
          recipe.ingredients.some((ingredient) => ingredient.name === 'chicken breast'),
          `${recipe.id} at seed ${seed}`,
        ).toBe(true)
      }
    }
  })

  it('keeps the centerpiece preference below the hard and soft constraints', () => {
    // A fish allergy must win over the centerpiece preference.
    for (let seed = 0; seed < 20; seed += 1) {
      const { recipe } = selectFallbackRecipe(
        ['fish'],
        [],
        'any',
        240,
        seed,
        undefined,
        undefined,
        [],
        ['mackerel'],
      )
      expect(recipe, `seed ${seed}`).not.toBeNull()
      if (recipe) {
        expect(
          recipe.ingredients.some((ingredient) => ingredient.name === 'mackerel'),
          `${recipe.id} at seed ${seed}`,
        ).toBe(false)
      }
    }
    // A pinned cuisine must win over the centerpiece preference too.
    for (let seed = 0; seed < 20; seed += 1) {
      const { recipe, warnings } = selectFallbackRecipe(
        [],
        [],
        'italian',
        240,
        seed,
        undefined,
        undefined,
        [],
        ['chicken breast'],
      )
      expect(recipe, `seed ${seed}`).not.toBeNull()
      if (recipe) {
        expect(recipe.cuisine, `${recipe.id} at seed ${seed}`).toBe('italian')
      }
      // No warning: the preference is steering, not a promise.
      expect(warnings, `seed ${seed}`).toHaveLength(0)
    }
  })

  it('skips the preference silently when no recipe contains the ingredient', () => {
    // "lamb chop" is not a catalogue ingredient, so nothing can match it.
    for (let seed = 0; seed < 10; seed += 1) {
      const { recipe, warnings } = selectFallbackRecipe(
        [],
        [],
        'any',
        240,
        seed,
        undefined,
        undefined,
        [],
        ['lamb chop'],
      )
      expect(recipe, `seed ${seed}`).not.toBeNull()
      expect(warnings, `seed ${seed}`).toHaveLength(0)
    }
  })
})
