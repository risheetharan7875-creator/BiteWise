import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'

import { RecipeResult } from '@/features/recipes/recipe-result'
import type { GeneratedRecipe } from '@shared/types'

function fixtureRecipe(overrides: Partial<GeneratedRecipe> = {}): GeneratedRecipe {
  return {
    recipeId: 'test-recipe-1',
    recipeName: 'Garlic Egg Fried Rice',
    description: 'A quick fried rice with fluffy egg.',
    cuisine: 'Chinese',
    dietTags: ['balanced', 'vegetarian'],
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
      {
        name: 'Firm tofu',
        quantity: 200,
        unit: 'g',
        isAvailable: false,
        estimatedPrice: 1.2,
        currency: 'MYR',
        priceSource: 'BiteWise grocery catalogue (manual MYR estimates)',
        priceLastUpdated: '2026-11-01',
      },
    ],
    instructions: ['Cook the rice.', 'Scramble the eggs.', 'Combine and serve.'],
    preparationTime: 5,
    cookingTime: 10,
    servings: 2,
    nutritionPerServing: {
      calories: 345,
      protein: 9.8,
      carbohydrates: 61,
      fat: 5.1,
      basis: 'reference-data',
    },
    estimatedCost: {
      total: 1.2,
      perServing: 0.6,
      currency: 'MYR',
      basis: 'estimated',
    },
    allergens: ['Egg'],
    warnings: ['Always check product packaging and cross-contamination risks.'],
    ...overrides,
  }
}

const noop = vi.fn()

function renderResult(overrides: Partial<GeneratedRecipe> = {}) {
  render(
    <RecipeResult
      recipe={fixtureRecipe(overrides)}
      onSave={noop}
      onRegenerate={noop}
      onAddToPlanner={noop}
      onStartCooking={noop}
      isSaved={false}
    />,
  )
}

describe('RecipeResult', () => {
  it('never labels the recipe by generation source (Gemini/Groq/library)', () => {
    renderResult()
    // The API response keeps the `source` field for honesty in the data
    // layer, but the UI never shows provider labels (2026-12).
    expect(screen.queryByText(/Generated with Gemini/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Groq/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/BiteWise recipe library/i)).not.toBeInTheDocument()
  })

  it('shows every required output field', () => {
    renderResult()

    expect(screen.getByRole('heading', { name: 'Garlic Egg Fried Rice' })).toBeInTheDocument()
    expect(screen.getByText(/A quick fried rice with fluffy egg./)).toBeInTheDocument()
    expect(screen.getByText('Chinese')).toBeInTheDocument()
    expect(screen.getByText('balanced')).toBeInTheDocument()
    expect(screen.getByText('vegetarian')).toBeInTheDocument()
    expect(screen.getByText('5 min prep')).toBeInTheDocument()
    expect(screen.getByText('10 min cook')).toBeInTheDocument()
    expect(screen.getByText('2 servings')).toBeInTheDocument()
    expect(screen.getByText('Cook the rice.')).toBeInTheDocument()
    expect(screen.getByText('Scramble the eggs.')).toBeInTheDocument()
    expect(screen.getByText('Combine and serve.')).toBeInTheDocument()
    expect(screen.getByText('345')).toBeInTheDocument()
    expect(screen.getByText('RM 1.20')).toBeInTheDocument()
    expect(screen.getByText('RM 0.60')).toBeInTheDocument()
    // 'Egg' appears both as an ingredient and as an allergen badge.
    expect(screen.getAllByText('Egg').length).toBeGreaterThanOrEqual(2)
  })

  it('shows ingredient quantities, availability and prices', () => {
    renderResult()

    // The ingredient row text spans multiple nodes, so assert on the row.
    const availableRow = screen.getByText('Have it').closest('li')
    expect(availableRow).toHaveTextContent('Egg — 2 piece')
    expect(screen.getByText(/est\. RM 1\.20/)).toBeInTheDocument()
  })

  it('shows allergens and the cross-contamination warning', () => {
    renderResult()

    // 'Egg' appears as an ingredient and in the allergen badge section.
    const allergenSection = screen.getByRole('heading', { name: /allergens/i })
      .closest('section')
    expect(allergenSection).toHaveTextContent('Egg')
    expect(
      screen.getByText(/check product packaging and cross-contamination/i),
    ).toBeInTheDocument()
  })

  it('shows a clear message when no allergens are detected', () => {
    renderResult({ allergens: [] })
    expect(screen.getByText(/No known allergens detected/i)).toBeInTheDocument()
  })

  it('exposes all management actions', async () => {
    const onSave = vi.fn()
    render(
      <RecipeResult
        recipe={fixtureRecipe()}
        onSave={onSave}
        onRegenerate={noop}
        onAddToPlanner={noop}
        onStartCooking={noop}
        isSaved={false}
      />,
    )

    expect(screen.getByRole('button', { name: 'Save recipe' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Regenerate' })).toBeEnabled()
    // Planner/cook require a saved recipe first.
    expect(screen.getByRole('button', { name: /add to meal planner/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /start cook with me/i })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('marks saved recipes', () => {
    render(
      <RecipeResult
        recipe={fixtureRecipe()}
        onSave={noop}
        onRegenerate={noop}
        onAddToPlanner={noop}
        onStartCooking={noop}
        isSaved={true}
      />,
    )
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
  })
})
