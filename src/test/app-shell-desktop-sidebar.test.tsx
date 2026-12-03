import { render, screen, within } from '@testing-library/react'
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

describe('AppShell desktop sidebar stickiness (2026-12-03)', () => {
  it('pins the desktop sidebar under the sticky header with its own scroll', () => {
    renderShell()

    const nav = screen.getByLabelText('Main navigation') as HTMLElement

    // The sidebar is sticky, not stretched to the content height: it pins
    // to just under the 4rem sticky header, keeps viewport height minus
    // the header, and scrolls internally. A user deep-scrolled on a long
    // page can switch pages without scrolling back up.
    expect(nav.className).toContain('lg:sticky')
    expect(nav.className).toContain('lg:top-16')
    expect(nav.className).toContain('lg:h-[calc(100dvh-4rem)]')
    expect(nav.className).toContain('lg:self-start')
    expect(nav.className).toContain('lg:overflow-y-auto')
    // Hidden on mobile (the drawer serves navigation there), flex on desktop.
    expect(nav.className).toContain('hidden')
    expect(nav.className).toContain('lg:flex')

    expect(within(nav).getByText('Recipe generator')).toBeVisible()
  })

  it('keeps the sidebar rendered in the page flow so links work after deep scrolls', () => {
    renderShell()

    const nav = screen.getByLabelText('Main navigation') as HTMLElement
    // The sidebar must NOT be position-fixed: fixed sidebars overlay
    // content and break the flex layout. Sticky is the deliberate choice.
    expect(nav.className).not.toContain('fixed')
  })
})
