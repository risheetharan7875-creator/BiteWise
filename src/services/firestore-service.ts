import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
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

const USERS_COLLECTION = 'users'

/** User document paths. */
function userDocPath(uid: string): string {
  return `${USERS_COLLECTION}/${uid}`
}

function userSubcollectionPath(uid: string, name: string): string {
  return `${USERS_COLLECTION}/${uid}/${name}`
}

/** Create or update the user profile document. */
export async function createUserProfile(
  uid: string,
  email: string | null,
  displayName: string,
): Promise<void> {
  const db = getFirebaseDb()
  const now = new Date().toISOString()
  const profileRef = doc(db, userDocPath(uid), 'profile')

  const existing = await getDoc(profileRef)
  if (existing.exists()) {
    // Only update display name and email, never overwrite createdAt
    await updateDoc(profileRef, {
      displayName,
      email,
      updatedAt: now,
    })
    return
  }

  const profile: UserProfile = {
    uid,
    email,
    displayName,
    currency: 'MYR',
    createdAt: now,
    updatedAt: now,
  }

  await setDoc(profileRef, profile)
}

/** Get the user profile document. Returns null if not found. */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const db = getFirebaseDb()
  const profileRef = doc(db, userDocPath(uid), 'profile')
  const snapshot = await getDoc(profileRef)

  if (!snapshot.exists()) {
    return null
  }

  return snapshot.data() as UserProfile
}

/** List recipes for a user. */
export async function listUserRecipes(uid: string): Promise<RecipeDocument[]> {
  const db = getFirebaseDb()
  const recipesRef = collection(db, userSubcollectionPath(uid, 'recipes'))
  const q = query(recipesRef, orderBy('createdAt', 'desc'))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((d) => d.data() as RecipeDocument)
}

/** Save a recipe document. */
export async function saveUserRecipe(
  uid: string,
  recipe: RecipeDocument,
): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'recipes'), recipe.id)
  await setDoc(ref, recipe, { merge: true })
}

/** Delete a saved recipe document. */
export async function deleteUserRecipe(uid: string, recipeId: string): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'recipes'), recipeId)
  await deleteDoc(ref)
}

/** List budgets for a user. */
export async function listUserBudgets(uid: string): Promise<BudgetDocument[]> {
  const db = getFirebaseDb()
  const ref = collection(db, userSubcollectionPath(uid, 'budgets'))
  const q = query(ref, orderBy('createdAt', 'desc'))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((d) => d.data() as BudgetDocument)
}

/** Save a budget document. */
export async function saveUserBudget(
  uid: string,
  budget: BudgetDocument,
): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'budgets'), budget.id)
  await setDoc(ref, budget, { merge: true })
}

/** List expenses for a user. */
export async function listUserExpenses(uid: string): Promise<ExpenseDocument[]> {
  const db = getFirebaseDb()
  const ref = collection(db, userSubcollectionPath(uid, 'expenses'))
  const q = query(ref, orderBy('date', 'desc'))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((d) => d.data() as ExpenseDocument)
}

/** Save an expense document. */
export async function saveUserExpense(
  uid: string,
  expense: ExpenseDocument,
): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'expenses'), expense.id)
  await setDoc(ref, expense, { merge: true })
}

/** Delete an expense document. */
export async function deleteUserExpense(uid: string, expenseId: string): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'expenses'), expenseId)
  await deleteDoc(ref)
}

/** List grocery price overrides for a user. */
export async function listUserGroceryPrices(
  uid: string,
): Promise<GroceryPriceDocument[]> {
  const db = getFirebaseDb()
  const ref = collection(db, userSubcollectionPath(uid, 'groceryPrices'))
  const snapshot = await getDocs(ref)
  return snapshot.docs.map((d) => d.data() as GroceryPriceDocument)
}

/** Save a grocery price override keyed by ingredient id. */
export async function saveUserGroceryPrice(
  uid: string,
  price: GroceryPriceDocument,
): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'groceryPrices'), price.ingredientId)
  await setDoc(ref, price, { merge: true })
}

/** Delete a grocery price override. */
export async function deleteUserGroceryPrice(
  uid: string,
  ingredientId: string,
): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'groceryPrices'), ingredientId)
  await deleteDoc(ref)
}

/** List meal plans for a user. */
export async function listUserMealPlans(uid: string): Promise<MealPlanDocument[]> {
  const db = getFirebaseDb()
  const ref = collection(db, userSubcollectionPath(uid, 'mealPlans'))
  const q = query(ref, orderBy('startDate', 'desc'))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((d) => d.data() as MealPlanDocument)
}

/** Save a meal plan document. */
export async function saveUserMealPlan(
  uid: string,
  mealPlan: MealPlanDocument,
): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'mealPlans'), mealPlan.id)
  await setDoc(ref, mealPlan, { merge: true })
}

/** Delete a meal plan document. */
export async function deleteUserMealPlan(uid: string, planId: string): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'mealPlans'), planId)
  await deleteDoc(ref)
}

/** List food logs for a user within a date range. */
export async function listUserFoodLogs(
  uid: string,
  startDate: string,
  endDate: string,
): Promise<FoodLogDocument[]> {
  const db = getFirebaseDb()
  const ref = collection(db, userSubcollectionPath(uid, 'foodLogs'))
  const q = query(
    ref,
    where('date', '>=', startDate),
    where('date', '<=', endDate),
    orderBy('date', 'desc'),
  )
  const snapshot = await getDocs(q)
  return snapshot.docs.map((d) => d.data() as FoodLogDocument)
}

/** Save a food log document. */
export async function saveUserFoodLog(
  uid: string,
  foodLog: FoodLogDocument,
): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'foodLogs'), foodLog.id)
  await setDoc(ref, foodLog, { merge: true })
}

/** Delete a food log document. */
export async function deleteUserFoodLog(
  uid: string,
  foodLogId: string,
): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'foodLogs'), foodLogId)
  await deleteDoc(ref)
}

/** List nutrition goals for a user. */
export async function listUserNutritionGoals(
  uid: string,
): Promise<NutritionGoalDocument[]> {
  const db = getFirebaseDb()
  const ref = collection(db, userSubcollectionPath(uid, 'nutritionGoals'))
  const q = query(ref, orderBy('createdAt', 'desc'), limit(1))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((d) => d.data() as NutritionGoalDocument)
}

/** Save a nutrition goal document. */
export async function saveUserNutritionGoal(
  uid: string,
  goal: NutritionGoalDocument,
): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'nutritionGoals'), goal.id)
  await setDoc(ref, goal, { merge: true })
}

/** List cooking sessions for a user. */
export async function listUserCookingSessions(
  uid: string,
): Promise<CookingSessionDocument[]> {
  const db = getFirebaseDb()
  const ref = collection(db, userSubcollectionPath(uid, 'cookingSessions'))
  const q = query(ref, orderBy('startedAt', 'desc'))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((d) => d.data() as CookingSessionDocument)
}

/** Save a cooking session document. */
export async function saveUserCookingSession(
  uid: string,
  session: CookingSessionDocument,
): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'cookingSessions'), session.id)
  await setDoc(ref, session, { merge: true })
}

/**
 * Load the single student survival profile (Phase 6).
 *
 * Stored at `users/{uid}/profile/student` — the profile subcollection that
 * the published Firestore rules have permitted since Phase 1, so student
 * persistence works without any manual rules publish.
 */
export async function loadUserStudentProfile(
  uid: string,
): Promise<StudentProfileDocument | null> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'profile'), 'student')
  const snapshot = await getDoc(ref)
  return snapshot.exists() ? (snapshot.data() as StudentProfileDocument) : null
}

/** Create or replace the student survival profile. */
export async function saveUserStudentProfile(
  uid: string,
  profile: StudentProfileDocument,
): Promise<void> {
  const db = getFirebaseDb()
  const ref = doc(db, userSubcollectionPath(uid, 'profile'), 'student')
  await setDoc(ref, profile, { merge: true })
}

/**
 * Migrate guest records to a user's Firestore subcollections using batch writes.
 * Uses deterministic IDs to prevent duplicates on retry.
 */
export async function batchMigrateGuestData(
  user: User,
  data: {
    recipes: RecipeDocument[]
    budgets: BudgetDocument[]
    expenses: ExpenseDocument[]
    mealPlans: MealPlanDocument[]
    foodLogs: FoodLogDocument[]
    nutritionGoals: NutritionGoalDocument[]
    cookingSessions: CookingSessionDocument[]
    groceryPrices?: GroceryPriceDocument[]
  },
): Promise<void> {
  const db = getFirebaseDb()
  const batch = writeBatch(db)

  const totalDocs =
    data.recipes.length +
    data.budgets.length +
    data.expenses.length +
    data.mealPlans.length +
    data.foodLogs.length +
    data.nutritionGoals.length +
    data.cookingSessions.length +
    (data.groceryPrices?.length ?? 0)

  // Firestore batch limit is 500 operations
  if (totalDocs > 450) {
    throw new Error(
      `Too many records to migrate in one batch (${totalDocs}). Please contact support.`,
    )
  }

  const setBatch = (path: string, docData: DocumentData) => {
    const ref = doc(db, path)
    batch.set(ref, docData, { merge: false })
  }

  for (const recipe of data.recipes) {
    setBatch(`${userSubcollectionPath(user.uid, 'recipes')}/${recipe.id}`, {
      ...recipe,
      ownerId: user.uid,
    })
  }

  for (const budget of data.budgets) {
    setBatch(`${userSubcollectionPath(user.uid, 'budgets')}/${budget.id}`, {
      ...budget,
      ownerId: user.uid,
    })
  }

  for (const expense of data.expenses) {
    setBatch(`${userSubcollectionPath(user.uid, 'expenses')}/${expense.id}`, {
      ...expense,
      ownerId: user.uid,
    })
  }

  for (const mealPlan of data.mealPlans) {
    setBatch(`${userSubcollectionPath(user.uid, 'mealPlans')}/${mealPlan.id}`, {
      ...mealPlan,
      ownerId: user.uid,
    })
  }

  for (const foodLog of data.foodLogs) {
    setBatch(`${userSubcollectionPath(user.uid, 'foodLogs')}/${foodLog.id}`, {
      ...foodLog,
      ownerId: user.uid,
    })
  }

  for (const goal of data.nutritionGoals) {
    setBatch(`${userSubcollectionPath(user.uid, 'nutritionGoals')}/${goal.id}`, {
      ...goal,
      ownerId: user.uid,
    })
  }

  for (const session of data.cookingSessions) {
    setBatch(
      `${userSubcollectionPath(user.uid, 'cookingSessions')}/${session.id}`,
      { ...session, ownerId: user.uid },
    )
  }

  for (const price of data.groceryPrices ?? []) {
    setBatch(
      `${userSubcollectionPath(user.uid, 'groceryPrices')}/${price.ingredientId}`,
      { ...price, ownerId: user.uid },
    )
  }

  await batch.commit()
}

/** Query constraints for future complex queries. */
export { type QueryConstraint }
