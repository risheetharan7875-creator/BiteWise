import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'

import { GuestMigrationResult } from '@/features/auth/guest-migration-result'
import { AssistantWidget } from '@/features/assistant/assistant-widget'
import { AppHeader } from './app-header'
import { AppSidebar } from './app-sidebar'

/** Responsive application shell with desktop sidebar and mobile navigation. */
export function AppShell() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  // Escape closes the mobile drawer, mirroring the scrim click. The
  // header's own toggle button remains the keyboard path.
  useEffect(() => {
    if (!mobileNavOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileNavOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileNavOpen])

  return (
    <div className="min-h-screen bg-cream">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary-800 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      <AppHeader
        mobileNavOpen={mobileNavOpen}
        onToggleMobileNav={() => setMobileNavOpen((open) => !open)}
      />

      {mobileNavOpen ? (
        <div className="lg:hidden">
          {/*
            The drawer is FIXED directly under the sticky header (not in the
            page flow), so pressing the menu button shows the workspace list
            immediately no matter how far down the page the user has
            scrolled. The scrim sits below the header's z-30 so the close
            button stays reachable; clicking it dismisses the drawer.
          */}
          <div
            aria-hidden="true"
            className="fixed inset-0 z-20 bg-charcoal/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <div
            id="mobile-navigation"
            className="fixed left-0 right-0 top-16 z-30 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border-soft bg-surface shadow-raised"
          >
            <AppSidebar onNavigate={() => setMobileNavOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="mx-auto flex w-full max-w-[1400px]">
        {/*
          The desktop sidebar is sticky (not stretched to the content height):
          it pins to just under the sticky header and keeps its own scroll, so
          a user who scrolled a long page (e.g. the recipe generator with many
          saved recipes) can switch pages without scrolling back to the top.
        */}
        <AppSidebar className="hidden lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] lg:self-start lg:overflow-y-auto" />
        <main id="main-content" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <GuestMigrationResult />
          <Outlet />
        </main>
      </div>

      {/* Phase 7: the Ask BiteWise assistant floats on every app page,
          for guests and signed-in users alike (PRD §26). */}
      <AssistantWidget />
    </div>
  )
}
