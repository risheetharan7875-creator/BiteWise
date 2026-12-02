/**
 * Deterministic budget calculations for the Smart Budget Planner.
 *
 * A budget amount always applies to its own period. To compare it with a
 * grocery list or expense window of a different length, the amount is
 * normalised to a daily rate:
 *   daily   → amount
 *   weekly  → amount / 7
 *   monthly → amount / 30
 *
 * The normalised rate is then multiplied by the comparison window. This is
 * intentionally simple and deterministic; it is not a calendar-aware
 * accounting engine.
 */

import type { BudgetPeriod } from './types'

export type BudgetStatus = 'within' | 'near_limit' | 'over'

export const BUDGET_NEAR_LIMIT_RATIO = 0.8
export const BUDGET_DAYS_PER_MONTH = 30

export interface BudgetSummaryInput {
  amount: number
  period: BudgetPeriod
  estimatedSpending: number
  actualSpending: number
  /** Window that the spending figures cover. Defaults to 7 days (a week). */
  windowDays?: number
  householdSize?: number
}

export interface BudgetSummary {
  amount: number
  period: BudgetPeriod
  /** Daily amount equivalent to the configured budget. */
  dailyAmount: number
  /** Weekly amount equivalent to the configured budget. */
  weeklyAmount: number
  /** 30-day amount equivalent to the configured budget. */
  monthlyAmount: number
  /** Budget amount normalised to the spending window. */
  budgetForWindow: number
  windowDays: number
  estimatedSpending: number
  actualSpending: number
  remainingEstimated: number
  remainingActual: number
  estimatedUsagePercent: number
  actualUsagePercent: number
  estimatedStatus: BudgetStatus
  actualStatus: BudgetStatus
  /** The most urgent current warning, or null when comfortably within budget. */
  warning: string | null
  perPersonEstimated: number
  perPersonActual: number
  householdSize: number
}

/** Number of days a configured budget period represents. */
export function budgetPeriodDays(period: BudgetPeriod): number {
  switch (period) {
    case 'daily':
      return 1
    case 'weekly':
      return 7
    case 'monthly':
      return BUDGET_DAYS_PER_MONTH
  }
}

/** Daily budget rate for a configured budget period. */
export function dailyBudgetRate(amount: number, period: BudgetPeriod): number {
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0
  return round2(safeAmount / budgetPeriodDays(period))
}

/** Budget amount normalised to an arbitrary window of days. */
export function budgetAmountForDays(
  amount: number,
  period: BudgetPeriod,
  days: number,
): number {
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0
  const safeDays = Number.isFinite(days) && days > 0 ? days : 1
  // Scale the exact amount rather than the rounded daily rate so a weekly
  // budget always equals itself over a seven-day window (no 0.01 drift).
  return round2((safeAmount / budgetPeriodDays(period)) * safeDays)
}

/** Single source of truth for budget status thresholds. */
export function budgetStatus(spending: number, budgetForWindow: number): BudgetStatus {
  if (budgetForWindow <= 0) {
    return spending > 0 ? 'over' : 'within'
  }
  const ratio = spending / budgetForWindow
  if (ratio >= 1) {
    return 'over'
  }
  if (ratio >= BUDGET_NEAR_LIMIT_RATIO) {
    return 'near_limit'
  }
  return 'within'
}

export function calculateBudgetSummary(input: BudgetSummaryInput): BudgetSummary {
  const windowDays = Number.isFinite(input.windowDays) && (input.windowDays ?? 0) > 0
    ? (input.windowDays as number)
    : 7
  const householdSize =
    Number.isFinite(input.householdSize) && (input.householdSize ?? 0) > 0
      ? Math.floor(input.householdSize as number)
      : 1

  const amount = round2(Math.max(0, input.amount))
  const estimatedSpending = round2(Math.max(0, input.estimatedSpending))
  const actualSpending = round2(Math.max(0, input.actualSpending))

  const dailyAmount = dailyBudgetRate(amount, input.period)
  const weeklyAmount = budgetAmountForDays(amount, input.period, 7)
  const monthlyAmount = budgetAmountForDays(amount, input.period, BUDGET_DAYS_PER_MONTH)
  const budgetForWindow = budgetAmountForDays(amount, input.period, windowDays)

  const estimatedStatus = budgetStatus(estimatedSpending, budgetForWindow)
  const actualStatus = budgetStatus(actualSpending, budgetForWindow)

  let warning: string | null = null
  if (actualStatus === 'over') {
    warning = `Actual spending is over the ${input.period} budget by ${formatMoney(
      actualSpending - budgetForWindow,
    )}.`
  } else if (estimatedStatus === 'over') {
    warning = `The planned grocery estimate is over the ${input.period} budget by ${formatMoney(
      estimatedSpending - budgetForWindow,
    )}.`
  } else if (actualStatus === 'near_limit') {
    warning = `Actual spending is close to the ${input.period} budget.`
  } else if (estimatedStatus === 'near_limit') {
    warning = `The planned grocery estimate is close to the ${input.period} budget.`
  }

  return {
    amount,
    period: input.period,
    dailyAmount,
    weeklyAmount,
    monthlyAmount,
    budgetForWindow,
    windowDays,
    estimatedSpending,
    actualSpending,
    remainingEstimated: round2(budgetForWindow - estimatedSpending),
    remainingActual: round2(budgetForWindow - actualSpending),
    estimatedUsagePercent: usagePercent(estimatedSpending, budgetForWindow),
    actualUsagePercent: usagePercent(actualSpending, budgetForWindow),
    estimatedStatus,
    actualStatus,
    warning,
    perPersonEstimated: round2(estimatedSpending / householdSize),
    perPersonActual: round2(actualSpending / householdSize),
    householdSize,
  }
}

/** Cost per serving from a total cost and positive serving count. */
export function costPerServing(totalCost: number, servings: number): number {
  const safeServings = Number.isFinite(servings) && servings > 0 ? servings : 1
  const safeTotal = Number.isFinite(totalCost) && totalCost > 0 ? totalCost : 0
  return round2(safeTotal / safeServings)
}

function usagePercent(spending: number, budget: number): number {
  if (budget <= 0) {
    return spending > 0 ? 100 : 0
  }
  return Math.round((spending / budget) * 1000) / 10
}

function formatMoney(value: number): string {
  return `RM ${Math.abs(value).toFixed(2)}`
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}
