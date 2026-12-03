import { LogIn, LogOut, Menu, UserCircle } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'

import { PRIMARY_NAV_ITEMS } from '@/app/navigation'
import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { Button } from '@/components/ui/button'
import { BRAND_TAGLINE } from '@/lib/brand'
import { BrandMark } from './brand-mark'

export function PublicLayout() {
  const { user, isGuest, logout } = useAuth()
  const navigate = useNavigate()
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  const isAuthenticated = user !== null || isGuest
  const displayName = user?.displayName ?? user?.email ?? 'Guest user'
  const sessionLabel = user ? 'Account session' : 'Guest session'

  const handleLogout = async () => {
    setProfileMenuOpen(false)
    await logout()
    navigate(ROUTES.welcome, { replace: true })
  }

  const openWorkspaceMenu = () => {
    setProfileMenuOpen(false)
    setWorkspaceMenuOpen((open) => !open)
  }

  const openProfileMenu = () => {
    setWorkspaceMenuOpen(false)
    setProfileMenuOpen((open) => !open)
  }

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-forest/10 bg-ivory/85 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] w-full max-w-[1400px] items-center px-5 sm:px-8">
          <BrandMark />

          <p className="ml-6 hidden border-l border-forest/15 pl-6 text-caption font-medium uppercase tracking-[0.16em] text-charcoal/55 lg:block">
            {BRAND_TAGLINE}
          </p>

          <nav
            aria-label="Account navigation"
            className="ml-auto flex items-center gap-1 sm:gap-2"
          >
            {isAuthenticated ? (
              /* Who is browsing — mirrors the sidebar's session section;
                 pressing it reveals the session action (sign out for
                 accounts, sign in for guests) so the header stays
                 uncluttered. */
              <>
              <div className="relative">
                <button
                  type="button"
                  className="flex min-w-0 items-center gap-2 rounded-full border border-forest/10 bg-white/70 py-1 pl-1 pr-3 transition-colors hover:bg-white sm:pr-4"
                  aria-label={
                    profileMenuOpen
                      ? 'Close account menu'
                      : 'Open account menu'
                  }
                  aria-expanded={profileMenuOpen}
                  aria-controls="account-menu"
                  onClick={openProfileMenu}
                >
                  <UserCircle
                    className="size-7 shrink-0 text-forest/70"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 text-left">
                    <span className="block max-w-[9rem] truncate text-body-sm font-medium leading-tight text-forest">
                      {displayName}
                    </span>
                    <span className="hidden text-caption leading-tight text-charcoal/55 sm:block">
                      {sessionLabel}
                    </span>
                  </span>
                </button>

                {profileMenuOpen ? (
                  <>
                    <button
                      type="button"
                      aria-hidden="true"
                      tabIndex={-1}
                      className="fixed inset-0 z-30 cursor-default"
                      onClick={() => setProfileMenuOpen(false)}
                    />
                    <div
                      id="account-menu"
                      className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-forest/10 bg-white p-2 shadow-card"
                    >
                      {user ? (
                        <button
                          type="button"
                          onClick={() => void handleLogout()}
                          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-body-sm font-medium text-ink transition-colors hover:bg-primary-50"
                        >
                          <LogOut className="size-4" aria-hidden="true" />
                          Sign out
                        </button>
                      ) : (
                        <Link
                          to={ROUTES.login}
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-3 rounded-md px-3 py-2 text-body-sm font-medium text-ink transition-colors hover:bg-primary-50"
                        >
                          <LogIn className="size-4" aria-hidden="true" />
                          Sign in
                        </Link>
                      )}
                    </div>
                  </>
                ) : null}
              </div>

              {/* Workspace menu next to the profile chip — direct access
                  to every page, no forced dashboard detour. */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full text-forest hover:bg-forest/5"
                  aria-label={
                    workspaceMenuOpen
                      ? 'Close workspace menu'
                      : 'Open workspace menu'
                  }
                  aria-expanded={workspaceMenuOpen}
                  aria-controls="workspace-menu"
                  onClick={openWorkspaceMenu}
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>

                {workspaceMenuOpen ? (
                  <>
                    <button
                      type="button"
                      aria-hidden="true"
                      tabIndex={-1}
                      className="fixed inset-0 z-30 cursor-default"
                      onClick={() => setWorkspaceMenuOpen(false)}
                    />
                    <div
                      id="workspace-menu"
                      className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-forest/10 bg-white p-2 shadow-card"
                    >
                      <p className="px-3 pb-1 pt-2 text-caption uppercase tracking-wide text-charcoal/45">
                        Workspace
                      </p>
                      <ul className="flex flex-col gap-0.5">
                        {PRIMARY_NAV_ITEMS.map((item) => {
                          const Icon = item.icon
                          return (
                            <li key={item.to}>
                              <Link
                                to={item.to}
                                onClick={() => setWorkspaceMenuOpen(false)}
                                className="flex items-center gap-3 rounded-md px-3 py-2 text-body-sm font-medium text-ink transition-colors hover:bg-primary-50"
                              >
                                <Icon
                                  className="size-[18px] shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{item.label}</span>
                              </Link>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  </>
                ) : null}
              </div>
              </>
            ) : (
              <>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="rounded-full px-4 text-forest hover:bg-forest/5 sm:px-5"
                >
                  <Link to={ROUTES.login}>Sign in</Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  className="h-9 rounded-full bg-forest px-4 text-white hover:bg-primary-800 sm:px-5"
                >
                  <Link to={ROUTES.signup}>Create account</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-forest/10 bg-white/60">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-8 sm:px-8">
          <BrandMark />
        </div>
      </footer>
    </div>
  )
}
