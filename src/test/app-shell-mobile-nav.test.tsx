import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { AppShell } from '@/components/layout/app-shell'

vi.mock('@/auth/auth-context', () => ({
  useAuth: () => ({ user: null, logout: vi.fn() }),
}))

function renderShell() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<p>dashboard-content</p>} />
          <Route path="/recipes" element={<p>recipes-content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('AppShell mobile navigation drawer (2026-12-03)', () => {
  it('renders the workspace drawer fixed under the header, not in the page flow', () => {
    renderShell()

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))

    const nav = document.getElementById('mobile-navigation')
    expect(nav).not.toBeNull()
    // Fixed under the sticky header: visible from ANY scroll position,
    // never just at the top of the page.
    expect(nav?.className).toContain('fixed')
    expect(nav?.className).toContain('top-16')
    expect(within(nav as HTMLElement).getByText('Recipe generator')).toBeVisible()
    // The toggle now offers closing, and the icon reflects the open state.
    expect(screen.getByRole('button', { name: 'Close navigation' })).toBeVisible()
  })

  it('closes the drawer when a navigation link is chosen', () => {
    renderShell()

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
    const drawer = document.getElementById('mobile-navigation') as HTMLElement
    fireEvent.click(within(drawer).getByText('Recipe generator'))

    expect(document.getElementById('mobile-navigation')).toBeNull()
    expect(screen.getByText('recipes-content')).toBeVisible()
  })

  it('closes the drawer when the scrim is clicked', () => {
    renderShell()

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
    const nav = document.getElementById('mobile-navigation')
    const scrim = nav?.parentElement?.firstElementChild
    expect(scrim).not.toBeNull()
    fireEvent.click(scrim as Element)

    expect(document.getElementById('mobile-navigation')).toBeNull()
  })

  it('closes the drawer when Escape is pressed', () => {
    renderShell()

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
    fireEvent.keyDown(window, { key: 'Escape' })

    expect(document.getElementById('mobile-navigation')).toBeNull()
  })
})
