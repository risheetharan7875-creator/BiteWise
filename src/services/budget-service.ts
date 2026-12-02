/**
 * Budget, expense and purchase persistence for Phase 4.
 *
 * Guests use the versioned localStorage document. Registered users use the
 * budgets/expenses Firestore subcollections. Estimates are never written as
 * expenses — actual purchases are always explicit user records.
 */

import type { User } from 'firebase/auth'

import {
  deleteUserExpense,
  listUserBudgets,
  listUserExpenses,
  saveUserBudget,
  saveUserExpense,
} from '@/services/firestore-service'
import {
  generateGuestId,
  readGuestData,
  touchGuestData,
  writeGuestData,
} from '@/services/guest-storage'
import type { GuestBudget, GuestData, GuestExpense } from '@/types/guest'
import type { BudgetDocument, ExpenseDocument } from '@/types/firestore'

export interface BudgetStoreUser {
  user: User | null
  guestData: GuestData | null
}

export type BudgetPeriodValue = 'daily' | 'weekly' | 'monthly'

export interface BudgetDraft {
  amount: number
  period: BudgetPeriodValue
  householdSize: number
  name?: string
  startDate?: string
  endDate?: string
}

/** Most recent budget for the active session, or null when none exists. */
export async function loadBudget({
  user,
  guestData,
}: BudgetStoreUser): Promise<BudgetDocument | null> {
  if (user) {
    const budgets = await listUserBudgets(user.uid)
    return budgets[0] ?? null
  }
  const data = readGuestData() ?? guestData
  const budget = data?.budgets[0]
  return budget ? guestBudgetToDocument(budget) : null
}

export async function loadExpenses({
  user,
  guestData,
}: BudgetStoreUser): Promise<ExpenseDocument[]> {
  if (user) {
    return listUserExpenses(user.uid)
  }
  const data = readGuestData() ?? guestData
  return (data?.expenses ?? []).map(guestExpenseToDocument)
}

/** Create or replace the single active budget for the session. */
export async function saveBudget(
  { user, guestData }: BudgetStoreUser,
  draft: BudgetDraft,
): Promise<BudgetDocument> {
  const now = new Date().toISOString()
  const periodDays = draft.period === 'daily' ? 1 : draft.period === 'weekly' ? 7 : 30
  const startDate = draft.startDate ?? now.slice(0, 10)
  const endDate =
    draft.endDate ?? addDays(startDate, periodDays - 1)

  const budget: BudgetDocument = {
    id: 'primary-budget',
    ownerId: user?.uid ?? '',
    name: draft.name ?? 'My food budget',
    period: draft.period,
    amount: Math.max(0, Math.round(draft.amount * 100) / 100),
    startDate,
    endDate,
    householdSize: Math.max(1, Math.floor(draft.householdSize)),
    currency: 'MYR',
    country: 'MY',
    createdAt: now,
    updatedAt: now,
  }

  if (user) {
    const existing = await listUserBudgets(user.uid)
    const previous = existing.find((candidate) => candidate.id === budget.id)
    await saveUserBudget(user.uid, {
      ...budget,
      createdAt: previous?.createdAt ?? now,
    })
    return budget
  }

  const data = readGuestData() ?? guestData
  if (!data) {
    throw new Error('No active session to save the budget into.')
  }

  const previous = data.budgets.find((candidate) => candidate.id === budget.id)
  const stored: GuestBudget = {
    id: budget.id,
    name: budget.name,
    period: budget.period,
    amount: budget.amount,
    startDate: budget.startDate,
    endDate: budget.endDate,
    householdSize: budget.householdSize,
    currency: 'MYR',
    country: 'MY',
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
  }
  const updated = touchGuestData({
    ...data,
    budgets: [stored, ...data.budgets.filter((candidate) => candidate.id !== stored.id)],
  })
  if (!writeGuestData(updated)) {
    throw new Error('Could not save the budget to local storage.')
  }
  return budget
}

export interface PurchaseInput {
  description: string
  amount: number
  groceryLineKey?: string
  quantity?: number
  unit?: string
  recipeIds?: string[]
  date?: string
}

/** Record an actual purchase. This is the only source of "actual" spending. */
export async function recordPurchase(
  { user, guestData }: BudgetStoreUser,
  input: PurchaseInput,
): Promise<ExpenseDocument> {
  const now = new Date().toISOString()
  const expense: ExpenseDocument = {
    id: `purchase-${generateGuestId()}`,
    ownerId: user?.uid ?? '',
    description: input.description,
    amount: Math.max(0, Math.round(input.amount * 100) / 100),
    date: input.date ?? now.slice(0, 10),
    category: 'Groceries',
    groceryLineKey: input.groceryLineKey,
    quantity: input.quantity,
    unit: input.unit,
    recipeIds: input.recipeIds,
    source: 'grocery',
    createdAt: now,
    updatedAt: now,
  }

  if (user) {
    await saveUserExpense(user.uid, expense)
    return expense
  }

  const data = readGuestData() ?? guestData
  if (!data) {
    throw new Error('No active session to save the purchase into.')
  }
  const stored: GuestExpense = {
    id: expense.id,
    description: expense.description,
    amount: expense.amount,
    date: expense.date,
    category: expense.category,
    groceryLineKey: expense.groceryLineKey,
    quantity: expense.quantity,
    unit: expense.unit,
    recipeIds: expense.recipeIds,
    source: 'grocery',
    createdAt: now,
    updatedAt: now,
  }
  const updated = touchGuestData({
    ...data,
    expenses: [stored, ...data.expenses],
  })
  if (!writeGuestData(updated)) {
    throw new Error('Could not save the purchase to local storage.')
  }
  return expense
}

/** Remove an expense or purchase record. */
export async function deleteExpense(
  { user, guestData }: BudgetStoreUser,
  expenseId: string,
): Promise<void> {
  if (user) {
    await deleteUserExpense(user.uid, expenseId)
    return
  }
  const data = readGuestData() ?? guestData
  if (!data) {
    return
  }
  const updated = touchGuestData({
    ...data,
    expenses: data.expenses.filter((expense) => expense.id !== expenseId),
  })
  writeGuestData(updated)
}

function guestBudgetToDocument(budget: GuestBudget): BudgetDocument {
  return {
    id: budget.id,
    ownerId: '',
    name: budget.name,
    period: budget.period,
    amount: budget.amount,
    startDate: budget.startDate,
    endDate: budget.endDate,
    householdSize: budget.householdSize,
    currency: 'MYR',
    country: 'MY',
    createdAt: budget.createdAt,
    updatedAt: budget.updatedAt,
  }
}

function guestExpenseToDocument(expense: GuestExpense): ExpenseDocument {
  return {
    id: expense.id,
    ownerId: '',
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
}

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
