import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import { PublicLayout } from '@/components/layout/public-layout'
import { PRIMARY_NAV_ITEMS } from '@/app/navigation'

/**
 * Public header session behaviour (2026-12-03): authenticated visitors
 * (guest or account) see who is browsing plus a workspace menu that
 * jumps straight to any page — no forced Dashboard detour and no
 * sign-in link; fresh visitors keep Sign in / Create account.
 */

const useAuthMock = vi.hoisted(() => vi.fn())
const logout = vi.fn(async () => ({ error: null }))

vi.mock('@/auth/auth-context', () => ({
  useAuth: useAuthMock,
}))

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<PublicLayout />}>
          <Route index element={<div>page content</div>} />
          {PRIMARY_NAV_ITEMS.map((item) => (
            <Route key={item.to} path={item.to} element={<div>{item.label}</div>} />
          ))}
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

function setAuth(overrides: Record<string, unknown>) {
  useAuthMock.mockReturnValue({
    user: null,
    isGuest: false,
    logout,
    ...overrides,
  })
}

beforeEach(() => {
  logout.mockClear()
  setAuth({})
})

describe('PublicLayout header', () => {
  const getHeader = () => {
    const header = screen.getByRole('banner')
    return within(header)
  }

  it('offers sign in and create account to fresh visitors', () => {
    renderLayout()

    expect(getHeader().getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
    expect(
      getHeader().getByRole('link', { name: 'Create account' }),
    ).toBeInTheDocument()
    expect(
      getHeader().queryByRole('button', { name: /workspace menu/i }),
    ).not.toBeInTheDocument()
  })

  it('shows who is browsing and a direct workspace menu for guests', async () => {
    setAuth({ isGuest: true })
    renderLayout()

    expect(getHeader().getByText('Guest user')).toBeInTheDocument()
    expect(getHeader().getByText('Guest session')).toBeInTheDocument()
    // No forced Dashboard link, no sign-in/out links for guests.
    expect(
      getHeader().queryByRole('link', { name: 'Dashboard' }),
    ).not.toBeInTheDocument()
    expect(
      getHeader().queryByRole('link', { name: 'Sign in' }),
    ).not.toBeInTheDocument()
    expect(
      getHeader().queryByRole('button', { name: 'Sign out' }),
    ).not.toBeInTheDocument()

    await userEvent.click(
      getHeader().getByRole('button', { name: /open workspace menu/i }),
    )

    const menu = document.getElementById('workspace-menu')
    expect(menu).not.toBeNull()
    for (const item of PRIMARY_NAV_ITEMS) {
      expect(menu).toHaveTextContent(item.label)
    }
    const planner = within(menu as HTMLElement).getByRole('link', {
      name: /weekly meal planner/i,
    })
    expect(planner).toHaveAttribute('href', '/meal-planner')
  })

  it('reveals the sign-in action when a guest presses the profile chip', async () => {
    setAuth({ isGuest: true })
    renderLayout()

    // Hidden until the chip is pressed — the header stays uncluttered.
    expect(
      getHeader().queryByRole('link', { name: 'Sign in' }),
    ).not.toBeInTheDocument()

    await userEvent.click(
      getHeader().getByRole('button', { name: /open account menu/i }),
    )

    expect(
      getHeader().getByRole('link', { name: 'Sign in' }),
    ).toHaveAttribute('href', '/login')
    expect(
      getHeader().queryByRole('button', { name: 'Sign out' }),
    ).not.toBeInTheDocument()
  })

  it('reveals sign out when a signed-in user presses the profile chip', async () => {
    setAuth({
      user: {
        uid: 'u1',
        displayName: 'Test User',
        email: 'test@example.com',
      },
    })
    renderLayout()

    expect(getHeader().getByText('Test User')).toBeInTheDocument()
    expect(getHeader().getByText('Account session')).toBeInTheDocument()
    expect(
      getHeader().queryByRole('button', { name: 'Sign out' }),
    ).not.toBeInTheDocument()

    await userEvent.click(
      getHeader().getByRole('button', { name: /open account menu/i }),
    )

    expect(
      getHeader().getByRole('button', { name: 'Sign out' }),
    ).toBeInTheDocument()
  })

  it('closes the workspace menu after choosing a page', async () => {
    setAuth({ isGuest: true })
    renderLayout()

    await userEvent.click(
      getHeader().getByRole('button', { name: /open workspace menu/i }),
    )
    await userEvent.click(
      getHeader().getByRole('link', { name: /student survival mode/i }),
    )

    expect(
      getHeader().queryByRole('link', { name: /student survival mode/i }),
    ).not.toBeInTheDocument()
  })
})
