import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { useAuth } from './auth-context'

interface AuthGuardProps {
  children: ReactNode
}

/**
 * Wraps protected routes. Allows access for:
 * - Authenticated Firebase users
 * - Active guest sessions
 *
 * Redirects to login if neither is present.
 */
export function AuthGuard({ children }: AuthGuardProps) {
  const { user, isGuest, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div
          className="size-8 animate-spin rounded-full border-4 border-primary-100 border-t-primary-800"
          role="status"
          aria-label="Loading"
        />
      </div>
    )
  }

  const hasAccess = user !== null || isGuest

  if (!hasAccess) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  return <>{children}</>
}
