/**
 * Dashboard aggregation helpers (Phase 5).
 *
 * The dashboard derives everything from existing application records —
 * budgets, expenses, food logs, meal plans and saved recipes. Nothing is
 * duplicated or stored just for the dashboard; these pure functions only
 * read inputs and shape them for display and charts.
 *
 * Pure TypeScript: no React, no Cloudflare, no Firebase, no DOM.
 */

import { addDaysIso, isPlannedMealEaten, type DailyNutrition, type FoodLogLike } from './food-log'
import type { MealSlot } from './types'

/** Minimal expense fields used for spending aggregation. */
export interface SpendingLike {
  date: string
  amount: number
}

/** Minimal meal-plan fields used for completion aggregation. */
export interface PlanLike {
  startDate: string
  days: Array<{
    date: string
    meals: Array<{ slot: MealSlot; recipeId: string | null }>
  }>
}

/** One day of a spending series (ascending dates). */
export interface DailySpending {
  date: string
  amount: number
}

export interface WeeklySpending {
  days: DailySpending[]
  total: number
}

export interface MealCompletion {
  plannedCount: number
  eatenCount: number
  remainingCount: number
  /** Whole percent of planned meals confirmed eaten. */
  percent: number
}

/** Chart series point for the calorie trend. */
export interface CalorieTrendPoint {
  date: string
  calories: number
  target: number
}

/**
 * Zero-filled daily spending for the `days` days starting at `weekStartIso`.
 * Only dates within the window are counted; everything else is ignored.
 */
export function buildWeeklySpending(
  expenses: SpendingLike[],
  weekStartIso: string,
  days = 7,
): WeeklySpending {
  const safeDays = Number.isFinite(days) && days > 0 ? Math.floor(days) : 7
  const windowEnd = addDaysIso(weekStartIso, safeDays - 1)
  const byDate = new Map<string, number>()
  let total = 0

  for (const expense of expenses) {
    if (expense.date < weekStartIso || expense.date > windowEnd) {
      continue
    }
    const amount = Number.isFinite(expense.amount) ? Math.max(0, expense.amount) : 0
    byDate.set(expense.date, (byDate.get(expense.date) ?? 0) + amount)
    total += amount
  }

  const series: DailySpending[] = []
  for (let offset = 0; offset < safeDays; offset += 1) {
    const date = addDaysIso(weekStartIso, offset)
    series.push({ date, amount: round2(byDate.get(date) ?? 0) })
  }

  return { days: series, total: round2(total) }
}

/**
 * Weekly meal completion: how many planned meals (with a recipe) in the
 * current plan have been confirmed eaten ("I ate this meal" logs).
 * Completion is only counted for meals on or before `todayIso` — future
 * planned meals are expectations, not misses.
 */
export function buildMealCompletion(
  plan: PlanLike | null,
  logs: FoodLogLike[],
  todayIso: string,
): MealCompletion {
  if (!plan) {
    return { plannedCount: 0, eatenCount: 0, remainingCount: 0, percent: 0 }
  }

  let plannedCount = 0
  let eatenCount = 0

  for (const day of plan.days) {
    // Future planned meals are expectations, not missed meals.
    if (day.date > todayIso) {
      continue
    }
    for (const meal of day.meals) {
      if (!meal.recipeId) {
        continue
      }
      plannedCount += 1
      const isEaten = isPlannedMealEaten(logs, {
        date: day.date,
        slot: meal.slot,
        recipeId: meal.recipeId,
      })
      if (isEaten) {
        eatenCount += 1
      }
    }
  }

  const remainingCount = Math.max(0, plannedCount - eatenCount)
  const percent =
    plannedCount > 0 ? Math.round((eatenCount / plannedCount) * 100) : 0

  return { plannedCount, eatenCount, remainingCount, percent }
}

/**
 * Attach the estimated calorie target to a daily nutrition history so the
 * trend chart can show intake against target.
 */
export function buildCalorieTrend(
  history: DailyNutrition[],
  targetCalories: number,
): CalorieTrendPoint[] {
  const target = Number.isFinite(targetCalories) && targetCalories > 0 ? targetCalories : 0
  return history.map((day) => ({ date: day.date, calories: day.calories, target }))
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}
