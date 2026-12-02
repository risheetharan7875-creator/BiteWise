import { describe, expect, it } from 'vitest'

import {
  BUDGET_NEAR_LIMIT_RATIO,
  budgetAmountForDays,
  budgetStatus,
  calculateBudgetSummary,
  costPerServing,
  dailyBudgetRate,
} from '@shared/budget'

describe('dailyBudgetRate', () => {
  it('normalises daily, weekly and monthly budgets to a daily rate', () => {
    expect(dailyBudgetRate(30, 'daily')).toBe(30)
    expect(dailyBudgetRate(70, 'weekly')).toBe(10)
    expect(dailyBudgetRate(300, 'monthly')).toBe(10)
  })

  it('treats invalid amounts as zero', () => {
    expect(dailyBudgetRate(-5, 'weekly')).toBe(0)
    expect(dailyBudgetRate(Number.NaN, 'daily')).toBe(0)
  })
})

describe('budgetAmountForDays', () => {
  it('scales a weekly budget to a 7-day window without drift', () => {
    expect(budgetAmountForDays(150, 'weekly', 7)).toBe(150)
  })

  it('scales a monthly budget to a 7-day window', () => {
    // 300 / 30 = 10 per day → 70 for seven days.
    expect(budgetAmountForDays(300, 'monthly', 7)).toBe(70)
  })
})

describe('budgetStatus', () => {
  it('uses the documented thresholds', () => {
    expect(budgetStatus(79.99, 100)).toBe('within')
    expect(budgetStatus(80, 100)).toBe('near_limit')
    expect(budgetStatus(99.99, 100)).toBe('near_limit')
    expect(budgetStatus(100, 100)).toBe('over')
  })

  it('flags any spending against a zero budget as over', () => {
    expect(budgetStatus(0, 0)).toBe('within')
    expect(budgetStatus(1, 0)).toBe('over')
  })

  it('matches the exported near-limit ratio', () => {
    expect(budgetStatus(BUDGET_NEAR_LIMIT_RATIO * 100, 100)).toBe('near_limit')
  })
})

describe('calculateBudgetSummary', () => {
  const base = {
    amount: 140,
    period: 'weekly' as const,
    windowDays: 7,
    householdSize: 2,
  }

  it('compares the grocery estimate and actual purchases separately', () => {
    const summary = calculateBudgetSummary({
      ...base,
      estimatedSpending: 100,
      actualSpending: 60,
    })

    expect(summary.budgetForWindow).toBe(140)
    expect(summary.remainingEstimated).toBe(40)
    expect(summary.remainingActual).toBe(80)
    expect(summary.estimatedUsagePercent).toBe(71.4)
    expect(summary.actualStatus).toBe('within')
    expect(summary.warning).toBeNull()
  })

  it('warns when the grocery estimate is over budget', () => {
    const summary = calculateBudgetSummary({
      ...base,
      estimatedSpending: 160,
      actualSpending: 40,
    })

    expect(summary.estimatedStatus).toBe('over')
    expect(summary.warning).toContain('planned grocery estimate is over')
    expect(summary.remainingEstimated).toBe(-20)
  })

  it('prioritises an actual-spending warning over an estimate warning', () => {
    const summary = calculateBudgetSummary({
      ...base,
      estimatedSpending: 200,
      actualSpending: 180,
    })

    expect(summary.warning).toContain('Actual spending is over')
  })

  it('warns when spending is close to the limit', () => {
    const summary = calculateBudgetSummary({
      ...base,
      estimatedSpending: 120,
      actualSpending: 118,
    })

    expect(summary.actualStatus).toBe('near_limit')
    expect(summary.warning).toContain('close to')
  })

  it('computes per-person amounts from the household size', () => {
    const summary = calculateBudgetSummary({
      ...base,
      estimatedSpending: 100,
      actualSpending: 50,
    })

    expect(summary.householdSize).toBe(2)
    expect(summary.perPersonEstimated).toBe(50)
    expect(summary.perPersonActual).toBe(25)
  })

  it('falls back to a window of seven days and a household of one', () => {
    const summary = calculateBudgetSummary({
      amount: 70,
      period: 'weekly',
      estimatedSpending: 10,
      actualSpending: 5,
      windowDays: 0,
      householdSize: 0,
    })

    expect(summary.windowDays).toBe(7)
    expect(summary.householdSize).toBe(1)
    expect(summary.budgetForWindow).toBe(70)
  })
})

describe('costPerServing', () => {
  it('divides total cost by servings', () => {
    expect(costPerServing(9, 3)).toBe(3)
  })

  it('never divides by zero', () => {
    expect(costPerServing(9, 0)).toBe(9)
  })
})
