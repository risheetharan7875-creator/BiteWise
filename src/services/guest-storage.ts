import {
  GUEST_STORAGE_KEY,
  GUEST_STORAGE_VERSION,
  type GuestData,
} from '@/types/guest'

/** Generate a unique ID for guest records. */
export function generateGuestId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  // Fallback for browsers without crypto.randomUUID
  return `guest-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
}

/** Create a fresh guest data structure. */
export function createEmptyGuestData(): GuestData {
  const now = new Date().toISOString()
  return {
    version: GUEST_STORAGE_VERSION,
    profile: {
      id: generateGuestId(),
      currency: 'MYR',
      createdAt: now,
      updatedAt: now,
    },
    recipes: [],
    budgets: [],
    expenses: [],
    mealPlans: [],
    foodLogs: [],
    nutritionGoals: [],
    cookingSessions: [],
    groceryPriceOverrides: [],
    groceryLinePriceOverrides: [],
  }
}

/**
 * Bring older guest payloads up to the current shape without discarding data.
 * v1 → v2 added the grocery price override array; v2 payloads written before
 * line price overrides existed simply gain an empty array.
 */
function normaliseGuestData(data: GuestData): GuestData {
  return {
    ...data,
    version: GUEST_STORAGE_VERSION,
    groceryPriceOverrides: Array.isArray(data.groceryPriceOverrides)
      ? data.groceryPriceOverrides
      : [],
    groceryLinePriceOverrides: Array.isArray(data.groceryLinePriceOverrides)
      ? data.groceryLinePriceOverrides
      : [],
  }
}

/**
 * Safely read guest data from localStorage.
 * Returns null if storage is unavailable, corrupted, or version-incompatible.
 */
export function readGuestData(): GuestData | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null
  }

  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY)
    if (!raw) {
      return null
    }

    const parsed: unknown = JSON.parse(raw)

    if (!isGuestData(parsed)) {
      return null
    }

    if (parsed.version > GUEST_STORAGE_VERSION) {
      // Storage is from a newer version — do not use it
      return null
    }

    // Older versions are migrated in memory on read; the next write persists
    // the upgraded shape.
    return normaliseGuestData(parsed)
  } catch {
    // JSON.parse failed — corrupted data
    return null
  }
}

/**
 * Safely write guest data to localStorage.
 * Returns false if storage is unavailable or quota is exceeded.
 */
export function writeGuestData(data: GuestData): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false
  }

  try {
    const serialised = JSON.stringify(data)
    window.localStorage.setItem(GUEST_STORAGE_KEY, serialised)
    return true
  } catch {
    // QuotaExceededError or SecurityError
    return false
  }
}

/**
 * Initialise guest mode if not already active.
 * Returns the current guest data.
 */
export function initialiseGuestMode(): GuestData {
  const existing = readGuestData()
  if (existing) {
    return existing
  }

  const fresh = createEmptyGuestData()
  writeGuestData(fresh)
  return fresh
}

/** Check if guest mode is active (guest data exists in storage). */
export function isGuestModeActive(): boolean {
  return readGuestData() !== null
}

/** Clear all guest data from localStorage. */
export function clearGuestData(): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return
  }

  try {
    window.localStorage.removeItem(GUEST_STORAGE_KEY)
  } catch {
    // Ignore removal errors
  }
}

/** Update the guest profile's updatedAt timestamp. */
export function touchGuestData(data: GuestData): GuestData {
  return {
    ...data,
    profile: {
      ...data.profile,
      updatedAt: new Date().toISOString(),
    },
  }
}

/** Count total guest records for migration preview. */
export function countGuestRecords(data: GuestData): number {
  return (
    data.recipes.length +
    data.budgets.length +
    data.expenses.length +
    data.mealPlans.length +
    data.foodLogs.length +
    data.nutritionGoals.length +
    data.cookingSessions.length +
    (data.groceryPriceOverrides?.length ?? 0) +
    (data.groceryLinePriceOverrides?.length ?? 0) +
    (data.studentProfile ? 1 : 0)
  )
}

/** Type guard to validate parsed guest data. */
function isGuestData(value: unknown): value is GuestData {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const v = value as Record<string, unknown>

  return (
    typeof v.version === 'number' &&
    typeof v.profile === 'object' &&
    v.profile !== null &&
    Array.isArray(v.recipes) &&
    Array.isArray(v.budgets) &&
    Array.isArray(v.expenses) &&
    Array.isArray(v.mealPlans) &&
    Array.isArray(v.foodLogs) &&
    Array.isArray(v.nutritionGoals) &&
    Array.isArray(v.cookingSessions)
  )
}
