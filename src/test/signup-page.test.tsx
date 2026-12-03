import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import SignupPage from '@/features/auth/signup-page'

/**
 * The create-account form carries show/hide toggles in both password
 * boxes (2026-12-03) — one for the password, one for the confirmation —
 * and the same immediate Continue-as-guest entry as the login page.
 */

const enterGuestMode = vi.fn()

vi.mock('@/auth/auth-context', () => ({
  useAuth: () => ({
    signUp: vi.fn(),
    signInGoogle: vi.fn(),
    enterGuestMode,
    firebaseConfigured: true,
  }),
}))

function renderSignup() {
  return render(
    <MemoryRouter initialEntries={['/signup']}>
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route
          path="/dashboard"
          element={<div data-testid="dashboard-reached">Dashboard</div>}
        />
        <Route path="/" element={<div data-testid="welcome-reached">Welcome</div>} />
      </Routes>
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

describe('SignupPage Continue as guest', () => {
  it('enters guest mode and goes straight to the app', async () => {
    renderSignup()

    await userEvent.click(
      screen.getByRole('button', { name: /continue as guest/i }),
    )

    expect(enterGuestMode).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('dashboard-reached')).toBeInTheDocument()
    // No detour to the welcome page.
    expect(screen.queryByTestId('welcome-reached')).not.toBeInTheDocument()
  })
})
