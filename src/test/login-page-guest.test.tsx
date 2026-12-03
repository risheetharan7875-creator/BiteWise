import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import LoginPage from '@/features/auth/login-page'

/**
 * The login page's Continue-as-guest button enters the app directly
 * (guest mode + navigation to the intended page) instead of detouring
 * back to the welcome page (2026-12-03 product decision).
 */

const enterGuestMode = vi.fn()

vi.mock('@/auth/auth-context', () => ({
  useAuth: () => ({
    signIn: vi.fn(),
    signInGoogle: vi.fn(),
    resetPassword: vi.fn(),
    enterGuestMode,
    firebaseConfigured: true,
  }),
}))

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={<div data-testid="dashboard-reached">Dashboard</div>}
        />
        <Route
          path="/"
          element={<div data-testid="welcome-reached">Welcome</div>}
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('LoginPage Continue as guest', () => {
  it('enters guest mode and goes straight to the app', async () => {
    renderLogin()

    await userEvent.click(screen.getByRole('button', { name: /continue as guest/i }))

    expect(enterGuestMode).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('dashboard-reached')).toBeInTheDocument()
    // No detour to the welcome page.
    expect(screen.queryByTestId('welcome-reached')).not.toBeInTheDocument()
  })

  it('offers a show-password toggle inside the password box', () => {
    renderLogin()

    expect(
      screen.getByRole('button', { name: 'Show password' }),
    ).toBeInTheDocument()
  })
})
