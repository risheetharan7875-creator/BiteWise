import { describe, expect, it } from 'vitest'

import {
  BEGINNER_MAX_STEPS,
  BATCH_MIN_SERVINGS,
  STUDENT_BUDGET_PRESETS,
  STUDENT_MAX_COOK_TIME_OPTIONS,
  buildStudentMealPlanRequest,
  createDefaultStudentProfile,
  equipmentLabel,
  isBatchFriendly,
  isBeginnerFriendly,
  isCleanCustomEntry,
  isCuisineId,
  isEquipmentId,
  isRecipeCookableWith,
  isWithinMaxCookTime,
  matchesStudentCuisine,
  rankStudentRecipes,
  requiredEquipment,
  studentCostPerServing,
  studentWeeklyBudget,
  type StudentProfile,
  type StudentRecipeLike,
} from '@shared/student-mode'
import { FALLBACK_RECIPES } from '@shared/fallback-recipes'
import type { EquipmentId } from '@shared/types'

type TestRecipe = StudentRecipeLike & {
  title: string
  ingredients?: Array<{ name: string; quantity: number; unit: string }>
}

const baseRecipe: TestRecipe = {
  title: 'Test recipe',
  steps: ['Step one.', 'Step two.', 'Step three.'],
  prepTimeMinutes: 10,
  cookTimeMinutes: 20,
  servings: 2,
}

const baseProfile: StudentProfile = {
  preset: 'standard',
  customWeeklyBudget: 50,
  equipment: ['stove', 'rice-cooker'],
  experience: 'beginner',
  maxCookTimeMinutes: 30,
  allergies: [],
}

describe('student profile defaults and budgets', () => {
  it('defaults to the standard preset with a stove', () => {
    const profile = createDefaultStudentProfile()
    expect(profile.preset).toBe('standard')
    expect(profile.equipment).toEqual(['stove'])
    expect(profile.experience).toBe('beginner')
    expect(profile.maxCookTimeMinutes).toBe(30)
  })

  it('resolves each preset to its weekly amount', () => {
    expect(studentWeeklyBudget({ ...baseProfile, preset: 'tight' })).toBe(30)
    expect(studentWeeklyBudget({ ...baseProfile, preset: 'standard' })).toBe(50)
    expect(studentWeeklyBudget({ ...baseProfile, preset: 'comfortable' })).toBe(75)
  })

  it('uses the custom amount for the custom preset', () => {
    expect(
      studentWeeklyBudget({ ...baseProfile, preset: 'custom', customWeeklyBudget: 42.6 }),
    ).toBe(43)
    expect(
      studentWeeklyBudget({ ...baseProfile, preset: 'custom', customWeeklyBudget: 0 }),
    ).toBe(1)
  })

  it('offers the documented presets and time options', () => {
    expect(STUDENT_BUDGET_PRESETS.map((preset) => preset.id)).toEqual([
      'tight',
      'standard',
      'comfortable',
      'custom',
    ])
    expect(STUDENT_MAX_COOK_TIME_OPTIONS).toEqual([10, 20, 30, 45, 60])
  })
})

describe('equipment rules', () => {
  it('defaults untagged recipes to the stove', () => {
    expect(requiredEquipment(baseRecipe)).toEqual(['stove'])
  })

  it('treats an empty tag list as a genuinely no-cook recipe', () => {
    expect(requiredEquipment({ ...baseRecipe, equipment: [] })).toEqual([])
  })

  it('returns the trusted tags untouched', () => {
    expect(requiredEquipment({ ...baseRecipe, equipment: ['rice-cooker'] })).toEqual([
      'rice-cooker',
    ])
  })

  it('only suggests recipes whose every requirement is owned', () => {
    expect(isRecipeCookableWith(baseRecipe, ['stove'])).toBe(true)
    expect(isRecipeCookableWith(baseRecipe, ['rice-cooker'])).toBe(false)
    expect(
      isRecipeCookableWith({ ...baseRecipe, equipment: [] }, ['microwave']),
    ).toBe(true)
    expect(
      isRecipeCookableWith(
        { ...baseRecipe, equipment: ['rice-cooker', 'microwave'] },
        ['rice-cooker'],
      ),
    ).toBe(false)
  })

  it('validates persisted equipment ids', () => {
    expect(isEquipmentId('rice-cooker')).toBe(true)
    expect(isEquipmentId('oven')).toBe(true)
    expect(isEquipmentId('blender')).toBe(false)
    expect(isEquipmentId(42)).toBe(false)
    expect(isEquipmentId(null)).toBe(false)
  })

  it('labels every equipment id in human words', () => {
    const ids: EquipmentId[] = [
      'rice-cooker',
      'microwave',
      'stove',
      'electric-kettle',
      'air-fryer',
      'pressure-cooker',
      'oven',
    ]
    for (const id of ids) {
      expect(equipmentLabel(id).length).toBeGreaterThan(3)
    }
  })
})

describe('time and friendliness checks', () => {
  it('totals prep plus cook minutes', () => {
    expect(
      isWithinMaxCookTime({ ...baseRecipe, prepTimeMinutes: 10, cookTimeMinutes: 15 }, 25),
    ).toBe(true)
    expect(
      isWithinMaxCookTime({ ...baseRecipe, prepTimeMinutes: 10, cookTimeMinutes: 15 }, 24),
    ).toBe(false)
  })

  it('counts few-step quick recipes as beginner-friendly', () => {
    expect(isBeginnerFriendly(baseRecipe)).toBe(true)
    expect(
      isBeginnerFriendly({ ...baseRecipe, steps: Array(BEGINNER_MAX_STEPS + 1).fill('x') }),
    ).toBe(false)
    expect(
      isBeginnerFriendly({ ...baseRecipe, cookTimeMinutes: 40 }),
    ).toBe(false)
  })

  it('counts big-serving recipes as batch-friendly', () => {
    expect(isBatchFriendly({ ...baseRecipe, servings: BATCH_MIN_SERVINGS })).toBe(true)
    expect(isBatchFriendly({ ...baseRecipe, servings: BATCH_MIN_SERVINGS - 1 })).toBe(false)
  })
})

describe('rankStudentRecipes', () => {
  const cheap = { ...baseRecipe, title: 'Cheap stew', servings: 4, onePot: true }
  const pricey = { ...baseRecipe, title: 'Pricey stir fry', servings: 2 }
  const slow = {
    ...baseRecipe,
    title: 'Slow braise',
    cookTimeMinutes: 60,
  }
  const noEquipmentMatch = { ...baseRecipe, title: 'Air fryer only', equipment: ['air-fryer'] as EquipmentId[] }
  const eggIngredient: TestRecipe = {
    ...baseRecipe,
    title: 'Egg dish',
    ingredients: [{ name: 'egg', quantity: 2, unit: 'piece' }],
  }
  const bananaIngredient: TestRecipe = {
    ...baseRecipe,
    title: 'Banana bowl',
    ingredients: [{ name: 'banana', quantity: 1, unit: 'piece' }],
  }
  const africanRecipe: TestRecipe = {
    ...baseRecipe,
    title: 'Jollof rice',
    cuisine: 'african',
  }
  const chineseRecipe: TestRecipe = {
    ...baseRecipe,
    title: 'Tomato egg',
    cuisine: 'Chinese',
  }

  it('hard-filters by equipment, time and allergies', () => {
    const ranked = rankStudentRecipes(
      [cheap, pricey, slow, noEquipmentMatch, eggIngredient],
      { ...baseProfile, maxCookTimeMinutes: 30, allergies: ['egg'] },
      () => 5,
      (recipe) => recipe.ingredients?.map((ingredient) => ingredient.name) ?? [],
    )
    const titles = ranked.map((suggestion) => suggestion.recipe.title)
    expect(titles).not.toContain('Air fryer only')
    expect(titles).not.toContain('Slow braise')
    expect(titles).not.toContain('Egg dish')
    expect(titles).toContain('Cheap stew')
  })

  it('ranks cheaper recipes first', () => {
    const ranked = rankStudentRecipes([pricey, cheap], baseProfile, (recipe) =>
      recipe.title === 'Cheap stew' ? 2 : 8,
    )
    expect(ranked[0].recipe.title).toBe('Cheap stew')
  })

  it('boosts one-pot and batch-friendly recipes', () => {
    const ranked = rankStudentRecipes([pricey, cheap], baseProfile, () => 5)
    // Same cost, but the one-pot batch recipe scores lower.
    expect(ranked[0].recipe.title).toBe('Cheap stew')
  })

  it('tie-breaks equal scores by title for stability', () => {
    const ranked = rankStudentRecipes(
      [pricey, { ...pricey, title: 'Aardvark stir fry' }],
      baseProfile,
      () => 5,
    )
    expect(ranked[0].recipe.title).toBe('Aardvark stir fry')
  })

  it('explains every suggestion with cost, time and steps', () => {
    const ranked = rankStudentRecipes([cheap], baseProfile, () => 3.5)
    expect(ranked[0].reasons).toContain('RM 3.50 / serving')
    expect(ranked[0].reasons).toContain('30 min total')
    expect(ranked[0].reasons).toContain('3 steps')
    expect(ranked[0].reasons).toContain('one-pot')
    expect(ranked[0].reasons).toContain('batch-friendly')
    expect(ranked[0].reasons).toContain('beginner-friendly')
  })

  it('scales step weight by experience level', () => {
    const manySteps = { ...baseRecipe, steps: Array(10).fill('step') }
    const beginner = rankStudentRecipes([manySteps], { ...baseProfile, experience: 'beginner' }, () => 0)
    const confident = rankStudentRecipes([manySteps], { ...baseProfile, experience: 'confident' }, () => 0)
    expect(beginner[0].score).toBeGreaterThan(confident[0].score)
  })

  it('hard-filters recipes whose ingredient NAME matches a free-text allergy', () => {
    const ranked = rankStudentRecipes(
      [cheap, bananaIngredient],
      { ...baseProfile, customAllergies: ['banana'] },
      () => 5,
      (recipe) => recipe.ingredients?.map((ingredient) => ingredient.name) ?? [],
    )
    const titles = ranked.map((suggestion) => suggestion.recipe.title)
    expect(titles).not.toContain('Banana bowl')
    expect(titles).toContain('Cheap stew')
  })

  it('hard-filters by the cuisine preference (label-based matching)', () => {
    const ranked = rankStudentRecipes(
      [africanRecipe, chineseRecipe],
      { ...baseProfile, cuisine: 'african' },
      () => 5,
    )
    const titles = ranked.map((suggestion) => suggestion.recipe.title)
    expect(titles).toEqual(['Jollof rice'])

    // "any" keeps everything, including recipes without a cuisine tag.
    const anyRanked = rankStudentRecipes(
      [africanRecipe, chineseRecipe, cheap],
      { ...baseProfile, cuisine: 'any' },
      () => 5,
    )
    expect(anyRanked.map((suggestion) => suggestion.recipe.title)).toContain('Cheap stew')
  })
})

describe('matchesStudentCuisine', () => {
  it('accepts everything for the any preference', () => {
    expect(matchesStudentCuisine(undefined, 'any')).toBe(true)
    expect(matchesStudentCuisine('Chinese', 'any')).toBe(true)
  })

  it('matches registry ids and human labels case-insensitively', () => {
    expect(matchesStudentCuisine('african', 'african')).toBe(true)
    expect(matchesStudentCuisine('African', 'african')).toBe(true)
    expect(matchesStudentCuisine('Chinese', 'chinese')).toBe(true)
    expect(matchesStudentCuisine('Middle Eastern', 'middle_eastern')).toBe(true)
  })

  it('matches free-text cuisine strings that contain the label', () => {
    // Saved AI recipes carry free-text cuisines.
    expect(matchesStudentCuisine('West African', 'african')).toBe(true)
  })

  it('never matches an untagged recipe against a specific cuisine', () => {
    expect(matchesStudentCuisine(undefined, 'african')).toBe(false)
  })
})

describe('student profile expansion fields (2026-12)', () => {
  it('defaults to any cuisine with empty custom lists', () => {
    const profile = createDefaultStudentProfile()
    expect(profile.cuisine).toBe('any')
    expect(profile.customAllergies).toEqual([])
    expect(profile.customEquipment).toEqual([])
  })

  it('validates persisted cuisine ids', () => {
    expect(isCuisineId('african')).toBe(true)
    expect(isCuisineId('any')).toBe(true)
    expect(isCuisineId('martian')).toBe(false)
    expect(isCuisineId(7)).toBe(false)
  })

  it('validates persisted free-text entries conservatively', () => {
    expect(isCleanCustomEntry('banana')).toBe(true)
    expect(isCleanCustomEntry('toaster oven')).toBe(true)
    expect(isCleanCustomEntry('  ')).toBe(false)
    expect(isCleanCustomEntry('a'.repeat(41))).toBe(false)
    expect(isCleanCustomEntry('oven<script>')).toBe(false)
    expect(isCleanCustomEntry(42)).toBe(false)
  })
})

describe('buildStudentMealPlanRequest', () => {
  it('maps the profile onto the existing generation request fields', () => {
    const request = buildStudentMealPlanRequest(
      { ...baseProfile, preset: 'custom', customWeeklyBudget: 40 },
      '2026-12-07',
      3,
    )
    expect(request.startDate).toBe('2026-12-07')
    expect(request.days).toBe(7)
    expect(request.budget).toBe(40)
    expect(request.currency).toBe('MYR')
    expect(request.country).toBe('MY')
    expect(request.goal).toBe('budget_focused')
    expect(request.cuisine).toBe('any')
    expect(request.mealsPerDay).toBe(3)
    expect(request.equipment).toEqual(baseProfile.equipment)
    expect(request.allergies).toEqual([])
    expect(request.seed).toBe(3)
  })

  it('carries the cuisine preference and free-text fields onto the request', () => {
    const profile: StudentProfile = {
      ...baseProfile,
      cuisine: 'african',
      customAllergies: ['banana'],
      customEquipment: ['toaster oven'],
    }
    const request = buildStudentMealPlanRequest(profile, '2026-12-07')
    expect(request.cuisine).toBe('african')
    expect(request.customAllergies).toEqual(['banana'])
    expect(request.customEquipment).toEqual(['toaster oven'])
  })

  it('defaults to any cuisine and empty custom lists for old profiles', () => {
    const request = buildStudentMealPlanRequest(baseProfile, '2026-12-07')
    expect(request.cuisine).toBe('any')
    expect(request.customAllergies).toEqual([])
    expect(request.customEquipment).toEqual([])
  })

  it('defensive-copies mutable profile fields', () => {
    const allergies = ['egg'] as const
    const profile: StudentProfile = {
      ...baseProfile,
      allergies: [...allergies],
    }
    const request = buildStudentMealPlanRequest(profile, '2026-12-07')
    expect(request.allergies).not.toBe(profile.allergies)
    expect(request.equipment).not.toBe(profile.equipment)
  })
})

describe('studentCostPerServing', () => {
  it('prices catalogue ingredients per serving', () => {
    const cost = studentCostPerServing(
      [
        { name: 'egg', quantity: 2, unit: 'piece' },
        { name: 'white rice', quantity: 200, unit: 'g' },
      ],
      2,
    )
    expect(cost).not.toBeNull()
    expect(cost as number).toBeGreaterThan(0)
  })

  it('returns null for non-catalogue ingredients (never artificially cheap)', () => {
    expect(
      studentCostPerServing(
        [
          { name: 'quail eggs', quantity: 4, unit: 'piece' },
        ],
        2,
      ),
    ).toBeNull()
  })

  it('returns null for non-positive servings', () => {
    expect(
      studentCostPerServing([{ name: 'egg', quantity: 2, unit: 'piece' }], 0),
    ).toBeNull()
  })

  it('prices every fallback library recipe (catalogue-only ingredients)', () => {
    for (const recipe of FALLBACK_RECIPES) {
      const cost = studentCostPerServing(recipe.ingredients, recipe.baseServings)
      expect(cost, recipe.id).not.toBeNull()
      expect((cost as number) > 0, recipe.id).toBe(true)
    }
  })
})
