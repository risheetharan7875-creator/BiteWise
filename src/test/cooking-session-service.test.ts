import { beforeEach, describe, expect, it } from 'vitest'

import {
  createCookingSession,
  loadCookingSession,
  saveCookingSession,
} from '@/services/cooking-session-service'
import {
  createEmptyGuestData,
  readGuestData,
  writeGuestData,
} from '@/services/guest-storage'
import type { GuestCookingSession } from '@/types/guest'

const RECIPE_ID = 'recipe-service-test'

describe('cooking session persistence (guest localStorage)', () => {
  beforeEach(() => {
    window.localStorage.clear()
    writeGuestData(createEmptyGuestData())
  })

  it('creates a session with an empty ingredient checklist', () => {
    const session = createCookingSession(RECIPE_ID)
    expect(session.checkedIngredients).toEqual([])
    expect(session.completedSteps).toEqual([])
    expect(session.currentStepIndex).toBe(0)
  })

  it('round-trips the checklist through localStorage', async () => {
    const session = {
      ...createCookingSession(RECIPE_ID),
      completedSteps: [0],
      currentStepIndex: 1,
      checkedIngredients: ['egg', 'soy sauce'],
    }
    await saveCookingSession({ user: null, guestData: null }, session)

    const stored = readGuestData()?.cookingSessions[0]
    expect(stored?.checkedIngredients).toEqual(['egg', 'soy sauce'])

    const loaded = await loadCookingSession({ user: null, guestData: null }, RECIPE_ID)
    expect(loaded?.checkedIngredients).toEqual(['egg', 'soy sauce'])
    expect(loaded?.completedSteps).toEqual([0])
    expect(loaded?.currentStepIndex).toBe(1)
  })

  it('keeps the most recent uncompleted session for the recipe', async () => {
    const older = createCookingSession(RECIPE_ID)
    older.startedAt = '2026-12-01T00:00:00.000Z'
    await saveCookingSession({ user: null, guestData: null }, older)

    const newer = createCookingSession(RECIPE_ID)
    newer.startedAt = '2026-12-02T00:00:00.000Z'
    newer.checkedIngredients = ['rice']
    await saveCookingSession({ user: null, guestData: null }, newer)

    const loaded = await loadCookingSession({ user: null, guestData: null }, RECIPE_ID)
    expect(loaded?.startedAt).toBe('2026-12-02T00:00:00.000Z')
    expect(loaded?.checkedIngredients).toEqual(['rice'])
  })

  it('ignores completed sessions when resuming', async () => {
    const completed = {
      ...createCookingSession(RECIPE_ID),
      completedAt: '2026-12-02T00:00:00.000Z',
      completedSteps: [0, 1],
    }
    await saveCookingSession({ user: null, guestData: null }, completed)

    const loaded = await loadCookingSession({ user: null, guestData: null }, RECIPE_ID)
    expect(loaded).toBeNull()
  })

  it('defaults a missing checklist to empty for pre-Phase-6-B sessions', async () => {
    const data = readGuestData()
    if (!data) {
      throw new Error('guest data fixture missing')
    }
    const legacy: GuestCookingSession = {
      id: 'cook-legacy',
      recipeId: RECIPE_ID,
      startedAt: '2026-12-01T00:00:00.000Z',
      completedAt: null,
      currentStepIndex: 0,
      completedSteps: [],
      // No checkedIngredients — written before Phase 6 B.
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    }
    writeGuestData({ ...data, cookingSessions: [legacy] })

    const loaded = await loadCookingSession({ user: null, guestData: null }, RECIPE_ID)
    expect(loaded?.id).toBe('cook-legacy')
    expect(loaded?.checkedIngredients).toEqual([])
  })

  it('drops non-string checklist entries instead of trusting them', async () => {
    const data = readGuestData()
    if (!data) {
      throw new Error('guest data fixture missing')
    }
    const corrupt = {
      id: 'cook-corrupt',
      recipeId: RECIPE_ID,
      startedAt: '2026-12-01T00:00:00.000Z',
      completedAt: null,
      currentStepIndex: 0,
      completedSteps: [],
      checkedIngredients: ['egg', 42, null],
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    } as unknown as GuestCookingSession
    writeGuestData({ ...data, cookingSessions: [corrupt] })

    const loaded = await loadCookingSession({ user: null, guestData: null }, RECIPE_ID)
    expect(loaded?.checkedIngredients).toEqual(['egg'])
  })
})
