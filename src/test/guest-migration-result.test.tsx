import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'

import { GuestMigrationResult } from '@/features/auth/guest-migration-result'
import type { MigrationSummary } from '@/services/guest-migration-service'

const useAuthMock = vi.hoisted(() => vi.fn())

vi.mock('@/auth/auth-context', () => ({
  useAuth: useAuthMock,
}))

const retryMigration = vi.fn()
const dismissMigrationResult = vi.fn()

const fakeUser = { uid: 'user-1', email: 'test@example.com' }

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

function setUseAuthValue(overrides: Record<string, unknown>) {
  useAuthMock.mockReturnValue({
    user: fakeUser,
    migrationRunning: false,
    migrationResult: null,
    retryMigration,
    dismissMigrationResult,
    ...overrides,
  })
}

beforeEach(() => {
  retryMigration.mockReset()
  dismissMigrationResult.mockReset()
  setUseAuthValue({})
})

describe('GuestMigrationResult', () => {
  it('renders nothing without a migration result', () => {
    render(<GuestMigrationResult />)
    expect(
      screen.queryByTestId('guest-migration-result'),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByTestId('guest-migration-failed'),
    ).not.toBeInTheDocument()
  })

  it('shows an in-progress notice while the migration runs', () => {
    setUseAuthValue({ migrationRunning: true })

    render(<GuestMigrationResult />)

    expect(screen.getByTestId('guest-migration-running')).toBeInTheDocument()
    expect(screen.getByText(/importing your guest data/i)).toBeInTheDocument()
  })

  it('reports the verified result honestly, including skips', () => {
    setUseAuthValue({ migrationResult: successSummary })

    render(<GuestMigrationResult />)

    expect(screen.getByTestId('guest-migration-result')).toBeInTheDocument()
    expect(screen.getByText(/imported 3 records/i)).toBeInTheDocument()
    expect(screen.getByText(/skipped 1 record/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
  })

  it('can be dismissed after success', async () => {
    setUseAuthValue({ migrationResult: successSummary })

    render(<GuestMigrationResult />)
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))

    expect(dismissMigrationResult).toHaveBeenCalledTimes(1)
  })

  it('keeps the retry offer when the migration is not verified', () => {
    setUseAuthValue({ migrationResult: unverifiedSummary })

    render(<GuestMigrationResult />)

    expect(screen.getByTestId('guest-migration-failed')).toBeInTheDocument()
    expect(screen.getByText(/guest data is safe/i)).toBeInTheDocument()
    expect(screen.getByText(/reason: import verification failed/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
    expect(retryMigration).not.toHaveBeenCalled()
  })

  it('retries the migration on request', async () => {
    setUseAuthValue({ migrationResult: unverifiedSummary })
    retryMigration.mockResolvedValue(undefined)

    render(<GuestMigrationResult />)
    await userEvent.click(screen.getByRole('button', { name: /try again/i }))

    expect(retryMigration).toHaveBeenCalledTimes(1)
    expect(dismissMigrationResult).not.toHaveBeenCalled()
  })
})
