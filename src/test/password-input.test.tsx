import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'

import { PasswordInput } from '@/components/ui/password-input'

/**
 * The password fields on the sign-in and create-account forms carry an
 * in-box show/hide toggle (eye button) so users can check what they
 * typed (2026-12-03).
 */
describe('PasswordInput', () => {
  it('toggles the password visibility with the eye button', async () => {
    render(<PasswordInput id="password" placeholder="••••••••" />)

    const input = screen.getByPlaceholderText('••••••••')
    expect(input).toHaveAttribute('type', 'password')

    await userEvent.type(input, 'secret123')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))

    expect(input).toHaveAttribute('type', 'text')
    expect(input).toHaveValue('secret123')

    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))

    expect(input).toHaveAttribute('type', 'password')
  })
})
