import { beforeEach, describe, expect, it, vi } from 'vitest'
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
import { loadFoodLogs } from '@/services/nutrition-service'
import type { RecipeRecord } from '@/types/recipe'

/**
 * Each planned meal carries a Cook button that deep-links into the
 * Cook With Me session for that recipe (2026-12-03) — no detour to
 * the /cook index to find the dish manually.
 */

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
    description: 'For the cook-button test.',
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

const recipe = fixtureRecipe()

describe('MealPlannerPage Cook button', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const weekStart = getWeekStart(new Date())
    const plan = updatePlannedMeal(
      createEmptyWeekPlan(weekStart, 'plan-test'),
      weekStart,
      'dinner',
      recipe.id,
      2,
    )
    vi.mocked(loadMealPlan).mockResolvedValue(plan)
    vi.mocked(loadRecipes).mockResolvedValue([recipe])
    vi.mocked(loadFoodLogs).mockResolvedValue([])
  })

  it('deep-links straight to the Cook With Me session for the meal', async () => {
    render(
      <MemoryRouter>
        <MealPlannerPage />
      </MemoryRouter>,
    )

    const cookLink = await screen.findByRole('link', { name: /cook/i })
    expect(cookLink).toHaveAttribute('href', '/cook/recipe-under-test')
    // Offered alongside the existing meal actions.
    expect(
      screen.getByRole('button', { name: 'I ate this' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Replace' })).toBeInTheDocument()
  })
})
