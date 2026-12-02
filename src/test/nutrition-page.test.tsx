import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'

import NutritionPage from '@/features/nutrition/nutrition-page'
import { loadRecipes } from '@/services/recipe-store'
import {
  loadFoodLogs,
  loadNutritionGoal,
  logManualFood,
  logRecipeMeal,
  saveNutritionGoal,
} from '@/services/nutrition-service'
import type { FoodLogDocument, NutritionGoalDocument } from '@/types/firestore'

vi.mock('@/auth/auth-context', () => ({
  useAuth: vi.fn(() => ({
    user: null,
    isGuest: true,
    guestData: null,
    refreshGuestData: vi.fn(),
  })),
}))

vi.mock('@/services/nutrition-service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/nutrition-service')>()
  return {
    ...actual,
    loadNutritionGoal: vi.fn(),
    loadFoodLogs: vi.fn(),
    saveNutritionGoal: vi.fn(),
    logManualFood: vi.fn(),
    logRecipeMeal: vi.fn(),
    deleteFoodLog: vi.fn(),
  }
})

vi.mock('@/services/recipe-store', () => ({
  loadRecipes: vi.fn(),
}))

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
    date: new Date().toISOString().slice(0, 10),
    mealSlot: 'lunch',
    description: 'Egg (2 piece)',
    calories: 143,
    protein: 12.6,
    carbs: 0.7,
    fat: 9.5,
    source: 'manual',
    recipeId: null,
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
    ...overrides,
  }
}

describe('NutritionPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(loadNutritionGoal).mockResolvedValue(null)
    vi.mocked(loadFoodLogs).mockResolvedValue([])
    vi.mocked(loadRecipes).mockResolvedValue([])
  })

  it('shows honest empty states when nothing has been set up', async () => {
    render(<NutritionPage />)

    expect(await screen.findByText(/No daily target yet/i)).toBeInTheDocument()
    expect(await screen.findByText(/Nothing logged today yet/i)).toBeInTheDocument()
    expect(await screen.findByText(/No food logs yet/i)).toBeInTheDocument()
    expect(await screen.findByText(/No saved recipes yet/i)).toBeInTheDocument()
  })

  it('shows the portion calculator preview before anything is logged', async () => {
    render(<NutritionPage />)

    // Default form: 100 g of the first catalogue food (Egg) → 143 kcal.
    expect(await screen.findByText('Egg — 143 kcal')).toBeInTheDocument()
    expect(screen.getByText(/100 g · protein 12.6 g/i)).toBeInTheDocument()
  })

  it('computes and persists a manual food log on submit', async () => {
    const log = fixtureLog()
    vi.mocked(logManualFood).mockResolvedValue({ status: 'created', log })

    render(<NutritionPage />)

    const button = await screen.findByRole('button', { name: /Add to food log/i })
    await userEvent.click(button)

    expect(logManualFood).toHaveBeenCalledTimes(1)
    expect(logManualFood).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        foodId: 'egg',
        quantity: 100,
        unit: 'g',
        mealSlot: 'lunch',
      }),
    )
    expect(await screen.findByText(/Egg \(2 piece\) logged/i)).toBeInTheDocument()
  })

  it('saves the profile and displays the estimated daily targets', async () => {
    const goal = fixtureGoal()
    vi.mocked(saveNutritionGoal).mockResolvedValue(goal)

    render(<NutritionPage />)

    const saveButton = await screen.findByRole('button', { name: /Save daily target/i })
    await userEvent.clear(screen.getByLabelText(/Age \(years\)/i))
    await userEvent.type(screen.getByLabelText(/Age \(years\)/i), '30')
    await userEvent.click(saveButton)

    expect(saveNutritionGoal).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(/Daily target saved/i)).toBeInTheDocument()
  })

  it('shows today summary and progress once a goal and logs exist', async () => {
    vi.mocked(loadNutritionGoal).mockResolvedValue(fixtureGoal())
    vi.mocked(loadFoodLogs).mockResolvedValue([
      fixtureLog(),
      fixtureLog({ id: 'log-2', calories: 857, protein: 37.4, carbs: 99.3, fat: 40.5 }),
    ])

    render(<NutritionPage />)

    // 143 + 857 = 1000 kcal of a 2000 kcal target.
    expect(await screen.findByText('1000 / 2000')).toBeInTheDocument()
    expect(screen.getByText(/You are below your estimated calorie target/i)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Protein progress' })).toBeInTheDocument()
  })

  it('does not add the same recipe meal twice in a row', async () => {
    vi.mocked(loadRecipes).mockResolvedValue([
      {
        id: 'recipe-1',
        title: 'Planned Recipe',
        description: 'For the nutrition page test.',
        ingredients: [],
        steps: [],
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
      },
    ])
    vi.mocked(logRecipeMeal).mockResolvedValue({
      status: 'duplicate',
      log: fixtureLog({ source: 'recipe', recipeId: 'recipe-1', mealSlot: 'dinner' }),
    })

    render(<NutritionPage />)

    const logButton = await screen.findByRole('button', { name: /Log this meal/i })
    await userEvent.click(logButton)

    expect(logRecipeMeal).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(/is already logged for that meal/i)).toBeInTheDocument()
  })
})
