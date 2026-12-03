/**
 * Guest data stored in localStorage under a versioned key.
 * Never store passwords or API secrets here.
 */

import type { NutritionProfileInput } from '@shared/nutrition-targets'
import type { StudentProfile } from '@shared/student-mode'

export const GUEST_STORAGE_KEY = 'bitewise_guest_v1'
/** v2 adds Phase 4 grocery price overrides. v1 data is migrated on read. */
export const GUEST_STORAGE_VERSION = 2

export interface GuestProfile {
  id: string
  currency: 'MYR'
  createdAt: string
  updatedAt: string
}

export interface GuestRecipe {
  id: string
  title: string
  description: string
  ingredients: Array<{ name: string; quantity: number; unit: string }>
  steps: string[]
  servings: number
  prepTimeMinutes: number
  cookTimeMinutes: number
  source: 'gemini' | 'groq' | 'fallback' | 'manual'
  estimatedCost: number
  calories: number
  protein: number
  carbs: number
  fat: number
  createdAt: string
  updatedAt: string
  /** Extended Phase 3 fields (optional so older records stay valid). */
  cuisine?: string
  dietTags?: string[]
  allergens?: string[]
  warnings?: string[]
  costPerServing?: number
  generatedAt?: string
  /** Kitchen equipment tags (2026-12; registry ids, sanitised on read). */
  equipment?: string[]
  /** Phase 6 C ingredient substitutions (user-picked replacements). */
  substitutions?: Array<{
    from: string
    to: string
    role: string
    quantity: number
    unit: string
    at: string
  }>
}

export interface GuestBudget {
  id: string
  name: string
  period: 'daily' | 'weekly' | 'monthly'
  amount: number
  startDate: string
  endDate: string
  createdAt: string
  updatedAt: string
  /** Phase 4 fields (optional so older records stay valid). */
  householdSize?: number
  currency?: 'MYR'
  country?: 'MY'
}

export interface GuestExpense {
  id: string
  description: string
  amount: number
  date: string
  category: string
  createdAt: string
  updatedAt: string
  /** Phase 4 purchase fields (optional so older records stay valid). */
  groceryLineKey?: string
  quantity?: number
  unit?: string
  recipeIds?: string[]
  source?: 'manual' | 'grocery'
}

/** A user-edited price estimate for one grocery catalogue item. */
export interface GuestGroceryPriceOverride {
  ingredientId: string
  pricePer100g: number
  currency: 'MYR'
  source: string
  updatedAt: string
}

/**
 * A user-entered total price for one grocery line whose item is not in the
 * catalogue. The price covers `quantity` (in `unit`), not 100 g.
 */
export interface GuestGroceryLinePrice {
  lineKey: string
  estimatedPrice: number
  quantity: number
  unit: string
  currency: 'MYR'
  source: string
  updatedAt: string
}

export interface GuestMealPlan {
  id: string
  name: string
  startDate: string
  days: Array<{
    date: string
    meals: Array<{
      slot: 'breakfast' | 'lunch' | 'dinner' | 'snack'
      recipeId: string | null
      servings: number
    }>
  }>
  /** Restrictions the generated plan was built under (Phase 4). */
  allergies?: string[]
  dietaryPreferences?: string[]
  createdAt: string
  updatedAt: string
}

export interface GuestFoodLog {
  id: string
  date: string
  mealSlot: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  description: string
  calories: number
  protein: number
  carbs: number
  fat: number
  source: 'manual' | 'recipe'
  recipeId: string | null
  createdAt: string
  updatedAt: string
}

export interface GuestNutritionGoal {
  id: string
  dailyCalories: number
  dailyProtein: number
  dailyCarbs: number
  dailyFat: number
  startDate: string
  endDate: string | null
  createdAt: string
  updatedAt: string
  /** Phase 5 fields (optional so older records stay valid). */
  profile?: NutritionProfileInput
  method?: 'mifflin-st-jeor'
}

export interface GuestCookingSession {
  id: string
  recipeId: string
  startedAt: string
  completedAt: string | null
  currentStepIndex: number
  completedSteps: number[]
  /**
   * Phase 6 B ingredient checklist (checked prep state, by ingredient
   * name). Optional so sessions saved before Phase 6 B stay valid.
   */
  checkedIngredients?: string[]
  createdAt: string
  updatedAt: string
}

/**
 * Student Survival Mode profile (Phase 6). Optional so older payloads stay
 * valid; the shape matches StudentProfileDocument field-for-field.
 */
export interface GuestStudentProfile extends StudentProfile {
  createdAt: string
  updatedAt: string
}

/** Root guest storage structure. Version field enables safe migration. */
export interface GuestData {
  version: number
  profile: GuestProfile
  recipes: GuestRecipe[]
  budgets: GuestBudget[]
  expenses: GuestExpense[]
  mealPlans: GuestMealPlan[]
  foodLogs: GuestFoodLog[]
  nutritionGoals: GuestNutritionGoal[]
  cookingSessions: GuestCookingSession[]
  groceryPriceOverrides: GuestGroceryPriceOverride[]
  groceryLinePriceOverrides: GuestGroceryLinePrice[]
  /** Phase 6 student profile (optional so older payloads stay valid). */
  studentProfile?: GuestStudentProfile
}
