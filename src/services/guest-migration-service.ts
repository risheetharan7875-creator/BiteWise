/**
 * Guest-to-account migration (PRD §11.4, ARCHITECTURE §15,
 * DATABASE_SCHEMA §31).
 *
 * Transfers a guest's localStorage records into their Firestore account
 * after explicit permission:
 * - deterministic destination IDs (`guest_<id>` prefixes, fixed ids for
 *   singletons, preserved recipe ids so plan/log/cook references keep
 *   resolving);
 * - existing account documents are never silently overwritten — they are
 *   skipped and reported (the two singleton documents are replaced by
 *   design and the replacement is reported too);
 * - writes go in one batch within Firestore's 500-operation limit;
 * - every expected destination is re-read afterwards and the guest data
 *   may only be cleared when the caller sees `verified: true`.
 */

import {
  doc,
  getDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore'
import type { User } from 'firebase/auth'

import { getFirebaseDb } from './firebase'
import type {
  BudgetDocument,
  CookingSessionDocument,
  ExpenseDocument,
  FoodLogDocument,
  GroceryPriceDocument,
  MealPlanDocument,
  NutritionGoalDocument,
  RecipeDocument,
  StudentProfileDocument,
  UserProfile,
} from '@/types/firestore'
import type { GuestData } from '@/types/guest'

/** How a planned destination treats an existing account document. */
export type MigrationOverwriteRule = 'skip-if-exists' | 'replace'

/** One guest record mapped to a Firestore destination. */
export interface PlannedMigrationDoc {
  /** Path segments, e.g. ['users', uid, 'recipes', 'guest_r1']. */
  path: string[]
  /** Group name for the honest result summary. */
  group:
    | 'profile'
    | 'recipes'
    | 'budgets'
    | 'expenses'
    | 'mealPlans'
    | 'foodLogs'
    | 'nutritionGoals'
    | 'cookingSessions'
    | 'groceryPrices'
    | 'studentProfile'
  data: DocumentData
  rule: MigrationOverwriteRule
}

/** Per-group counts shown in the migration prompt. */
export interface MigrationCounts {
  recipes: number
  budgets: number
  expenses: number
  mealPlans: number
  foodLogs: number
  nutritionGoals: number
  cookingSessions: number
  groceryPrices: number
  studentProfile: number
  profile: number
  total: number
}

/** Honest result summary for the user. */
export interface MigrationSummary {
  status: 'success' | 'error'
  verified: boolean
  written: number
  /** Destinations skipped because an account document already exists. */
  skipped: Array<{ group: string; path: string }>
  /** Singleton destinations that replaced an existing account document. */
  replaced: Array<{ group: string; path: string }>
  error: string | null
}

/** Firestore batches allow 500 operations; stay clearly below that. */
const MAX_BATCH_DOCS = 450

/** Count the records that would be offered for migration. */
export function summariseGuestRecords(data: GuestData): MigrationCounts {
  const groceryPrices =
    data.groceryPriceOverrides.length + data.groceryLinePriceOverrides.length
  const counts: MigrationCounts = {
    recipes: data.recipes.length,
    budgets: data.budgets.length,
    expenses: data.expenses.length,
    mealPlans: data.mealPlans.length,
    foodLogs: data.foodLogs.length,
    nutritionGoals: data.nutritionGoals.length,
    cookingSessions: data.cookingSessions.length,
    groceryPrices,
    studentProfile: data.studentProfile ? 1 : 0,
    profile: 1,
    total: 0,
  }
  counts.total =
    counts.recipes +
    counts.budgets +
    counts.expenses +
    counts.mealPlans +
    counts.foodLogs +
    counts.nutritionGoals +
    counts.cookingSessions +
    counts.groceryPrices +
    counts.studentProfile
  return counts
}

/**
 * Map every guest record to its Firestore destination (DATABASE_SCHEMA
 * §31). Pure: no Firestore access, so the mapping is unit-testable.
 *
 * Recipe ids are preserved (the documented "preserved valid ID" option)
 * so the recipeId references inside migrated meal plans, food logs and
 * cooking sessions keep resolving.
 */
export function planGuestMigration(
  user: User,
  data: GuestData,
): PlannedMigrationDoc[] {
  const uid = user.uid
  const plan: PlannedMigrationDoc[] = []

  // Account profile (users/{uid}/profile/details). The guest profile
  // itself only carries currency/timestamps; the account identity fields
  // come from the signed-in user.
  const profile: UserProfile = {
    uid,
    email: user.email ?? null,
    displayName: user.displayName ?? '',
    currency: data.profile.currency,
    createdAt: data.profile.createdAt,
    updatedAt: data.profile.updatedAt,
  }
  plan.push({
    path: ['users', uid, 'profile', 'details'],
    group: 'profile',
    data: profile,
    rule: 'skip-if-exists',
  })

  for (const recipe of data.recipes) {
    const document: RecipeDocument = {
      id: recipe.id,
      ownerId: uid,
      title: recipe.title,
      description: recipe.description,
      ingredients: recipe.ingredients,
      steps: recipe.steps,
      servings: recipe.servings,
      prepTimeMinutes: recipe.prepTimeMinutes,
      cookTimeMinutes: recipe.cookTimeMinutes,
      source: recipe.source,
      estimatedCost: recipe.estimatedCost,
      calories: recipe.calories,
      protein: recipe.protein,
      carbs: recipe.carbs,
      fat: recipe.fat,
      cuisine: recipe.cuisine,
      dietTags: recipe.dietTags ?? [],
      allergens: recipe.allergens ?? [],
      warnings: recipe.warnings ?? [],
      costPerServing: recipe.costPerServing ?? 0,
      generatedAt: recipe.generatedAt ?? recipe.createdAt,
      equipment: recipe.equipment,
      substitutions: recipe.substitutions ?? [],
      createdAt: recipe.createdAt,
      updatedAt: recipe.updatedAt,
    }
    plan.push({
      path: ['users', uid, 'recipes', recipe.id],
      group: 'recipes',
      data: document,
      rule: 'skip-if-exists',
    })
  }

  for (const budget of data.budgets) {
    const document: BudgetDocument = {
      id: `guest_${budget.id}`,
      ownerId: uid,
      name: budget.name,
      period: budget.period,
      amount: budget.amount,
      startDate: budget.startDate,
      endDate: budget.endDate,
      householdSize: budget.householdSize,
      currency: budget.currency ?? 'MYR',
      country: budget.country ?? 'MY',
      createdAt: budget.createdAt,
      updatedAt: budget.updatedAt,
    }
    plan.push({
      path: ['users', uid, 'budgets', `guest_${budget.id}`],
      group: 'budgets',
      data: document,
      rule: 'skip-if-exists',
    })
  }

  for (const expense of data.expenses) {
    const document: ExpenseDocument = {
      id: `guest_${expense.id}`,
      ownerId: uid,
      description: expense.description,
      amount: expense.amount,
      date: expense.date,
      category: expense.category,
      groceryLineKey: expense.groceryLineKey,
      quantity: expense.quantity,
      unit: expense.unit,
      recipeIds: expense.recipeIds,
      source: expense.source,
      createdAt: expense.createdAt,
      updatedAt: expense.updatedAt,
    }
    plan.push({
      path: ['users', uid, 'expenses', `guest_${expense.id}`],
      group: 'expenses',
      data: document,
      rule: 'skip-if-exists',
    })
  }

  for (const mealPlan of data.mealPlans) {
    const document: MealPlanDocument = {
      id: `guest_${mealPlan.id}`,
      ownerId: uid,
      name: mealPlan.name,
      startDate: mealPlan.startDate,
      days: mealPlan.days,
      allergies: mealPlan.allergies ?? [],
      dietaryPreferences: mealPlan.dietaryPreferences ?? [],
      createdAt: mealPlan.createdAt,
      updatedAt: mealPlan.updatedAt,
    }
    plan.push({
      path: ['users', uid, 'mealPlans', `guest_${mealPlan.id}`],
      group: 'mealPlans',
      data: document,
      rule: 'skip-if-exists',
    })
  }

  for (const log of data.foodLogs) {
    const document: FoodLogDocument = {
      id: `guest_${log.id}`,
      ownerId: uid,
      date: log.date,
      mealSlot: log.mealSlot,
      description: log.description,
      calories: log.calories,
      protein: log.protein,
      carbs: log.carbs,
      fat: log.fat,
      source: log.source,
      recipeId: log.recipeId,
      createdAt: log.createdAt,
      updatedAt: log.updatedAt,
    }
    plan.push({
      path: ['users', uid, 'foodLogs', `guest_${log.id}`],
      group: 'foodLogs',
      data: document,
      rule: 'skip-if-exists',
    })
  }

  // The account keeps a single goal document (nutritionGoals/primary-goal
  // replaces by design). Only the newest guest goal migrates; any others
  // are honestly reported as not migrated.
  const newestGoal = [...data.nutritionGoals].sort((a, b) =>
    a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0,
  )[0]
  if (newestGoal) {
    const document: NutritionGoalDocument = {
      id: 'primary-goal',
      ownerId: uid,
      dailyCalories: newestGoal.dailyCalories,
      dailyProtein: newestGoal.dailyProtein,
      dailyCarbs: newestGoal.dailyCarbs,
      dailyFat: newestGoal.dailyFat,
      startDate: newestGoal.startDate,
      endDate: newestGoal.endDate,
      profile: newestGoal.profile,
      method: newestGoal.method,
      createdAt: newestGoal.createdAt,
      updatedAt: newestGoal.updatedAt,
    }
    plan.push({
      path: ['users', uid, 'nutritionGoals', 'primary-goal'],
      group: 'nutritionGoals',
      data: document,
      rule: 'replace',
    })
  }

  for (const session of data.cookingSessions) {
    const document: CookingSessionDocument = {
      id: `guest_${session.id}`,
      ownerId: uid,
      recipeId: session.recipeId,
      startedAt: session.startedAt,
      completedAt: session.completedAt,
      currentStepIndex: session.currentStepIndex,
      completedSteps: session.completedSteps,
      checkedIngredients: session.checkedIngredients ?? [],
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    }
    plan.push({
      path: ['users', uid, 'cookingSessions', `guest_${session.id}`],
      group: 'cookingSessions',
      data: document,
      rule: 'skip-if-exists',
    })
  }

  // Per-100 g price overrides keep their catalogue ingredient id.
  for (const price of data.groceryPriceOverrides) {
    const document: GroceryPriceDocument = {
      id: price.ingredientId,
      ownerId: uid,
      ingredientId: price.ingredientId,
      pricePer100g: price.pricePer100g,
      currency: price.currency,
      source: price.source,
      // The guest record only carries updatedAt; it is the only honest
      // timestamp available for the migrated document.
      createdAt: price.updatedAt,
      updatedAt: price.updatedAt,
    }
    plan.push({
      path: ['users', uid, 'groceryPrices', price.ingredientId],
      group: 'groceryPrices',
      data: document,
      rule: 'skip-if-exists',
    })
  }

  // Non-catalogue line prices keep their line key and reuse the
  // groceryPrices collection, exactly like the signed-in save path.
  for (const linePrice of data.groceryLinePriceOverrides) {
    const document: GroceryPriceDocument = {
      id: linePrice.lineKey,
      ownerId: uid,
      ingredientId: linePrice.lineKey,
      pricePer100g: 0,
      currency: linePrice.currency,
      source: linePrice.source,
      lineKey: linePrice.lineKey,
      totalPrice: linePrice.estimatedPrice,
      quantity: linePrice.quantity,
      unit: linePrice.unit,
      createdAt: linePrice.updatedAt,
      updatedAt: linePrice.updatedAt,
    }
    plan.push({
      path: ['users', uid, 'groceryPrices', linePrice.lineKey],
      group: 'groceryPrices',
      data: document,
      rule: 'skip-if-exists',
    })
  }

  // Student Survival Mode profile — the single profile/student document,
  // replaced by design (DATABASE_SCHEMA §31).
  if (data.studentProfile) {
    const student = data.studentProfile
    const document: StudentProfileDocument = {
      id: 'student',
      ownerId: uid,
      preset: student.preset,
      customWeeklyBudget: student.customWeeklyBudget,
      equipment: [...student.equipment],
      experience: student.experience,
      maxCookTimeMinutes: student.maxCookTimeMinutes,
      allergies: [...student.allergies],
      // 2026-12 UX expansion fields: copied only when the guest profile
      // carries them, so pre-expansion guest payloads migrate unchanged.
      ...(student.cuisine !== undefined ? { cuisine: student.cuisine } : {}),
      ...(student.customAllergies !== undefined
        ? { customAllergies: [...student.customAllergies] }
        : {}),
      ...(student.customEquipment !== undefined
        ? { customEquipment: [...student.customEquipment] }
        : {}),
      createdAt: student.createdAt,
      updatedAt: student.updatedAt,
    }
    plan.push({
      path: ['users', uid, 'profile', 'student'],
      group: 'studentProfile',
      data: document,
      rule: 'replace',
    })
  }

  return plan
}

/**
 * Firestore rejects `undefined` field values. Optional guest fields
 * (cuisine, householdSize, groceryLineKey, …) may be absent, so every
 * planned document is pruned recursively before writing — absent
 * optional fields simply stay absent in Firestore, exactly how the
 * direct save paths behave for older documents.
 */
function pruneUndefined(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(pruneUndefined)
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, entry] of Object.entries(
      value as Record<string, unknown>,
    )) {
      const pruned = pruneUndefined(entry)
      if (pruned !== undefined) {
        out[key] = pruned
      }
    }
    return out
  }
  return value
}

/**
 * Execute the migration. Never throws for expected failures — an honest
 * summary is returned so the caller can keep the guest data and offer a
 * retry. The caller may clear the guest localStorage only when
 * `verified` is true.
 */
export async function executeGuestMigration(
  user: User,
  data: GuestData,
): Promise<MigrationSummary> {
  const db = getFirebaseDb()
  const plan = planGuestMigration(user, data)

  const skipped: MigrationSummary['skipped'] = []
  const replaced: MigrationSummary['replaced'] = []
  const toWrite: PlannedMigrationDoc[] = []

  for (const item of plan) {
    const ref = doc(db, item.path.join('/'))
    const snapshot = await getDoc(ref)
    const path = item.path.join('/')
    if (snapshot.exists()) {
      if (item.rule === 'replace') {
        replaced.push({ group: item.group, path })
        toWrite.push(item)
      } else {
        skipped.push({ group: item.group, path })
      }
    } else {
      toWrite.push(item)
    }
  }

  if (toWrite.length > MAX_BATCH_DOCS) {
    return {
      status: 'error',
      verified: false,
      written: 0,
      skipped,
      replaced,
      error: `Too many records to import in one batch (${toWrite.length}). Please contact support.`,
    }
  }

  try {
    if (toWrite.length > 0) {
      const batch = writeBatch(db)
      for (const item of toWrite) {
        batch.set(doc(db, item.path.join('/')), pruneUndefined(item.data))
      }
      await batch.commit()
    }
  } catch (error) {
    return {
      status: 'error',
      verified: false,
      written: 0,
      skipped,
      replaced,
      error:
        error instanceof Error
          ? error.message
          : 'The import could not be written. Please try again.',
    }
  }

  // Verify every expected destination now exists. A missing document
  // means the transfer is incomplete — the guest data must be preserved.
  let verified = true
  for (const item of plan) {
    const ref = doc(db, item.path.join('/'))
    const snapshot = await getDoc(ref)
    if (!snapshot.exists()) {
      verified = false
    }
  }

  // Only the newest guest goal migrates; older extras are reported.
  const extraGoals = Math.max(0, data.nutritionGoals.length - 1)
  if (extraGoals > 0) {
    skipped.push({
      group: 'nutritionGoals',
      path: `${extraGoals} older goal(s) not migrated. The account keeps a single goal`,
    })
  }

  return {
    status: verified ? 'success' : 'error',
    verified,
    written: toWrite.length,
    skipped,
    replaced,
    error: verified
      ? null
      : 'Import verification failed. Your guest data was kept, so please try again.',
  }
}
