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
import type { NavItem, PageMeta } from '@/types/navigation'

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: ROUTES.dashboard, icon: LayoutDashboard },
  { label: 'Recipe generator', to: ROUTES.recipes, icon: BookOpen },
  { label: 'Budget planner', to: ROUTES.budget, icon: Wallet },
  { label: 'Nutrition tracker', to: ROUTES.nutrition, icon: Leaf },
  { label: 'Weekly meal planner', to: ROUTES.mealPlanner, icon: CalendarDays },
  { label: 'Student survival mode', to: ROUTES.studentMode, icon: Calculator },
  { label: 'Cook With Me', to: ROUTES.cookIndex, icon: ChefHat },
]

export const PAGE_META: Record<string, PageMeta> = {
  [ROUTES.dashboard]: {
    title: 'Progress dashboard',
    description: 'A single view of budget, spending, meals and nutrition records.',
  },
  [ROUTES.recipes]: {
    title: 'AI recipe generator',
    description: 'Generate recipe ideas from ingredients and preferences.',
  },
  [ROUTES.budget]: {
    title: 'Smart budget planner',
    description: 'Compare grocery estimates with actual purchases.',
  },
  [ROUTES.nutrition]: {
    title: 'Nutrition tracker',
    description: 'Monitor calorie and macronutrient intake from confirmed food logs.',
  },
  [ROUTES.mealPlanner]: {
    title: 'Weekly meal planner',
    description: 'Plan seven days of breakfast, lunch, dinner and snack slots.',
  },
  [ROUTES.studentMode]: {
    title: 'Student survival mode',
    description: 'Find affordable, beginner-friendly meals that fit your equipment.',
  },
  [ROUTES.cookIndex]: {
    title: 'Cook With Me',
    description: 'Follow recipe steps with a checklist and timer.',
  },
}
