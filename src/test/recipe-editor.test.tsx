import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { RecipeEditor } from '@/features/recipes/recipe-editor'
import { listMealPlans } from '@/services/meal-planner-service'
import { findRecipe, saveRecipe } from '@/services/recipe-store'
import type { MealPlanDocument } from '@/types/firestore'
import type { RecipeRecord } from '@/types/recipe'

vi.mock('@/auth/auth-context', () => ({
  useAuth: vi.fn(() => ({
    user: null,
    isGuest: true,
    guestData: null,
    refreshGuestData: vi.fn(),
  })),
}))

vi.mock('@/services/recipe-store', () => ({
  findRecipe: vi.fn(),
  saveRecipe: vi.fn(),
}))

vi.mock('@/services/meal-planner-service', () => ({
  listMealPlans: vi.fn(),
}))

function fixtureRecipe(overrides: Partial<RecipeRecord> = {}): RecipeRecord {
  return {
    id: 'recipe-sub-test',
    title: 'Substitution Test Recipe',
    description: 'For the Phase 6 C editor test.',
    ingredients: [
      { name: 'quail eggs', quantity: 4, unit: 'piece' },
      { name: 'White rice', quantity: 1, unit: 'cup' },
    ],
    steps: ['Cook the rice.', 'Fry the eggs.', 'Serve.'],
    servings: 2,
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    source: 'gemini',
    estimatedCost: 1.08,
    calories: 356,
    protein: 7,
    carbs: 72,
    fat: 0.6,
    dietTags: [],
    allergens: [],
    warnings: [],
    costPerServing: 0.54,
    generatedAt: '2026-12-02T00:00:00.000Z',
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
    ...overrides,
  }
}

function fixturePlan(allergies: string[] = []): MealPlanDocument {
  return {
    id: 'plan-sub-test',
    ownerId: '',
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
    name: 'Substitution week',
    startDate: '2026-11-30',
    days: [
      {
        date: '2026-12-01',
        meals: [{ slot: 'dinner', recipeId: 'recipe-sub-test', servings: 2 }],
      },
    ],
    allergies,
    dietaryPreferences: [],
  }
}

describe('RecipeEditor substitution flow (Phase 6 C)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(findRecipe).mockResolvedValue(fixtureRecipe())
    vi.mocked(saveRecipe).mockImplementation(async (_store, recipe) => recipe)
    vi.mocked(listMealPlans).mockResolvedValue([fixturePlan()])
  })

  it('marks catalogue vs non-catalogue ingredients and offers replacement only for unknowns', async () => {
    render(
      <MemoryRouter>
        <RecipeEditor recipeId="recipe-sub-test" />
      </MemoryRouter>,
    )
    await screen.findByText('Substitution Test Recipe')

    expect(screen.getByText('Not in the BiteWise catalogue')).toBeInTheDocument()
    expect(screen.getByText('In catalogue')).toBeInTheDocument()

    // Exactly one replace button — for the unknown ingredient.
    const replaceButtons = screen.getAllByRole('button', {
      name: /Replace with a catalogue ingredient/i,
    })
    expect(replaceButtons).toHaveLength(1)
  })

  it('shows which saved plans cook the recipe before a substitution is applied', async () => {
    render(
      <MemoryRouter>
        <RecipeEditor recipeId="recipe-sub-test" />
      </MemoryRouter>,
    )
    await screen.findByText('Substitution Test Recipe')

    await userEvent.click(
      screen.getByRole('button', { name: /Replace with a catalogue ingredient/i }),
    )

    await userEvent.selectOptions(screen.getByLabelText(/What role/i), 'protein')

    const reference = await screen.findByText(/Saved plans that cook this recipe/i)
    expect(reference.textContent).toContain('Substitution week')
    expect(reference.textContent).toContain('2026-12-01')
  })

  it('renders the substitution flow inline directly below the ingredient row', async () => {
    render(
      <MemoryRouter>
        <RecipeEditor recipeId="recipe-sub-test" />
      </MemoryRouter>,
    )
    await screen.findByText('Substitution Test Recipe')

    await userEvent.click(
      screen.getByRole('button', { name: /Replace with a catalogue ingredient/i }),
    )

    const roleLabel = await screen.findByText(/What role does quail eggs play\?/i)
    // The panel must live inside the same list item as the ingredient row
    // being replaced — never appended at the bottom of the page.
    const row = screen.getByText('4 piece — quail eggs').closest('li')
    expect(row).toContainElement(roleLabel)
  })

  it('filters candidates by the plan allergies and blocks conflicting replacements', async () => {
    vi.mocked(listMealPlans).mockResolvedValue([fixturePlan(['egg'])])

    render(
      <MemoryRouter>
        <RecipeEditor recipeId="recipe-sub-test" />
      </MemoryRouter>,
    )
    await screen.findByText('Substitution Test Recipe')

    await userEvent.click(
      screen.getByRole('button', { name: /Replace with a catalogue ingredient/i }),
    )
    await userEvent.selectOptions(screen.getByLabelText(/What role/i), 'protein')

    // Egg is excluded from the candidate list because the plan declares it.
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /Egg.*per 100 g/i }),
      ).not.toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /Tempeh.*per 100 g/i })).toBeInTheDocument()

    // Tofu is safe; choosing it shows a live preview.
    await userEvent.click(screen.getByRole('button', { name: /Firm tofu.*per 100 g/i }))
    expect(
      await screen.findByText(/Preview — recomputed from the BiteWise catalogue/i),
    ).toBeInTheDocument()

    // Quantities are clamped by validation: zero blocks the substitution.
    const quantityInput = screen.getByLabelText(/Quantity/i)
    await userEvent.clear(quantityInput)
    await userEvent.type(quantityInput, '0')
    expect(
      await screen.findByText(/Enter a quantity greater than zero/i),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Apply substitution/i }),
    ).toBeDisabled()
  })

  it('applies a substitution, recomputes from the catalogue and persists the record', async () => {
    render(
      <MemoryRouter>
        <RecipeEditor recipeId="recipe-sub-test" />
      </MemoryRouter>,
    )
    await screen.findByText('Substitution Test Recipe')

    await userEvent.click(
      screen.getByRole('button', { name: /Replace with a catalogue ingredient/i }),
    )
    await userEvent.selectOptions(screen.getByLabelText(/What role/i), 'protein')
    await userEvent.click(screen.getByRole('button', { name: /Egg.*per 100 g/i }))

    const quantityInput = screen.getByLabelText(/Quantity/i)
    await userEvent.clear(quantityInput)
    await userEvent.type(quantityInput, '2')

    // Live preview: hand-computed for egg 2 piece + rice 1 cup over 2 servings.
    expect(await screen.findByText(/400 kcal/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Apply substitution/i }))

    await waitFor(() => {
      expect(saveRecipe).toHaveBeenCalledTimes(1)
    })
    expect(saveRecipe).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        id: 'recipe-sub-test',
        ingredients: [
          { name: 'Egg', quantity: 2, unit: 'piece' },
          { name: 'White rice', quantity: 1, unit: 'cup' },
        ],
        estimatedCost: 2.08,
        costPerServing: 1.04,
        calories: 400,
        protein: 12.6,
        carbs: 72.4,
        fat: 5.4,
        allergens: ['Egg'],
        substitutions: [
          expect.objectContaining({
            from: 'quail eggs',
            to: 'Egg',
            role: 'protein',
            quantity: 2,
            unit: 'piece',
          }),
        ],
      }),
    )

    expect(
      await screen.findByText(
        /quail eggs replaced with Egg — cost, nutrition and allergens recomputed/i,
      ),
    ).toBeInTheDocument()
    expect(
      await screen.findByText(/quail eggs → Egg \(2 piece\)/i),
    ).toBeInTheDocument()
  })

  it('reports an unknown recipe honestly', async () => {
    vi.mocked(findRecipe).mockResolvedValue(null)

    render(
      <MemoryRouter>
        <RecipeEditor recipeId="recipe-missing" />
      </MemoryRouter>,
    )

    expect(
      await screen.findByText(/This recipe could not be found in your saved recipes/i),
    ).toBeInTheDocument()
  })
})
