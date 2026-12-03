import {
  BookOpen,
  Calculator,
  CalendarDays,
  ChefHat,
  LayoutDashboard,
  Leaf,
  Wallet,
} from 'lucide-react'

import { ROUTES } from './routes'
import type { NavItem } from '@/types/navigation'

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: ROUTES.dashboard, icon: LayoutDashboard },
  { label: 'Recipe generator', to: ROUTES.recipes, icon: BookOpen },
  { label: 'Budget planner', to: ROUTES.budget, icon: Wallet },
  { label: 'Nutrition tracker', to: ROUTES.nutrition, icon: Leaf },
  { label: 'Weekly meal planner', to: ROUTES.mealPlanner, icon: CalendarDays },
  { label: 'Student survival mode', to: ROUTES.studentMode, icon: Calculator },
  { label: 'Cook With Me', to: ROUTES.cookIndex, icon: ChefHat },
]
