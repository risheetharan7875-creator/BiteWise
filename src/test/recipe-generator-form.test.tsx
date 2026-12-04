import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@testing-library/react'

import { RecipeGeneratorForm } from '@/features/recipes/recipe-generator-form'

describe('RecipeGeneratorForm', () => {
  it('blocks submission when no ingredients are provided', async () => {
    const onSubmit = vi.fn()
    render(<RecipeGeneratorForm onSubmit={onSubmit} isGenerating={false} />)

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /generate recipes/i }))

    await waitFor(() => {
      expect(
        screen.getByText('Add at least one ingredient you already have.'),
      ).toBeInTheDocument()
    })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects servings outside the allowed range', async () => {
    const onSubmit = vi.fn()
    render(<RecipeGeneratorForm onSubmit={onSubmit} isGenerating={false} />)

    const user = userEvent.setup()
    await user.clear(screen.getByLabelText(/servings/i))
    await user.type(screen.getByLabelText(/servings/i), '0')
    await user.click(screen.getByRole('button', { name: /generate recipes/i }))

    await waitFor(() => {
      expect(screen.getByText('At least 1 serving.')).toBeInTheDocument()
    })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects a dish name with unsupported characters', async () => {
    const onSubmit = vi.fn()
    render(<RecipeGeneratorForm onSubmit={onSubmit} isGenerating={false} />)

    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/specific dish/i), 'nasi <lemak>')
    // The first "+ Egg" chip belongs to the "ingredients you have" input.
    await user.click(screen.getAllByRole('button', { name: '+ Egg' })[0])

    await user.click(screen.getByRole('button', { name: /generate recipes/i }))

    await waitFor(() => {
      expect(
        screen.getByText(/Dish name may only contain letters, numbers/i),
      ).toBeInTheDocument()
    })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits the optional dish name and suggestion count when provided', async () => {
    const onSubmit = vi.fn()
    render(<RecipeGeneratorForm onSubmit={onSubmit} isGenerating={false} />)

    const user = userEvent.setup()
    // The first "+ Egg" chip belongs to the "ingredients you have" input.
    await user.click(screen.getAllByRole('button', { name: '+ Egg' })[0])
    await user.type(screen.getByLabelText(/specific dish/i), 'nasi lemak')
    await user.selectOptions(screen.getByLabelText(/recipe suggestions/i), '3')

    await user.click(screen.getByRole('button', { name: /generate recipes/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1)
    })
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        availableIngredients: ['Egg'],
        dishName: 'nasi lemak',
        recipeCount: 3,
      }),
    )
  })

  it('omits the dish name when left blank', async () => {
    const onSubmit = vi.fn()
    render(<RecipeGeneratorForm onSubmit={onSubmit} isGenerating={false} />)

    const user = userEvent.setup()
    // The first "+ Egg" chip belongs to the "ingredients you have" input.
    await user.click(screen.getAllByRole('button', { name: '+ Egg' })[0])

    await user.click(screen.getByRole('button', { name: /generate recipes/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1)
    })
    const submitted = onSubmit.mock.calls[0][0] as Record<string, unknown>
    expect('dishName' in submitted).toBe(false)
    expect(submitted.recipeCount).toBe(3)
  })

  it('renders all the preference controls', () => {
    render(<RecipeGeneratorForm onSubmit={vi.fn()} isGenerating={false} />)

    expect(screen.getByLabelText(/ingredients you have/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/willing to purchase/i)).toBeInTheDocument()
    expect(screen.getByText('Allergies')).toBeInTheDocument()
    expect(screen.getByText('Dietary preferences')).toBeInTheDocument()
    expect(screen.getByLabelText(/cuisine/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/food \/ fitness goal/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/max cooking time/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/servings/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/specific dish/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/recipe suggestions/i)).toBeInTheDocument()
  })

  it('disables the submit button while generating', () => {
    render(<RecipeGeneratorForm onSubmit={vi.fn()} isGenerating={true} />)

    expect(screen.getByRole('button', { name: /generating recipes…/i })).toBeDisabled()
  })
})
