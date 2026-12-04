import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'

import { RecipeSuggestions } from '@/features/recipes/recipe-suggestions'
import type { GeneratedRecipe, RecipeSource } from '@shared/types'

function makeRecipe(id: string, name: string, overrides: Partial<GeneratedRecipe> = {}): GeneratedRecipe {
  return {
    recipeId: id,
    recipeName: name,
    description: `A description for ${name}.`,
    cuisine: 'Malaysian',
    dietTags: ['balanced'],
    ingredients: [
      {
        name: 'Egg',
        quantity: 2,
        unit: 'piece',
        isAvailable: true,
        estimatedPrice: 0,
        currency: 'MYR',
        priceSource: null,
        priceLastUpdated: null,
      },
    ],
    instructions: ['Beat the eggs.', 'Cook them.', 'Serve.'],
    preparationTime: 5,
    cookingTime: 10,
    servings: 2,
    nutritionPerServing: {
      calories: 250,
      protein: 12,
      carbohydrates: 10,
      fat: 8,
      basis: 'reference-data',
    },
    estimatedCost: {
      total: 3.5,
      perServing: 1.75,
      currency: 'MYR',
      basis: 'estimated',
    },
    allergens: [],
    warnings: [],
    ...overrides,
  } as GeneratedRecipe
}

const suggestions = [
  { recipe: makeRecipe('gemini-1', 'Nasi Lemak'), source: 'gemini' as RecipeSource },
  { recipe: makeRecipe('fallback-1', 'Roti Canai'), source: 'fallback' as RecipeSource },
  { recipe: makeRecipe('groq-1', 'Mee Goreng'), source: 'groq' as RecipeSource },
]

describe('RecipeSuggestions', () => {
  it('renders a card for every suggestion with the choice count', () => {
    render(
      <RecipeSuggestions
        suggestions={suggestions}
        viewedId={null}
        onView={vi.fn()}
        onRegenerateAll={vi.fn()}
        isRegenerating={false}
        isSaved={() => false}
      />,
    )

    expect(screen.getByText('Nasi Lemak')).toBeInTheDocument()
    expect(screen.getByText('Roti Canai')).toBeInTheDocument()
    expect(screen.getByText('Mee Goreng')).toBeInTheDocument()
    expect(screen.getByText('3 choices')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'View recipe' })).toHaveLength(3)
  })

  it('calls onView with the recipe id when a View button is clicked', async () => {
    const onView = vi.fn()
    render(
      <RecipeSuggestions
        suggestions={suggestions}
        viewedId={null}
        onView={onView}
        onRegenerateAll={vi.fn()}
        isRegenerating={false}
        isSaved={() => false}
      />,
    )

    const user = userEvent.setup()
    await user.click(screen.getAllByRole('button', { name: 'View recipe' })[0])

    expect(onView).toHaveBeenCalledWith('gemini-1')
  })

  it('marks the viewed suggestion and renders Viewing instead', () => {
    render(
      <RecipeSuggestions
        suggestions={suggestions}
        viewedId="fallback-1"
        onView={vi.fn()}
        onRegenerateAll={vi.fn()}
        isRegenerating={false}
        isSaved={() => false}
      />,
    )

    expect(screen.getByRole('button', { name: 'Viewing' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // The other two cards still offer View.
    expect(screen.getAllByRole('button', { name: 'View recipe' })).toHaveLength(2)
  })

  it('triggers the set-level regenerate callback', async () => {
    const onRegenerateAll = vi.fn()
    render(
      <RecipeSuggestions
        suggestions={suggestions}
        viewedId={null}
        onView={vi.fn()}
        onRegenerateAll={onRegenerateAll}
        isRegenerating={false}
        isSaved={() => false}
      />,
    )

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /regenerate suggestions/i }))

    expect(onRegenerateAll).toHaveBeenCalledTimes(1)
  })

  it('disables the regenerate button while regenerating', () => {
    render(
      <RecipeSuggestions
        suggestions={suggestions}
        viewedId={null}
        onView={vi.fn()}
        onRegenerateAll={vi.fn()}
        isRegenerating={true}
        isSaved={() => false}
      />,
    )

    expect(screen.getByRole('button', { name: /regenerating…/i })).toBeDisabled()
  })

  it('shows the Saved badge only on saved recipes', () => {
    render(
      <RecipeSuggestions
        suggestions={suggestions}
        viewedId={null}
        onView={vi.fn()}
        onRegenerateAll={vi.fn()}
        isRegenerating={false}
        isSaved={(recipe) => recipe.recipeId === 'gemini-1'}
      />,
    )

    expect(screen.getByText('Saved')).toBeInTheDocument()
    expect(screen.getAllByText('Saved')).toHaveLength(1)
  })

  it('renders compact stats: total time, calories, cost per serving', () => {
    render(
      <RecipeSuggestions
        suggestions={suggestions}
        viewedId={null}
        onView={vi.fn()}
        onRegenerateAll={vi.fn()}
        isRegenerating={false}
        isSaved={() => false}
      />,
    )

    expect(screen.getAllByText('15 min')).toHaveLength(3)
    expect(screen.getAllByText('250 kcal')).toHaveLength(3)
    expect(screen.getAllByText('RM 1.75')).toHaveLength(3)
  })
})
