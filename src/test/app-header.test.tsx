import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { AppHeader } from '@/components/layout/app-header'

/**
 * The app header shows the permanent Go-to-homepage button only — the
 * session type lives in the sidebar's bottom section and the current
 * page is already visible through the active workspace item
 * (2026-12-03 product decision).
 */
describe('AppHeader', () => {
  it('offers a permanent link to the homepage', () => {
    render(
      <MemoryRouter>
        <AppHeader mobileNavOpen={false} onToggleMobileNav={() => {}} />
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: /go to homepage/i })
    expect(link).toHaveAttribute('href', '/')
  })

  it('does not duplicate the session type or current page from the sidebar', () => {
    render(
      <MemoryRouter>
        <AppHeader mobileNavOpen={false} onToggleMobileNav={() => {}} />
      </MemoryRouter>,
    )

    expect(screen.queryByText('Current page')).not.toBeInTheDocument()
    expect(screen.queryByText('Signed in')).not.toBeInTheDocument()
    expect(screen.queryByText('Guest mode')).not.toBeInTheDocument()
    expect(screen.queryByText('Signed out')).not.toBeInTheDocument()
  })
})
