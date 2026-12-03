import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import WelcomePage from '@/features/welcome/welcome-page'

/**
 * Welcome hero CTAs match the session (2026-12-03): fresh visitors get
 * Continue as guest / Create account; active guests get Sign in (their
 * upgrade path, which also migrates guest data); signed-in accounts
 * get neither — the header's workspace menu navigates directly.
 */

const useAuthMock = vi.hoisted(() => vi.fn())
const enterGuestMode = vi.fn()

vi.mock('@/auth/auth-context', () => ({
  useAuth: useAuthMock,
}))

function renderWelcome() {
  return render(
    <MemoryRouter>
      <WelcomePage />
    </MemoryRouter>,
  )
}

function setAuth(overrides: Record<string, unknown>) {
  useAuthMock.mockReturnValue({
    user: null,
    isGuest: false,
    enterGuestMode,
    ...overrides,
  })
}

beforeEach(() => {
  enterGuestMode.mockClear()
  setAuth({})
})

describe('WelcomePage hero CTAs', () => {
  it('offers guest mode and account creation to fresh visitors', () => {
    renderWelcome()

    expect(
      screen.getByRole('button', { name: /continue as guest/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Create account' }),
    ).toBeInTheDocument()
  })

  it('offers sign in instead of continue as guest to active guests', () => {
    setAuth({ isGuest: true })
    renderWelcome()

    const signIn = screen.getByRole('link', { name: /sign in/i })
    expect(signIn).toHaveAttribute('href', '/login')
    expect(
      screen.queryByRole('button', { name: /continue as guest/i }),
    ).not.toBeInTheDocument()
    // The account upgrade path stays available.
    expect(
      screen.getByRole('link', { name: 'Create account' }),
    ).toBeInTheDocument()
  })

  it('shows no signup or guest CTAs to signed-in accounts', () => {
    setAuth({
      user: { uid: 'u1', displayName: 'Test User', email: 'test@example.com' },
    })
    renderWelcome()

    expect(
      screen.queryByRole('button', { name: /continue as guest/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Create account' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /sign in/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /see how it connects/i }),
    ).toBeInTheDocument()
  })
})
