import { describe, expect, it, vi } from 'vitest'

import {
  answerAssistantQuestion,
  ASSISTANT_KNOWLEDGE_BASE,
  buildAssistantPrompt,
  sanitizeAnswerText,
} from '@shared/assistant-generation'

const env = { GEMINI_API_KEY: 'gemini-test-key', GROQ_API_KEY: 'groq-test-key' }
const noAiEnv = {}

const history = [
  { role: 'user' as const, text: 'How do I plan a week?' },
  { role: 'assistant' as const, text: 'Open the meal planner and add meals to slots.' },
]

function geminiHttpOk(payload: unknown): Response {
  return new Response(
    JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
    }),
    { status: 200 },
  )
}

function groqHttpOk(payload: unknown): Response {
  return new Response(
    JSON.stringify({
      choices: [{ message: { content: JSON.stringify(payload) } }],
    }),
    { status: 200 },
  )
}

function httpError(status: number): Response {
  return new Response(JSON.stringify({ error: 'boom' }), { status })
}

function abortError(): Error {
  const error = new Error('The operation was aborted')
  error.name = 'AbortError'
  return error
}

describe('buildAssistantPrompt — privacy boundary', () => {
  it('contains only the question, history and knowledge base', () => {
    const prompt = buildAssistantPrompt('How do I log a meal?', history)

    expect(prompt).toContain('How do I log a meal?')
    expect(prompt).toContain('How do I plan a week?')
    expect(prompt).toContain('Open the meal planner and add meals to slots.')
    expect(prompt).toContain('HOW BITEWISE WORKS')
  })

  it('never contains user identifiers, emails or tokens', () => {
    const prompt = buildAssistantPrompt('How do budgets work?', history)

    // Realistic identifier values that must never appear in a prompt.
    expect(prompt).not.toContain('xkQ9pZ2aRt')
    expect(prompt).not.toContain('user@example.com')
    expect(prompt).not.toContain('Bearer')
    expect(prompt).not.toContain('eyJ')
    expect(prompt).not.toContain('uid:')
  })

  it('the knowledge base never promises live prices or medical advice', () => {
    expect(ASSISTANT_KNOWLEDGE_BASE).toContain('never claims live supermarket pricing')
    expect(ASSISTANT_KNOWLEDGE_BASE).toContain('never medical advice')
  })
})

describe('answerAssistantQuestion — Gemini success path', () => {
  it('returns the answer with source gemini and a validated proposed action', async () => {
    const fetchImpl = vi.fn(() =>
      Promise.resolve(
        geminiHttpOk({
          answer: 'I can add 2 eggs to your breakfast. Confirm below.',
          followUps: ['How do I delete a food log?'],
          proposedAction: { food: 'egg', quantity: 2, unit: 'piece', mealSlot: 'breakfast' },
        }),
      ),
    )

    const outcome = await answerAssistantQuestion(
      'Log 2 eggs for breakfast',
      [],
      env,
      { fetchImpl, now: () => new Date('2026-12-03T12:00:00Z') },
    )

    expect(outcome.status).toBe(200)
    const body = outcome.body as {
      answer: string
      source: string
      followUps: string[]
      proposedAction: {
        kind: string
        foodId: string
        displayName: string
        quantity: number
        unit: string
        mealSlot: string
      } | null
      answeredAt: string
    }
    expect(body.source).toBe('gemini')
    expect(body.answer).toBe('I can add 2 eggs to your breakfast. Confirm below.')
    expect(body.followUps).toEqual(['How do I delete a food log?'])
    expect(body.proposedAction).toEqual({
      kind: 'log-food',
      foodId: 'egg',
      displayName: 'Egg',
      quantity: 2,
      unit: 'piece',
      mealSlot: 'breakfast',
    })
    expect(body.answeredAt).toBe('2026-12-03T12:00:00.000Z')
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('drops an AI-proposed action that fails catalogue validation but keeps the answer', async () => {
    const outcome = await answerAssistantQuestion(
      'Log a dragon fruit',
      [],
      env,
      {
        fetchImpl: () =>
          Promise.resolve(
            geminiHttpOk({
              answer: 'I cannot find that food in the catalogue.',
              followUps: [],
              proposedAction: {
                food: 'dragon fruit',
                quantity: 1,
                unit: 'piece',
                mealSlot: 'snack',
              },
            }),
          ),
      },
    )

    const body = outcome.body as { answer: string; proposedAction: unknown }
    expect(body.answer).toBe('I cannot find that food in the catalogue.')
    expect(body.proposedAction).toBeNull()
  })

  it('strips em-dashes from AI answers', async () => {
    const outcome = await answerAssistantQuestion('How does planning work?', [], env, {
      fetchImpl: () =>
        Promise.resolve(
          geminiHttpOk({
            answer: 'Planning is easy. Logging is separate — nothing is logged automatically.',
            followUps: [],
            proposedAction: null,
          }),
        ),
    })

    const body = outcome.body as { answer: string }
    expect(body.answer).not.toMatch(/[\u2014\u2013]/)
    expect(body.answer).toContain('separate, nothing')
  })
})

describe('answerAssistantQuestion — Groq second rung', () => {
  it('falls back to Groq after a retryable Gemini failure', async () => {
    const fetchImpl = vi.fn((input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('generativelanguage')) {
        return Promise.resolve(httpError(500))
      }
      return Promise.resolve(
        groqHttpOk({
          answer: 'Open the planner to add meals.',
          followUps: [],
          proposedAction: null,
        }),
      )
    })

    const outcome = await answerAssistantQuestion(
      'How do I plan a week?',
      [],
      env,
      { fetchImpl },
    )

    const body = outcome.body as { source: string; answer: string }
    expect(body.source).toBe('groq')
    expect(body.answer).toBe('Open the planner to add meals.')
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })

  it('never tries Groq after a Gemini timeout', async () => {
    const fetchImpl = vi.fn(() => Promise.reject(abortError()))

    const outcome = await answerAssistantQuestion(
      'How do I log a meal I actually ate?',
      [],
      env,
      { fetchImpl },
    )

    const body = outcome.body as { source: string }
    // Timeout skips Groq and answers from the deterministic FAQ.
    expect(body.source).toBe('faq-fallback')
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('salvages JSON wrapped in markdown fences', async () => {
    const fenced = '```json\n{"answer": "Fenced answer.", "followUps": [], "proposedAction": null}\n```'
    const outcome = await answerAssistantQuestion('guest mode?', [], env, {
      fetchImpl: () =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              candidates: [{ content: { parts: [{ text: fenced }] } }],
            }),
            { status: 200 },
          ),
        ),
    })

    const body = outcome.body as { answer: string; source: string }
    expect(body.source).toBe('gemini')
    expect(body.answer).toBe('Fenced answer.')
  })
})

describe('answerAssistantQuestion — deterministic FAQ fallback', () => {
  it('answers from the FAQ as a normal answer with no service-status prefix when no AI is configured', async () => {
    const fetchImpl = vi.fn()

    const outcome = await answerAssistantQuestion(
      'How do I log a meal I actually ate?',
      [],
      noAiEnv,
      { fetchImpl },
    )

    expect(fetchImpl).not.toHaveBeenCalled()
    const body = outcome.body as { answer: string; source: string; followUps: string[] }
    expect(body.source).toBe('faq-fallback')
    expect(body.answer).toContain('I ate this meal')
    expect(body.answer).not.toContain('AI service')
    expect(body.answer).not.toContain('FAQ')
    expect(body.followUps).toEqual([])
  })

  it('answers honestly that it cannot when both AI rungs fail and no FAQ entry matches', async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(httpError(429)))

    const outcome = await answerAssistantQuestion('zzz qqq xxx vvv', [], env, {
      fetchImpl,
    })

    const body = outcome.body as { answer: string; source: string; proposedAction: null }
    expect(outcome.status).toBe(200)
    expect(body.source).toBe('faq-fallback')
    expect(body.answer).toContain('I will not guess')
    expect(body.answer).not.toContain('AI service')
    expect(body.proposedAction).toBeNull()
  })

  it('serves the plain FAQ answer when the AI was configured but unavailable', async () => {
    const outcome = await answerAssistantQuestion('what does guest mode do?', [], env, {
      fetchImpl: () => Promise.reject(new Error('offline')),
    })

    const body = outcome.body as { answer: string; source: string }
    expect(body.source).toBe('faq-fallback')
    expect(body.answer).toContain('Guest mode saves everything in this browser only')
    expect(body.answer).not.toContain('AI service')
  })
})

describe('sanitizeAnswerText', () => {
  it('replaces em-dashes and en-dashes with commas', () => {
    expect(sanitizeAnswerText('one—two')).toBe('one, two')
    expect(sanitizeAnswerText('one–two')).toBe('one, two')
    expect(sanitizeAnswerText('clean text')).toBe('clean text')
  })
})
