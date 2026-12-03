/**
 * Client for POST /api/assistant/ask (Phase 7).
 *
 * The response is validated with Zod BEFORE any result is displayed,
 * mirroring recipe-api.ts. The request body carries only the question and
 * prior conversation text: never UIDs, emails or private documents. The
 * Firebase ID token is sent when available so signed-in users get the
 * higher rate limit; guests send no Authorization header.
 */

import { z } from 'zod'
import type { User } from 'firebase/auth'

import type {
  AssistantAskSuccess,
  AssistantHistoryEntry,
  AssistantSource,
  ProposedLogFoodAction,
} from '@shared/assistant'

export interface AssistantAskInput {
  question: string
  history: AssistantHistoryEntry[]
}

export type AssistantAskResult =
  | { ok: true; data: AssistantAskSuccess }
  | { ok: false; error: string }

const proposedActionSchema = z.object({
  kind: z.literal('log-food'),
  foodId: z.string().min(1),
  displayName: z.string().min(1),
  quantity: z.number().positive(),
  unit: z.enum(['g', 'kg', 'ml', 'piece', 'cup', 'tbsp', 'tsp']),
  mealSlot: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
})

const responseSchema = z.object({
  answer: z.string().min(1),
  source: z.enum(['gemini', 'groq', 'faq-fallback']),
  followUps: z.array(z.string().min(1)).max(3),
  proposedAction: proposedActionSchema.nullable(),
  answeredAt: z.string().min(1),
})

/** Human-readable error for API error bodies. */
function describeApiError(body: unknown, status: number): string {
  if (
    typeof body === 'object' &&
    body !== null &&
    typeof (body as { error?: unknown }).error === 'object' &&
    (body as { error: { message?: unknown } }).error !== null
  ) {
    const message = (body as { error: { message?: unknown } }).error.message
    if (typeof message === 'string' && message.length > 0) {
      return message
    }
  }
  switch (status) {
    case 400:
      return 'That question could not be sent. Please rephrase it and try again.'
    case 401:
      return 'Your session could not be verified. Please sign in again.'
    case 429:
      return 'Too many questions right now. Please wait a little and try again.'
    case 503:
      return 'The assistant is temporarily unavailable. Please try again shortly.'
    default:
      return 'The assistant could not be reached. Please try again.'
  }
}

/** Get a fresh Firebase ID token for the authenticated rate bucket. */
async function getIdToken(user: User | null): Promise<string | null> {
  if (!user) {
    return null
  }
  try {
    return await user.getIdToken()
  } catch {
    return null
  }
}

/**
 * Ask the assistant a question.
 * Returns { ok: false, error } on network, validation or API errors.
 */
export async function askAssistant(
  input: AssistantAskInput,
  user: User | null,
): Promise<AssistantAskResult> {
  const idToken = await getIdToken(user)

  let response: Response
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (idToken) {
      headers.Authorization = `Bearer ${idToken}`
    }
    response = await fetch('/api/assistant/ask', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        question: input.question,
        history: input.history,
      }),
    })
  } catch {
    return {
      ok: false,
      error: 'The assistant could not be reached. Check your connection and try again.',
    }
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    return {
      ok: false,
      error: 'The assistant returned an unreadable response. Please try again.',
    }
  }

  if (!response.ok) {
    return { ok: false, error: describeApiError(body, response.status) }
  }

  const parsed = responseSchema.safeParse(body)
  if (!parsed.success) {
    return {
      ok: false,
      error: 'The assistant returned an unexpected response format. Please try again.',
    }
  }

  return { ok: true, data: parsed.data as AssistantAskSuccess }
}

/** Re-exported so the UI layer does not import server-only modules. */
export type { AssistantSource, ProposedLogFoodAction }
