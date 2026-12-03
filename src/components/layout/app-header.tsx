import { Home, Menu, X } from 'lucide-react'
import { Link } from 'react-router-dom'

import { ROUTES } from '@/app/routes'
import { Button } from '@/components/ui/button'
import { BrandMark } from './brand-mark'

interface AppHeaderProps {
  mobileNavOpen: boolean
  onToggleMobileNav: () => void
}

export function AppHeader({ mobileNavOpen, onToggleMobileNav }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border-soft bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-3 px-4 sm:px-6">
        <BrandMark />

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {/* The session type is already shown at the bottom of the
              sidebar, and the active workspace item shows the current
              page. The header only keeps the permanent way back to
              the welcome page. */}
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="rounded-full px-4 text-ink hover:bg-primary-50"
          >
            <Link to={ROUTES.welcome}>
              <Home className="size-4" aria-hidden="true" />
              Go to homepage
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={mobileNavOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-navigation"
            onClick={onToggleMobileNav}
          >
            {mobileNavOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>
    </header>
  )
}
