import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'

import { GuestMigrationPrompt } from '@/features/auth/guest-migration-prompt'
import { createEmptyGuestData } from '@/services/guest-storage'
import type { MigrationSummary } from '@/services/guest-migration-service'
import type { GuestData } from '@/types/guest'

const useAuthMock = vi.hoisted(() => vi.fn())

vi.mock('@/auth/auth-context', () => ({
  useAuth: useAuthMock,
}))

const acceptMigration = vi.fn()
const declineMigration = vi.fn()

function fixtureGuestData(): GuestData {
  const data = createEmptyGuestData()
  data.recipes.push(
    {
      id: 'r1',
      title: 'One',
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
    },
    {
      id: 'r2',
      title: 'Two',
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
    },
  )
  data.studentProfile = {
    preset: 'tight',
    customWeeklyBudget: 30,
    equipment: ['stove'],
    experience: 'beginner',
    maxCookTimeMinutes: 30,
    allergies: [],
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  }
  return data
}

const successSummary: MigrationSummary = {
  status: 'success',
  verified: true,
  written: 3,
  skipped: [{ group: 'recipes', path: 'users/user-1/recipes/r1' }],
  replaced: [],
  error: null,
}

const unverifiedSummary: MigrationSummary = {
  status: 'error',
  verified: false,
  written: 0,
  skipped: [],
  replaced: [],
  error: 'Import verification failed.',
}

function setUseAuthValue(pendingMigration: GuestData | null) {
  useAuthMock.mockReturnValue({
    user: { uid: 'user-1', email: 'test@example.com' },
    isGuest: false,
    guestData: null,
    pendingMigration,
    acceptMigration,
    declineMigration,
    refreshGuestData: vi.fn(),
  })
}

beforeEach(() => {
  acceptMigration.mockReset()
  declineMigration.mockReset()
  setUseAuthValue(null)
})

describe('GuestMigrationPrompt', () => {
  it('renders nothing without pending guest data', () => {
    render(<GuestMigrationPrompt />)
    expect(
      screen.queryByTestId('guest-migration-prompt'),
    ).not.toBeInTheDocument()
  })

  it('shows the permission prompt with an honest record breakdown', () => {
    setUseAuthValue(fixtureGuestData())

    render(<GuestMigrationPrompt />)

    expect(
      screen.getByText(/import your guest data into your account\?/i),
    ).toBeInTheDocument()
    expect(screen.getByText('Saved recipes')).toBeInTheDocument()
    expect(screen.getByText('Student profile')).toBeInTheDocument()
    expect(screen.getByText(/3 records saved/i)).toBeInTheDocument()
    expect(
      screen.getByText(/never overwrites your saved records/i),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /import my guest data/i }),
    ).toBeInTheDocument()
  })

  it('imports on acceptance and reports the verified result', async () => {
    setUseAuthValue(fixtureGuestData())
    acceptMigration.mockResolvedValue(successSummary)

    render(<GuestMigrationPrompt />)
    await userEvent.click(
      screen.getByRole('button', { name: /import my guest data/i }),
    )

    expect(acceptMigration).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByTestId('guest-migration-result'),
    ).toBeInTheDocument()
    expect(screen.getByText(/imported 3 records/i)).toBeInTheDocument()
    expect(screen.getByText(/skipped 1 record/i)).toBeInTheDocument()
  })

  it('keeps the retry offer when the migration is not verified', async () => {
    setUseAuthValue(fixtureGuestData())
    acceptMigration.mockResolvedValue(unverifiedSummary)

    render(<GuestMigrationPrompt />)
    await userEvent.click(
      screen.getByRole('button', { name: /import my guest data/i }),
    )

    expect(
      await screen.findByTestId('guest-migration-failed'),
    ).toBeInTheDocument()
    expect(screen.getByText(/guest data is safe/i)).toBeInTheDocument()
    expect(screen.getByText(/reason: import verification failed/i)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /try again/i }),
    ).toBeInTheDocument()
    expect(declineMigration).not.toHaveBeenCalled()
  })

  it('declines without importing; the guest data stays', async () => {
    setUseAuthValue(fixtureGuestData())

    render(<GuestMigrationPrompt />)
    await userEvent.click(screen.getByRole('button', { name: /not now/i }))

    expect(declineMigration).toHaveBeenCalledTimes(1)
    expect(acceptMigration).not.toHaveBeenCalled()
    expect(
      screen.queryByTestId('guest-migration-prompt'),
    ).not.toBeInTheDocument()
  })
})
