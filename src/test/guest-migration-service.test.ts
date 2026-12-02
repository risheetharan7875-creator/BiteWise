import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from 'firebase/auth'

import {
  executeGuestMigration,
  planGuestMigration,
  summariseGuestRecords,
} from '@/services/guest-migration-service'
import { createEmptyGuestData } from '@/services/guest-storage'
import type { GuestData } from '@/types/guest'

/**
 * In-memory Firestore: doc()/getDoc()/writeBatch() fakes so the
 * migration's existence checks, batch write and verification all run
 * offline against the same store.
 */
const fake = vi.hoisted(() => ({
  store: new Map<string, Record<string, unknown>>(),
  pendingOps: [] as Array<[string, Record<string, unknown>]>,
  /** Path silently dropped by commit — simulates verification failure. */
  dropPath: null as string | null,
  commitShouldFail: false,
}))

vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, ...path: string[]) => ({ __path: path.join('/') }),
  getDoc: async (ref: { __path: string }) => ({
    exists: () => fake.store.has(ref.__path),
    data: () => fake.store.get(ref.__path),
  }),
  writeBatch: () => ({
    set: (ref: { __path: string }, data: Record<string, unknown>) => {
      fake.pendingOps.push([ref.__path, data])
    },
    commit: async () => {
      if (fake.commitShouldFail) {
        fake.pendingOps = []
        throw new Error('Firestore batch failed')
      }
      for (const [path, data] of fake.pendingOps) {
        if (fake.dropPath === path) {
          continue
        }
        fake.store.set(path, data)
      }
      fake.pendingOps = []
    },
  }),
}))

vi.mock('@/services/firebase', () => ({
  getFirebaseDb: () => 'fake-db',
}))

const fakeUser = {
  uid: 'user-1',
  email: 'test@example.com',
  displayName: 'Test User',
} as unknown as User

function fixtureGuestData(): GuestData {
  const data = createEmptyGuestData()
  data.recipes.push({
    id: 'recipe-1',
    title: 'Fried Rice',
    description: 'Simple fried rice.',
    ingredients: [{ name: 'rice', quantity: 2, unit: 'cup' }],
    steps: ['Cook the rice.', 'Fry everything.'],
    servings: 2,
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    source: 'gemini',
    estimatedCost: 4,
    calories: 300,
    protein: 10,
    carbs: 40,
    fat: 8,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    costPerServing: 2,
    substitutions: [],
  })
  data.budgets.push({
    id: 'budget-1',
    name: 'Weekly',
    period: 'weekly',
    amount: 100,
    startDate: '2026-11-01',
    endDate: '2026-11-07',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  })
  data.expenses.push({
    id: 'expense-1',
    description: 'Groceries',
    amount: 25,
    date: '2026-11-02',
    category: 'food',
    createdAt: '2026-11-02T00:00:00.000Z',
    updatedAt: '2026-11-02T00:00:00.000Z',
  })
  data.mealPlans.push({
    id: 'plan-1',
    name: 'Week plan',
    startDate: '2026-11-02',
    days: [
      {
        date: '2026-11-02',
        meals: [{ slot: 'dinner', recipeId: 'recipe-1', servings: 2 }],
      },
    ],
    createdAt: '2026-11-02T00:00:00.000Z',
    updatedAt: '2026-11-02T00:00:00.000Z',
  })
  data.foodLogs.push({
    id: 'log-1',
    date: '2026-11-02',
    mealSlot: 'dinner',
    description: 'Fried Rice',
    calories: 300,
    protein: 10,
    carbs: 40,
    fat: 8,
    source: 'recipe',
    recipeId: 'recipe-1',
    createdAt: '2026-11-02T00:00:00.000Z',
    updatedAt: '2026-11-02T00:00:00.000Z',
  })
  // Two goals: the older one must NOT win.
  data.nutritionGoals.push(
    {
      id: 'goal-old',
      dailyCalories: 2000,
      dailyProtein: 100,
      dailyCarbs: 200,
      dailyFat: 60,
      startDate: '2026-10-01',
      endDate: null,
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
    },
    {
      id: 'primary-goal',
      dailyCalories: 2400,
      dailyProtein: 120,
      dailyCarbs: 240,
      dailyFat: 70,
      startDate: '2026-11-01',
      endDate: null,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-05T00:00:00.000Z',
    },
  )
  data.cookingSessions.push({
    id: 'session-1',
    recipeId: 'recipe-1',
    startedAt: '2026-11-02T12:00:00.000Z',
    completedAt: null,
    currentStepIndex: 1,
    completedSteps: [0],
    checkedIngredients: ['rice'],
    createdAt: '2026-11-02T12:00:00.000Z',
    updatedAt: '2026-11-02T12:00:00.000Z',
  })
  data.groceryPriceOverrides.push({
    ingredientId: 'ingredient-1',
    pricePer100g: 0.5,
    currency: 'MYR',
    source: 'user',
    updatedAt: '2026-11-03T00:00:00.000Z',
  })
  data.groceryLinePriceOverrides.push({
    lineKey: 'line-1',
    estimatedPrice: 3.2,
    quantity: 2,
    unit: 'pack',
    currency: 'MYR',
    source: 'user',
    updatedAt: '2026-11-03T00:00:00.000Z',
  })
  data.studentProfile = {
    preset: 'tight',
    customWeeklyBudget: 30,
    equipment: ['stove'],
    experience: 'beginner',
    maxCookTimeMinutes: 30,
    allergies: ['peanut'],
    createdAt: '2026-11-04T00:00:00.000Z',
    updatedAt: '2026-11-04T00:00:00.000Z',
  }
  return data
}

beforeEach(() => {
  fake.store.clear()
  fake.pendingOps = []
  fake.dropPath = null
  fake.commitShouldFail = false
})

describe('summariseGuestRecords', () => {
  it('counts every migratable group including the student profile', () => {
    const counts = summariseGuestRecords(fixtureGuestData())
    expect(counts).toMatchObject({
      recipes: 1,
      budgets: 1,
      expenses: 1,
      mealPlans: 1,
      foodLogs: 1,
      nutritionGoals: 2,
      cookingSessions: 1,
      groceryPrices: 2,
      studentProfile: 1,
    })
    expect(counts.total).toBe(11)
  })

  it('counts zero records for a fresh guest session', () => {
    const counts = summariseGuestRecords(createEmptyGuestData())
    expect(counts.total).toBe(0)
  })
})

describe('planGuestMigration (DATABASE_SCHEMA §31 mapping)', () => {
  it('maps every group to the documented path and id strategy', () => {
    const plan = planGuestMigration(fakeUser, fixtureGuestData())
    const paths = plan.map((item) => item.path.join('/'))

    expect(paths).toContain('users/user-1/profile/details')
    expect(paths).toContain('users/user-1/recipes/recipe-1')
    expect(paths).toContain('users/user-1/budgets/guest_budget-1')
    expect(paths).toContain('users/user-1/expenses/guest_expense-1')
    expect(paths).toContain('users/user-1/mealPlans/guest_plan-1')
    expect(paths).toContain('users/user-1/foodLogs/guest_log-1')
    expect(paths).toContain('users/user-1/nutritionGoals/primary-goal')
    expect(paths).toContain('users/user-1/cookingSessions/guest_session-1')
    expect(paths).toContain('users/user-1/groceryPrices/ingredient-1')
    expect(paths).toContain('users/user-1/groceryPrices/line-1')
    expect(paths).toContain('users/user-1/profile/student')
  })

  it('preserves recipe ids so plan, log and session references resolve', () => {
    const plan = planGuestMigration(fakeUser, fixtureGuestData())
    const planDoc = plan.find((item) =>
      item.path.join('/').endsWith('mealPlans/guest_plan-1'),
    )!
    expect(
      (planDoc.data as { days: Array<{ meals: Array<{ recipeId: string }> }> })
        .days[0].meals[0].recipeId,
    ).toBe('recipe-1')
  })

  it('uses the documented overwrite rules', () => {
    const plan = planGuestMigration(fakeUser, fixtureGuestData())
    const ruleFor = (suffix: string) =>
      plan.find((item) => item.path.join('/').endsWith(suffix))!.rule

    expect(ruleFor('profile/details')).toBe('skip-if-exists')
    expect(ruleFor('recipes/recipe-1')).toBe('skip-if-exists')
    expect(ruleFor('nutritionGoals/primary-goal')).toBe('replace')
    expect(ruleFor('profile/student')).toBe('replace')
  })

  it('migrates only the newest nutrition goal', () => {
    const plan = planGuestMigration(fakeUser, fixtureGuestData())
    const goal = plan.find((item) => item.group === 'nutritionGoals')!
    expect((goal.data as { dailyCalories: number }).dailyCalories).toBe(2400)
    expect(plan.filter((item) => item.group === 'nutritionGoals')).toHaveLength(1)
  })

  it('maps line prices onto the signed-in save shape', () => {
    const plan = planGuestMigration(fakeUser, fixtureGuestData())
    const line = plan.find((item) =>
      item.path.join('/').endsWith('groceryPrices/line-1'),
    )!
    expect(line.data).toMatchObject({
      id: 'line-1',
      ownerId: 'user-1',
      ingredientId: 'line-1',
      pricePer100g: 0,
      lineKey: 'line-1',
      totalPrice: 3.2,
      quantity: 2,
      unit: 'pack',
    })
  })

  it('sets the owner uid on every document', () => {
    const plan = planGuestMigration(fakeUser, fixtureGuestData())
    for (const item of plan) {
      if (item.group === 'profile') {
        // The account profile document identifies the owner via `uid`.
        expect((item.data as { uid?: string }).uid).toBe('user-1')
      } else {
        expect((item.data as { ownerId?: string }).ownerId).toBe('user-1')
      }
    }
  })

  it('plans only the account profile when the guest data is empty', () => {
    const plan = planGuestMigration(fakeUser, createEmptyGuestData())
    expect(plan).toHaveLength(1)
    expect(plan[0].path.join('/')).toBe('users/user-1/profile/details')
  })
})

describe('executeGuestMigration', () => {
  it('writes and verifies every planned document', async () => {
    const data = fixtureGuestData()
    const summary = await executeGuestMigration(fakeUser, data)

    expect(summary.status).toBe('success')
    expect(summary.verified).toBe(true)
    expect(summary.written).toBe(11)
    // The older extra nutrition goal is honestly reported as not migrated.
    expect(summary.skipped).toHaveLength(1)
    expect(summary.error).toBeNull()

    const recipe = fake.store.get('users/user-1/recipes/recipe-1')
    expect(recipe).toMatchObject({ ownerId: 'user-1', source: 'gemini' })
    expect(fake.store.get('users/user-1/profile/student')).toMatchObject({
      preset: 'tight',
    })
  })

  it('skips existing account documents instead of overwriting them', async () => {
    const existing = { id: 'recipe-1', ownerId: 'user-1', title: 'KEEP ME' }
    fake.store.set('users/user-1/recipes/recipe-1', existing)

    const summary = await executeGuestMigration(fakeUser, fixtureGuestData())

    expect(summary.verified).toBe(true)
    expect(summary.written).toBe(10)
    expect(
      summary.skipped.some((item) =>
        item.path.endsWith('recipes/recipe-1'),
      ),
    ).toBe(true)
    expect(fake.store.get('users/user-1/recipes/recipe-1')).toBe(existing)
  })

  it('reports a conflicting account profile without overwriting it', async () => {
    const existing = { uid: 'user-1', displayName: 'Account Name' }
    fake.store.set('users/user-1/profile/details', existing)

    const summary = await executeGuestMigration(fakeUser, fixtureGuestData())

    expect(
      summary.skipped.some((item) => item.path.endsWith('profile/details')),
    ).toBe(true)
    expect(fake.store.get('users/user-1/profile/details')).toBe(existing)
  })

  it('replaces the singleton goal and student profile documents by design', async () => {
    fake.store.set('users/user-1/nutritionGoals/primary-goal', {
      dailyCalories: 999,
    })
    fake.store.set('users/user-1/profile/student', { preset: 'comfortable' })

    const summary = await executeGuestMigration(fakeUser, fixtureGuestData())

    expect(summary.replaced.map((item) => item.group)).toEqual(
      expect.arrayContaining(['nutritionGoals', 'studentProfile']),
    )
    expect(
      fake.store.get('users/user-1/nutritionGoals/primary-goal'),
    ).toMatchObject({ dailyCalories: 2400 })
    expect(fake.store.get('users/user-1/profile/student')).toMatchObject({
      preset: 'tight',
    })
  })

  it('is idempotent on retry: no duplicates, no overwrites', async () => {
    const data = fixtureGuestData()
    const first = await executeGuestMigration(fakeUser, data)
    expect(first.verified).toBe(true)
    const docsAfterFirst = fake.store.size

    const second = await executeGuestMigration(fakeUser, data)

    expect(second.verified).toBe(true)
    // Only the two replace-rule singletons are rewritten.
    expect(second.written).toBe(2)
    expect(second.replaced).toHaveLength(2)
    // 9 skip-if-exists destinations plus the older-goal note.
    expect(second.skipped).toHaveLength(10)
    expect(fake.store.size).toBe(docsAfterFirst)
  })

  it('reports older extra nutrition goals instead of migrating them', async () => {
    const summary = await executeGuestMigration(fakeUser, fixtureGuestData())
    expect(
      summary.skipped.some((item) =>
        item.path.includes('older goal(s) not migrated'),
      ),
    ).toBe(true)
  })

  it('refuses to write when the batch limit would be exceeded', async () => {
    const data = createEmptyGuestData()
    for (let i = 0; i < 460; i += 1) {
      data.recipes.push({
        id: `recipe-${i}`,
        title: `Recipe ${i}`,
        description: '',
        ingredients: [],
        steps: [],
        servings: 1,
        prepTimeMinutes: 5,
        cookTimeMinutes: 5,
        source: 'manual',
        estimatedCost: 1,
        calories: 100,
        protein: 1,
        carbs: 1,
        fat: 1,
        createdAt: '2026-11-01T00:00:00.000Z',
        updatedAt: '2026-11-01T00:00:00.000Z',
      })
    }

    const summary = await executeGuestMigration(fakeUser, data)

    expect(summary.status).toBe('error')
    expect(summary.verified).toBe(false)
    expect(summary.written).toBe(0)
    expect(summary.error).toContain('Too many records')
    expect(fake.store.size).toBe(0)
  })

  it('returns an honest error when the batch write fails', async () => {
    fake.commitShouldFail = true
    const summary = await executeGuestMigration(fakeUser, fixtureGuestData())

    expect(summary.status).toBe('error')
    expect(summary.verified).toBe(false)
    expect(summary.error).toContain('Firestore batch failed')
    expect(fake.store.size).toBe(0)
  })

  it('fails verification when a write is missing and reports retry', async () => {
    fake.dropPath = 'users/user-1/recipes/recipe-1'
    const summary = await executeGuestMigration(fakeUser, fixtureGuestData())

    expect(summary.verified).toBe(false)
    expect(summary.status).toBe('error')
    expect(summary.error).toContain('guest data was kept')
    expect(fake.store.has('users/user-1/recipes/recipe-1')).toBe(false)
  })

  it('prunes undefined optional fields instead of failing the batch (Firestore rejects undefined)', async () => {
    // A guest recipe with no cuisine — the optional field must simply
    // stay absent in the written document, not reject the whole batch.
    const data = createEmptyGuestData()
    data.recipes.push({
      id: 'recipe-bare',
      title: 'Bare Recipe',
      description: 'No optional fields at all.',
      ingredients: [{ name: 'rice', quantity: 1, unit: 'cup' }],
      steps: ['Cook it.'],
      servings: 1,
      prepTimeMinutes: 5,
      cookTimeMinutes: 5,
      source: 'manual',
      estimatedCost: 1,
      calories: 100,
      protein: 1,
      carbs: 1,
      fat: 1,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    })

    const summary = await executeGuestMigration(fakeUser, data)

    expect(summary.verified).toBe(true)
    const stored = fake.store.get('users/user-1/recipes/recipe-bare') as Record<
      string,
      unknown
    >
    expect(stored.cuisine).toBeUndefined()
    expect('cuisine' in stored).toBe(false)
    // Defaults still apply where the mapping documents them.
    expect(stored.dietTags).toEqual([])
  })
})
