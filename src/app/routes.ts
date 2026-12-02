/** Single source of truth for application routes. */
export const ROUTES = {
  welcome: '/',
  login: '/login',
  signup: '/signup',
  dashboard: '/dashboard',
  recipes: '/recipes',
  budget: '/budget',
  nutrition: '/nutrition',
  mealPlanner: '/meal-planner',
  studentMode: '/student-mode',
  cookIndex: '/cook',
  cookSession: '/cook/:recipeId',
  recipeEditor: '/recipes/:recipeId/edit',
  notFound: '*',
} as const
