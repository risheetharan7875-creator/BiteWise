import { NavLink } from 'react-router-dom'

import { PRIMARY_NAV_ITEMS } from '@/app/navigation'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

interface AppSidebarProps {
  className?: string
  onNavigate?: () => void
}

export function AppSidebar({ className, onNavigate }: AppSidebarProps) {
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
                      : 'text-muted hover:bg-primary-50 hover:text-ink',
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

      <div className="space-y-2 px-2">
        <Badge variant="outline">Foundation phase</Badge>
        <p className="text-caption text-subtle">Feature logic is planned for later phases.</p>
      </div>
    </nav>
  )
}
