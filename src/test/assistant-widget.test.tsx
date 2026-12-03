import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppShell } from '@/components/layout/app-shell'
import { AssistantWidget } from '@/features/assistant/assistant-widget'

const { askAssistantMock, logManualFoodMock } = vi.hoisted(() => ({
  askAssistantMock: vi.fn(),
  logManualFoodMock: vi.fn(),
}))

vi.mock('@/auth/auth-context', () => ({
  useAuth: () => ({ user: null, guestData: null, logout: vi.fn() }),
}))

vi.mock('@/services/assistant-api', () => ({
  askAssistant: askAssistantMock,
}))

vi.mock('@/services/nutrition-service', () => ({
  logManualFood: logManualFoodMock,
}))

const validAnswer = {
  answer: 'Press "I ate this meal" on that meal, then confirm.',
  source: 'gemini',
  followUps: [],
  proposedAction: null,
  answeredAt: '2026-12-03T12:00:00.000Z',
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

beforeEach(() => {
  askAssistantMock.mockReset()
  logManualFoodMock.mockReset()
})

function openPanel() {
  render(<AssistantWidget />)
  fireEvent.click(screen.getByRole('button', { name: 'Ask BiteWise' }))
  return screen.getByRole('dialog', { name: 'Ask BiteWise assistant' })
}

describe('AssistantWidget — floating button and panel shell', () => {
  it('renders the floating Ask BiteWise button, not the panel', () => {
    render(<AssistantWidget />)

    expect(screen.getByRole('button', { name: 'Ask BiteWise' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens a labelled dialog and closes it via the close button', () => {
    render(<AssistantWidget />)

    fireEvent.click(screen.getByRole('button', { name: 'Ask BiteWise' }))
    expect(screen.getByRole('dialog', { name: 'Ask BiteWise assistant' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Close assistant' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes the panel with the Escape key, mirroring the mobile drawer', () => {
    openPanel()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('renders the desktop floating-card classes only at lg, a bottom sheet below', () => {
    const panel = openPanel()

    // Mobile (below lg): full-width bottom sheet with rounded top corners.
    expect(panel.className).toContain('rounded-t-xl')
    expect(panel.className).toContain('bottom-0')
    // Desktop (lg and up): fixed 380px card, 560px tall, clamped, rounded-xl.
    expect(panel.className).toContain('lg:w-[380px]')
    expect(panel.className).toContain('lg:h-[560px]')
    expect(panel.className).toContain('lg:rounded-xl')
    expect(panel.className).toContain('lg:max-h-[calc(100dvh-2rem)]')
  })

  it('shows the persistent honesty disclaimer', () => {
    openPanel()

    expect(
      screen.getByText(/Prices and nutrition values are always labelled estimates/u),
    ).toBeInTheDocument()
  })

  it('hides the floating button while the panel is open', () => {
    openPanel()

    const button = screen.getByRole('button', { name: 'Ask BiteWise' })
    expect(button.className).toContain('invisible')
  })

  it('renders inside the app shell so it is available on every app page', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<p>dashboard-content</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: 'Ask BiteWise' })).toBeInTheDocument()
    expect(screen.getByText('dashboard-content')).toBeInTheDocument()
  })
})

describe('AssistantWidget — asking questions', () => {
  it('shows the suggested starter questions and asks one on tap', async () => {
    askAssistantMock.mockResolvedValue({ ok: true, data: validAnswer })
    openPanel()

    const chip = screen.getByRole('button', { name: 'How do I log a meal I actually ate?' })
    fireEvent.click(chip)

    await waitFor(() => {
      expect(askAssistantMock).toHaveBeenCalledTimes(1)
    })
    expect(askAssistantMock).toHaveBeenCalledWith(
      { question: 'How do I log a meal I actually ate?', history: [] },
      null,
    )
    await waitFor(() => {
      expect(screen.getByText(validAnswer.answer)).toBeInTheDocument()
    })
  })

  it('submits a typed question with Enter and keeps the conversation', async () => {
    askAssistantMock.mockResolvedValue({ ok: true, data: validAnswer })
    openPanel()

    fireEvent.change(screen.getByLabelText('Ask a question'), {
      target: { value: 'What is guest mode?' },
    })
    fireEvent.submit(screen.getByLabelText('Ask a question').closest('form') as HTMLFormElement)

    await waitFor(() => {
      expect(screen.getByText(validAnswer.answer)).toBeInTheDocument()
    })
    expect(screen.getByText('What is guest mode?')).toBeInTheDocument()

    // A second question carries the prior turns as history (text only).
    fireEvent.change(screen.getByLabelText('Ask a question'), {
      target: { value: 'And how do budgets warn me?' },
    })
    fireEvent.submit(screen.getByLabelText('Ask a question').closest('form') as HTMLFormElement)

    await waitFor(() => {
      expect(askAssistantMock).toHaveBeenCalledTimes(2)
    })
    expect(askAssistantMock).toHaveBeenLastCalledWith(
      {
        question: 'And how do budgets warn me?',
        history: [
          { role: 'user', text: 'What is guest mode?' },
          { role: 'assistant', text: validAnswer.answer },
        ],
      },
      null,
    )
  })

  it('shows an honest alert when the API call fails', async () => {
    askAssistantMock.mockResolvedValue({
      ok: false,
      error: 'The assistant could not be reached. Check your connection and try again.',
    })
    openPanel()

    fireEvent.change(screen.getByLabelText('Ask a question'), {
      target: { value: 'What is guest mode?' },
    })
    fireEvent.submit(screen.getByLabelText('Ask a question').closest('form') as HTMLFormElement)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('could not be reached')
    })
  })

  it('clears the conversation with the Clear button', async () => {
    askAssistantMock.mockResolvedValue({ ok: true, data: validAnswer })
    openPanel()

    fireEvent.click(screen.getByRole('button', { name: 'How do I log a meal I actually ate?' }))
    await waitFor(() => {
      expect(screen.getByText(validAnswer.answer)).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Clear conversation' }))
    expect(screen.queryByText(validAnswer.answer)).not.toBeInTheDocument()
  })
})

describe('AssistantWidget — confirmation-gated log-a-food action', () => {
  const proposedAnswer = {
    answer: 'I can add 2 eggs to your breakfast. Check the details and confirm below.',
    source: 'gemini',
    followUps: [],
    proposedAction: {
      kind: 'log-food' as const,
      foodId: 'egg',
      displayName: 'Egg',
      quantity: 2,
      unit: 'piece' as const,
      mealSlot: 'breakfast' as const,
    },
    answeredAt: '2026-12-03T12:00:00.000Z',
  }

  async function askForAction() {
    askAssistantMock.mockResolvedValue({ ok: true, data: proposedAnswer })
    openPanel()

    fireEvent.change(screen.getByLabelText('Ask a question'), {
      target: { value: 'Log 2 eggs for my breakfast' },
    })
    fireEvent.submit(screen.getByLabelText('Ask a question').closest('form') as HTMLFormElement)

    await waitFor(() => {
      expect(screen.getByText(/Nothing is saved until you confirm/u)).toBeInTheDocument()
    })
  }

  it('shows the warning confirmation card with catalogue-computed nutrition', async () => {
    await askForAction()

    const card = screen.getByTestId('assistant-action-card')
    expect(card).toHaveTextContent('Egg (2 piece)')
    expect(card).toHaveTextContent('breakfast')
    expect(card).toHaveTextContent(/kcal/u)
    expect(card).toHaveTextContent('never by the AI')
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
  })

  it('logs the food through the existing service only after Confirm', async () => {
    logManualFoodMock.mockResolvedValue({ status: 'created', log: { id: 'log-1' } })
    await askForAction()

    expect(logManualFoodMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => {
      expect(logManualFoodMock).toHaveBeenCalledTimes(1)
    })
    expect(logManualFoodMock).toHaveBeenCalledWith(
      { user: null, guestData: null },
      {
        date: todayIso(),
        mealSlot: 'breakfast',
        foodId: 'egg',
        quantity: 2,
        unit: 'piece',
      },
    )
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Logged for today')
    })
  })

  it('writes nothing when the user cancels', async () => {
    await askForAction()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(logManualFoodMock).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Confirm' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument()
  })

  it('reports an honest failure when the service cannot log the food', async () => {
    logManualFoodMock.mockResolvedValue({ status: 'unknown-food', log: null })
    await askForAction()

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('nothing was saved')
    })
  })
})
