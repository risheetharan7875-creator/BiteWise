/**
 * Shared domain types for recipe generation.
 * Imported by BOTH the Cloudflare Pages Functions and the React frontend.
 * Must stay pure TypeScript: no React, no Cloudflare, no Firebase, no DOM-only APIs.
 */

/** Allergen identifiers from the BiteWise allergen registry. */
export type AllergenId =
  | 'milk'
  | 'egg'
  | 'peanut'
  | 'tree_nut'
  | 'soy'
  | 'wheat'
  | 'fish'
  | 'shellfish'
  | 'sesame'
  | 'mustard'
  | 'mollusc'

/** Dietary preference identifiers. */
export type DietaryPreferenceId =
  | 'balanced'
  | 'vegetarian'
  | 'vegan'
  | 'halal'
  | 'high_protein'
  | 'budget'

/** Fitness / food goal identifiers. */
export type FitnessGoalId =
  | 'balanced_eating'
  | 'weight_loss'
  | 'muscle_gain'
  | 'weight_gain'
  | 'budget_focused'

/** Supported cuisines. `any` means no preference. */
export type CuisineId =
  | 'any'
  | 'malaysian'
  | 'chinese'
  | 'indian'
  | 'thai'
  | 'malay'
  | 'indonesian'
  | 'italian'
  | 'mexican'
  | 'japanese'
  | 'korean'
  | 'western'
  | 'middle_eastern'
  | 'african'

/** Measure units understood by the ingredient converter. */
export type MeasureUnit =
  | 'g'
  | 'kg'
  | 'ml'
  | 'l'
  | 'piece'
  | 'clove'
  | 'slice'
  | 'cup'
  | 'tbsp'
  | 'tsp'

/** Kitchen equipment identifiers used by Student Survival Mode (Phase 6). */
export type EquipmentId =
  | 'rice-cooker'
  | 'microwave'
  | 'stove'
  | 'electric-kettle'
  | 'air-fryer'
  | 'pressure-cooker'
  | 'oven'

/** Student budget presets (weekly MYR). `custom` uses a user-entered amount. */
export type StudentBudgetPresetId = 'tight' | 'standard' | 'comfortable' | 'custom'

/** Self-reported cooking experience for Student Survival Mode. */
export type StudentExperienceLevel = 'beginner' | 'some-experience' | 'confident'

/** Currency: only MYR is supported. */
export type SupportedCurrency = 'MYR'

/** Country: only MY is supported. */
export type SupportedCountry = 'MY'

/** Meal slots used by the weekly planner and meal-plan generation. */
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack'

/** Budget period supported by the Smart Budget Planner. */
export type BudgetPeriod = 'daily' | 'weekly' | 'monthly'

/** Client request to POST /api/recipes/generate. */
export interface RecipeGenerateRequest {
  availableIngredients: string[]
  purchasableIngredients: string[]
  allergies: AllergenId[]
  /**
   * Free-text allergies beyond the registry (2026-12 UX expansion).
   * Passed to the AI as strict requirements and matched against recipe
   * ingredient names deterministically — see checkCustomAllergens.
   * Optional so pre-existing clients and stored requests stay valid.
   */
  customAllergies?: string[]
  dietaryPreferences: DietaryPreferenceId[]
  cuisine: CuisineId
  fitnessGoal: FitnessGoalId
  maxCookingMinutes: number
  servings: number
  country: SupportedCountry
  currency: SupportedCurrency
  /**
   * Optional seed for deterministic fallback rotation.
   * The client increments it when the user clicks "Regenerate" so that
   * fallback results rotate even for identical inputs.
   */
  seed?: number
  /**
   * Optional name of the specific dish the user wants to cook (2026-12-05
   * expansion). Steers the AI prompt toward that exact dish and, on the
   * fallback path, selects library recipes whose titles match it.
   */
  dishName?: string
  /**
   * How many distinct recipe suggestions to return (2026-12-05 expansion).
   * Defaults to 1 for pre-existing clients. The AI is asked for this many
   * distinct recipes in one call; unfilled slots are topped up from the
   * BiteWise library with honest per-suggestion source labels.
   */
  recipeCount?: number
}

/** A single ingredient line in a generated recipe. */
export interface RecipeIngredientResult {
  name: string
  quantity: number
  unit: string
  isAvailable: boolean
  estimatedPrice: number
  currency: SupportedCurrency
  priceSource: string | null
  priceLastUpdated: string | null
}

/** Nutrition per serving, computed from reference data by application code. */
export interface NutritionPerServing {
  calories: number
  protein: number
  carbohydrates: number
  fat: number
  /** Whether every ingredient was found in the reference catalogue. */
  basis: 'reference-data' | 'partial-reference-data'
}

/** Estimated cost, computed from the grocery catalogue by application code. */
export interface EstimatedCost {
  total: number
  perServing: number
  currency: SupportedCurrency
  basis: 'estimated'
}

/** The recipe payload returned by the API. */
export interface GeneratedRecipe {
  recipeId: string
  recipeName: string
  description: string
  cuisine: string
  dietTags: string[]
  ingredients: RecipeIngredientResult[]
  instructions: string[]
  preparationTime: number
  cookingTime: number
  servings: number
  /**
   * Appliances the recipe needs (2026-12). Library recipes carry trusted
   * hand-authored tags; AI recipes carry the model's own declaration,
   * validated against the registry and defaulted to a stove when the model
   * does not state one. Persisted so Student Survival Mode filters saved
   * AI recipes by the user's real equipment.
   */
  equipment?: EquipmentId[]
  nutritionPerServing: NutritionPerServing
  estimatedCost: EstimatedCost
  allergens: string[]
  warnings: string[]
}

/** Where the recipe came from. Never misrepresent fallback as AI-generated. */
export type RecipeSource = 'gemini' | 'groq' | 'fallback'

/** One suggested recipe plus its honest source label. */
export interface RecipeSuggestion {
  recipe: GeneratedRecipe
  source: RecipeSource
}

/** Success response of POST /api/recipes/generate. */
export interface RecipeGenerateSuccess {
  /**
   * The suggested recipes (2026-12-05 expansion: one request returns
   * multiple suggestions). Ordered: AI-reviewed recipes first, then
   * library fallbacks. Always at least one on success.
   */
  suggestions: RecipeSuggestion[]
  generatedAt: string
}

/** Field-level validation error detail. */
export interface ErrorDetail {
  field: string
  message: string
}

/** Error response shape used by every endpoint. */
export interface ApiErrorBody {
  error: {
    code: string
    message: string
    details: ErrorDetail[]
  }
}

/** Client request to POST /api/meal-plans/generate. */
export interface MealPlanGenerateRequest {
  /** ISO date (YYYY-MM-DD) of the first planned day. */
  startDate: string
  /** Duration in days. The weekly planner uses 7. */
  days: number
  /** Total budget for the whole plan in MYR. */
  budget: number
  currency: SupportedCurrency
  country: SupportedCountry
  /** Servings per meal. */
  servings: number
  goal: FitnessGoalId
  cuisine: CuisineId
  allergies: AllergenId[]
  /**
   * Free-text allergies beyond the registry, shared with the recipe
   * generator. Strict AI prompt requirement plus deterministic ingredient
   * name matching — see checkCustomAllergens.
   */
  customAllergies?: string[]
  mealsPerDay: number
  dietaryPreferences: DietaryPreferenceId[]
  /**
   * Kitchen equipment the user owns (Student Survival Mode). The
   * deterministic library fallback only proposes recipes cookable with this
   * equipment (2026-12: every library recipe is explicitly tagged); AI
   * recipes carry the constraint in the prompt, self-declared equipment tags
   * validated against the registry, and an honest warning because the
   * declaration is not a verification.
   */
  equipment?: EquipmentId[]
  /**
   * Free-text kitchen equipment beyond the registry (Student Survival
   * Mode). Informational for the AI prompt only — the library carries no
   * trusted tags for these, so they never claim to filter anything.
   */
  customEquipment?: string[]
  /** Optional deterministic fallback rotation seed. */
  seed?: number
}

/** A single meal slot inside a generated or saved plan. */
export interface PlannedMeal {
  slot: MealSlot
  recipeId: string | null
  servings: number
}

/** One day of a meal plan. Always contains the four canonical slots. */
export interface PlannedDay {
  date: string
  meals: PlannedMeal[]
}

/** Per-day nutrition totals derived from trusted recipe data. */
export interface MealPlanNutritionDay {
  date: string
  calories: number
  protein: number
  carbohydrates: number
  fat: number
}

/** Structured meal plan returned by POST /api/meal-plans/generate. */
export interface GeneratedMealPlan {
  planId: string
  planName: string
  startDate: string
  endDate: string
  days: PlannedDay[]
  /** Full recipe payloads referenced by the plan, ready to save. */
  recipes: GeneratedRecipe[]
  estimatedWeeklyCost: number
  currency: SupportedCurrency
  nutritionPerDay: MealPlanNutritionDay[]
  warnings: string[]
}

/** Success response of POST /api/meal-plans/generate. */
export interface MealPlanGenerateSuccess {
  plan: GeneratedMealPlan
  source: RecipeSource
  generatedAt: string
}
