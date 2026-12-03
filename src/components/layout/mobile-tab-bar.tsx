import { BookOpen, CalendarDays, LayoutDashboard, Leaf, MoreHorizontal } from 'lucide-react'
import { NavLink } from 'react-router-dom'

import { ROUTES } from '@/app/routes'
import { cn } from '@/lib/utils'

const TABS = [
  { label: 'Dashboard', to: ROUTES.dashboard, icon: LayoutDashboard },
  { label: 'Recipes', to: ROUTES.recipes, icon: BookOpen },
  { label: 'Planner', to: ROUTES.mealPlanner, icon: CalendarDays },
  { label: 'Nutrition', to: ROUTES.nutrition, icon: Leaf },
] as const

interface MobileTabBarProps {
  /** Opens the full navigation drawer (same as the header menu button). */
  onOpenMore: () => void
}

/**
 * Compact bottom navigation for phones: the four busiest destinations as
 * tabs plus a More tab that opens the full workspace drawer. Hidden on
 * `lg` where the forest-green sidebar takes over.
 */
export function MobileTabBar({ onOpenMore }: MobileTabBarProps) {
  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-border-soft bg-surface/95 backdrop-blur lg:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-2 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <li key={tab.to} className="flex-1">
              <NavLink
                to={tab.to}
                end
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-0.5 rounded-lg px-1.5 py-1.5 transition-colors',
                    isActive ? 'text-chilli-600' : 'text-subtle hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn('size-5 shrink-0', isActive && 'text-chilli-600')}
                      aria-hidden="true"
                    />
                    <span className="text-[11px] font-medium leading-none">{tab.label}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'mt-0.5 h-1 w-6 rounded-full transition-opacity',
                        isActive ? 'bg-chilli-600 opacity-100' : 'opacity-0',
                      )}
                    />
                  </>
                )}
              </NavLink>
            </li>
          )
        })}

        <li className="flex-1">
          <button
            type="button"
            onClick={onOpenMore}
            aria-label="Open more navigation"
            className="flex w-full flex-col items-center gap-0.5 rounded-lg px-1.5 py-1.5 text-subtle transition-colors hover:text-ink"
          >
            <MoreHorizontal className="size-5 shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-medium leading-none">More</span>
            <span aria-hidden="true" className="mt-0.5 h-1 w-6 rounded-full opacity-0" />
          </button>
        </li>
      </ul>
    </nav>
  )
}
