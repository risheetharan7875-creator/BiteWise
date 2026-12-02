import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  clearGuestData,
  countGuestRecords,
  createEmptyGuestData,
  generateGuestId,
  isGuestModeActive,
  readGuestData,
  writeGuestData,
} from '@/services/guest-storage'
import { GUEST_STORAGE_KEY } from '@/types/guest'

describe('guest-storage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
  })

  describe('generateGuestId', () => {
    it('returns a non-empty string', () => {
      const id = generateGuestId()
      expect(id).toBeTruthy()
      expect(typeof id).toBe('string')
      expect(id.length).toBeGreaterThan(0)
    })

    it('returns unique IDs on successive calls', () => {
      const id1 = generateGuestId()
      const id2 = generateGuestId()
      expect(id1).not.toBe(id2)
    })
  })

  describe('createEmptyGuestData', () => {
    it('creates a valid guest data structure', () => {
      const data = createEmptyGuestData()

      expect(data.version).toBe(2)
      expect(data.profile).toBeDefined()
      expect(data.profile.currency).toBe('MYR')
      expect(data.recipes).toEqual([])
      expect(data.budgets).toEqual([])
      expect(data.expenses).toEqual([])
      expect(data.mealPlans).toEqual([])
      expect(data.foodLogs).toEqual([])
      expect(data.nutritionGoals).toEqual([])
      expect(data.cookingSessions).toEqual([])
      expect(data.groceryPriceOverrides).toEqual([])
      expect(data.groceryLinePriceOverrides).toEqual([])
    })

    it('sets valid ISO timestamps', () => {
      const data = createEmptyGuestData()

      expect(() => new Date(data.profile.createdAt)).not.toThrow()
      expect(() => new Date(data.profile.updatedAt)).not.toThrow()
    })
  })

  describe('readGuestData', () => {
    it('returns null when localStorage is empty', () => {
      const result = readGuestData()
      expect(result).toBeNull()
    })

    it('returns parsed data when valid guest data exists', () => {
      const data = createEmptyGuestData()
      writeGuestData(data)

      const result = readGuestData()
      expect(result).not.toBeNull()
      expect(result?.version).toBe(2)
      expect(result?.groceryPriceOverrides).toEqual([])
      expect(result?.profile.currency).toBe('MYR')
    })

    it('returns null when localStorage contains corrupted JSON', () => {
      window.localStorage.setItem(GUEST_STORAGE_KEY, 'not-valid-json{{{')

      const result = readGuestData()
      expect(result).toBeNull()
    })

    it('returns null when data does not match GuestData shape', () => {
      window.localStorage.setItem(
        GUEST_STORAGE_KEY,
        JSON.stringify({ version: 1, notGuestData: true }),
      )

      const result = readGuestData()
      expect(result).toBeNull()
    })

    it('migrates v2 payloads written before line price overrides existed', () => {
      const legacy = createEmptyGuestData()
      delete (legacy as Partial<typeof legacy>).groceryLinePriceOverrides
      window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(legacy))

      const result = readGuestData()
      expect(result?.groceryLinePriceOverrides).toEqual([])
    })

    it('round-trips saved grocery line prices', () => {
      const data = createEmptyGuestData()
      data.groceryLinePriceOverrides = [
        {
          lineKey: 'unknown:truffle oil:ml',
          estimatedPrice: 40,
          quantity: 10,
          unit: 'ml',
          currency: 'MYR',
          source: 'Your saved BiteWise price estimate',
          updatedAt: '2026-12-02T10:00:00.000Z',
        },
      ]
      writeGuestData(data)

      const result = readGuestData()
      expect(result?.groceryLinePriceOverrides).toHaveLength(1)
      expect(result?.groceryLinePriceOverrides[0].lineKey).toBe('unknown:truffle oil:ml')
      expect(result?.groceryLinePriceOverrides[0].estimatedPrice).toBe(40)
    })
  })

  describe('writeGuestData', () => {
    it('returns true when data is saved successfully', () => {
      const data = createEmptyGuestData()
      const result = writeGuestData(data)

      expect(result).toBe(true)
      expect(window.localStorage.setItem).toHaveBeenCalledWith(
        GUEST_STORAGE_KEY,
        JSON.stringify(data),
      )
    })

    it('returns false when localStorage throws', () => {
      const mockSetItem = window.localStorage.setItem as ReturnType<typeof vi.fn>
      mockSetItem.mockImplementationOnce(() => {
        throw new Error('QuotaExceededError')
      })

      const data = createEmptyGuestData()
      const result = writeGuestData(data)

      expect(result).toBe(false)
    })
  })

  describe('isGuestModeActive', () => {
    it('returns false when no guest data exists', () => {
      expect(isGuestModeActive()).toBe(false)
    })

    it('returns true when guest data exists', () => {
      const data = createEmptyGuestData()
      writeGuestData(data)

      expect(isGuestModeActive()).toBe(true)
    })
  })

  describe('clearGuestData', () => {
    it('removes guest data from localStorage', () => {
      const data = createEmptyGuestData()
      writeGuestData(data)

      clearGuestData()

      expect(isGuestModeActive()).toBe(false)
      expect(window.localStorage.removeItem).toHaveBeenCalledWith(GUEST_STORAGE_KEY)
    })
  })

  describe('countGuestRecords', () => {
    it('returns 0 for empty guest data', () => {
      const data = createEmptyGuestData()
      expect(countGuestRecords(data)).toBe(0)
    })

    it('counts all records across all collections', () => {
      const data = createEmptyGuestData()
      data.recipes.push({
        id: 'r1',
        title: 'Test',
        description: '',
        ingredients: [],
        steps: [],
        servings: 1,
        prepTimeMinutes: 10,
        cookTimeMinutes: 10,
        source: 'manual',
        estimatedCost: 10,
        calories: 100,
        protein: 10,
        carbs: 10,
        fat: 10,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      data.budgets.push({
        id: 'b1',
        name: 'Weekly',
        period: 'weekly',
        amount: 100,
        startDate: '2026-01-01',
        endDate: '2026-01-07',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })

      expect(countGuestRecords(data)).toBe(2)
    })
  })
})
