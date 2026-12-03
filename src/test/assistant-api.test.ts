import { afterEach, describe, expect, it, vi } from 'vitest'

import { askAssistant } from '@/services/assistant-api'

const validBody = {
  answer: 'Press "I ate this meal" on the meal, then confirm.',
  source: 'gemini',
  followUps: ['How do I delete a food log?'],
  proposedAction: {
    kind: 'log-food',
    foodId: 'egg',
    displayName: 'Egg',
    quantity: 2,
    unit: 'piece',
    mealSlot: 'breakfast',
  },
  answeredAt: '2026-12-03T12:00:00.000Z',
}

const input = { question: 'How do I log a meal?', history: [] }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('askAssistant', () => {
  it('returns the validated answer for a valid response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify(validBody), { status: 200 }))),
    )

    const result = await askAssistant(input, null)

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.source).toBe('gemini')
      expect(result.data.answer).toContain('I ate this meal')
      expect(result.data.proposedAction?.foodId).toBe('egg')
      expect(result.data.answeredAt).toBe('2026-12-03T12:00:00.000Z')
    }
  })

  it('accepts every valid source label including the FAQ fallback', async () => {
    for (const source of ['gemini', 'groq', 'faq-fallback'] as const) {
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve(
            new Response(
              JSON.stringify({ ...validBody, source, proposedAction: null, followUps: [] }),
              { status: 200 },
            ),
          ),
        ),
      )

      const result = await askAssistant(input, null)
      expect(result.ok && result.data.source).toBe(source)
    }
  })

  it('rejects an unknown source label before display', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(new Response(JSON.stringify({ ...validBody, source: 'chatgpt' }), { status: 200 })),
      ),
    )

    const result = await askAssistant(input, null)
    expect(result.ok).toBe(false)
  })

  it('rejects a malformed proposed action', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              ...validBody,
              proposedAction: { kind: 'log-food', foodId: '', quantity: -1 },
            }),
            { status: 200 },
          ),
        ),
      ),
    )

    const result = await askAssistant(input, null)
    expect(result.ok).toBe(false)
  })

  it('surfaces API error messages with status mapping', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              error: { code: 'RATE_LIMITED', message: 'Too many assistant questions.', details: [] },
            }),
            { status: 429 },
          ),
        ),
      ),
    )

    const result = await askAssistant(input, null)
    expect(result.ok).toBe(false)
    expect(!result.ok && result.error).toBe('Too many assistant questions.')
  })

  it('maps unexplained error statuses to honest sentences', async () => {
    for (const [status, fragment] of [
      [400, 'could not be sent'],
      [401, 'session could not be verified'],
      [429, 'Too many questions'],
      [503, 'temporarily unavailable'],
    ] as const) {
      vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.resolve(new Response(JSON.stringify({}), { status }))),
      )

      const result = await askAssistant(input, null)
      expect(result.ok).toBe(false)
      expect(!result.ok && result.error).toContain(fragment)
    }
  })

  it('handles network failures gracefully', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))))

    const result = await askAssistant(input, null)
    expect(result.ok).toBe(false)
    expect(!result.ok && result.error).toContain('could not be reached')
  })

  it('sends no Authorization header for guests', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ ...validBody, proposedAction: null }), { status: 200 })),
    )
    vi.stubGlobal('fetch', fetchMock)

    await askAssistant(input, null)

    const init = (fetchMock as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as {
      headers: Record<string, string>
    }
    expect(init.headers.Authorization).toBeUndefined()
    expect(init.headers['Content-Type']).toBe('application/json')
  })

  it('sends the Firebase bearer token for signed-in users', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ ...validBody, proposedAction: null }), { status: 200 })),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = { getIdToken: () => Promise.resolve('id-token-123') } as never

    await askAssistant(input, user)

    const init = (fetchMock as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as {
      headers: Record<string, string>
    }
    expect(init.headers.Authorization).toBe('Bearer id-token-123')
  })

  it('sends only the question and history text in the body', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ ...validBody, proposedAction: null }), { status: 200 })),
    )
    vi.stubGlobal('fetch', fetchMock)

    await askAssistant(
      { question: 'How does the budget work?', history: [{ role: 'user', text: 'hi there' }] },
      null,
    )

    const init = (fetchMock as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as {
      body: string
    }
    expect(JSON.parse(init.body)).toEqual({
      question: 'How does the budget work?',
      history: [{ role: 'user', text: 'hi there' }],
    })
  })
})
