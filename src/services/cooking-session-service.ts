/**
 * Cook With Me session persistence.
 *
 * Sessions track step progress and the ingredient prep checklist
 * (Phase 6 B) for a saved recipe and persist to guest storage or
 * Firestore so a session can be resumed after a refresh. Timers are
 * intentionally NOT persisted (they are ephemeral).
 */

import type { User } from 'firebase/auth'

import {
  listUserCookingSessions,
  saveUserCookingSession,
} from '@/services/firestore-service'
import {
  readGuestData,
  touchGuestData,
  writeGuestData,
} from '@/services/guest-storage'
import type { GuestData, GuestCookingSession } from '@/types/guest'
import type { CookingSessionDocument } from '@/types/firestore'

export interface CookingSessionRecord {
  id: string
  recipeId: string
  startedAt: string
  completedAt: string | null
  currentStepIndex: number
  completedSteps: number[]
  /** Phase 6 B: ingredient prep checklist (ingredient names). */
  checkedIngredients: string[]
  createdAt: string
  updatedAt: string
  ownerId?: string
}

export interface CookingStoreUser {
  user: User | null
  guestData: GuestData | null
}

/**
 * Normalise a stored session onto the record shape: older sessions
 * (saved before Phase 6 B) have no ingredient checklist and default
 * to an empty one. Works for both Firestore documents and guest
 * sessions because their shapes agree field-for-field.
 */
function toRecord(session: Omit<CookingSessionRecord, 'checkedIngredients'> & { checkedIngredients?: string[] }): CookingSessionRecord {
  return {
    ...session,
    checkedIngredients:
      Array.isArray(session.checkedIngredients)
        ? session.checkedIngredients.filter((name) => typeof name === 'string')
        : [],
  }
}

/** Load the most recent uncompleted session for a recipe, if any. */
export async function loadCookingSession(
  { user, guestData }: CookingStoreUser,
  recipeId: string,
): Promise<CookingSessionRecord | null> {
  if (user) {
    const sessions = await listUserCookingSessions(user.uid)
    const match = sessions
      .filter((s) => s.recipeId === recipeId && s.completedAt === null)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    return match[0] ? toRecord(match[0]) : null
  }
  // localStorage is the source of truth; the context copy can be stale.
  const data = readGuestData() ?? guestData
  if (data) {
    const match = data.cookingSessions
      .filter((s) => s.recipeId === recipeId && s.completedAt === null)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    return match[0] ? toRecord(match[0]) : null
  }
  return null
}

/** Create a fresh session for a recipe. */
export function createCookingSession(recipeId: string): CookingSessionRecord {
  const now = new Date().toISOString()
  return {
    id: `cook-${recipeId}-${now}`,
    recipeId,
    startedAt: now,
    completedAt: null,
    currentStepIndex: 0,
    completedSteps: [],
    checkedIngredients: [],
    createdAt: now,
    updatedAt: now,
  }
}

/** Persist session progress. Throws on storage failure. */
export async function saveCookingSession(
  { user, guestData }: CookingStoreUser,
  session: CookingSessionRecord,
): Promise<void> {
  if (user) {
    const document: CookingSessionDocument = {
      id: session.id,
      ownerId: user.uid,
      recipeId: session.recipeId,
      startedAt: session.startedAt,
      completedAt: session.completedAt,
      currentStepIndex: session.currentStepIndex,
      completedSteps: session.completedSteps,
      checkedIngredients: session.checkedIngredients,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    }
    await saveUserCookingSession(user.uid, document)
    return
  }

  // localStorage is the source of truth; the context copy can be stale.
  const data = readGuestData() ?? guestData
  if (!data) {
    throw new Error('No active session to save cooking progress into.')
  }

  const guestSession: GuestCookingSession = {
    id: session.id,
    recipeId: session.recipeId,
    startedAt: session.startedAt,
    completedAt: session.completedAt,
    currentStepIndex: session.currentStepIndex,
    completedSteps: session.completedSteps,
    checkedIngredients: session.checkedIngredients,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  }

  const others = data.cookingSessions.filter((s) => s.id !== session.id)
  const updated = touchGuestData({
    ...data,
    cookingSessions: [guestSession, ...others],
  })

  if (!writeGuestData(updated)) {
    throw new Error('Could not save cooking progress to local storage.')
  }
}
