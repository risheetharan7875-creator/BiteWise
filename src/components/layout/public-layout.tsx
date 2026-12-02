import { LogIn, LogOut } from 'lucide-react'
import { Link, Outlet, useNavigate } from 'react-router-dom'

import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { Button } from '@/components/ui/button'
import { BRAND_TAGLINE } from '@/lib/brand'
import { BrandMark } from './brand-mark'

export function PublicLayout() {
  const { user, isGuest, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate(ROUTES.welcome, { replace: true })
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

          <nav aria-label="Account navigation" className="ml-auto flex items-center gap-1 sm:gap-2">
            {user ? (
              <>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="rounded-full px-4 text-forest hover:bg-forest/5 sm:px-5"
                >
                  <Link to={ROUTES.dashboard}>Dashboard</Link>
                </Button>
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-full border-forest/20 px-4 text-forest hover:bg-forest/5 sm:px-5"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Sign out
                </Button>
              </>
            ) : isGuest ? (
              <>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="rounded-full px-4 text-forest hover:bg-forest/5 sm:px-5"
                >
                  <Link to={ROUTES.dashboard}>Dashboard</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-full border-forest/20 px-4 text-forest hover:bg-forest/5 sm:px-5"
                >
                  <Link to={ROUTES.login}>
                    <LogIn className="size-4" aria-hidden="true" />
                    Sign in
                  </Link>
                </Button>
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
        <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <BrandMark />
          <p className="text-caption text-charcoal/55">
            Foundation preview — feature functionality is planned for later phases.
          </p>
          <nav
            aria-label="Footer navigation"
            className="flex items-center gap-4 text-caption font-medium text-forest"
          >
            <Link
              to={ROUTES.dashboard}
              className="transition-colors hover:text-terracotta-deep"
            >
              App shell
            </Link>
            <Link to={ROUTES.login} className="transition-colors hover:text-terracotta-deep">
              Sign in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
