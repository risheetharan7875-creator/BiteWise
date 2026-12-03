import {
  BookOpen,
  CalendarDays,
  ChefHat,
  Leaf,
  Link2,
  LoaderCircle,
  RefreshCw,
  ShoppingBasket,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { calculateBudgetSummary, type BudgetSummary } from '@shared/budget'
import {
  addDaysIso,
  buildDailyNutritionHistory,
  nutritionProgress,
  summariseFoodLogs,
} from '@shared/food-log'
import { buildCalorieTrend, buildMealCompletion, buildWeeklySpending } from '@shared/dashboard'
import { NUTRITION_ESTIMATE_DISCLAIMER } from '@shared/nutrition-targets'
import { MEAL_SLOT_LABELS } from '@shared/registries'
import type { MealSlot } from '@shared/types'

import { AppHeroHeader } from '@/components/common/app-hero-header'
import { FoodImage } from '@/components/common/food-image'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { loadBudget, loadExpenses } from '@/services/budget-service'
import { getWeekStart, loadMealPlan } from '@/services/meal-planner-service'
import {
  loadFoodLogs,
  loadNutritionGoal,
  targetsFromGoal,
} from '@/services/nutrition-service'
import type {
  BudgetDocument,
  ExpenseDocument,
  FoodLogDocument,
  MealPlanDocument,
  NutritionGoalDocument,
} from '@/types/firestore'

/** Chart colours from the approved Bold Modern Malaysian palette. */
const CHART_SPENDING = '#D02F2C'
const CHART_SPENDING_HOVER = '#B4231C'
const CHART_CALORIES = '#173F2E'
const CHART_TARGET = '#E89A0C'
const CHART_GRID = '#DDE5DC'
const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #DDE5DC',
  borderRadius: '12px',
  boxShadow: '0 6px 18px rgba(23, 32, 27, 0.10)',
}

/** Display order of meal slots inside a planned day. */
const SLOT_ORDER: Record<MealSlot, number> = { breakfast: 0, lunch: 1, dinner: 2, snack: 3 }

/** Trailing "(N servings)" suffix on recipe food log descriptions. */
const SERVINGS_SUFFIX = /\s*\(\s*\d+\s+servings?\s*\)\s*$/i

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function formatDay(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

function formatMoney(value: number): string {
  return `RM ${value.toFixed(2)}`
}

/** Presentational greeting derived from the local hour. */
function greetingForHour(hour: number): string {
  if (hour < 12) {
    return 'Good morning'
  }
  if (hour < 18) {
    return 'Good afternoon'
  }
  return 'Good evening'
}

interface UpcomingMeal {
  date: string
  slot: MealSlot
  servings: number
  /** Recipe title recovered from this week's food logs, when one exists. */
  name: string | null
}

export default function DashboardPage() {
  const { user, isGuest, guestData } = useAuth()
  const store = useMemo(() => ({ user, guestData }), [user, guestData])

  const [budget, setBudget] = useState<BudgetDocument | null>(null)
  const [expenses, setExpenses] = useState<ExpenseDocument[]>([])
  const [goal, setGoal] = useState<NutritionGoalDocument | null>(null)
  const [logs, setLogs] = useState<FoodLogDocument[]>([])
  const [plan, setPlan] = useState<MealPlanDocument | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const today = todayIso()
  const weekStart = useMemo(() => getWeekStart(new Date()), [])
  const weekEnd = addDaysIso(weekStart, 6)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // One log range covering both the current week and the 7-day trend.
      const trendStart = addDaysIso(today, -6)
      const rangeStart = trendStart < weekStart ? trendStart : weekStart
      const rangeEnd = weekEnd > today ? weekEnd : today
      const [storedBudget, storedExpenses, storedGoal, storedLogs, storedPlan] =
        await Promise.all([
          loadBudget(store),
          loadExpenses(store),
          loadNutritionGoal(store),
          loadFoodLogs(store, rangeStart, rangeEnd),
          loadMealPlan(store, weekStart),
        ])
      setBudget(storedBudget)
      setExpenses(storedExpenses)
      setGoal(storedGoal)
      setLogs(storedLogs)
      setPlan(storedPlan)
    } catch {
      setError('Dashboard records could not be loaded. Please refresh and try again.')
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, weekStart])

  useEffect(() => {
    const load = async () => {
      await refresh()
    }
    void load()
  }, [refresh])

  const targets = useMemo(() => targetsFromGoal(goal), [goal])

  const weeklySpending = useMemo(
    () => buildWeeklySpending(expenses, weekStart),
    [expenses, weekStart],
  )

  const budgetSummary: BudgetSummary | null = useMemo(() => {
    if (!budget) {
      return null
    }
    return calculateBudgetSummary({
      amount: budget.amount,
      period: budget.period,
      estimatedSpending: 0,
      actualSpending: weeklySpending.total,
      windowDays: 7,
      householdSize: budget.householdSize,
    })
  }, [budget, weeklySpending])

  const purchases = useMemo(
    () =>
      expenses
        .filter((expense) => expense.source === 'grocery' || expense.category === 'Groceries')
        .filter((expense) => expense.date >= weekStart && expense.date <= weekEnd)
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [expenses, weekStart, weekEnd],
  )

  const weekLogs = useMemo(
    () => logs.filter((log) => log.date >= weekStart && log.date <= weekEnd),
    [logs, weekStart, weekEnd],
  )

  const completion = useMemo(
    () => buildMealCompletion(plan, weekLogs, today),
    [plan, weekLogs, today],
  )

  const todayTotals = useMemo(
    () => summariseFoodLogs(logs.filter((log) => log.date === today)),
    [logs, today],
  )

  const progress = useMemo(
    () => (targets ? nutritionProgress(todayTotals, targets) : null),
    [todayTotals, targets],
  )

  const trend = useMemo(() => {
    const history = buildDailyNutritionHistory(logs, 7, today)
    return buildCalorieTrend(history, targets?.calories ?? 0)
  }, [logs, today, targets])

  /**
   * Planned meals still ahead (today onward). Plan documents only store
   * recipe ids, so the display name is recovered from this week's own food
   * logs when the recipe has already been logged; otherwise the slot label
   * stands in. No new records are loaded for this.
   */
  const upcomingMeals = useMemo<UpcomingMeal[]>(() => {
    if (!plan) {
      return []
    }
    const nameByRecipeId = new Map<string, string>()
    for (const log of weekLogs) {
      if (log.recipeId && !nameByRecipeId.has(log.recipeId)) {
        nameByRecipeId.set(log.recipeId, log.description)
      }
    }
    return plan.days
      .filter((day) => day.date >= today)
      .flatMap((day) =>
        day.meals
          .filter((meal) => meal.recipeId)
          .map((meal) => ({
            date: day.date,
            slot: meal.slot,
            servings: meal.servings,
            name: nameByRecipeId.get(meal.recipeId as string)?.replace(SERVINGS_SUFFIX, '') ?? null,
          })),
      )
      .sort((a, b) =>
        a.date === b.date ? SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot] : a.date < b.date ? -1 : 1,
      )
  }, [plan, weekLogs, today])

  const displayName = user?.displayName ?? user?.email?.split('@')[0] ?? 'guest eater'
  const greeting = greetingForHour(new Date().getHours())

  if (loading) {
    return (
      <section>
        <AppHeroHeader
          eyebrow="Dashboard"
          title="Progress dashboard"
          description="A single view of budget, spending, meals and nutrition records."
        />
        <Card className="rounded-xl">
          <CardContent className="flex items-center gap-3 py-10 text-body-sm text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            Loading your records…
          </CardContent>
        </Card>
      </section>
    )
  }

  return (
    <section className="space-y-6">
      <AppHeroHeader
        eyebrow="Dashboard"
        title="Progress dashboard"
        description="Everything below is derived from your own records. No sample data."
      >
        <Button type="button" variant="chilli" size="sm" onClick={() => void refresh()}>
          <RefreshCw aria-hidden="true" />
          Refresh
        </Button>
      </AppHeroHeader>

      {error ? (
        <div role="alert" className="rounded-xl border border-danger/30 bg-danger-bg p-4 text-body-sm text-danger">
          {error}
        </div>
      ) : null}

      {/* ---------- Hero band ---------- */}
      <Card className="overflow-hidden rounded-2xl">
        <div className="grid md:grid-cols-2">
          <div className="relative min-h-44 md:min-h-56">
            <FoodImage
              recipeName={upcomingMeals[0]?.name}
              alt="A spread of Malaysian home-cooked dishes"
              eager
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span
              aria-hidden="true"
              className="absolute left-4 top-4 inline-flex size-2.5 rounded-full bg-turmeric-300"
            />
          </div>
          <div className="flex flex-col justify-center gap-4 bg-surface p-5 sm:p-6">
            <div>
              <p className="font-display text-h3 font-bold text-forest">
                {greeting}, {displayName}.
              </p>
              <p className="mt-1 text-caption text-muted-foreground">
                {formatDay(weekStart)} – {formatDay(weekEnd)}
                {isGuest ? ' · guest mode (records stay in this browser)' : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatChip
                label="Grocery budget"
                value={budgetSummary ? `${formatMoney(budgetSummary.remainingActual)} left` : 'None set'}
              />
              <StatChip label="Calories today" value={`${todayTotals.calories} kcal`} />
              <StatChip
                label="Meals planned"
                value={
                  completion.plannedCount > 0
                    ? `${completion.plannedCount} this week`
                    : 'None this week'
                }
              />
            </div>
          </div>
        </div>
      </Card>

      {/* ---------- Summary tiles ---------- */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <WeeklyBudgetCard summary={budgetSummary} />
        <StatTile
          label="Today's calories"
          value={targets ? `${todayTotals.calories} / ${targets.calories}` : `${todayTotals.calories}`}
          detail={targets ? 'kcal vs estimated target' : 'kcal logged · no target set'}
        />
        <StatTile
          label="Weekly meal completion"
          value={
            completion.plannedCount > 0 ? `${completion.percent}%` : 'None'
          }
          detail={
            completion.plannedCount > 0
              ? `${completion.eatenCount} of ${completion.plannedCount} planned meals eaten`
              : 'No planned meals this week'
          }
        />
      </div>

      {budgetSummary?.warning ? (
        <div role="alert" className="rounded-xl border border-warning/40 bg-warning-bg p-4 text-body-sm text-warning">
          {budgetSummary.warning}
        </div>
      ) : null}

      {/* ---------- Charts ---------- */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Weekly spending</CardTitle>
            <CardDescription>
              Recorded purchases per day, {formatDay(weekStart)} – {formatDay(weekEnd)}. Total{' '}
              {formatMoney(weeklySpending.total)}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {weeklySpending.total === 0 && expenses.length === 0 ? (
              <p className="py-8 text-center text-body-sm text-muted-foreground">
                No purchases recorded yet. Record one from the{' '}
                <Link className="underline" to={ROUTES.budget}>
                  budget planner
                </Link>
                .
              </p>
            ) : (
              <div className="h-56 w-full" role="img" aria-label="Bar chart of daily spending for this week">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklySpending.days} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                    <CartesianGrid stroke={CHART_GRID} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(value: string) => formatDay(value).split(' ')[0]}
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={44} />
                    <Tooltip
                      labelFormatter={(label) => formatDay(String(label))}
                      formatter={(value) => [formatMoney(Number(value)), 'Spent']}
                      contentStyle={CHART_TOOLTIP_STYLE}
                    />
                    <Bar
                      dataKey="amount"
                      name="Spent"
                      fill={CHART_SPENDING}
                      radius={[6, 6, 0, 0]}
                      activeBar={{ fill: CHART_SPENDING_HOVER }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Nutrition trend</CardTitle>
            <CardDescription>
              Calories logged per day for the last seven days{targets ? ', against your estimated target' : ''}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <p className="py-8 text-center text-body-sm text-muted-foreground">
                No food logs yet. Confirm meals in the{' '}
                <Link className="underline" to={ROUTES.nutrition}>
                  nutrition tracker
                </Link>
                .
              </p>
            ) : (
              <div className="h-56 w-full" role="img" aria-label="Line chart of daily calories for the last seven days">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                    <CartesianGrid stroke={CHART_GRID} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(value: string) => formatDay(value).split(' ')[0]}
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={44} />
                    <Tooltip
                      labelFormatter={(label) => formatDay(String(label))}
                      formatter={(value, name) =>
                        name === 'target'
                          ? [`${value} kcal`, 'Target']
                          : [`${value} kcal`, 'Logged']
                      }
                      contentStyle={CHART_TOOLTIP_STYLE}
                    />
                    <Line
                      type="monotone"
                      dataKey="target"
                      name="target"
                      stroke={CHART_TARGET}
                      strokeDasharray="6 4"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="calories"
                      name="logged"
                      stroke={CHART_CALORIES}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ---------- Macro progress & purchases ---------- */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Macronutrient progress (today)</CardTitle>
            <CardDescription>From confirmed food logs only.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {progress && targets ? (
              <>
                <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                  <CalorieRing
                    percent={progress.caloriesPercent}
                    calories={todayTotals.calories}
                    target={targets.calories}
                  />
                  <div className="w-full space-y-3">
                    <MacroBar
                      label="Calories"
                      percent={progress.caloriesPercent}
                      fill={progress.caloriesStatus === 'over' ? 'bg-warning' : 'bg-primary-800'}
                    />
                    <MacroBar label="Protein" percent={progress.proteinPercent} fill="bg-chilli-600" />
                    <MacroBar label="Carbs" percent={progress.carbsPercent} fill="bg-turmeric-500" />
                    <MacroBar label="Fat" percent={progress.fatPercent} fill="bg-forest" />
                  </div>
                </div>
                <p className="text-caption text-muted-foreground">
                  {todayTotals.calories} of {targets.calories} kcal · protein {todayTotals.protein} of{' '}
                  {targets.proteinGrams} g · carbs {todayTotals.carbs} of {targets.carbGrams} g · fat{' '}
                  {todayTotals.fat} of {targets.fatGrams} g
                </p>
                <p className="text-caption text-muted-foreground">{NUTRITION_ESTIMATE_DISCLAIMER}</p>
              </>
            ) : todayTotals.entryCount > 0 ? (
              <p className="py-4 text-center text-body-sm text-muted-foreground">
                {todayTotals.calories} kcal logged today.{' '}
                <Link className="underline" to={ROUTES.nutrition}>
                  Set a daily target
                </Link>{' '}
                to track progress.
              </p>
            ) : (
              <p className="py-4 text-center text-body-sm text-muted-foreground">
                Nothing logged today. Nothing is logged automatically. Confirm meals in the{' '}
                <Link className="underline" to={ROUTES.nutrition}>
                  nutrition tracker
                </Link>
                .
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingBasket className="size-4" aria-hidden="true" />
              Grocery purchases this week
            </CardTitle>
            <CardDescription>
              {purchases.length > 0
                ? `${purchases.length} purchase(s) · ${formatMoney(weeklySpending.total)} recorded`
                : 'Actual purchases recorded in the budget planner'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {purchases.length === 0 ? (
              <p className="py-4 text-center text-body-sm text-muted-foreground">
                No purchases recorded this week. Record actual spending in the{' '}
                <Link className="underline" to={ROUTES.budget}>
                  budget planner
                </Link>
                .
              </p>
            ) : (
              <ul className="divide-y divide-border-soft">
                {purchases.slice(0, 5).map((purchase) => (
                  <li key={purchase.id} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-body-sm text-ink">{purchase.description}</p>
                      <p className="text-caption text-muted-foreground">{formatDay(purchase.date)}</p>
                    </div>
                    <p className="text-body-sm font-medium text-ink">
                      {formatMoney(purchase.amount)}
                    </p>
                  </li>
                ))}
                {purchases.length > 5 ? (
                  <li className="py-2 text-caption text-muted-foreground">
                    + {purchases.length - 5} more. See the{' '}
                    <Link className="underline" to={ROUTES.budget}>
                      budget planner
                    </Link>
                  </li>
                ) : null}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ---------- Upcoming meals ---------- */}
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Upcoming meals</CardTitle>
          <CardDescription>Meals still ahead in this week's plan.</CardDescription>
        </CardHeader>
        <CardContent>
          {upcomingMeals.length === 0 ? (
            <p className="py-8 text-center text-body-sm text-muted-foreground">
              No meals ahead in this week's plan. Use the meal planner to fill the coming days.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {upcomingMeals.map((meal) => (
                <li
                  key={`${meal.date}-${meal.slot}`}
                  className="overflow-hidden rounded-xl border border-border-soft bg-canvas"
                >
                  <FoodImage
                    recipeName={meal.name}
                    alt={meal.name ?? `Planned ${MEAL_SLOT_LABELS[meal.slot].toLowerCase()}`}
                    className="h-24 w-full rounded-t-xl object-cover sm:h-28"
                  />
                  <div className="p-3">
                    <p className="truncate text-body-sm font-medium text-ink">
                      {meal.name ?? MEAL_SLOT_LABELS[meal.slot]}
                    </p>
                    <p className="mt-0.5 text-caption text-muted-foreground">
                      {MEAL_SLOT_LABELS[meal.slot]} · {formatDay(meal.date)} · {meal.servings} serving(s)
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* ---------- Quick shortcuts ---------- */}
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 className="size-4" aria-hidden="true" />
            Quick shortcuts
          </CardTitle>
          <CardDescription>Jump straight into the tools behind these numbers.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ShortcutLink
            to={ROUTES.recipes}
            icon={<BookOpen className="size-5" aria-hidden="true" />}
            badgeClassName="bg-chilli-50 text-chilli-700"
            title="Generate recipes"
            description="From ingredients you already have"
          />
          <ShortcutLink
            to={ROUTES.mealPlanner}
            icon={<CalendarDays className="size-5" aria-hidden="true" />}
            badgeClassName="bg-turmeric-100 text-turmeric-600"
            title="Plan your week"
            description="Seven days of meals with cost estimates"
          />
          <ShortcutLink
            to={ROUTES.nutrition}
            icon={<Leaf className="size-5" aria-hidden="true" />}
            badgeClassName="bg-primary-100 text-primary-700"
            title="Log what you ate"
            description="Confirm meals and track nutrition"
          />
          <ShortcutLink
            to={ROUTES.cookIndex}
            icon={<ChefHat className="size-5" aria-hidden="true" />}
            badgeClassName="bg-peach text-chilli-700"
            title="Cook With Me"
            description="Step-by-step cooking sessions"
          />
        </CardContent>
      </Card>

      {budget ? (
        <p className="text-caption text-muted-foreground">
          Budget and spending figures come from your saved budget and recorded purchases. Nutrition
          figures come from your confirmed food logs and reference data.
        </p>
      ) : (
        <p className="text-caption text-muted-foreground">
          Set up a budget, plan meals and log food. This dashboard fills in from your real records.
          <Wallet className="ml-1 inline size-3" aria-hidden="true" />
        </p>
      )}
    </section>
  )
}

/** One glanceable stat chip in the hero band. Values reuse existing totals. */
function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-baseline gap-1.5 rounded-full border border-border-soft bg-cream px-3 py-1.5">
      <span className="text-caption text-subtle">{label}</span>
      <span className="text-body-sm font-semibold text-ink">{value}</span>
    </span>
  )
}

/**
 * Weekly grocery budget summary. Combines the two former budget stat tiles
 * (same labels, values and details) with a spent-progress bar.
 */
function WeeklyBudgetCard({ summary }: { summary: BudgetSummary | null }) {
  const spentPercent =
    summary && summary.amount > 0 ? (summary.actualSpending / summary.amount) * 100 : 0
  const clamped = Math.min(100, Math.max(0, spentPercent))
  const over = summary?.actualStatus === 'over'
  return (
    <Card className="rounded-xl sm:col-span-2">
      <CardContent className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
          <div>
            <p className="text-caption text-subtle">Current budget</p>
            <p className="mt-1 text-number-md text-ink">
              {summary ? formatMoney(summary.amount) : 'None'}
            </p>
            <p className="mt-1 text-caption text-muted-foreground">
              {summary ? `${summary.period} budget · ${summary.householdSize} person(s)` : 'No budget set yet'}
            </p>
          </div>
          <div>
            <p className="text-caption text-subtle">Remaining grocery budget</p>
            <p
              className={`mt-1 text-number-md ${summary ? 'font-bold text-chilli-600' : 'text-ink'}`}
            >
              {summary ? formatMoney(summary.remainingActual) : 'None'}
            </p>
            <p className="mt-1 text-caption text-muted-foreground">
              {summary ? (
                `Spent ${formatMoney(summary.actualSpending)} this week`
              ) : (
                <Link className="underline" to={ROUTES.budget}>Set up a budget</Link>
              )}
            </p>
          </div>
        </div>
        {summary ? (
          <div className="mt-4 space-y-2">
            <div
              role="progressbar"
              aria-label="Weekly grocery budget spent"
              aria-valuenow={Math.round(clamped)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 rounded-full bg-primary-100"
            >
              <div
                className={`h-2.5 rounded-full ${over ? 'bg-danger' : 'bg-forest'}`}
                style={{ width: `${clamped}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-caption text-muted-foreground">
                {Math.round(spentPercent)}% of this week's budget spent
              </p>
              <Badge
                variant={over ? 'danger' : summary.actualStatus === 'near_limit' ? 'warning' : 'success'}
              >
                {over ? 'Over budget' : summary.actualStatus === 'near_limit' ? 'Near limit' : 'Within budget'}
              </Badge>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

function StatTile({
  label,
  value,
  detail,
}: {
  label: string
  value: string
  detail: ReactNode
}) {
  return (
    <Card className="rounded-xl">
      <CardContent className="p-4">
        <p className="text-caption text-subtle">{label}</p>
        <p className="mt-1 text-number-md text-ink">{value}</p>
        <p className="mt-1 text-caption text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  )
}

/** Circular calorie indicator: plain inline SVG, no new dependencies. */
function CalorieRing({
  percent,
  calories,
  target,
}: {
  percent: number
  calories: number
  target: number
}) {
  const clamped = Math.min(100, Math.max(0, percent))
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - clamped / 100)
  return (
    <div className="relative shrink-0">
      <svg viewBox="0 0 120 120" className="size-32" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#D8EBE2" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="#D02F2C"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="text-number-md text-ink">{calories}</p>
        <p className="text-caption text-muted-foreground">of {target} kcal</p>
      </div>
    </div>
  )
}

function MacroBar({
  label,
  percent,
  fill,
}: {
  label: string
  percent: number
  fill: string
}) {
  const clamped = Math.min(100, Math.max(0, percent))
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-caption font-medium text-ink">{label}</p>
        <p className="text-caption text-muted-foreground">{percent.toFixed(0)}%</p>
      </div>
      <div
        role="progressbar"
        aria-label={`${label} progress today`}
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1 h-2 rounded-full bg-primary-100"
      >
        <div className={`h-2 rounded-full ${fill}`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  )
}

function ShortcutLink({
  to,
  icon,
  badgeClassName,
  title,
  description,
}: {
  to: string
  icon: ReactNode
  badgeClassName: string
  title: string
  description: string
}) {
  return (
    <Link
      to={to}
      className="flex items-start gap-3 rounded-xl border border-border-soft bg-surface p-3 shadow-card transition hover:ring-2 hover:ring-chilli-500/25"
    >
      <span
        className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg ${badgeClassName}`}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-body-sm font-medium text-ink">{title}</span>
        <span className="block text-caption text-muted-foreground">{description}</span>
      </span>
    </Link>
  )
}
