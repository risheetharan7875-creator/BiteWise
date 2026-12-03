import {
  BookOpen,
  CalendarDays,
  ChefHat,
  Leaf,
  Link2,
  LoaderCircle,
  ShoppingBasket,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCallback, useEffect, useMemo, useState } from 'react'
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

import { PageHeader } from '@/components/common/page-header'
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

const CHART_PRIMARY = '#1a422d'
const CHART_TARGET = '#0d9488'
const CHART_GRID = '#d8ded9'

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

  const displayName = user?.displayName ?? user?.email?.split('@')[0] ?? 'guest eater'

  if (loading) {
    return (
      <section>
        <PageHeader
          title="Progress dashboard"
          description="A single view of budget, spending, meals and nutrition records."
          badgeLabel="Live"
        />
        <Card>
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
      <PageHeader
        title="Progress dashboard"
        description="Everything below is derived from your own records. No sample data."
        badgeLabel="Live"
      />

      {error ? (
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger-bg p-4 text-body-sm text-danger">
          {error}
        </div>
      ) : null}

      {/* ---------- Welcome ---------- */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="text-body-sm font-semibold text-ink">
              Welcome back, {displayName}.
            </p>
            <p className="text-caption text-muted-foreground">
              {formatDay(weekStart)} – {formatDay(weekEnd)}
              {isGuest ? ' · guest mode (records stay in this browser)' : ''}
            </p>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={() => void refresh()}>
            <LoaderCircle className="size-4" aria-hidden="true" />
            Refresh
          </Button>
        </CardContent>
      </Card>

      {/* ---------- Summary tiles ---------- */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {budgetSummary ? (
          <>
            <StatTile
              label="Current budget"
              value={formatMoney(budgetSummary.amount)}
              detail={`${budgetSummary.period} budget · ${budgetSummary.householdSize} person(s)`}
            />
            <StatTile
              label="Remaining grocery budget"
              value={formatMoney(budgetSummary.remainingActual)}
              detail={`Spent ${formatMoney(budgetSummary.actualSpending)} this week`}
              tone={budgetSummary.actualStatus}
            />
          </>
        ) : (
          <>
            <StatTile label="Current budget" value="None" detail="No budget set yet" />
            <StatTile
              label="Remaining grocery budget"
              value="None"
              detail={<Link className="underline" to={ROUTES.budget}>Set up a budget</Link>}
            />
          </>
        )}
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
        <div role="alert" className="rounded-lg border border-warning/40 bg-warning-bg p-4 text-body-sm text-warning">
          {budgetSummary.warning}
        </div>
      ) : null}

      {/* ---------- Charts ---------- */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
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
                    />
                    <Bar dataKey="amount" name="Spent" fill={CHART_PRIMARY} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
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
                      stroke={CHART_PRIMARY}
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
        <Card>
          <CardHeader>
            <CardTitle>Macronutrient progress (today)</CardTitle>
            <CardDescription>From confirmed food logs only.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {progress && targets ? (
              <>
                <div className="space-y-3">
                  <MacroBar label="Calories" percent={progress.caloriesPercent} over={progress.caloriesStatus === 'over'} />
                  <MacroBar label="Protein" percent={progress.proteinPercent} />
                  <MacroBar label="Carbs" percent={progress.carbsPercent} />
                  <MacroBar label="Fat" percent={progress.fatPercent} />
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

        <Card>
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

      {/* ---------- Quick shortcuts ---------- */}
      <Card>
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
            title="Generate recipes"
            description="From ingredients you already have"
          />
          <ShortcutLink
            to={ROUTES.mealPlanner}
            icon={<CalendarDays className="size-5" aria-hidden="true" />}
            title="Plan your week"
            description="Seven days of meals with cost estimates"
          />
          <ShortcutLink
            to={ROUTES.nutrition}
            icon={<Leaf className="size-5" aria-hidden="true" />}
            title="Log what you ate"
            description="Confirm meals and track nutrition"
          />
          <ShortcutLink
            to={ROUTES.cookIndex}
            icon={<ChefHat className="size-5" aria-hidden="true" />}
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

function StatTile({
  label,
  value,
  detail,
  tone,
}: {
  label: string
  value: string
  detail: React.ReactNode
  tone?: 'within' | 'near_limit' | 'over'
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-caption text-subtle">{label}</p>
        <p className="mt-1 text-number-md text-ink">{value}</p>
        <p className="mt-1 text-caption text-muted-foreground">{detail}</p>
        {tone ? (
          <Badge
            variant={tone === 'over' ? 'danger' : tone === 'near_limit' ? 'warning' : 'success'}
            className="mt-2"
          >
            {tone === 'over' ? 'Over budget' : tone === 'near_limit' ? 'Near limit' : 'Within budget'}
          </Badge>
        ) : null}
      </CardContent>
    </Card>
  )
}

function MacroBar({ label, percent, over = false }: { label: string; percent: number; over?: boolean }) {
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
        className="mt-1 h-2 rounded-full bg-surface"
      >
        <div
          className={`h-2 rounded-full ${over ? 'bg-warning' : 'bg-primary'}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}

function ShortcutLink({
  to,
  icon,
  title,
  description,
}: {
  to: string
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <Link
      to={to}
      className="flex items-start gap-3 rounded-lg border border-border-soft bg-surface p-3 transition hover:border-primary/40"
    >
      <span className="mt-0.5 text-primary">{icon}</span>
      <span>
        <span className="block text-body-sm font-medium text-ink">{title}</span>
        <span className="block text-caption text-muted-foreground">{description}</span>
      </span>
    </Link>
  )
}
