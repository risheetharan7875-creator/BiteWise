import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'

import { SavedRecipesList } from '@/features/recipes/saved-recipes-list'
import type { RecipeRecord } from '@/types/recipe'

function fixtureRecipe(overrides: Partial<RecipeRecord> = {}): RecipeRecord {
  return {
    id: 'recipe-search-test',
    title: 'Test Recipe',
    description: 'Fixture recipe for the saved-recipes search test.',
    ingredients: [
      { name: 'White rice', quantity: 1, unit: 'cup' },
      { name: 'Egg', quantity: 2, unit: 'piece' },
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

const handlers = {
  onRemove: vi.fn(),
  onStartCooking: vi.fn(),
  onEdit: vi.fn(),
}

const recipes = [
  fixtureRecipe({ id: 'r-1', title: 'Zesty Zucchini Noodles' }),
  fixtureRecipe({
    id: 'r-2',
    title: 'Ayam Masak Merah',
    ingredients: [{ name: 'Chicken thigh', quantity: 500, unit: 'g' }],
  }),
  fixtureRecipe({ id: 'r-3', title: 'Banana Pancakes' }),
]

describe('SavedRecipesList search and alphabetical order (2026-12-03)', () => {
  it('lists recipes alphabetically by name regardless of save order', () => {
    render(<SavedRecipesList recipes={recipes} {...handlers} />)

    const titles = screen
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent)
    expect(titles).toEqual(['Ayam Masak Merah', 'Banana Pancakes', 'Zesty Zucchini Noodles'])
    // The idle status sentence is gone; the match count only shows while searching.
    expect(screen.queryByText(/saved recipes, alphabetical by name/)).not.toBeInTheDocument()
    expect(screen.queryByText(/saved recipes match/)).not.toBeInTheDocument()
  })

  it('filters by title, case-insensitive, and reports the match count', async () => {
    render(<SavedRecipesList recipes={recipes} {...handlers} />)

    const search = screen.getByLabelText('Search saved recipes')
    await userEvent.type(search, 'PANCAKES')

    expect(screen.getByRole('heading', { name: 'Banana Pancakes' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Ayam Masak Merah' })).not.toBeInTheDocument()
    expect(screen.getByText(/1 of 3 saved recipes match/)).toBeVisible()
  })

  it('filters by ingredient name', async () => {
    render(<SavedRecipesList recipes={recipes} {...handlers} />)

    await userEvent.type(screen.getByLabelText('Search saved recipes'), 'chicken')

    expect(screen.getByRole('heading', { name: 'Ayam Masak Merah' })).toBeVisible()
    expect(screen.getByText(/1 of 3 saved recipes match/)).toBeVisible()
  })

  it('shows an honest empty state when nothing matches', async () => {
    render(<SavedRecipesList recipes={recipes} {...handlers} />)

    await userEvent.type(screen.getByLabelText('Search saved recipes'), 'marmite')

    expect(screen.getByText(/No saved recipe matches "marmite"/)).toBeVisible()
    expect(screen.getByText(/0 of 3 saved recipes match/)).toBeVisible()
  })
})
