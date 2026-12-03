import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { CookSession } from '@/features/cooking/cook-session'
import {
  createCookingSession,
  loadCookingSession,
  saveCookingSession,
  type CookingSessionRecord,
} from '@/services/cooking-session-service'
import { logRecipeMeal } from '@/services/nutrition-service'
import { findRecipe } from '@/services/recipe-store'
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

vi.mock('@/services/recipe-store', () => ({
  findRecipe: vi.fn(),
}))

vi.mock('@/services/cooking-session-service', () => ({
  createCookingSession: vi.fn(),
  loadCookingSession: vi.fn(),
  saveCookingSession: vi.fn(),
}))

vi.mock('@/services/nutrition-service', () => ({
  logRecipeMeal: vi.fn(),
}))

function fixtureRecipe(): RecipeRecord {
  return {
    id: 'recipe-guided-test',
    title: 'Guided Test Recipe',
    description: 'For the guided flow test.',
    ingredients: [
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'quail eggs', quantity: 6, unit: 'piece' },
    ],
    steps: [
      'Mince the garlic.',
      'Cook the noodles for 2 minutes, stirring.',
      'Season with soy sauce and serve.',
    ],
    servings: 2,
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    source: 'fallback',
    estimatedCost: 4,
    calories: 300,
    protein: 10,
    carbs: 40,
    fat: 8,
    dietTags: [],
    allergens: ['Soy'],
    warnings: [],
    costPerServing: 2,
    generatedAt: '2026-12-02T00:00:00.000Z',
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
  }
}

function fixtureSession(): CookingSessionRecord {
  return {
    id: 'cook-recipe-guided-test-1',
    recipeId: 'recipe-guided-test',
    startedAt: '2026-12-02T00:00:00.000Z',
    completedAt: null,
    currentStepIndex: 0,
    completedSteps: [],
    checkedIngredients: [],
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
  }
}

function createdLog(): FoodLogDocument {
  return {
    id: 'log-guided-1',
    ownerId: '',
    date: '2026-12-02',
    mealSlot: 'dinner',
    description: 'Guided Test Recipe (1 serving)',
    calories: 300,
    protein: 10,
    carbs: 40,
    fat: 8,
    source: 'recipe',
    recipeId: 'recipe-guided-test',
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
  }
}

describe('CookSession guided flow (Phase 6 B)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(findRecipe).mockResolvedValue(fixtureRecipe())
    vi.mocked(loadCookingSession).mockResolvedValue(null)
    vi.mocked(createCookingSession).mockReturnValue(fixtureSession())
    vi.mocked(saveCookingSession).mockResolvedValue(undefined)
    vi.mocked(logRecipeMeal).mockResolvedValue({ status: 'created', log: createdLog() })
  })

  it('shows the guided view with one focused step and a progress bar', async () => {
    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)

    expect(await screen.findByText('Step 1 of 3')).toBeInTheDocument()
    expect(screen.getByText(/Mince the garlic/i)).toBeInTheDocument()
    // Only the focused step is shown in guided mode.
    expect(screen.queryByText(/Cook the noodles/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Season with soy sauce/i)).not.toBeInTheDocument()
    // The bar is position-based: step 1 of 3 fills one third.
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
    expect(screen.getByRole('button', { name: 'Guided' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('persists the ingredient checklist when tapped', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)
    await screen.findByText('Step 1 of 3')

    const eggRow = screen.getByRole('button', { name: /egg · 2 piece/i })
    expect(eggRow).toHaveAttribute('aria-pressed', 'false')
    await user.click(eggRow)

    await waitFor(() => {
      expect(eggRow).toHaveAttribute('aria-pressed', 'true')
    })
    expect(saveCookingSession).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ checkedIngredients: ['egg'] }),
    )
    expect(screen.getByText('1 of 3 gathered')).toBeInTheDocument()
  })

  it('marks the step done, advances and shows the timer pre-fill from the step text', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)
    await screen.findByText('Step 1 of 3')

    await user.click(screen.getByRole('button', { name: 'Next' }))

    await screen.findByText('Step 2 of 3')
    expect(screen.getByText(/Cook the noodles for 2 minutes/i)).toBeInTheDocument()
    // Step 2 states 2 minutes — the timer offers that pre-fill.
    expect(screen.getByRole('button', { name: '2 min (step)' })).toBeInTheDocument()
    expect(saveCookingSession).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ completedSteps: [0], currentStepIndex: 1 }),
    )
  })

  it('navigates with the Previous/Next buttons and arrow keys, syncing the progress bar', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)
    await screen.findByText('Step 1 of 3')

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Skip ahead' })).not.toBeInTheDocument()

    // Keyboard: ArrowRight completes the step (like Next) and advances.
    await user.keyboard('{ArrowRight}')
    await screen.findByText(/Step 2 of 3/)
    expect(saveCookingSession).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ completedSteps: [0], currentStepIndex: 1 }),
    )

    // The bar follows the focused step in both directions.
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2')

    // Buttons: Next advances, Previous goes back — and the bar recedes too.
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByText(/Step 3 of 3/)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3')
    await user.click(screen.getByRole('button', { name: 'Previous' }))
    await screen.findByText(/Step 2 of 3/)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2')

    // Keyboard: ArrowLeft goes back.
    await user.keyboard('{ArrowLeft}')
    await screen.findByText(/Step 1 of 3/)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  })

  it('strips stored step numbering so the UI counter is never doubled', async () => {
    const user = userEvent.setup()
    const numbered = fixtureRecipe()
    numbered.steps = [
      '1. Mince the garlic.',
      '2. Cook the noodles for 2 minutes, stirring.',
      '3. Season with soy sauce and serve.',
    ]
    vi.mocked(findRecipe).mockResolvedValue(numbered)
    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)

    await screen.findByText('Step 1 of 3')
    // The guided view renders its own "1." counter, not "1.1.".
    const guidedStep = screen.getByText(/Mince the garlic/)
    expect(guidedStep.textContent).not.toMatch(/1\.1\./)
    expect(guidedStep.textContent).toMatch(/^1\.\s*Mince the garlic\.$/)

    // The all-steps list strips the stored numbering the same way.
    await user.click(screen.getByRole('button', { name: 'All steps' }))
    const listButton = screen.getByRole('button', { name: /Mince the garlic/ })
    expect(listButton.textContent).not.toMatch(/1\.1\./)
    expect(screen.queryByText(/2\.2\./)).not.toBeInTheDocument()
  })

  it('accepts a custom timer length in minutes', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)
    await screen.findByText('Step 1 of 3')

    const input = screen.getByLabelText('Custom minutes')
    await user.type(input, '7')
    await user.click(screen.getByRole('button', { name: 'Set timer' }))

    // The timer counts down from the custom 7 minutes.
    expect(screen.getByText('07:00')).toBeInTheDocument()
  })

  it('shows curated cooking tips for the focused step, honestly omitted otherwise', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)
    await screen.findByText('Step 1 of 3')

    // "Mince" matches the knife-safety tip.
    expect(screen.getByText(/knuckles guide the knife/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByText('Step 2 of 3')
    // Step 2 matches no keyword — no tip section is rendered.
    expect(screen.queryByText(/knuckles guide the knife/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByText('Step 3 of 3')
    // "Season" matches the tasting tip.
    expect(screen.getByText(/Taste before serving/i)).toBeInTheDocument()
  })

  it('builds the measurement guide from the catalogue, flagging unknowns', async () => {
    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)
    await screen.findByText('Step 1 of 3')

    const guide = screen.getByText('Measurement guide')
    expect(guide).toBeInTheDocument()
    // Soy sauce: 1 tbsp ≈ 16 g (catalogue) and the recipe's own grams.
    expect(screen.getByText(/1 tbsp ≈ 16 g/)).toBeInTheDocument()
    expect(screen.getAllByText(/1 tsp ≈ 5 g/).length).toBeGreaterThan(0)
    // Eggs convert via the catalogue piece weight.
    expect(screen.getByText(/100 g for this recipe/)).toBeInTheDocument()
    // Unknown ingredient flagged, never guessed.
    expect(screen.getByText(/not in the BiteWise catalogue/)).toBeInTheDocument()
  })

  it('offers the full step list and keeps tap-to-complete there', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)
    await screen.findByText('Step 1 of 3')

    await user.click(screen.getByRole('button', { name: 'All steps' }))

    expect(screen.getByText(/Mince the garlic/i)).toBeInTheDocument()
    expect(screen.getByText(/Cook the noodles/i)).toBeInTheDocument()
    expect(screen.getByText(/Season with soy sauce/i)).toBeInTheDocument()
    expect(screen.queryByText('Step 1 of 3')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /1\.Mince the garlic/i }))
    await waitFor(() => {
      expect(saveCookingSession).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ completedSteps: [0] }),
      )
    })
  })

  it('shows the log-this-meal confirmation on completion and logs through the existing flow', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)
    await screen.findByText('Step 1 of 3')

    // Complete all three steps through the guided primary button.
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByText('Step 2 of 3')
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByText('Step 3 of 3')
    await user.click(screen.getByRole('button', { name: 'Mark step done' }))

    expect(await screen.findByText('All steps completed. Enjoy your meal!')).toBeInTheDocument()

    // Default slot dinner, default 1 portion.
    await user.click(screen.getByRole('button', { name: 'Log this meal' }))

    await waitFor(() => {
      expect(logRecipeMeal).toHaveBeenCalledTimes(1)
    })
    expect(logRecipeMeal).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        date: new Date().toISOString().slice(0, 10),
        mealSlot: 'dinner',
        portions: 1,
        recipe: expect.objectContaining({
          recipeId: 'recipe-guided-test',
          recipeTitle: 'Guided Test Recipe',
          servingsPerRecipe: 2,
        }),
      }),
    )
    expect(await screen.findByText(/logged as eaten/i)).toBeInTheDocument()
  })

  it('resumes a saved session at its focused step with its checklist', async () => {
    vi.mocked(loadCookingSession).mockResolvedValue({
      ...fixtureSession(),
      currentStepIndex: 2,
      completedSteps: [0, 1],
      checkedIngredients: ['soy sauce'],
    })
    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)

    expect(await screen.findByText('Step 3 of 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /soy sauce · 1 tbsp/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByText('1 of 3 gathered')).toBeInTheDocument()
    // Position-based bar: the session resumes on step 3 of 3.
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3')
    // The badge counts completed steps, and the guided label shows the total.
    expect(screen.getByText('2/3 steps done')).toBeInTheDocument()
  })

  it('defaults the checklist to empty for pre-Phase-6-B sessions', async () => {
    // Simulate a legacy record saved before Phase 6 B (no checklist field).
    const legacy = {
      ...fixtureSession(),
      checkedIngredients: undefined,
    } as unknown as CookingSessionRecord
    vi.mocked(loadCookingSession).mockResolvedValue(legacy)

    render(<MemoryRouter><CookSession recipeId="recipe-guided-test" /></MemoryRouter>)

    await screen.findByText('Step 1 of 3')
    expect(screen.getByText('0 of 3 gathered')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /egg · 2 piece/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })
})
