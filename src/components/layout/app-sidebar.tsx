import { LogIn, LogOut, UserCircle } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'

import { PRIMARY_NAV_ITEMS } from '@/app/navigation'
import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

interface AppSidebarProps {
  className?: string
  onNavigate?: () => void
}

export function AppSidebar({ className, onNavigate }: AppSidebarProps) {
  const { user, isGuest, logout } = useAuth()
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
        'flex w-full flex-col gap-4 px-3 py-5 lg:w-64 lg:shrink-0 lg:border-r lg:border-border-soft lg:bg-surface/60 lg:px-4',
        className,
      )}
    >
      <div className="px-2">
        <p className="text-caption uppercase tracking-wide text-subtle">Workspace</p>
      </div>

      <ul className="flex flex-col gap-1">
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
                      ? 'bg-primary-100 text-primary-900'
                      : 'text-ink hover:bg-primary-50',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                    {isActive ? (
                      <span
                        className="ml-auto size-1.5 rounded-full bg-primary-700"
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

      <Separator />

      <div className="space-y-3 px-2">
        <div className="flex items-center gap-2 rounded-md p-2">
          <UserCircle className="size-8 shrink-0 text-primary-600" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-body-sm font-medium text-ink">{displayName}</p>
            <p className="text-caption text-subtle">{sessionLabel}</p>
          </div>
        </div>

        {user ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="w-full justify-start gap-2 rounded-md text-ink hover:bg-primary-50"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Sign out
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignIn}
            className="w-full justify-start gap-2 rounded-md text-ink hover:bg-primary-50"
          >
            <LogIn className="size-4" aria-hidden="true" />
            Sign in
          </Button>
        )}

        <Badge variant={isGuest ? 'secondary' : 'outline'}>
          {isGuest ? 'Guest mode' : 'Signed in'}
        </Badge>
      </div>
    </nav>
  )
}
