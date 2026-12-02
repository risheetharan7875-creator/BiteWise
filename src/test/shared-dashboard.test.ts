import { describe, expect, it } from 'vitest'

import {
  buildCalorieTrend,
  buildMealCompletion,
  buildWeeklySpending,
  type PlanLike,
  type SpendingLike,
} from '@shared/dashboard'
import type { FoodLogLike } from '@shared/food-log'

function fixtureLog(overrides: Partial<FoodLogLike> = {}): FoodLogLike {
  return {
    id: 'log-1',
    date: '2026-12-02',
    mealSlot: 'dinner',
    description: 'Logged meal',
    calories: 500,
    protein: 20,
    carbs: 60,
    fat: 15,
    source: 'recipe',
    recipeId: 'recipe-1',
    ...overrides,
  }
}

describe('buildWeeklySpending', () => {
  const expenses: SpendingLike[] = [
    { date: '2026-12-01', amount: 12.5 },
    { date: '2026-12-01', amount: 7.25 },
    { date: '2026-12-03', amount: 30 },
    { date: '2026-11-30', amount: 999 }, // before the window
    { date: '2026-12-08', amount: 999 }, // after the window
  ]

  it('sums purchases per day inside the window and zero-fills the rest', () => {
    const week = buildWeeklySpending(expenses, '2026-12-01')
    expect(week.days).toHaveLength(7)
    expect(week.days[0]).toEqual({ date: '2026-12-01', amount: 19.75 })
    expect(week.days[1].amount).toBe(0)
    expect(week.days[2].amount).toBe(30)
    expect(week.total).toBe(49.75)
  })

  it('ignores negative and invalid amounts', () => {
    const week = buildWeeklySpending(
      [{ date: '2026-12-01', amount: -5 }, { date: '2026-12-01', amount: Number.NaN }],
      '2026-12-01',
    )
    expect(week.days[0].amount).toBe(0)
    expect(week.total).toBe(0)
  })

  it('returns all zeros when nothing was recorded', () => {
    const week = buildWeeklySpending([], '2026-12-01')
    expect(week.total).toBe(0)
    expect(week.days.every((day) => day.amount === 0)).toBe(true)
  })
})

describe('buildMealCompletion', () => {
  const plan: PlanLike = {
    startDate: '2026-12-01',
    days: [
      {
        date: '2026-12-01',
        meals: [
          { slot: 'dinner', recipeId: 'recipe-1' },
          { slot: 'lunch', recipeId: 'recipe-2' },
          { slot: 'snack', recipeId: null },
        ],
      },
      {
        date: '2026-12-02',
        meals: [{ slot: 'dinner', recipeId: 'recipe-1' }],
      },
      {
        // Future day: expectations, not misses.
        date: '2026-12-05',
        meals: [{ slot: 'dinner', recipeId: 'recipe-3' }],
      },
    ],
  }

  it('counts eaten planned meals and excludes future days', () => {
    const completion = buildMealCompletion(plan, [fixtureLog()], '2026-12-02')
    // Planned meals on 12-01 and 12-02 (3 total); future 12-05 excluded.
    expect(completion.plannedCount).toBe(3)
    expect(completion.eatenCount).toBe(1)
    expect(completion.remainingCount).toBe(2)
    expect(completion.percent).toBe(33)
  })

  it('counts a meal as eaten only when the slot and recipe match', () => {
    const completion = buildMealCompletion(
      plan,
      [fixtureLog({ mealSlot: 'lunch', recipeId: 'recipe-1' })],
      '2026-12-02',
    )
    expect(completion.eatenCount).toBe(0)
  })

  it('returns zeros without a plan', () => {
    const completion = buildMealCompletion(null, [fixtureLog()], '2026-12-02')
    expect(completion.plannedCount).toBe(0)
    expect(completion.percent).toBe(0)
  })

  it('reports 100% when every past planned meal is confirmed eaten', () => {
    const logs: FoodLogLike[] = [
      fixtureLog({ date: '2026-12-01', mealSlot: 'dinner', recipeId: 'recipe-1' }),
      fixtureLog({ id: 'log-2', date: '2026-12-01', mealSlot: 'lunch', recipeId: 'recipe-2' }),
      fixtureLog({ id: 'log-3', date: '2026-12-02', mealSlot: 'dinner', recipeId: 'recipe-1' }),
    ]
    const completion = buildMealCompletion(plan, logs, '2026-12-02')
    expect(completion.eatenCount).toBe(3)
    expect(completion.percent).toBe(100)
  })
})

describe('buildCalorieTrend', () => {
  it('attaches the target to every history point', () => {
    const trend = buildCalorieTrend(
      [
        { date: '2026-12-01', calories: 1800, protein: 80, carbs: 200, fat: 50, entryCount: 3 },
        { date: '2026-12-02', calories: 0, protein: 0, carbs: 0, fat: 0, entryCount: 0 },
      ],
      2000,
    )
    expect(trend).toEqual([
      { date: '2026-12-01', calories: 1800, target: 2000 },
      { date: '2026-12-02', calories: 0, target: 2000 },
    ])
  })

  it('uses zero when no target is set', () => {
    const trend = buildCalorieTrend(
      [{ date: '2026-12-01', calories: 500, protein: 0, carbs: 0, fat: 0, entryCount: 1 }],
      Number.NaN,
    )
    expect(trend[0].target).toBe(0)
  })
})
