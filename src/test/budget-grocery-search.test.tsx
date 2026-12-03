import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import BudgetPage from '@/features/budget/budget-page'
import type { ExpenseDocument, MealPlanDocument } from '@/types/firestore'
import type { GroceryList } from '@shared/grocery'

vi.mock('@/auth/auth-context', () => ({
  useAuth: () => ({
    user: null,
    guestData: null,
    refreshGuestData: vi.fn(),
  }),
}))

vi.mock('@/services/budget-service', () => ({
  loadBudget: vi.fn(),
  loadExpenses: vi.fn(),
  recordPurchase: vi.fn(),
  saveBudget: vi.fn(),
  deleteExpense: vi.fn(),
}))

vi.mock('@/services/grocery-store', () => ({
  buildGroceryListForPlan: vi.fn(),
  clearLinePriceOverride: vi.fn(),
  clearPriceOverride: vi.fn(),
  saveLinePriceOverride: vi.fn(),
  savePriceOverride: vi.fn(),
}))

vi.mock('@/services/meal-planner-service', () => ({
  getWeekStart: vi.fn(() => '2026-11-30'),
  loadMealPlan: vi.fn(),
}))

vi.mock('@/services/recipe-store', () => ({
  loadRecipes: vi.fn(),
}))

function fixtureGrocery(): GroceryList {
  return {
    lines: [
      {
        key: 'line-rice',
        ingredientId: 'white rice',
        name: 'White rice',
        category: 'grain',
        quantity: 400,
        unit: 'g',
        grams: 400,
        estimatedPrice: 1.4,
        currency: 'MYR',
        priceSource: 'BiteWise catalogue',
        priceLastUpdated: '2026-11-01',
        pricePer100g: 0.35,
        estimated: true,
        unknown: false,
        userPriced: false,
        recipeIds: ['recipe-a'],
      },
      {
        key: 'line-egg',
        ingredientId: 'egg',
        name: 'Egg',
        category: 'protein',
        quantity: 6,
        unit: 'piece',
        grams: 300,
        estimatedPrice: 2.1,
        currency: 'MYR',
        priceSource: 'BiteWise catalogue',
        priceLastUpdated: '2026-11-01',
        pricePer100g: 0.7,
        estimated: true,
        unknown: false,
        userPriced: false,
        recipeIds: ['recipe-a'],
      },
    ],
    totalEstimatedCost: 3.5,
    currency: 'MYR',
    unknownItemCount: 0,
    warnings: [],
  }
}

function fixturePlan(): MealPlanDocument {
  return {
    id: 'plan-budget-search',
    ownerId: '',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    name: 'Grocery search week',
    startDate: '2026-11-30',
    days: [
      {
        date: '2026-11-30',
        meals: [{ slot: 'dinner', recipeId: 'recipe-a', servings: 2 }],
      },
    ],
    allergies: [],
    dietaryPreferences: [],
  }
}

import { loadBudget, loadExpenses } from '@/services/budget-service'
import { buildGroceryListForPlan } from '@/services/grocery-store'
import { loadMealPlan } from '@/services/meal-planner-service'
import { loadRecipes } from '@/services/recipe-store'

describe('BudgetPage grocery list search (2026-12-03)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(loadBudget).mockResolvedValue(null)
    vi.mocked(loadExpenses).mockResolvedValue([] as ExpenseDocument[])
    vi.mocked(loadMealPlan).mockResolvedValue(fixturePlan())
    vi.mocked(loadRecipes).mockResolvedValue([])
    vi.mocked(buildGroceryListForPlan).mockResolvedValue(fixtureGrocery())
  })

  it('filters grocery rows by the search box without touching totals', async () => {
    render(
      <MemoryRouter>
        <BudgetPage />
      </MemoryRouter>,
    )

    // The unfiltered list loaded: both rows and the full estimated total.
    expect(await screen.findByText('White rice')).toBeVisible()
    expect(screen.getByText('Egg')).toBeVisible()
    expect(screen.getByText('Total estimate: RM 3.50')).toBeVisible()

    const search = screen.getByLabelText('Search the grocery list')
    await userEvent.type(search, 'egg')

    // Only the matching row stays visible, and the match count is reported.
    expect(screen.getByText('Egg')).toBeVisible()
    expect(screen.queryByText('White rice')).not.toBeInTheDocument()
    expect(screen.getByText(/1 of 2 items match/)).toBeVisible()

    // Filtering is display-only: the estimate still reflects both rows.
    expect(screen.getByText('Total estimate: RM 3.50')).toBeVisible()

    // Clearing the search restores the full list.
    await userEvent.clear(search)
    await waitFor(() => {
      expect(screen.getByText('White rice')).toBeVisible()
    })
    expect(screen.queryByText(/items match/)).not.toBeInTheDocument()
  })

  it('shows an honest empty row when no item matches', async () => {
    render(
      <MemoryRouter>
        <BudgetPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('White rice')).toBeVisible()

    await userEvent.type(screen.getByLabelText('Search the grocery list'), 'truffle')

    expect(screen.getByText(/No grocery item matches "truffle"/)).toBeVisible()
    expect(screen.getByText(/0 of 2 items match/)).toBeVisible()
  })
})
