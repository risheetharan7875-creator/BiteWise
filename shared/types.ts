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
  | 'heart_health'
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

/** Measure units understood by the ingredient converter. */
export type MeasureUnit =
  | 'g'
  | 'kg'
  | 'ml'
  | 'l'
  | 'piece'
  | 'clove'
  | 'cup'
  | 'tbsp'
  | 'tsp'

/** Currency: only MYR is supported. */
export type SupportedCurrency = 'MYR'

/** Country: only MY is supported. */
export type SupportedCountry = 'MY'

/** Client request to POST /api/recipes/generate. */
export interface RecipeGenerateRequest {
  availableIngredients: string[]
  purchasableIngredients: string[]
  allergies: AllergenId[]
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
  nutritionPerServing: NutritionPerServing
  estimatedCost: EstimatedCost
  allergens: string[]
  warnings: string[]
}

/** Where the recipe came from. Never misrepresent fallback as AI-generated. */
export type RecipeSource = 'gemini' | 'fallback'

/** Success response of POST /api/recipes/generate. */
export interface RecipeGenerateSuccess {
  recipe: GeneratedRecipe
  source: RecipeSource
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
