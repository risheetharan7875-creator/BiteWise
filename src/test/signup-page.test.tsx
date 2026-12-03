import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import SignupPage from '@/features/auth/signup-page'

/**
 * The create-account form carries show/hide toggles in both password
 * boxes (2026-12-03) — one for the password, one for the confirmation.
 */

vi.mock('@/auth/auth-context', () => ({
  useAuth: () => ({
    signUp: vi.fn(),
    signInGoogle: vi.fn(),
    firebaseConfigured: true,
  }),
}))

function renderSignup() {
  return render(
    <MemoryRouter initialEntries={['/signup']}>
      <SignupPage />
    </MemoryRouter>,
  )
}

describe('SignupPage password boxes', () => {
  it('offers show-password toggles for both password fields', () => {
    renderSignup()

    const toggles = screen.getAllByRole('button', { name: 'Show password' })
    expect(toggles).toHaveLength(2)
    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'type',
      'password',
    )
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute(
      'type',
      'password',
    )
  })
})
