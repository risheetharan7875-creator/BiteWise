import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@testing-library/react'

import { RecipeGeneratorForm } from '@/features/recipes/recipe-generator-form'

describe('RecipeGeneratorForm', () => {
  it('blocks submission when no ingredients are provided', async () => {
    const onSubmit = vi.fn()
    render(<RecipeGeneratorForm onSubmit={onSubmit} isGenerating={false} />)

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /generate recipe/i }))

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
    await user.click(screen.getByRole('button', { name: /generate recipe/i }))

    await waitFor(() => {
      expect(screen.getByText('At least 1 serving.')).toBeInTheDocument()
    })
    expect(onSubmit).not.toHaveBeenCalled()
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
  })

  it('disables the submit button while generating', () => {
    render(<RecipeGeneratorForm onSubmit={vi.fn()} isGenerating={true} />)

    expect(screen.getByRole('button', { name: /generating recipe…/i })).toBeDisabled()
  })
})
