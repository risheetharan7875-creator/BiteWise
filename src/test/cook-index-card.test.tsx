import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import CookWithMePage from '@/features/cooking/cook-with-me-page'
import { findRecipe, loadRecipes } from '@/services/recipe-store'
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
  loadRecipes: vi.fn(),
}))

function fixtureRecipe(overrides: Partial<RecipeRecord>): RecipeRecord {
  return {
    id: 'recipe-cook-index-test',
    title: 'Test Recipe',
    description: 'For the cook index layout test.',
    ingredients: [
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'egg', quantity: 2, unit: 'piece' },
    ],
    steps: ['Mince the garlic.', 'Cook and serve.'],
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
    allergens: [],
    warnings: [],
    costPerServing: 2,
    generatedAt: '2026-12-03T00:00:00.000Z',
    createdAt: '2026-12-03T00:00:00.000Z',
    updatedAt: '2026-12-03T00:00:00.000Z',
    ...overrides,
  }
}

const longTitledRecipe = fixtureRecipe({
  id: 'recipe-long-title',
  title: 'Slow Simmered Spicy Tomato Beef Noodle Soup With Fresh Coriander And Lime',
  allergens: ['Soy', 'Wheat / gluten', 'Egg'],
})

const shortRecipe = fixtureRecipe({
  id: 'recipe-short-title',
  title: 'Fried Rice',
})

const shortTitledWithAllergens = fixtureRecipe({
  id: 'recipe-short-allergens',
  title: 'Mee Goreng Mamak',
  allergens: ['Soy', 'Wheat / gluten'],
})

describe('Cook With Me index card layout (2026-12-03 pass)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(findRecipe).mockResolvedValue(null)
    vi.mocked(loadRecipes).mockResolvedValue([
      longTitledRecipe,
      shortRecipe,
      shortTitledWithAllergens,
    ])
  })

  it('keeps the Start cooking button on the right, wrapping the long title instead', async () => {
    render(
      <MemoryRouter>
        <CookWithMePage />
      </MemoryRouter>,
    )

    const links = await screen.findAllByRole('link', { name: /start cooking/i })
    expect(links).toHaveLength(3)

    for (const link of links) {
      // The button itself never shrinks or wraps to a new row…
      expect(link.className).toContain('shrink-0')
      // …and its card row no longer wraps: the title takes the space instead.
      const cardRow = link.parentElement
      expect(cardRow?.className).not.toContain('flex-wrap')
    }

    // A long recipe name wraps inside its own block.
    const title = await screen.findByRole('heading', {
      name: /slow simmered spicy tomato beef noodle soup/i,
    })
    expect(title.className).toContain('break-words')
    expect(title.className).toContain('min-w-0')
  })

  it('renders the allergen badge directly below the recipe name, uniform on every card', async () => {
    render(
      <MemoryRouter>
        <CookWithMePage />
      </MemoryRouter>,
    )

    const badges = await screen.findAllByText(/\d allergens?/)
    expect(badges).toHaveLength(2)

    for (const badge of badges) {
      // The badge's row is the element straight after the title: allergen
      // info always sits below the name, whatever the name's length.
      const badgeRow = badge.parentElement
      const title = badgeRow?.previousElementSibling
      expect(title?.tagName).toBe('H3')
    }

    // The card without allergens simply has no badge row.
    expect(screen.queryByText(/0 allergens/)).not.toBeInTheDocument()
  })
})
