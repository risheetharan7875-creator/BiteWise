import { Leaf, LogIn, LogOut, UserCircle } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'

import { PRIMARY_NAV_ITEMS } from '@/app/navigation'
import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { BRAND_NAME, BRAND_TAGLINE } from '@/lib/brand'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface AppSidebarProps {
  className?: string
  onNavigate?: () => void
}

/**
 * Deep forest-green sidebar shared by every internal app page.
 *
 * Brand block with a warm turmeric leaf badge, white navigation labels and
 * a vibrant red active indicator (the reference design's signature), plus
 * the user account section pinned at the bottom.
 */
export function AppSidebar({ className, onNavigate }: AppSidebarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const displayName = user?.displayName ?? user?.email ?? 'Guest user'
  const sessionLabel = user ? 'Account session' : 'Guest session'

  const handleSignOut = async () => {
    await logout()
    navigate(ROUTES.welcome, { replace: true })
  }

  /**
   * Guests are not signed in, so they get a quick sign-in path instead
   * of a sign-out button (2026-12-03 product decision). Signing in (or
   * creating an account) migrates their guest data automatically.
   */
  const handleSignIn = () => {
    onNavigate?.()
    navigate(ROUTES.login)
  }

  return (
    <nav
      aria-label="Main navigation"
      className={cn(
        'flex w-full flex-col bg-forest text-white lg:w-64 lg:shrink-0 lg:px-4',
        className,
      )}
    >
      {/* Brand block: warm leaf badge over the deep green, with the
          tagline beneath. Yellow decorative shape behind the badge. */}
      <div className="relative px-4 pb-4 pt-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-8 size-28 rounded-full bg-turmeric-300/15"
        />
        <p className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-turmeric-300 text-forest shadow-card">
            <Leaf className="size-5" aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-white">
            {BRAND_NAME}
          </span>
        </p>
        <p className="mt-1.5 pl-[3.25rem] text-caption text-primary-100/70">{BRAND_TAGLINE}</p>
      </div>

      <p className="px-5 pt-2 text-caption font-semibold uppercase tracking-wide text-primary-100/50">
        Workspace
      </p>

      <ul className="mt-2 flex flex-1 flex-col gap-1 px-3 py-2">
        {PRIMARY_NAV_ITEMS.map((item) => {
          const Icon = item.icon

          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-body-sm font-medium transition-colors',
                    isActive
                      ? 'bg-chilli-600 text-white shadow-card'
                      : 'text-primary-100/90 hover:bg-white/10 hover:text-white',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                    {isActive ? (
                      <span
                        className="ml-auto size-1.5 rounded-full bg-white"
                        aria-hidden="true"
                      />
                    ) : null}
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>

      {/* User account section pinned at the bottom of the green rail. */}
      <div className="mx-3 mb-4 rounded-lg bg-white/10 p-3">
        <div className="flex items-center gap-2.5">
          <UserCircle className="size-8 shrink-0 text-turmeric-300" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-body-sm font-medium text-white">{displayName}</p>
            <p className="text-caption text-primary-100/60">{sessionLabel}</p>
          </div>
        </div>

        <div className="mt-2">
          {user ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              className="w-full justify-start gap-2 rounded-md text-primary-100/90 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignIn}
              className="w-full justify-start gap-2 rounded-md text-primary-100/90 hover:bg-white/10 hover:text-white"
            >
              <LogIn className="size-4" aria-hidden="true" />
              Sign in
            </Button>
          )}
        </div>
      </div>
    </nav>
  )
}
