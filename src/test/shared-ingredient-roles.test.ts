import { describe, expect, it } from 'vitest'

import {
  classifyIngredientRole,
  findCenterpieceIngredients,
  groupIngredientsByRole,
  INGREDIENT_ROLE_ORDER,
} from '@shared/ingredient-roles'

describe('classifyIngredientRole', () => {
  it('classifies every catalogue centerpiece protein as tier 1', () => {
    for (const name of [
      'egg',
      'chicken breast',
      'chicken thigh',
      'minced chicken',
      'beef',
      'mackerel',
      'canned sardines',
      'canned tuna',
      'prawns',
      'squid',
      'tofu',
      'tempeh',
      'dried anchovies',
      'red lentils',
      'chickpeas',
      'mung beans',
    ]) {
      expect(classifyIngredientRole(name), name).toBe('centerpiece')
    }
  })

  it('classifies the structural staples as tier 2', () => {
    for (const name of ['white rice', 'rice noodles', 'egg noodles', 'instant noodles', 'bread', 'wheat flour', 'potato', 'sweet potato', 'frozen roti canai']) {
      expect(classifyIngredientRole(name), name).toBe('staple')
    }
  })

  it('classifies fats and liquids as tier 3', () => {
    for (const name of ['cooking oil', 'butter', 'coconut milk', 'milk', 'water', 'cheddar cheese', 'yogurt']) {
      expect(classifyIngredientRole(name), name).toBe('fat-liquid')
    }
  })

  it('classifies the aromatics as tier 4', () => {
    for (const name of ['onion', 'garlic', 'ginger', 'red chili', 'tomato', 'lemongrass', 'spring onion']) {
      expect(classifyIngredientRole(name), name).toBe('aromatic')
    }
  })

  it('classifies seasonings and condiments as tier 5', () => {
    for (const name of ['salt', 'sugar', 'palm sugar', 'vinegar', 'soy sauce', 'oyster sauce', 'fish sauce', 'chili sauce', 'tomato sauce', 'sesame oil', 'prepared mustard', 'sambal paste', 'shrimp paste', 'lime', 'orange']) {
      expect(classifyIngredientRole(name), name).toBe('seasoning')
    }
  })

  it('classifies herbs, spices and garnishes as tier 6', () => {
    for (const name of ['coriander', 'curry powder', 'turmeric powder', 'white pepper', 'peanuts', 'cashew nuts']) {
      expect(classifyIngredientRole(name), name).toBe('garnish')
    }
  })

  it('resolves catalogue aliases before falling back to heuristics', () => {
    // "cilantro" is a catalogue alias of coriander: a garnish, not a protein,
    // even though the heuristic patterns also mention coriander.
    expect(classifyIngredientRole('cilantro')).toBe('garnish')
  })

  it('classifies free-text names through the keyword heuristics', () => {
    expect(classifyIngredientRole('salmon')).toBe('centerpiece')
    expect(classifyIngredientRole('spaghetti')).toBe('staple')
    expect(classifyIngredientRole('olive oil')).toBe('fat-liquid')
    expect(classifyIngredientRole('shallots')).toBe('aromatic')
    expect(classifyIngredientRole('hoisin sauce')).toBe('seasoning')
    expect(classifyIngredientRole('basil')).toBe('garnish')
  })

  it('never classifies a condiment as a protein, even with fish or chili words', () => {
    expect(classifyIngredientRole('fish sauce')).toBe('seasoning')
    expect(classifyIngredientRole('chili paste')).toBe('seasoning')
    expect(classifyIngredientRole('oyster sauce')).toBe('seasoning')
  })

  it('returns other for unplaceable names and empty input', () => {
    expect(classifyIngredientRole('xzqqv blorp')).toBe('other')
    expect(classifyIngredientRole('   ')).toBe('other')
  })
})

describe('groupIngredientsByRole', () => {
  it('groups a mixed ingredient list in hierarchy order, centerpieces first', () => {
    const groups = groupIngredientsByRole([
      'salt',
      'chicken breast',
      'garlic',
      'white rice',
      'cooking oil',
      'coriander',
    ])

    expect(groups.map((group) => group.role)).toEqual([
      'centerpiece',
      'staple',
      'fat-liquid',
      'aromatic',
      'seasoning',
      'garnish',
    ])
    expect(groups[0].names).toEqual(['chicken breast'])
    expect(groups[4].names).toEqual(['salt'])
  })

  it('keeps several ingredients in the same tier in their given order', () => {
    const groups = groupIngredientsByRole(['tofu', 'prawns', 'egg'])
    expect(groups).toHaveLength(1)
    expect(groups[0].names).toEqual(['tofu', 'prawns', 'egg'])
  })

  it('skips empty tiers and puts unclassifiable names last', () => {
    const groups = groupIngredientsByRole(['beef', 'xzqqv blorp'])
    expect(groups.map((group) => group.role)).toEqual(['centerpiece', 'other'])
    expect(groups[1].names).toEqual(['xzqqv blorp'])
  })

  it('orders every declared role', () => {
    expect(INGREDIENT_ROLE_ORDER).toEqual([
      'centerpiece',
      'staple',
      'fat-liquid',
      'aromatic',
      'seasoning',
      'garnish',
    ])
  })
})

describe('findCenterpieceIngredients', () => {
  it('returns only tier-1 names, canonicalised to catalogue ids', () => {
    expect(
      findCenterpieceIngredients(['white rice', 'Chicken Breast', 'eggs', 'garlic']),
    ).toEqual(['chicken breast', 'egg'])
  })

  it('keeps free-text proteins as trimmed lowercase names', () => {
    expect(findCenterpieceIngredients(['Salmon fillet', 'turkey'])).toEqual([
      'salmon fillet',
      'turkey',
    ])
  })

  it('returns an empty list when the user has no tier-1 ingredient', () => {
    expect(findCenterpieceIngredients(['white rice', 'soy sauce', 'onion'])).toEqual([])
  })
})
