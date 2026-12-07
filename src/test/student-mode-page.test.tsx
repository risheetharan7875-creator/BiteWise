import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import StudentModePage from '@/features/student-mode/student-mode-page'
import {
  loadStudentProfile,
  saveStudentProfile,
} from '@/services/student-profile-store'
import { loadRecipes } from '@/services/recipe-store'
import { loadMealPlan } from '@/services/meal-planner-service'
import { loadExpenses } from '@/services/budget-service'

vi.mock('@/auth/auth-context', () => ({
  useAuth: vi.fn(() => ({
    user: null,
    isGuest: true,
    guestData: null,
    refreshGuestData: vi.fn(),
  })),
}))

vi.mock('@/services/student-profile-store', () => ({
  loadStudentProfile: vi.fn(),
  saveStudentProfile: vi.fn(),
}))

vi.mock('@/services/recipe-store', () => ({
  loadRecipes: vi.fn(),
  saveRecipe: vi.fn(),
}))

vi.mock('@/services/meal-planner-service', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@/services/meal-planner-service')
  >()),
  loadMealPlan: vi.fn(),
  saveGeneratedMealPlan: vi.fn(),
}))

vi.mock('@/services/budget-service', () => ({
  loadExpenses: vi.fn(),
}))

vi.mock('@/services/meal-plan-api', () => ({
  requestMealPlanGeneration: vi.fn(),
}))

const permissionDenied = Object.assign(
  new Error('Missing or insufficient permissions.'),
  { code: 'permission-denied' },
)

function renderPage() {
  return render(
    <MemoryRouter>
      <StudentModePage />
    </MemoryRouter>,
  )
}

function mockLoads(overrides: Record<string, unknown> = {}) {
  const defaults: Record<string, unknown> = {
    loadStudentProfile: null,
    loadRecipes: [],
    loadMealPlan: null,
    loadExpenses: [],
    ...overrides,
  }
  vi.mocked(loadStudentProfile).mockResolvedValue(
    defaults.loadStudentProfile as never,
  )
  vi.mocked(loadRecipes).mockResolvedValue(defaults.loadRecipes as never)
  vi.mocked(loadMealPlan).mockResolvedValue(defaults.loadMealPlan as never)
  vi.mocked(loadExpenses).mockResolvedValue(defaults.loadExpenses as never)
}

beforeEach(() => {
  vi.clearAllMocks()
  mockLoads()
})

describe('StudentModePage data loading', () => {
  it('renders the page with no error when every load succeeds', async () => {
    renderPage()

    await waitFor(
      () => {
        expect(
          screen.getByRole('heading', { name: /student survival mode/i }),
        ).toBeInTheDocument()
      },
      { timeout: 5000 },
    )

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /save student profile/i }),
    ).toBeInTheDocument()
  })

  it('keeps the page usable and names the failing part when only the profile load fails', async () => {
    // Reproduces the Phase 6 production bug: a permission-denied on the
    // student profile path used to block the entire page behind
    // "Your student data could not be loaded. Please try again."
    mockLoads({ loadStudentProfile: Promise.reject(permissionDenied) })

    renderPage()

    const alert = await screen.findByRole('alert', {}, { timeout: 5000 })
    expect(alert.textContent).toContain('student profile could not be loaded')
    expect(alert.textContent).toContain('rest of the page is up to date')

    // The rest of the page still works: form present with defaults,
    // suggestions ranked from the fallback library.
    expect(
      screen.getByRole('button', { name: /save student profile/i }),
    ).toBeInTheDocument()
    await waitFor(
      () => {
        expect(
          screen.getByText(/generate my student week/i),
        ).toBeInTheDocument()
      },
      { timeout: 5000 },
    )
  })

  it('still saves the profile even when the profile load was denied', async () => {
    mockLoads({ loadStudentProfile: Promise.reject(permissionDenied) })
    vi.mocked(saveStudentProfile).mockResolvedValue({
      id: 'student',
      ownerId: '',
      preset: 'standard',
      customWeeklyBudget: 50,
      equipment: [],
      experience: 'beginner',
      maxCookTimeMinutes: 30,
      allergies: [],
      createdAt: '2026-12-03T00:00:00.000Z',
      updatedAt: '2026-12-03T00:00:00.000Z',
    })

    renderPage()
    await screen.findByRole('alert')

    await userEvent.click(
      screen.getByRole('button', { name: /save student profile/i }),
    )

    await waitFor(() => {
      expect(
        screen.getByText(/student profile saved/i),
      ).toBeInTheDocument()
    })
    expect(saveStudentProfile).toHaveBeenCalledTimes(1)
  })

  it('shows a save error when saving fails', async () => {
    vi.mocked(saveStudentProfile).mockRejectedValue(new Error('write failed'))

    renderPage()
    await screen.findByRole('button', { name: /save student profile/i })

    await userEvent.click(
      screen.getByRole('button', { name: /save student profile/i }),
    )

    const alert = await screen.findByRole('alert', {}, { timeout: 5000 })
    expect(alert.textContent).toContain(
      'The student profile could not be saved',
    )
  })

  it('shows the generic full error only when every load fails', async () => {
    mockLoads({
      loadStudentProfile: Promise.reject(new Error('boom')),
      loadRecipes: Promise.reject(new Error('boom')),
      loadMealPlan: Promise.reject(new Error('boom')),
      loadExpenses: Promise.reject(new Error('boom')),
    })

    renderPage()

    const alert = await screen.findByRole('alert', {}, { timeout: 5000 })
    expect(alert.textContent).toBe(
      'Your student data could not be loaded. Please try again.',
    )
  })
})
