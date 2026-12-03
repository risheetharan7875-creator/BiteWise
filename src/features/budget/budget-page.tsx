import {
  AlertTriangle,
  CheckCircle2,
  LoaderCircle,
  Pencil,
  RefreshCw,
  Repeat,
  Search,
  ShoppingBasket,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { calculateBudgetSummary } from '@shared/budget'
import { findCheaperAlternatives, USER_PRICE_SOURCE } from '@shared/grocery'
import type { AllergenId, DietaryPreferenceId } from '@shared/types'

import { PageHeader } from '@/components/common/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function formatMoney(value: number): string {
  return `RM ${value.toFixed(2)}`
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
        <PageHeader
          title="Smart budget planner"
          description="Compare grocery estimates with actual purchases."
          badgeLabel="Live"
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
      <PageHeader
        title="Smart budget planner"
        description="Set a budget, build a grocery list from your meal plan, and track actual purchases separately from estimates."
        badgeLabel="Live"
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
          <CardTitle className="flex items-center gap-2">
            <Wallet aria-hidden="true" className="size-5" />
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
              <Button type="submit" disabled={busyKey === 'budget'}>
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryTile
              label={`${summary.period} budget`}
              value={formatMoney(summary.amount)}
              detail={`${formatMoney(summary.budgetForWindow)} for ${summary.windowDays} days`}
            />
            <SummaryTile
              label="Grocery estimate"
              value={formatMoney(summary.estimatedSpending)}
              detail={`${summary.estimatedUsagePercent.toFixed(1)}% of the ${summary.windowDays}-day budget`}
              tone={summary.estimatedStatus}
            />
            <SummaryTile
              label="Actual purchases"
              value={formatMoney(summary.actualSpending)}
              detail={`${summary.actualUsagePercent.toFixed(1)}% of the ${summary.windowDays}-day budget`}
              tone={summary.actualStatus}
            />
            <SummaryTile
              label="Remaining (actual)"
              value={formatMoney(summary.remainingActual)}
              detail={`${formatMoney(summary.perPersonActual)} per person`}
              tone={summary.remainingActual < 0 ? 'over' : 'within'}
            />
          </div>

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

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingBasket aria-hidden="true" className="size-5" />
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
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left text-body-sm">
                  <thead>
                    <tr className="border-b border-border-soft text-caption uppercase tracking-wide text-subtle">
                      <th className="py-2 pr-3 font-medium">Item</th>
                      <th className="py-2 pr-3 font-medium">Quantity</th>
                      <th className="py-2 pr-3 font-medium">Estimate</th>
                      <th className="py-2 pr-3 font-medium">Price source</th>
                      <th className="py-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleGroceryLines.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-muted-foreground">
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
                        <tr key={line.key} className="border-b border-border-soft/70 align-top">
                          <td className="py-3 pr-3">
                            <p className="font-medium text-ink">{line.name}</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {line.unknown ? <Badge variant="warning">Not in catalogue</Badge> : null}
                              {line.userPriced ? <Badge variant="success">Your price</Badge> : null}
                              {purchased ? <Badge variant="success">Purchased</Badge> : null}
                            </div>
                          </td>
                          <td className="py-3 pr-3 text-muted-foreground">
                            {line.quantity} {line.unit}
                          </td>
                          <td className="py-3 pr-3">
                            {line.unknown && !line.userPriced ? (
                              <span className="text-muted-foreground">Unpriced</span>
                            ) : (
                              <span className="font-medium text-ink">
                                {formatMoney(line.estimatedPrice)}
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-3 text-caption text-muted-foreground">
                            {line.priceSource ?? 'unpriced'}
                            {line.priceLastUpdated ? (
                              <span className="block">Updated {line.priceLastUpdated}</span>
                            ) : null}
                          </td>
                          <td className="py-3">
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
                <p className="text-number-md text-ink">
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
          <CardTitle>Purchase history</CardTitle>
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
            <ul className="divide-y divide-border-soft">
              {expenses.map((expense) => (
                <li key={expense.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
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

function SummaryTile({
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
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-caption text-subtle">{label}</p>
          {tone ? (
            <Badge
              variant={tone === 'over' ? 'danger' : tone === 'near_limit' ? 'warning' : 'success'}
            >
              {tone === 'over' ? 'Over' : tone === 'near_limit' ? 'Near limit' : 'Within'}
            </Badge>
          ) : null}
        </div>
        <p className="mt-1 text-number-md text-ink">{value}</p>
        {detail ? <p className="mt-1 text-caption text-muted-foreground">{detail}</p> : null}
      </CardContent>
    </Card>
  )
}
