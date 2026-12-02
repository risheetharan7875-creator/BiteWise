import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from 'firebase/auth'

import { AuthProvider, useAuth } from '@/auth/auth-context'
import type { MigrationSummary } from '@/services/guest-migration-service'
import type { GuestData } from '@/types/guest'

/**
 * Auth-context wiring for the automatic guest-to-account migration:
 * the auth-state subscription (not a permission prompt) triggers the
 * transfer on the signed-out -> signed-in transition, clears the guest
 * data only on verified success, and exposes a retry on failure.
 */

let authCallback: ((user: User | null) => void) | null = null

const mocks = vi.hoisted(() => ({
  executeGuestMigration: vi.fn(),
  summariseGuestRecords: vi.fn((): { total: number } => ({ total: 1 })),
  readGuestData: vi.fn(),
  clearGuestData: vi.fn(),
}))

vi.mock('@/services/auth-service', () => ({
  subscribeToAuthChanges: (cb: (user: User | null) => void) => {
    authCallback = cb
    return () => {
      authCallback = null
    }
  },
  signUpWithEmail: vi.fn(),
  signInWithEmail: vi.fn(),
  signInWithGoogle: vi.fn(),
  sendPasswordReset: vi.fn(),
  signOutUser: vi.fn(async () => ({ success: true, error: null })),
}))

vi.mock('@/services/firebase', () => ({
  isFirebaseConfigured: () => true,
}))

vi.mock('@/services/guest-storage', () => ({
  readGuestData: mocks.readGuestData,
  clearGuestData: mocks.clearGuestData,
  createEmptyGuestData: vi.fn(),
  writeGuestData: vi.fn(() => true),
}))

vi.mock('@/services/guest-migration-service', () => ({
  executeGuestMigration: mocks.executeGuestMigration,
  summariseGuestRecords: mocks.summariseGuestRecords,
}))

const fakeUser = { uid: 'user-1', email: 'test@example.com' } as unknown as User

const guestData = {
  recipes: [{ id: 'r1', title: 'Rice' }],
} as unknown as GuestData

const verifiedSummary: MigrationSummary = {
  status: 'success',
  verified: true,
  written: 2,
  skipped: [],
  replaced: [],
  error: null,
}

const failedSummary: MigrationSummary = {
  status: 'error',
  verified: false,
  written: 0,
  skipped: [],
  replaced: [],
  error: 'Firestore batch failed',
}

/** Exposes the parts of the auth context under test. */
function Probe() {
  const { user, isGuest, migrationRunning, migrationResult, retryMigration } =
    useAuth()
  return (
    <div>
      <span data-testid="user">{user ? user.uid : 'none'}</span>
      <span data-testid="guest">{String(isGuest)}</span>
      <span data-testid="running">{String(migrationRunning)}</span>
      <span data-testid="result">
        {migrationResult
          ? `${migrationResult.verified}:${migrationResult.written}`
          : 'none'}
      </span>
      <button type="button" onClick={() => void retryMigration()}>
        retry
      </button>
    </div>
  )
}

function renderProvider() {
  return render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  )
}

function fireAuth(user: User | null) {
  return act(async () => {
    authCallback?.(user)
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.summariseGuestRecords.mockReturnValue({ total: 1 })
  mocks.readGuestData.mockReturnValue(guestData)
  mocks.executeGuestMigration.mockResolvedValue(verifiedSummary)
})

describe('auth context automatic guest migration', () => {
  it('migrates guest data automatically on the sign-in transition', async () => {
    renderProvider()
    expect(screen.getByTestId('guest').textContent).toBe('true')

    await fireAuth(fakeUser)

    expect(mocks.executeGuestMigration).toHaveBeenCalledTimes(1)
    expect(mocks.executeGuestMigration).toHaveBeenCalledWith(fakeUser, guestData)
    // Verified success clears the guest data (LS-08) and leaves guest mode.
    expect(mocks.clearGuestData).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('guest').textContent).toBe('false')
    expect(screen.getByTestId('result').textContent).toBe('true:2')
  })

  it('does not migrate when the guest data has no migratable records', async () => {
    mocks.summariseGuestRecords.mockReturnValue({ total: 0 })
    renderProvider()

    await fireAuth(fakeUser)

    expect(mocks.executeGuestMigration).not.toHaveBeenCalled()
    expect(mocks.clearGuestData).not.toHaveBeenCalled()
    expect(screen.getByTestId('result').textContent).toBe('none')
  })

  it('keeps the guest data on failure and offers a working retry', async () => {
    mocks.executeGuestMigration.mockResolvedValue(failedSummary)
    renderProvider()

    await fireAuth(fakeUser)

    expect(mocks.executeGuestMigration).toHaveBeenCalledTimes(1)
    expect(mocks.clearGuestData).not.toHaveBeenCalled()
    expect(screen.getByTestId('result').textContent).toBe('false:0')

    // Retry re-runs the migration with the preserved guest data.
    mocks.executeGuestMigration.mockResolvedValue(verifiedSummary)
    await userEvent.click(screen.getByRole('button', { name: 'retry' }))

    expect(mocks.executeGuestMigration).toHaveBeenCalledTimes(2)
    expect(mocks.clearGuestData).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('result').textContent).toBe('true:2')
  })

  it('does not re-trigger on repeated auth emissions for the same session', async () => {
    renderProvider()

    await fireAuth(fakeUser)
    await fireAuth(fakeUser)

    expect(mocks.executeGuestMigration).toHaveBeenCalledTimes(1)

    // Signing out and back in is a fresh transition: migration runs again.
    await fireAuth(null)
    await fireAuth(fakeUser)

    expect(mocks.executeGuestMigration).toHaveBeenCalledTimes(2)
  })

  it('clears the migration result when the user signs out', async () => {
    renderProvider()

    await fireAuth(fakeUser)
    expect(screen.getByTestId('result').textContent).toBe('true:2')

    await fireAuth(null)

    expect(screen.getByTestId('user').textContent).toBe('none')
    expect(screen.getByTestId('result').textContent).toBe('none')
  })
})
