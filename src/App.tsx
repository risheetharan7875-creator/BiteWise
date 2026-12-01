import { Route, Routes } from 'react-router-dom'

import NotFoundPage from '@/app/not-found-page'
import { ROUTES } from '@/app/routes'
import { PublicLayout } from '@/components/layout/public-layout'
import { AppShell } from '@/components/layout/app-shell'
import LoginPage from '@/features/auth/login-page'
import SignupPage from '@/features/auth/signup-page'
import BudgetPage from '@/features/budget/budget-page'
import CookWithMePage from '@/features/cooking/cook-with-me-page'
import DashboardPage from '@/features/dashboard/dashboard-page'
import MealPlannerPage from '@/features/meal-planner/meal-planner-page'
import NutritionPage from '@/features/nutrition/nutrition-page'
import RecipesPage from '@/features/recipes/recipes-page'
import StudentModePage from '@/features/student-mode/student-mode-page'
import WelcomePage from '@/features/welcome/welcome-page'

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.welcome} element={<WelcomePage />} />
        <Route path={ROUTES.login} element={<LoginPage />} />
        <Route path={ROUTES.signup} element={<SignupPage />} />
      </Route>

      <Route element={<AppShell />}>
        <Route path={ROUTES.dashboard} element={<DashboardPage />} />
        <Route path={ROUTES.recipes} element={<RecipesPage />} />
        <Route path={ROUTES.budget} element={<BudgetPage />} />
        <Route path={ROUTES.nutrition} element={<NutritionPage />} />
        <Route path={ROUTES.mealPlanner} element={<MealPlannerPage />} />
        <Route path={ROUTES.studentMode} element={<StudentModePage />} />
        <Route path={ROUTES.cookIndex} element={<CookWithMePage />} />
        <Route path={ROUTES.cookSession} element={<CookWithMePage />} />
      </Route>

      <Route path={ROUTES.notFound} element={<NotFoundPage />} />
    </Routes>
  )
}
