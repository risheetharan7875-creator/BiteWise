import {
  AlertTriangle,
  ChartPie,
  CheckCircle2,
  LoaderCircle,
  Pencil,
  ReceiptText,
  RefreshCw,
  Repeat,
  Search,
  ShoppingBasket,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import { calculateBudgetSummary } from '@shared/budget'
import { findCheaperAlternatives, USER_PRICE_SOURCE } from '@shared/grocery'
import type { AllergenId, DietaryPreferenceId } from '@shared/types'

import { AppHeroHeader } from '@/components/common/app-hero-header'
import { FoodImage } from '@/components/common/food-image'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useAuth } from '@/auth/auth-context'
import {
  deleteExpense,
  loadBudget,
  loadExpenses,
  recordPurchase,
  saveBudget,
  type BudgetPeriodValue,
} from '@/services/budget-service'
import {
  buildGroceryListForPlan,
  clearLinePriceOverride,
  clearPriceOverride,
  saveLinePriceOverride,
  savePriceOverride,
  type GroceryStoreUser,
} from '@/services/grocery-store'
import { getWeekStart, loadMealPlan } from '@/services/meal-planner-service'
import { loadRecipes } from '@/services/recipe-store'
import { ROUTES } from '@/app/routes'
import type { GroceryLine, GroceryList } from '@shared/grocery'
import type { BudgetDocument, ExpenseDocument, MealPlanDocument } from '@/types/firestore'

const BUDGET_WINDOW_DAYS = 7

/**
 * Brand palette for the grocery category breakdown, matching the approved
 * Bold Modern Malaysian Food-Tech reference design.
 */
const CATEGORY_COLORS = ['#D02F2C', '#173F2E', '#E89A0C', '#FFA94D', '#A9BCA6', '#FFE3C2']

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function formatMoney(value: number): string {
  return `RM ${value.toFixed(2)}`
}

function formatCategoryLabel(category: string): string {
  return category.charAt(0).toUpperCase() + category.slice(1)
}

export default function BudgetPage() {
  const { user, guestData, refreshGuestData } = useAuth()
  const store: GroceryStoreUser = useMemo(() => ({ user, guestData }), [user, guestData])

  const [budget, setBudget] = useState<BudgetDocument | null>(null)
  const [expenses, setExpenses] = useState<ExpenseDocument[]>([])
  const [plan, setPlan] = useState<MealPlanDocument | null>(null)
  const [grocery, setGrocery] = useState<GroceryList | null>(null)
  const [loading, setLoading] = useState(true)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [amountInput, setAmountInput] = useState('150')
  const [periodInput, setPeriodInput] = useState<BudgetPeriodValue>('weekly')
  const [householdInput, setHouseholdInput] = useState('1')

  const [editingPriceKey, setEditingPriceKey] = useState<string | null>(null)
  const [priceInput, setPriceInput] = useState('')
  const [editingLinePriceKey, setEditingLinePriceKey] = useState<string | null>(null)
  const [linePriceInput, setLinePriceInput] = useState('')
  const [purchasingKey, setPurchasingKey] = useState<string | null>(null)
  const [purchaseInput, setPurchaseInput] = useState('')
  const [alternativesKey, setAlternativesKey] = useState<string | null>(null)
  /** Recipe titles for the "Replace in recipe" deep links on unknown rows. */
  const [recipeTitles, setRecipeTitles] = useState<Record<string, string>>({})
  /** Quick search over the grocery list rows (user request 2026-12-03). */
  const [grocerySearch, setGrocerySearch] = useState('')

  // Grocery rows filtered by the search box (name match, case-insensitive).
  // The unfiltered list stays the source of truth for totals and purchases.
  const visibleGroceryLines = useMemo(() => {
    const query = grocerySearch.trim().toLowerCase()
    if (!grocery || !query) {
      return grocery?.lines ?? []
    }
    return grocery.lines.filter((line) => line.name.toLowerCase().includes(query))
  }, [grocery, grocerySearch])

  /**
   * Decorative food-photo strip for the summary hero: up to three recipe
   * names from this week's plan, padded with the generic Malaysian table
   * spread photograph when the plan has fewer meals.
   */
  const foodStripRecipeNames = useMemo(() => {
    const titles: string[] = []
    for (const day of plan?.days ?? []) {
      for (const meal of day.meals) {
        if (meal.recipeId) {
          const title = recipeTitles[meal.recipeId]
          if (title && !titles.includes(title)) {
            titles.push(title)
          }
        }
      }
    }
    return [...titles, null, null, null].slice(0, 3)
  }, [plan, recipeTitles])

  /** Grocery estimate grouped by shopping category, for the breakdown chart. */
  const categoryBreakdown = useMemo(() => {
    if (!grocery) {
      return []
    }
    const totals = new Map<string, number>()
    for (const line of grocery.lines) {
      totals.set(line.category, (totals.get(line.category) ?? 0) + line.estimatedPrice)
    }
    return [...totals.entries()]
      .map(([category, total]) => ({ label: formatCategoryLabel(category), total }))
      .filter((entry) => entry.total > 0)
      .sort((a, b) => b.total - a.total)
  }, [grocery])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const weekStart = getWeekStart(new Date())
      const [storedBudget, storedExpenses, storedPlan, savedRecipes] = await Promise.all([
        loadBudget(store),
        loadExpenses(store),
        loadMealPlan(store, weekStart),
        loadRecipes(store),
      ])
      const list = await buildGroceryListForPlan(store, storedPlan)
      setBudget(storedBudget)
      setExpenses(storedExpenses)
      setPlan(storedPlan)
      setGrocery(list)
      setRecipeTitles(
        Object.fromEntries(savedRecipes.map((recipe) => [recipe.id, recipe.title])),
      )
      if (storedBudget) {
        setAmountInput(String(storedBudget.amount))
        setPeriodInput(storedBudget.period)
        setHouseholdInput(String(storedBudget.householdSize ?? 1))
      }
    } catch {
      setError('The budget planner could not be loaded. Please refresh and try again.')
    } finally {
      setLoading(false)
    }
  }, [store])

  useEffect(() => {
    const load = async () => {
      await refresh()
    }
    void load()
  }, [refresh])

  const today = useMemo(() => new Date().toISOString().slice(0, 10), [])
  const windowStart = addDays(today, -(BUDGET_WINDOW_DAYS - 1))
  const windowExpenses = useMemo(
    () => expenses.filter((expense) => expense.date >= windowStart && expense.date <= today),
    [expenses, windowStart, today],
  )
  const actualSpending = useMemo(
    () => windowExpenses.reduce((total, expense) => total + expense.amount, 0),
    [windowExpenses],
  )

  const summary = useMemo(() => {
    if (!budget) {
      return null
    }
    return calculateBudgetSummary({
      amount: budget.amount,
      period: budget.period,
      estimatedSpending: grocery?.totalEstimatedCost ?? 0,
      actualSpending,
      windowDays: BUDGET_WINDOW_DAYS,
      householdSize: budget.householdSize ?? 1,
    })
  }, [budget, grocery, actualSpending])

  const purchasedKeys = useMemo(
    () =>
      new Set(
        expenses
          .filter((expense) => expense.groceryLineKey)
          .map((expense) => expense.groceryLineKey as string),
      ),
    [expenses],
  )

  const handleSaveBudget = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNotice(null)
    const amount = Number(amountInput)
    const householdSize = Number(householdInput)
    if (!Number.isFinite(amount) || amount < 1) {
      setError('Enter a budget of at least RM 1.')
      return
    }
    if (!Number.isFinite(householdSize) || householdSize < 1) {
      setError('Enter a household size of at least 1.')
      return
    }
    setBusyKey('budget')
    try {
      const saved = await saveBudget(store, {
        amount,
        period: periodInput,
        householdSize,
      })
      setBudget(saved)
      if (!user) {
        refreshGuestData()
      }
      setNotice('Budget saved. Estimates and actual purchases stay separate.')
    } catch {
      setError('The budget could not be saved. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  const handleSavePrice = async (line: GroceryLine) => {
    if (!line.ingredientId) {
      return
    }
    const price = Number(priceInput)
    if (!Number.isFinite(price) || price < 0) {
      setError('Enter a valid price per 100 g.')
      return
    }
    setBusyKey(`price:${line.key}`)
    setError(null)
    try {
      await savePriceOverride(store, line.ingredientId, price, USER_PRICE_SOURCE)
      setEditingPriceKey(null)
      if (!user) {
        refreshGuestData()
      }
      await refresh()
      setNotice(`Price updated for ${line.name}.`)
    } catch {
      setError('The price could not be saved. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  const handleResetPrice = async (line: GroceryLine) => {
    if (!line.ingredientId) {
      return
    }
    setBusyKey(`price:${line.key}`)
    try {
      await clearPriceOverride(store, line.ingredientId)
      if (!user) {
        refreshGuestData()
      }
      await refresh()
      setNotice(`Catalogue estimate restored for ${line.name}.`)
    } catch {
      setError('The price could not be reset. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  const handleSaveLinePrice = async (line: GroceryLine) => {
    const price = Number(linePriceInput)
    if (!Number.isFinite(price) || price <= 0) {
      setError('Enter a price greater than RM 0 for this item.')
      return
    }
    setBusyKey(`line-price:${line.key}`)
    setError(null)
    try {
      await saveLinePriceOverride(
        store,
        { key: line.key, name: line.name, quantity: line.quantity, unit: line.unit },
        price,
        USER_PRICE_SOURCE,
      )
      setEditingLinePriceKey(null)
      if (!user) {
        refreshGuestData()
      }
      await refresh()
      setNotice(`Your price for ${line.name} is now included in the estimate.`)
    } catch {
      setError('The price could not be saved. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  const handleResetLinePrice = async (line: GroceryLine) => {
    setBusyKey(`line-price:${line.key}`)
    try {
      await clearLinePriceOverride(store, line.key)
      setEditingLinePriceKey(null)
      if (!user) {
        refreshGuestData()
      }
      await refresh()
      setNotice(`Price removed for ${line.name}. It is unpriced again.`)
    } catch {
      setError('The price could not be removed. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  const handlePurchase = async (line: GroceryLine) => {
    const amount = Number(purchaseInput)
    if (!Number.isFinite(amount) || amount < 0) {
      setError('Enter the actual amount paid.')
      return
    }
    setBusyKey(`buy:${line.key}`)
    setError(null)
    try {
      await recordPurchase(store, {
        description: line.name,
        amount,
        groceryLineKey: line.key,
        quantity: line.quantity,
        unit: line.unit,
        recipeIds: line.recipeIds,
      })
      setPurchasingKey(null)
      if (!user) {
        refreshGuestData()
      }
      await refresh()
      setNotice(`${line.name} recorded as purchased for ${formatMoney(amount)}.`)
    } catch {
      setError('The purchase could not be saved. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  const handleDeleteExpense = async (expenseId: string) => {
    setBusyKey(`delete:${expenseId}`)
    try {
      await deleteExpense(store, expenseId)
      if (!user) {
        refreshGuestData()
      }
      await refresh()
      setNotice('Expense removed.')
    } catch {
      setError('The expense could not be removed. Please try again.')
    } finally {
      setBusyKey(null)
    }
  }

  if (loading) {
    return (
      <section>
        <AppHeroHeader
          eyebrow="Budget planner"
          title="Smart budget planner"
          description="Compare grocery estimates with actual purchases."
        />
        <Card>
          <CardContent className="flex items-center gap-3 py-10 text-body-sm text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            Loading your budget…
          </CardContent>
        </Card>
      </section>
    )
  }

  return (
    <section className="space-y-6">
      <AppHeroHeader
        eyebrow="Budget planner"
        title="Smart budget planner"
        description="Set a budget, build a grocery list from your meal plan, and track actual purchases separately from estimates."
      />

      {error ? (
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger-bg p-4 text-body-sm text-danger">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="rounded-lg border border-success/30 bg-success-bg p-4 text-body-sm text-success">
          {notice}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-turmeric-100 text-turmeric-600">
              <Wallet aria-hidden="true" className="size-5" />
            </span>
            Budget settings
          </CardTitle>
          <p className="text-body-sm text-muted-foreground">
            All prices are MYR estimates from the BiteWise catalogue, not live
            supermarket prices. Household size is used for per-person figures.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveBudget} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <label htmlFor="budget-amount" className="block text-label text-ink">
                Budget amount (MYR)
              </label>
              <Input
                id="budget-amount"
                type="number"
                min={1}
                step="0.01"
                value={amountInput}
                onChange={(event) => setAmountInput(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="budget-period" className="block text-label text-ink">
                Period
              </label>
              <select
                id="budget-period"
                value={periodInput}
                onChange={(event) => setPeriodInput(event.target.value as BudgetPeriodValue)}
                className="h-10 w-full rounded-lg border border-input bg-white px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div className="space-y-2">
              <label htmlFor="household-size" className="block text-label text-ink">
                Household size
              </label>
              <Input
                id="household-size"
                type="number"
                min={1}
                max={20}
                value={householdInput}
                onChange={(event) => setHouseholdInput(event.target.value)}
              />
            </div>
            <div className="flex items-end gap-2">
              <Button type="submit" variant="chilli" disabled={busyKey === 'budget'}>
                {busyKey === 'budget' ? 'Saving…' : 'Save budget'}
              </Button>
              <Button type="button" variant="ghost" onClick={() => void refresh()}>
                <RefreshCw aria-hidden="true" />
                Refresh
              </Button>
            </div>
          </form>
          <p className="mt-3 text-caption text-subtle">
            Currency: MYR · Country: Malaysia (MY). Only these values are supported.
          </p>
        </CardContent>
      </Card>

      {summary ? (
        <>
          <Card className="overflow-hidden rounded-2xl">
            <CardContent className="p-5 sm:p-6">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-block size-1.5 rounded-full bg-chilli-500"
                    />
                    <p className="text-caption font-semibold uppercase tracking-wide text-subtle">
                      Remaining (actual)
                    </p>
                    <Badge
                      variant={
                        summary.actualStatus === 'over'
                          ? 'danger'
                          : summary.actualStatus === 'near_limit'
                            ? 'warning'
                            : 'success'
                      }
                    >
                      {summary.actualStatus === 'over'
                        ? 'Over'
                        : summary.actualStatus === 'near_limit'
                          ? 'Near limit'
                          : 'Within'}
                    </Badge>
                  </div>
                  <p
                    className={cn(
                      'mt-1 font-display text-number-lg',
                      summary.actualStatus === 'over' || summary.remainingActual < 0
                        ? 'text-danger'
                        : 'text-chilli-600',
                    )}
                  >
                    {formatMoney(summary.remainingActual)}
                  </p>
                  <p className="mt-1 text-body-sm text-muted-foreground">
                    {formatMoney(summary.actualSpending)} spent of{' '}
                    {formatMoney(summary.budgetForWindow)} for the last {summary.windowDays}{' '}
                    days · {formatMoney(summary.perPersonActual)} per person
                  </p>
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(
                      Math.min(100, Math.max(0, summary.actualUsagePercent)),
                    )}
                    aria-label={`Actual spending against the ${summary.windowDays}-day budget`}
                    className="mt-4 h-3 rounded-full bg-primary-100"
                  >
                    <div
                      className={cn(
                        'h-3 rounded-full',
                        summary.actualStatus === 'over'
                          ? 'bg-danger'
                          : summary.actualStatus === 'near_limit'
                            ? 'bg-warning'
                            : 'bg-forest',
                      )}
                      style={{
                        width: `${Math.min(100, Math.max(0, summary.actualUsagePercent))}%`,
                      }}
                    />
                  </div>
                  <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <SummaryStat
                      label={`${summary.period} budget`}
                      value={formatMoney(summary.amount)}
                      detail={`${formatMoney(summary.budgetForWindow)} for ${summary.windowDays} days`}
                    />
                    <SummaryStat
                      label="Grocery estimate"
                      value={formatMoney(summary.estimatedSpending)}
                      detail={`${summary.estimatedUsagePercent.toFixed(1)}% of the ${summary.windowDays}-day budget`}
                      tone={summary.estimatedStatus}
                    />
                    <SummaryStat
                      label="Actual purchases"
                      value={formatMoney(summary.actualSpending)}
                      detail={`${summary.actualUsagePercent.toFixed(1)}% of the ${summary.windowDays}-day budget`}
                      tone={summary.actualStatus}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto">
                  {foodStripRecipeNames.map((recipeName, index) => (
                    <FoodImage
                      key={`${index}-${recipeName ?? 'table'}`}
                      recipeName={recipeName}
                      alt="Grocery shopping photograph"
                      className="h-14 w-20 shrink-0 rounded-lg sm:h-16 sm:w-24"
                      eager={index === 0}
                    />
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {summary.warning ? (
            <div role="alert" className="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning-bg p-4 text-body-sm text-warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{summary.warning}</span>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-lg border border-success/30 bg-success-bg p-4 text-body-sm text-success">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                You are within budget. Actual purchases are {formatMoney(summary.actualSpending)} of{' '}
                {formatMoney(summary.budgetForWindow)} for the last {summary.windowDays} days.
              </span>
            </div>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-body-sm text-muted-foreground">
            Set a budget above to see totals, remaining money and warnings.
          </CardContent>
        </Card>
      )}

      {categoryBreakdown.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-turmeric-100 text-turmeric-600">
                <ChartPie aria-hidden="true" className="size-5" />
              </span>
              Grocery estimate by category
            </CardTitle>
            <p className="text-body-sm text-muted-foreground">
              How this week's grocery estimate splits across shopping categories.
            </p>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="h-48 w-full shrink-0 sm:w-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="total"
                      nameKey="label"
                      innerRadius={48}
                      outerRadius={80}
                      paddingAngle={2}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    >
                      {categoryBreakdown.map((entry, index) => (
                        <Cell
                          key={entry.label}
                          fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatMoney(Number(value))}
                      contentStyle={{
                        borderRadius: 10,
                        border: '1px solid #DDE5DC',
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="flex min-w-0 flex-wrap gap-2">
                {categoryBreakdown.map((entry, index) => (
                  <li
                    key={entry.label}
                    className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-surface px-3 py-1 text-caption font-medium text-ink"
                  >
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }}
                    />
                    {entry.label} · {formatMoney(entry.total)}
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-turmeric-100 text-turmeric-600">
              <ShoppingBasket aria-hidden="true" className="size-5" />
            </span>
            Grocery list from this week's plan
          </CardTitle>
          <p className="text-body-sm text-muted-foreground">
            Ingredient quantities are combined across planned meals. Compatible
            units are converted to grams before merging; incompatible units are
            never summed. Items outside the catalogue offer two different
            tools: “Set your price” records what you expect to pay, while
            “Replace in recipe” swaps the ingredient inside the saved recipe
            so the whole app recomputes from trusted data.
          </p>
        </CardHeader>
        <CardContent>
          {!plan ? (
            <p className="py-6 text-center text-body-sm text-muted-foreground">
              No meal plan exists for this week yet. Generate one in the Weekly
              meal planner to build a grocery list.
            </p>
          ) : grocery && grocery.lines.length > 0 ? (
            <div className="space-y-3">
              {grocery.warnings.map((warning) => (
                <p key={warning} className="rounded-md bg-warning-bg p-3 text-body-sm text-warning">
                  {warning}
                </p>
              ))}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative sm:max-w-xs sm:flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={grocerySearch}
                    onChange={(event) => setGrocerySearch(event.target.value)}
                    placeholder="Search the grocery list"
                    aria-label="Search the grocery list"
                    className="pl-9"
                  />
                </div>
                {grocerySearch.trim() ? (
                  <p className="text-caption text-muted-foreground" aria-live="polite">
                    {visibleGroceryLines.length} of {grocery.lines.length} items match
                  </p>
                ) : null}
              </div>
              <div className="overflow-x-auto rounded-lg border border-border-soft">
                <table className="w-full min-w-[720px] border-collapse text-left text-body-sm">
                  <thead>
                    <tr className="border-b border-border-soft bg-primary-50/60 text-caption uppercase tracking-wide text-subtle">
                      <th className="px-3 py-2.5 font-medium">Item</th>
                      <th className="px-3 py-2.5 font-medium">Quantity</th>
                      <th className="px-3 py-2.5 font-medium">Estimate</th>
                      <th className="px-3 py-2.5 font-medium">Price source</th>
                      <th className="px-3 py-2.5 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleGroceryLines.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">
                          No grocery item matches "{grocerySearch.trim()}". Try a shorter word.
                        </td>
                      </tr>
                    ) : null}
                    {visibleGroceryLines.map((line) => {
                      const purchased = purchasedKeys.has(line.key)
                      const isEditing = editingPriceKey === line.key
                      const isEditingLinePrice = editingLinePriceKey === line.key
                      const isPurchasing = purchasingKey === line.key
                      const isAlternatives = alternativesKey === line.key
                      const allergies = (plan.allergies ?? []) as AllergenId[]
                      const dietary = (plan.dietaryPreferences ?? []) as DietaryPreferenceId[]
                      const alternatives = isAlternatives
                        ? findCheaperAlternatives(line.name, allergies, dietary)
                        : []

                      return (
                        <tr
                          key={line.key}
                          className="border-b border-border-soft/70 align-top transition-colors last:border-b-0 hover:bg-primary-50/50"
                        >
                          <td className="px-3 py-3">
                            <p className="font-medium text-ink">{line.name}</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {line.unknown ? <Badge variant="warning">Not in catalogue</Badge> : null}
                              {line.userPriced ? <Badge variant="success">Your price</Badge> : null}
                              {purchased ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-success-bg px-2.5 py-0.5 text-caption font-medium text-success">
                                  <CheckCircle2 aria-hidden="true" className="size-3" />
                                  Purchased
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-muted-foreground">
                            {line.quantity} {line.unit}
                          </td>
                          <td className="px-3 py-3">
                            {line.unknown && !line.userPriced ? (
                              <span className="inline-flex items-center rounded-full bg-primary-100/70 px-2.5 py-0.5 text-caption font-medium text-subtle">
                                Unpriced
                              </span>
                            ) : (
                              <span className="font-medium text-ink">
                                {formatMoney(line.estimatedPrice)}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-caption text-muted-foreground">
                            {line.priceSource ?? 'unpriced'}
                            {line.priceLastUpdated ? (
                              <span className="block">Updated {line.priceLastUpdated}</span>
                            ) : null}
                          </td>
                          <td className="px-3 py-3">
                            {line.unknown ? (
                              <div className="flex flex-wrap items-center gap-1">
                                {!purchased ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setPurchasingKey(isPurchasing ? null : line.key)
                                      setPurchaseInput(line.estimatedPrice.toFixed(2))
                                    }}
                                  >
                                    Mark purchased
                                  </Button>
                                ) : null}

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setEditingLinePriceKey(isEditingLinePrice ? null : line.key)
                                    setLinePriceInput(
                                      line.estimatedPrice > 0 ? line.estimatedPrice.toFixed(2) : '',
                                    )
                                  }}
                                >
                                  <Pencil aria-hidden="true" />
                                  {line.userPriced ? 'Edit price' : 'Set your price'}
                                </Button>

                                {line.recipeIds.map((recipeId) => (
                                  <Button
                                    key={recipeId}
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    asChild
                                  >
                                    <Link to={`${ROUTES.recipes}/${recipeId}/edit`}>
                                      <Repeat aria-hidden="true" />
                                      Replace in {recipeTitles[recipeId] ?? 'recipe'}
                                    </Link>
                                  </Button>
                                ))}
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-1">
                                {!purchased ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setPurchasingKey(isPurchasing ? null : line.key)
                                      setPurchaseInput(line.estimatedPrice.toFixed(2))
                                    }}
                                  >
                                    Mark purchased
                                  </Button>
                                ) : null}

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setEditingPriceKey(isEditing ? null : line.key)
                                    setPriceInput(String(line.pricePer100g ?? 0))
                                  }}
                                >
                                  <Pencil aria-hidden="true" />
                                  Edit price
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    setAlternativesKey(isAlternatives ? null : line.key)
                                  }
                                >
                                  Alternatives
                                </Button>
                              </div>
                            )}

                            {isEditing ? (
                              <div className="mt-2 flex flex-wrap items-center gap-1">
                                <Input
                                  aria-label={`Price per 100 g for ${line.name}`}
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={priceInput}
                                  onChange={(event) => setPriceInput(event.target.value)}
                                  className="h-8 w-28"
                                />
                                <span className="text-caption text-muted-foreground">MYR / 100 g</span>
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={busyKey === `price:${line.key}`}
                                  onClick={() => void handleSavePrice(line)}
                                >
                                  Save
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => void handleResetPrice(line)}
                                >
                                  Reset
                                </Button>
                              </div>
                            ) : null}

                            {isEditingLinePrice ? (
                              <div className="mt-2 flex flex-wrap items-center gap-1">
                                <Input
                                  aria-label={`Total price for ${line.quantity} ${line.unit} of ${line.name}`}
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={linePriceInput}
                                  onChange={(event) => setLinePriceInput(event.target.value)}
                                  className="h-8 w-28"
                                />
                                <span className="text-caption text-muted-foreground">
                                  MYR for {line.quantity} {line.unit}
                                </span>
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={busyKey === `line-price:${line.key}`}
                                  onClick={() => void handleSaveLinePrice(line)}
                                >
                                  Save
                                </Button>
                                {line.userPriced ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => void handleResetLinePrice(line)}
                                  >
                                    Reset
                                  </Button>
                                ) : null}
                              </div>
                            ) : null}

                            {isPurchasing ? (
                              <div className="mt-2 flex flex-wrap items-center gap-1">
                                <Input
                                  aria-label={`Actual amount paid for ${line.name}`}
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={purchaseInput}
                                  onChange={(event) => setPurchaseInput(event.target.value)}
                                  className="h-8 w-28"
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={busyKey === `buy:${line.key}`}
                                  onClick={() => void handlePurchase(line)}
                                >
                                  Confirm purchase
                                </Button>
                              </div>
                            ) : null}

                            {isAlternatives ? (
                              <div className="mt-2 space-y-1">
                                {alternatives.length === 0 ? (
                                  <p className="text-caption text-muted-foreground">
                                    No cheaper catalogue alternative matches the plan's restrictions.
                                  </p>
                                ) : (
                                  alternatives.map((alternative) => (
                                    <p key={alternative.ingredientId} className="text-caption text-ink">
                                      {alternative.name} · {formatMoney(alternative.pricePer100g)} / 100 g
                                      <span className="text-success">
                                        {' '}
                                        (save {alternative.savingsPercent}%)
                                      </span>
                                    </p>
                                  ))
                                )}
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col gap-2 border-t border-border-soft pt-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-body-sm text-muted-foreground">
                  {grocery.unknownItemCount > 0
                    ? `${grocery.unknownItemCount} item(s) have no price yet. Set your own estimate to include them.`
                    : 'Every grocery item is priced.'}
                </p>
                <p className="flex items-center gap-1.5 text-number-md text-ink">
                  <span
                    aria-hidden="true"
                    className="inline-block size-1.5 rounded-full bg-chilli-500"
                  />
                  Total estimate: {formatMoney(grocery.totalEstimatedCost)}
                </p>
              </div>
            </div>
          ) : (
            <p className="py-6 text-center text-body-sm text-muted-foreground">
              This week's plan has no meals yet. Add recipes in the Weekly meal
              planner to build the grocery list.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-turmeric-100 text-turmeric-600">
              <ReceiptText aria-hidden="true" className="size-5" />
            </span>
            Purchase history
          </CardTitle>
          <p className="text-body-sm text-muted-foreground">
            These are actual amounts you entered. They are never mixed into the
            estimated grocery total.
          </p>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <p className="py-6 text-center text-body-sm text-muted-foreground">
              No actual purchases recorded yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {expenses.map((expense, index) => (
                <li
                  key={expense.id}
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-2 rounded-lg px-4 py-3',
                    index % 2 === 1 ? 'bg-primary-50/50' : 'bg-surface',
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-body-sm font-medium text-ink">{expense.description}</p>
                    <p className="text-caption text-muted-foreground">
                      {expense.date} · {expense.source === 'grocery' ? 'Grocery purchase' : 'Expense'}
                      {expense.quantity && expense.unit
                        ? ` · ${expense.quantity} ${expense.unit}`
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-body-sm font-medium text-ink">
                      {formatMoney(expense.amount)}
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Delete ${expense.description}`}
                      disabled={busyKey === `delete:${expense.id}`}
                      onClick={() => void handleDeleteExpense(expense.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  )
}

type StatusTone = 'within' | 'near_limit' | 'over'

function statusBadge(tone: StatusTone): {
  variant: 'success' | 'warning' | 'danger'
  label: string
} {
  if (tone === 'over') {
    return { variant: 'danger', label: 'Over' }
  }
  if (tone === 'near_limit') {
    return { variant: 'warning', label: 'Near limit' }
  }
  return { variant: 'success', label: 'Within' }
}

function SummaryStat({
  label,
  value,
  detail,
  tone,
}: {
  label: string
  value: string
  detail?: string
  tone?: StatusTone
}) {
  const badge = tone ? statusBadge(tone) : null
  return (
    <div className="rounded-lg bg-primary-50/70 px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-caption text-subtle">{label}</p>
        {badge ? <Badge variant={badge.variant}>{badge.label}</Badge> : null}
      </div>
      <p className="mt-0.5 text-number-md text-ink">{value}</p>
      {detail ? <p className="mt-0.5 text-caption text-muted-foreground">{detail}</p> : null}
    </div>
  )
}
