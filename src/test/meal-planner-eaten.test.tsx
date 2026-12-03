import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import MealPlannerPage from '@/features/meal-planner/meal-planner-page'
import {
  createEmptyWeekPlan,
  getWeekStart,
  loadMealPlan,
  updatePlannedMeal,
} from '@/services/meal-planner-service'
import { loadRecipes } from '@/services/recipe-store'
import { loadFoodLogs, logRecipeMeal } from '@/services/nutrition-service'
import type { FoodLogDocument } from '@/types/firestore'
import type { RecipeRecord } from '@/types/recipe'

vi.mock('@/auth/auth-context', () => ({
  useAuth: vi.fn(() => ({
    user: null,
    isGuest: true,
    guestData: null,
    refreshGuestData: vi.fn(),
  })),
}))

vi.mock('@/services/meal-planner-service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/meal-planner-service')>()
  return {
    ...actual,
    loadMealPlan: vi.fn(),
    saveMealPlan: vi.fn(),
  }
})

vi.mock('@/services/recipe-store', () => ({
  loadRecipes: vi.fn(),
}))

vi.mock('@/services/nutrition-service', () => ({
  loadFoodLogs: vi.fn(),
  logRecipeMeal: vi.fn(),
}))

vi.mock('@/services/meal-plan-api', () => ({
  requestMealPlanGeneration: vi.fn(),
}))

function fixtureRecipe(): RecipeRecord {
  return {
    id: 'recipe-under-test',
    title: 'Planned Recipe',
    description: 'For the eaten test.',
    ingredients: [{ name: 'Egg', quantity: 2, unit: 'piece' }],
    steps: ['Step one.'],
    servings: 2,
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    source: 'fallback',
    estimatedCost: 1.5,
    calories: 300,
    protein: 10,
    carbs: 40,
    fat: 8,
    dietTags: [],
    allergens: [],
    warnings: [],
    costPerServing: 0.75,
    generatedAt: '2026-12-02T00:00:00.000Z',
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
  }
}

function eatenLog(date: string): FoodLogDocument {
  return {
    id: 'log-1',
    ownerId: '',
    date,
    mealSlot: 'dinner',
    description: 'Planned Recipe (2 servings)',
    calories: 600,
    protein: 20,
    carbs: 80,
    fat: 16,
    source: 'recipe',
    recipeId: 'recipe-under-test',
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
  }
}

const recipe = fixtureRecipe()

function setupPlan() {
  const weekStart = getWeekStart(new Date())
  const plan = updatePlannedMeal(
    createEmptyWeekPlan(weekStart, 'plan-test'),
    weekStart,
    'dinner',
    recipe.id,
    2,
  )
  return plan
}

describe('MealPlannerPage "I ate this meal" confirmation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const plan = setupPlan()
    vi.mocked(loadMealPlan).mockResolvedValue(plan)
    vi.mocked(loadRecipes).mockResolvedValue([recipe])
    vi.mocked(loadFoodLogs).mockResolvedValue([])
    vi.mocked(logRecipeMeal).mockResolvedValue({ status: 'created', log: eatenLog(plan.startDate) })
  })

  it('does not log a meal until the user confirms it', async () => {
    render(
      <MemoryRouter>
        <MealPlannerPage />
      </MemoryRouter>,
    )

    const button = await screen.findByRole('button', { name: 'I ate this' })
    expect(button).toBeInTheDocument()

    // Nothing was logged while the meal was merely planned.
    expect(logRecipeMeal).not.toHaveBeenCalled()

    await userEvent.click(button)
    expect(logRecipeMeal).toHaveBeenCalledTimes(1)
    expect(logRecipeMeal).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        date: setupPlan().startDate,
        mealSlot: 'dinner',
        portions: 2,
        recipe: expect.objectContaining({ recipeId: 'recipe-under-test' }),
      }),
    )

    expect(await screen.findByText('Logged as eaten')).toBeInTheDocument()
  })

  it('shows the logged badge and hides the confirm button for an already-eaten meal', async () => {
    const plan = setupPlan()
    vi.mocked(loadFoodLogs).mockResolvedValue([eatenLog(plan.startDate)])

    render(
      <MemoryRouter>
        <MealPlannerPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Logged as eaten')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'I ate this' })).not.toBeInTheDocument()
    // No duplicate log attempt happened on load.
    expect(logRecipeMeal).not.toHaveBeenCalled()
  })

  it('keeps the confirm button for meals that have not been logged', async () => {
    const plan = setupPlan()
    // A manual log on the same day is not a meal confirmation.
    vi.mocked(loadFoodLogs).mockResolvedValue([
      { ...eatenLog(plan.startDate), source: 'manual' as const, recipeId: null },
    ])

    render(
      <MemoryRouter>
        <MealPlannerPage />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('button', { name: 'I ate this' })).toBeInTheDocument()
  })
})
