import { Menu } from 'lucide-react'

import { usePageMeta } from '@/hooks/use-page-meta'
import { useAuth } from '@/auth/auth-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BrandMark } from './brand-mark'

interface AppHeaderProps {
  mobileNavOpen: boolean
  onToggleMobileNav: () => void
}

export function AppHeader({ mobileNavOpen, onToggleMobileNav }: AppHeaderProps) {
  const { title } = usePageMeta()
  const { user, isGuest } = useAuth()

  return (
    <header className="sticky top-0 z-30 border-b border-border-soft bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-3 px-4 sm:px-6">
        <BrandMark />

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-caption text-subtle">Current page</p>
            <p className="text-body-sm font-medium text-ink">{title}</p>
          </div>
          <Badge
            variant={isGuest ? 'secondary' : 'outline'}
            className="hidden sm:inline-flex"
          >
            {user ? 'Signed in' : isGuest ? 'Guest mode' : 'Signed out'}
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={mobileNavOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-navigation"
            onClick={onToggleMobileNav}
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </header>
  )
}
