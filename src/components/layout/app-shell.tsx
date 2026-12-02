import { useState } from 'react'
import { Outlet } from 'react-router-dom'

import { GuestMigrationResult } from '@/features/auth/guest-migration-result'
import { AppHeader } from './app-header'
import { AppSidebar } from './app-sidebar'

/** Responsive application shell with desktop sidebar and mobile navigation. */
export function AppShell() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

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
        <div id="mobile-navigation" className="border-b border-border-soft bg-surface lg:hidden">
          <AppSidebar onNavigate={() => setMobileNavOpen(false)} />
        </div>
      ) : null}

      <div className="mx-auto flex w-full max-w-[1400px]">
        <AppSidebar className="hidden lg:flex" />
        <main id="main-content" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <GuestMigrationResult />
          <Outlet />
        </main>
      </div>
    </div>
  )
}
