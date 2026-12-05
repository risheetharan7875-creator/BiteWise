import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'

import NotFoundPage from '@/app/not-found-page'
import { ROUTES } from '@/app/routes'
import { AuthGuard } from '@/auth/auth-guard'
import { AppShell } from '@/components/layout/app-shell'
import { PublicLayout } from '@/components/layout/public-layout'
import BudgetPage from '@/features/budget/budget-page'
import CookWithMePage from '@/features/cooking/cook-with-me-page'
import DashboardPage from '@/features/dashboard/dashboard-page'
import LoginPage from '@/features/auth/login-page'
import MealPlannerPage from '@/features/meal-planner/meal-planner-page'
import NutritionPage from '@/features/nutrition/nutrition-page'
import RecipesPage from '@/features/recipes/recipes-page'
import RecipeEditorPage from '@/features/recipes/recipe-editor-page'
import SignupPage from '@/features/auth/signup-page'
import WelcomePage from '@/features/welcome/welcome-page'

// The student-mode page bundles the 6500-recipe fallback library
// (2026-12-05 expansion); loading it on demand keeps that data out of the
// bundle every other visitor downloads.
const StudentModePage = lazy(() => import('@/features/student-mode/student-mode-page'))

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.welcome} element={<WelcomePage />} />
        <Route path={ROUTES.login} element={<LoginPage />} />
        <Route path={ROUTES.signup} element={<SignupPage />} />
      </Route>

      <Route element={<AppShell />}>
        <Route
          path={ROUTES.dashboard}
          element={
            <AuthGuard>
              <DashboardPage />
            </AuthGuard>
          }
        />
        <Route
          path={ROUTES.recipes}
          element={
            <AuthGuard>
              <RecipesPage />
            </AuthGuard>
          }
        />
        <Route
          path={ROUTES.budget}
          element={
            <AuthGuard>
              <BudgetPage />
            </AuthGuard>
          }
        />
        <Route
          path={ROUTES.nutrition}
          element={
            <AuthGuard>
              <NutritionPage />
            </AuthGuard>
          }
        />
        <Route
          path={ROUTES.mealPlanner}
          element={
            <AuthGuard>
              <MealPlannerPage />
            </AuthGuard>
          }
        />
        <Route
          path={ROUTES.recipeEditor}
          element={
            <AuthGuard>
              <RecipeEditorPage />
            </AuthGuard>
          }
        />
        <Route
          path={ROUTES.studentMode}
          element={
            <AuthGuard>
              <Suspense fallback={null}>
                <StudentModePage />
              </Suspense>
            </AuthGuard>
          }
        />
        <Route
          path={ROUTES.cookIndex}
          element={
            <AuthGuard>
              <CookWithMePage />
            </AuthGuard>
          }
        />
        <Route
          path={ROUTES.cookSession}
          element={
            <AuthGuard>
              <CookWithMePage />
            </AuthGuard>
          }
        />
      </Route>

      <Route path={ROUTES.notFound} element={<NotFoundPage />} />
    </Routes>
  )
}
