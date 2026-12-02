import { describe, expect, it } from 'vitest'

import {
  addDaysIso,
  buildDailyNutritionHistory,
  computeManualPortion,
  computeRecipePortion,
  findDuplicateMealLog,
  isPlannedMealEaten,
  nutritionProgress,
  summariseFoodLogs,
  type FoodLogLike,
} from '@shared/food-log'

function fixtureLog(overrides: Partial<FoodLogLike> = {}): FoodLogLike {
  return {
    id: 'log-1',
    date: '2026-12-02',
    mealSlot: 'dinner',
    description: 'Egg (2 piece)',
    calories: 143,
    protein: 12.6,
    carbs: 0.7,
    fat: 9.5,
    source: 'recipe',
    recipeId: 'recipe-1',
    ...overrides,
  }
}

describe('computeManualPortion (portion calculator)', () => {
  it('computes reference nutrition for a gram portion', () => {
    // Egg: 143 kcal / 12.6 g protein / 0.7 g carbs / 9.5 g fat per 100 g.
    const result = computeManualPortion('egg', 200, 'g')
    expect(result.found).toBe(true)
    expect(result.grams).toBe(200)
    expect(result.calories).toBe(286)
    expect(result.protein).toBe(25.2)
    expect(result.carbs).toBe(1.4)
    expect(result.fat).toBe(19)
    expect(result.estimated).toBe(false)
  })

  it('converts pieces using the catalogue piece weight', () => {
    const result = computeManualPortion('egg', 2, 'piece')
    expect(result.found).toBe(true)
    expect(result.grams).toBe(100)
    expect(result.calories).toBe(143)
    expect(result.estimated).toBe(false)
  })

  it('converts kilograms correctly', () => {
    const result = computeManualPortion('egg', 0.1, 'kg')
    expect(result.grams).toBe(100)
    expect(result.calories).toBe(143)
  })

  it('flags portions that had to fall back to a typical amount', () => {
    // Chicken breast has no cup measure, so a cup falls back to defaultGrams.
    const result = computeManualPortion('chicken breast', 1, 'cup')
    expect(result.found).toBe(true)
    expect(result.estimated).toBe(true)
    expect(result.grams).toBeGreaterThan(0)
  })

  it('returns found: false for food outside the catalogue', () => {
    const result = computeManualPortion('unicorn meat', 100, 'g')
    expect(result.found).toBe(false)
    expect(result.calories).toBe(0)
    expect(result.protein).toBe(0)
  })
})

describe('computeRecipePortion', () => {
  const perServing = { calories: 300, protein: 10, carbs: 40, fat: 8 }

  it('scales stored per-serving values by the portions eaten', () => {
    const scaled = computeRecipePortion(perServing, 2)
    expect(scaled.calories).toBe(600)
    expect(scaled.protein).toBe(20)
    expect(scaled.carbs).toBe(80)
    expect(scaled.fat).toBe(16)
  })

  it('supports fractional portions', () => {
    const scaled = computeRecipePortion(perServing, 0.5)
    expect(scaled.calories).toBe(150)
    expect(scaled.protein).toBe(5)
  })

  it('treats invalid portions as one serving', () => {
    expect(computeRecipePortion(perServing, 0).calories).toBe(300)
    expect(computeRecipePortion(perServing, Number.NaN).calories).toBe(300)
  })
})

describe('summariseFoodLogs', () => {
  it('sums nutrition across entries', () => {
    const totals = summariseFoodLogs([
      fixtureLog(),
      fixtureLog({ id: 'log-2', calories: 257.4, protein: 7.4, carbs: 30.3, fat: 4.5 }),
    ])
    expect(totals.calories).toBe(400)
    expect(totals.protein).toBe(20)
    expect(totals.carbs).toBe(31)
    expect(totals.fat).toBe(14)
    expect(totals.entryCount).toBe(2)
  })

  it('returns zeros for an empty log list', () => {
    const totals = summariseFoodLogs([])
    expect(totals.calories).toBe(0)
    expect(totals.entryCount).toBe(0)
  })
})

describe('buildDailyNutritionHistory', () => {
  it('zero-fills missing days and returns ascending dates', () => {
    const history = buildDailyNutritionHistory(
      [fixtureLog({ date: '2026-12-03', calories: 500 })],
      3,
      '2026-12-05',
    )

    expect(history.map((day) => day.date)).toEqual([
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ])
    expect(history[0].calories).toBe(500)
    expect(history[1].calories).toBe(0)
    expect(history[1].entryCount).toBe(0)
  })

  it('combines multiple logs on the same day', () => {
    const history = buildDailyNutritionHistory(
      [
        fixtureLog({ date: '2026-12-05', calories: 400 }),
        fixtureLog({ id: 'log-2', date: '2026-12-05', calories: 300 }),
      ],
      1,
      '2026-12-05',
    )
    expect(history).toHaveLength(1)
    expect(history[0].calories).toBe(700)
    expect(history[0].entryCount).toBe(2)
  })
})

describe('duplicate meal logging prevention', () => {
  it('finds an existing recipe log for the same date, slot and recipe', () => {
    const logs = [fixtureLog()]
    const duplicate = findDuplicateMealLog(logs, {
      date: '2026-12-02',
      slot: 'dinner',
      recipeId: 'recipe-1',
    })
    expect(duplicate?.id).toBe('log-1')
    expect(isPlannedMealEaten(logs, { date: '2026-12-02', slot: 'dinner', recipeId: 'recipe-1' })).toBe(true)
  })

  it('does not match a different slot, date or recipe', () => {
    const logs = [fixtureLog()]
    expect(
      findDuplicateMealLog(logs, { date: '2026-12-02', slot: 'lunch', recipeId: 'recipe-1' }),
    ).toBeNull()
    expect(
      findDuplicateMealLog(logs, { date: '2026-12-03', slot: 'dinner', recipeId: 'recipe-1' }),
    ).toBeNull()
    expect(
      findDuplicateMealLog(logs, { date: '2026-12-02', slot: 'dinner', recipeId: 'recipe-2' }),
    ).toBeNull()
  })

  it('never treats manual logs as planned-meal duplicates', () => {
    const logs = [fixtureLog({ source: 'manual', recipeId: null })]
    expect(
      isPlannedMealEaten(logs, { date: '2026-12-02', slot: 'dinner', recipeId: 'recipe-1' }),
    ).toBe(false)
  })
})

describe('nutritionProgress', () => {
  const targets = { calories: 2000, proteinGrams: 100, carbGrams: 250, fatGrams: 67 }

  it('marks intake inside the ±10% band as within target', () => {
    const progress = nutritionProgress(
      { calories: 1900, protein: 90, carbs: 200, fat: 60, entryCount: 3 },
      targets,
    )
    expect(progress.caloriesPercent).toBe(95)
    expect(progress.caloriesStatus).toBe('within')
  })

  it('marks clearly low intake as under target', () => {
    const progress = nutritionProgress(
      { calories: 1500, protein: 50, carbs: 150, fat: 40, entryCount: 2 },
      targets,
    )
    expect(progress.caloriesPercent).toBe(75)
    expect(progress.caloriesStatus).toBe('under')
  })

  it('marks intake above the band as over target', () => {
    const progress = nutritionProgress(
      { calories: 2300, protein: 120, carbs: 300, fat: 80, entryCount: 5 },
      targets,
    )
    expect(progress.caloriesPercent).toBe(115)
    expect(progress.caloriesStatus).toBe('over')
  })

  it('handles a missing target without dividing by zero', () => {
    const progress = nutritionProgress(
      { calories: 500, protein: 20, carbs: 60, fat: 15, entryCount: 1 },
      { calories: 0, proteinGrams: 0, carbGrams: 0, fatGrams: 0 },
    )
    expect(progress.caloriesPercent).toBe(100)
  })
})

describe('addDaysIso', () => {
  it('crosses month and year boundaries', () => {
    expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDaysIso('2026-03-01', -1)).toBe('2026-02-28')
  })
})
