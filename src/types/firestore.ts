import type { NutritionProfileInput } from '@shared/nutrition-targets'

/** Common metadata for all Firestore documents owned by a user. */
export interface BaseDocument {
  id: string
  ownerId: string
  createdAt: string
  updatedAt: string
}

/** User profile document stored at users/{uid}/profile. */
export interface UserProfile {
  uid: string
  email: string | null
  displayName: string
  currency: 'MYR'
  createdAt: string
  updatedAt: string
}

/** Recipe document stored at users/{uid}/recipes/{recipeId}. */
export interface RecipeDocument extends BaseDocument {
  title: string
  description: string
  ingredients: Array<{
    name: string
    quantity: number
    unit: string
  }>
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

/** Budget document stored at users/{uid}/budgets/{budgetId}. */
export interface BudgetDocument extends BaseDocument {
  name: string
  period: 'daily' | 'weekly' | 'monthly'
  amount: number
  startDate: string
  endDate: string
  /** Phase 4 fields (optional so older documents stay valid). */
  householdSize?: number
  currency?: 'MYR'
  country?: 'MY'
}

/** Expense document stored at users/{uid}/expenses/{expenseId}. */
export interface ExpenseDocument extends BaseDocument {
  description: string
  amount: number
  date: string
  category: string
  /** Phase 4 purchase fields (optional so older documents stay valid). */
  groceryLineKey?: string
  quantity?: number
  unit?: string
  recipeIds?: string[]
  source?: 'manual' | 'grocery'
}

/**
 * Grocery price override stored at users/{uid}/groceryPrices/{ingredientId}.
 *
 * The same collection also stores user prices for non-catalogue grocery
 * lines: those documents use the grocery line key as the id and carry
 * `lineKey`/`totalPrice`/`quantity`/`unit` instead of a per-100 g value.
 */
export interface GroceryPriceDocument extends BaseDocument {
  ingredientId: string
  pricePer100g: number
  currency: 'MYR'
  source: string
  /** Present when this document prices a non-catalogue grocery line. */
  lineKey?: string
  /** Total MYR for `quantity` (only for line-priced documents). */
  totalPrice?: number
  /** Quantity the total price covers (only for line-priced documents). */
  quantity?: number
  /** Unit of `quantity` (only for line-priced documents). */
  unit?: string
}

/** Meal plan document stored at users/{uid}/mealPlans/{mealPlanId}. */
export interface MealPlanDocument extends BaseDocument {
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
}

/** Food log document stored at users/{uid}/foodLogs/{foodLogId}. */
export interface FoodLogDocument extends BaseDocument {
  date: string
  mealSlot: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  description: string
  calories: number
  protein: number
  carbs: number
  fat: number
  source: 'manual' | 'recipe'
  recipeId: string | null
}

/** Nutrition goal document stored at users/{uid}/nutritionGoals/{goalId}. */
export interface NutritionGoalDocument extends BaseDocument {
  dailyCalories: number
  dailyProtein: number
  dailyCarbs: number
  dailyFat: number
  startDate: string
  endDate: string | null
  /** Phase 5 fields (optional so older records stay valid). */
  profile?: NutritionProfileInput
  method?: 'mifflin-st-jeor'
}

/** Cooking session document stored at users/{uid}/cookingSessions/{sessionId}. */
export interface CookingSessionDocument extends BaseDocument {
  recipeId: string
  startedAt: string
  completedAt: string | null
  currentStepIndex: number
  completedSteps: number[]
  /**
   * Phase 6 B ingredient checklist (checked prep state, by ingredient
   * name). Optional so documents saved before Phase 6 B stay valid;
   * reads default a missing field to an empty list.
   */
  checkedIngredients?: string[]
}

/**
 * Student Survival Mode profile stored at users/{uid}/profile/student
 * (Phase 6). A single owner-only document; the id is always "student".
 */
export interface StudentProfileDocument extends BaseDocument {
  preset: 'tight' | 'standard' | 'comfortable' | 'custom'
  customWeeklyBudget: number
  equipment: string[]
  experience: 'beginner' | 'some-experience' | 'confident'
  maxCookTimeMinutes: number
  allergies: string[]
  /**
   * Cuisine preference (2026-12 UX expansion). Optional so documents saved
   * before the cuisine picker stay valid — missing means "any cuisine".
   */
  cuisine?: string
  /** Free-text allergies beyond the allergen registry. */
  customAllergies?: string[]
  /** Free-text kitchen equipment beyond the equipment registry. */
  customEquipment?: string[]
}
