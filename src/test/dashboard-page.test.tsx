import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import DashboardPage from '@/features/dashboard/dashboard-page'
import { loadBudget, loadExpenses } from '@/services/budget-service'
import {
  createEmptyWeekPlan,
  getWeekStart,
  loadMealPlan,
  updatePlannedMeal,
} from '@/services/meal-planner-service'
import { loadFoodLogs, loadNutritionGoal } from '@/services/nutrition-service'
import type {
  BudgetDocument,
  ExpenseDocument,
  FoodLogDocument,
  NutritionGoalDocument,
} from '@/types/firestore'

vi.mock('@/auth/auth-context', () => ({
  useAuth: vi.fn(() => ({
    user: null,
    isGuest: true,
    guestData: null,
    refreshGuestData: vi.fn(),
  })),
}))

vi.mock('@/services/budget-service', () => ({
  loadBudget: vi.fn(),
  loadExpenses: vi.fn(),
}))

vi.mock('@/services/meal-planner-service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/meal-planner-service')>()
  return {
    ...actual,
    loadMealPlan: vi.fn(),
  }
})

vi.mock('@/services/nutrition-service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/nutrition-service')>()
  return {
    ...actual,
    loadNutritionGoal: vi.fn(),
    loadFoodLogs: vi.fn(),
  }
})

function addDaysIso(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function fixtureBudget(): BudgetDocument {
  return {
    id: 'primary-budget',
    ownerId: '',
    name: 'My food budget',
    period: 'weekly',
    amount: 120,
    startDate: '2026-12-01',
    endDate: '2026-12-07',
    householdSize: 2,
    currency: 'MYR',
    country: 'MY',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  }
}

function fixtureExpense(date: string, amount: number): ExpenseDocument {
  return {
    id: `expense-${date}`,
    ownerId: '',
    description: 'Weekly grocery run',
    amount,
    date,
    category: 'Groceries',
    source: 'grocery',
    createdAt: `${date}T00:00:00.000Z`,
    updatedAt: `${date}T00:00:00.000Z`,
  }
}

function fixtureGoal(): NutritionGoalDocument {
  return {
    id: 'primary-goal',
    ownerId: '',
    dailyCalories: 2000,
    dailyProtein: 100,
    dailyCarbs: 250,
    dailyFat: 67,
    startDate: '2026-12-01',
    endDate: null,
    profile: {
      sex: 'male',
      age: 30,
      heightCm: 170,
      weightKg: 70,
      activityLevel: 'sedentary',
      goal: 'maintain',
    },
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  }
}

function fixtureLog(overrides: Partial<FoodLogDocument> = {}): FoodLogDocument {
  return {
    id: 'log-1',
    ownerId: '',
    date: todayIso(),
    mealSlot: 'dinner',
    description: 'Planned Recipe (2 servings)',
    calories: 1000,
    protein: 50,
    carbs: 120,
    fat: 33,
    source: 'recipe',
    recipeId: 'recipe-1',
    createdAt: `${todayIso()}T00:00:00.000Z`,
    updatedAt: `${todayIso()}T00:00:00.000Z`,
    ...overrides,
  }
}

function renderDashboard() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(loadBudget).mockResolvedValue(null)
    vi.mocked(loadExpenses).mockResolvedValue([])
    vi.mocked(loadNutritionGoal).mockResolvedValue(null)
    vi.mocked(loadFoodLogs).mockResolvedValue([])
    vi.mocked(loadMealPlan).mockResolvedValue(null)
  })

  it('shows honest empty states when no records exist', async () => {
    renderDashboard()

    expect(await screen.findByText(/No budget set yet/i)).toBeInTheDocument()
    expect(await screen.findByText(/No purchases recorded yet/i)).toBeInTheDocument()
    expect(await screen.findByText(/No food logs yet/i)).toBeInTheDocument()
    expect(await screen.findByText(/No planned meals this week/i)).toBeInTheDocument()
    // No sample data: charts are replaced by empty-state text.
    expect(screen.queryByRole('img', { name: /Bar chart/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /Line chart/i })).not.toBeInTheDocument()
  })

  it('derives the budget, spending, nutrition and completion tiles from real records', async () => {
    const weekStart = getWeekStart(new Date())
    vi.mocked(loadBudget).mockResolvedValue(fixtureBudget())
    vi.mocked(loadExpenses).mockResolvedValue([fixtureExpense(addDaysIso(weekStart, 1), 30)])
    vi.mocked(loadNutritionGoal).mockResolvedValue(fixtureGoal())
    vi.mocked(loadFoodLogs).mockResolvedValue([fixtureLog()])
    // Plan today's dinner so the same log drives both completion and calories.
    const plan = updatePlannedMeal(
      createEmptyWeekPlan(weekStart, 'plan-test'),
      todayIso(),
      'dinner',
      'recipe-1',
      2,
    )
    vi.mocked(loadMealPlan).mockResolvedValue(plan)

    renderDashboard()

    // Budget tile and remaining budget (120 − 30 = 90).
    expect(await screen.findByText('RM 120.00')).toBeInTheDocument()
    expect(await screen.findByText('RM 90.00')).toBeInTheDocument()
    // Today's calories: 1000 of 2000.
    expect(await screen.findByText('1000 / 2000')).toBeInTheDocument()
    // Meal completion: 1 of 1 planned meal eaten.
    expect(await screen.findByText(/1 of 1 planned meals eaten/i)).toBeInTheDocument()
    // Both charts render from real records.
    expect(
      screen.getByRole('img', { name: /Bar chart of daily spending for this week/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /Line chart of daily calories for the last seven days/i }),
    ).toBeInTheDocument()
    // Welcome section greets the guest honestly.
    expect(screen.getByText(/guest mode \(records stay in this browser\)/i)).toBeInTheDocument()
  })

  it('warns when actual spending exceeds the budget', async () => {
    const weekStart = getWeekStart(new Date())
    vi.mocked(loadBudget).mockResolvedValue(fixtureBudget())
    vi.mocked(loadExpenses).mockResolvedValue([fixtureExpense(addDaysIso(weekStart, 1), 150)])

    renderDashboard()

    expect(
      await screen.findByText(/Actual spending is over the weekly budget by RM 30.00/i),
    ).toBeInTheDocument()
  })

  it('offers quick navigation shortcuts', async () => {
    renderDashboard()

    expect(await screen.findByRole('link', { name: /Generate recipes/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Plan your week/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Log what you ate/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Cook With Me/i })).toBeInTheDocument()
  })
})
