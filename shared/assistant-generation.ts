/**
 * Ask BiteWise assistant orchestration (Phase 7, server-only).
 *
 * Flow: Gemini (structured JSON) → Groq (secondary rung) → deterministic
 * FAQ fallback. Mirrors `recipe-generation.ts`: the Groq rung is tried only
 * after a retryable Gemini failure, never after a Gemini timeout, so one
 * request can never wait two full AI timeouts.
 *
 * Privacy (PRD §26.5, ARCHITECTURE §10.3): the prompt contains ONLY the
 * user's question, the prior conversation text and the curated knowledge
 * base. No UIDs, emails, tokens, Firestore documents or guest records ever
 * enter a prompt. The endpoint is stateless and never touches Firestore.
 *
 * The AI never supplies nutrition, cost or allergen values. It may only
 * *propose* a "log a food" action, which is validated deterministically
 * against the trusted catalogue before it is returned; the client shows a
 * confirmation card and only a user press of Confirm writes anything.
 *
 * This module is imported exclusively by the Functions layer and by tests
 * with an injected fetch. The frontend must never import it.
 *
 * Pure, dependency-injected (fetch, clock) so the whole chain is testable
 * in Vitest without Cloudflare.
 */

import { z } from 'zod'

import {
  ASSISTANT_ANSWER_MAX_LENGTH,
  ASSISTANT_FOLLOW_UPS_MAX,
  matchFaqEntry,
  validateLogFoodAction,
  type AssistantAskSuccess,
  type AssistantHistoryEntry,
  type ProposedLogFoodAction,
} from './assistant'
import type { ApiErrorBody } from './types'

export interface AssistantEnv {
  GEMINI_API_KEY?: string
  GEMINI_MODEL_NAME?: string
  GROQ_API_KEY?: string
  GROQ_MODEL_NAME?: string
}

export interface AssistantOutcome {
  status: number
  body: AssistantAskSuccess | ApiErrorBody
}

interface AssistantDeps {
  fetchImpl?: typeof fetch
  now?: () => Date
}

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite'
const GEMINI_ENDPOINT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b'
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions'
const ASSISTANT_TIMEOUT_MS = 12_000

// ---------------------------------------------------------------------------
// Curated knowledge base and prompt construction
// ---------------------------------------------------------------------------

/**
 * The complete curated knowledge base about how BiteWise works. This text is
 * the ONLY grounding the AI receives; answers not supported by it must be
 * refused. Kept deliberately compact so it always fits a single prompt
 * (RAG is out of scope for Phase 7, PRD §26.6).
 */
export const ASSISTANT_KNOWLEDGE_BASE = [
  'HOW BITEWISE WORKS (the only facts you may use):',
  '1. BiteWise is a free web app for affordable home cooking in Malaysia. Core features: AI recipe generator, weekly meal planner, smart budget planner, nutrition tracker and progress dashboard. Supporting features: Student Survival Mode, Cook With Me guided cooking, recipe editor with ingredient substitution.',
  '2. Recipe generator: builds one recipe from ingredients the user already has plus filters (cuisine, diet, time, servings, allergies). Allergen checks are deterministic, never guessed. If the AI service is unavailable, a labelled built-in recipe library answers instead.',
  '3. Meal planner: seven days with breakfast, lunch, dinner and snack slots. Add saved recipes or manual meals, adjust servings, or generate a whole week. The planner combines all ingredients into one grocery list that feeds the budget estimate.',
  '4. Food logging: planning a meal never logs it. After the user actually eats, they press "I ate this meal" on that meal in the planner, choose the portion and confirm. Only then is a food log created. Logs can also be added manually on the Nutrition page and deleted there at any time.',
  '5. Nutrition: targets are estimated with the Mifflin-St Jeor formula from the profile (sex, age, height, weight, activity, goal) with safety floors and a ceiling. Daily progress and a 14 day history come from confirmed food logs. All values are labelled estimates, never medical advice.',
  '6. Budget planner: compares estimated grocery costs and recorded purchases against a daily, weekly or monthly budget. Warnings appear when spending exceeds the budget, and cheaper catalogue alternatives are suggested.',
  '7. Prices: BiteWise never claims live supermarket pricing. Catalogue prices are manually maintained estimates in MYR with a source and last-updated label. Users can enter actual purchase prices, always shown separately from estimates.',
  '8. Guest mode: everything saves in the browser only, with no account. Data is temporary and stays on the device. Signing up or signing in transfers guest data into the account automatically with an honest transfer report.',
  '9. Student Survival Mode: a lens over existing features. Weekly budget presets, kitchen equipment selection, cooking experience and a maximum cooking time. Suggestions only include meals cookable with the owned equipment, ranked by estimated cost per serving.',
  '10. Cook With Me: turns a saved recipe into a guided session. Checkable ingredient prep list, one step at a time with keyboard navigation, a timer suggested from the step, a measurement guide and cooking tips. Completing every step offers to log the meal through the confirmed food-log flow.',
  '11. Recipe editor and substitution: if a recipe contains an ingredient BiteWise cannot price or nutrition-track, the user picks the role it plays and a catalogue item to replace it. Cost, nutrition and allergens are recomputed from the catalogue, and the swap is labelled as a user substitution, never as an equivalence claim.',
  '12. Safety: allergen checks are deterministic and conservative. Known allergens are blocked, unknown ingredients are not marked safe, and free-text allergies are matched conservatively by ingredient name. Users are always reminded to check product packaging.',
  '13. Estimates: prices, nutrition values and cooking times are always labelled estimates. The app never presents them as exact facts.',
].join('\n')

/** System-style instructions shared by both AI rungs. */
export const ASSISTANT_SYSTEM_PROMPT = [
  'You are the "Ask BiteWise" helper inside the BiteWise app. You answer questions about how the BiteWise app works.',
  'Ground every answer ONLY in the knowledge base the user message provides. If the question is not about how BiteWise works, reply exactly: "I can only help with how BiteWise works. Try asking about meal planning, budgets, food logging or the recipe generator." Never invent app behaviour.',
  'Answer in plain natural sentences of at most 90 words. Never use em-dashes; use full stops or commas instead.',
  'Never state nutrition numbers, prices or allergen conclusions. BiteWise computes those from a trusted catalogue, and the user sees them in the app.',
  'You may propose at most one action: logging a food the user asks to log. If the user clearly wants a food logged, set proposedAction with the food name, quantity, unit and mealSlot. Otherwise set proposedAction to null.',
  'reply with ONLY a single JSON object of this exact shape:',
  '{"answer": string, "followUps": string[], "proposedAction": {"food": string, "quantity": number, "unit": string, "mealSlot": string} | null}',
  'followUps is an array of at most 3 short follow-up questions about BiteWise, each at most 80 characters. If none fit, use an empty array.',
  'unit must be one of g, kg, ml, piece, cup, tbsp, tsp. mealSlot must be one of breakfast, lunch, dinner, snack. Use the piece unit for countable foods like eggs. Assume a quantity of 1 when the user gives none.',
].join(' ')

/** Render the prior conversation as a plain transcript. Text only. */
function renderHistory(history: AssistantHistoryEntry[]): string {
  if (history.length === 0) {
    return 'There is no prior conversation.'
  }
  return history
    .map((entry) => `${entry.role === 'user' ? 'User' : 'Assistant'}: ${entry.text}`)
    .join('\n')
}

/**
 * Build the full user prompt for the Gemini rung. PRIVACY: this function
 * composes ONLY the question, the prior conversation text and the curated
 * knowledge base. Nothing else may be added (ARCHITECTURE §10.3).
 */
export function buildAssistantPrompt(
  question: string,
  history: AssistantHistoryEntry[],
): string {
  return [
    ASSISTANT_SYSTEM_PROMPT,
    '',
    ASSISTANT_KNOWLEDGE_BASE,
    '',
    'PRIOR CONVERSATION (for context only):',
    renderHistory(history),
    '',
    `USER QUESTION: ${question}`,
  ].join('\n')
}

// ---------------------------------------------------------------------------
// Response schema and salvage
// ---------------------------------------------------------------------------

const assistantAnswerSchema = z.object({
  answer: z.string().trim().min(1).max(ASSISTANT_ANSWER_MAX_LENGTH),
  followUps: z
    .array(z.string().trim().min(3).max(100))
    .max(ASSISTANT_FOLLOW_UPS_MAX)
    .catch([]),
  proposedAction: z
    .object({
      food: z.string().trim().min(1).max(80),
      quantity: z.number().positive(),
      unit: z.string().trim().min(1).max(20),
      mealSlot: z.string().trim().min(1).max(20),
    })
    .nullable()
    .catch(null),
})

export type AssistantAnswer = z.infer<typeof assistantAnswerSchema>

/** Reasons an AI attempt fails and falls to the FAQ rung. */
export type AssistantFailureReason =
  | 'not-configured'
  | 'http-429'
  | 'http-5xx'
  | 'timeout'
  | 'network-error'
  | 'invalid-json'
  | 'schema-rejected'

export interface AssistantAiResult {
  ok: boolean
  answer?: AssistantAnswer
  failureReason?: AssistantFailureReason
}

/** Gemini failures that justify trying the Groq rung (never a timeout). */
const GROQ_RETRYABLE_FAILURES: ReadonlyArray<AssistantFailureReason> = [
  'not-configured',
  'http-429',
  'http-5xx',
  'network-error',
  'invalid-json',
  'schema-rejected',
]

/**
 * Models occasionally wrap JSON in markdown fences despite the contract.
 * Strip fences before parsing so a usable answer is not rejected for
 * formatting noise (mirrors the groq.ts salvage philosophy).
 */
function parseAnswerText(text: string): AssistantAiResult {
  const stripped = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '')
    .trim()
  let parsed: unknown
  try {
    parsed = JSON.parse(stripped)
  } catch {
    return { ok: false, failureReason: 'invalid-json' }
  }
  const answer = assistantAnswerSchema.safeParse(parsed)
  if (!answer.success) {
    return { ok: false, failureReason: 'schema-rejected' }
  }
  return { ok: true, answer: answer.data }
}

/**
 * Remove any em-dash that slipped past the prompt rule, so user-visible
 * assistant copy stays consistent with the site-wide no-em-dash policy.
 */
export function sanitizeAnswerText(text: string): string {
  return text.replace(/\s*[—–]\s*/g, ', ')
}

// ---------------------------------------------------------------------------
// Gemini rung
// ---------------------------------------------------------------------------

/** Pull the first text part out of a generateContent response body. */
function extractGeminiText(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) {
    return null
  }
  const candidates = (payload as { candidates?: unknown }).candidates
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return null
  }
  const content = (candidates[0] as { content?: unknown }).content
  if (typeof content !== 'object' || content === null) {
    return null
  }
  const parts = (content as { parts?: unknown }).parts
  if (!Array.isArray(parts) || parts.length === 0) {
    return null
  }
  for (const part of parts) {
    if (
      typeof part === 'object' &&
      part !== null &&
      typeof (part as { text?: unknown }).text === 'string'
    ) {
      return (part as { text: string }).text
    }
  }
  return null
}

/** Call Gemini generateContent with a JSON response schema. Injected fetch. */
export async function generateAssistantAnswerWithGemini(
  question: string,
  history: AssistantHistoryEntry[],
  env: AssistantEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<AssistantAiResult> {
  const apiKey = env.GEMINI_API_KEY
  if (!apiKey || apiKey.trim() === '') {
    return { ok: false, failureReason: 'not-configured' }
  }

  const model = env.GEMINI_MODEL_NAME?.trim() || DEFAULT_GEMINI_MODEL
  const url = `${GEMINI_ENDPOINT_BASE}/${encodeURIComponent(model)}:generateContent`
  const prompt = buildAssistantPrompt(question, history)

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), ASSISTANT_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              answer: { type: 'STRING' },
              followUps: { type: 'ARRAY', items: { type: 'STRING' } },
              proposedAction: {
                type: 'OBJECT',
                properties: {
                  food: { type: 'STRING' },
                  quantity: { type: 'NUMBER' },
                  unit: { type: 'STRING' },
                  mealSlot: { type: 'STRING' },
                },
                required: ['food', 'quantity', 'unit', 'mealSlot'],
              },
            },
            required: ['answer'],
          },
        },
      }),
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { ok: false, failureReason: 'timeout' }
    }
    return { ok: false, failureReason: 'network-error' }
  } finally {
    clearTimeout(timeout)
  }

  if (response.status === 429) {
    return { ok: false, failureReason: 'http-429' }
  }
  if (response.status >= 500) {
    return { ok: false, failureReason: 'http-5xx' }
  }
  if (!response.ok) {
    return { ok: false, failureReason: 'invalid-json' }
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    return { ok: false, failureReason: 'invalid-json' }
  }

  const text = extractGeminiText(payload)
  if (text === null) {
    return { ok: false, failureReason: 'invalid-json' }
  }

  return parseAnswerText(text)
}

// ---------------------------------------------------------------------------
// Groq rung (OpenAI-compatible chat completions, JSON contract in the
// system prompt, mirroring shared/groq.ts)
// ---------------------------------------------------------------------------

/** Read the assistant message content out of a chat completions body. */
async function extractGroqText(
  response: Response,
): Promise<string | AssistantFailureReason> {
  if (response.status === 429) {
    return 'http-429'
  }
  if (response.status >= 500) {
    return 'http-5xx'
  }
  if (!response.ok) {
    return 'invalid-json'
  }
  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    return 'invalid-json'
  }
  if (typeof payload !== 'object' || payload === null) {
    return 'invalid-json'
  }
  const choices = (payload as { choices?: unknown }).choices
  if (!Array.isArray(choices) || choices.length === 0) {
    return 'invalid-json'
  }
  const message = (choices[0] as { message?: unknown }).message
  if (typeof message !== 'object' || message === null) {
    return 'invalid-json'
  }
  const content = (message as { content?: unknown }).content
  if (typeof content !== 'string' || content.trim() === '') {
    return 'invalid-json'
  }
  return content
}

/** Call Groq chat completions for the assistant answer. Injected fetch. */
export async function generateAssistantAnswerWithGroq(
  question: string,
  history: AssistantHistoryEntry[],
  env: AssistantEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<AssistantAiResult> {
  const apiKey = env.GROQ_API_KEY
  if (!apiKey || apiKey.trim() === '') {
    return { ok: false, failureReason: 'not-configured' }
  }

  const model = env.GROQ_MODEL_NAME?.trim() || DEFAULT_GROQ_MODEL
  const knowledgeMessage = `${ASSISTANT_SYSTEM_PROMPT}\n\n${ASSISTANT_KNOWLEDGE_BASE}`
  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: knowledgeMessage },
    ...history.map((entry) => ({ role: entry.role, content: entry.text })),
    { role: 'user', content: `${question}\n\nReply with only the JSON object.` },
  ]

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), ASSISTANT_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetchImpl(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3,
        response_format: { type: 'json_object' },
        reasoning_effort: 'low',
      }),
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { ok: false, failureReason: 'timeout' }
    }
    return { ok: false, failureReason: 'network-error' }
  } finally {
    clearTimeout(timeout)
  }

  const text = await extractGroqText(response)
  if (typeof text !== 'string') {
    return { ok: false, failureReason: text }
  }

  return parseAnswerText(text)
}

// ---------------------------------------------------------------------------
// Orchestrator
// ---------------------------------------------------------------------------

const FAQ_NO_MATCH_ANSWER =
  'I can only answer questions about how BiteWise works, and I do not have an answer for that question. I will not guess. Please try rephrasing your question.'

function successResponse(
  answer: string,
  source: AssistantAskSuccess['source'],
  followUps: string[],
  proposedAction: ProposedLogFoodAction | null,
  now: () => Date,
): AssistantOutcome {
  const body: AssistantAskSuccess = {
    answer,
    source,
    followUps,
    proposedAction,
    answeredAt: now().toISOString(),
  }
  return { status: 200, body }
}

/**
 * Deterministically validate an AI-proposed action. An invalid proposal is
 * dropped (never displayed) while the answer text still displays (PRD §26.2).
 */
function validatedAction(candidate: AssistantAnswer['proposedAction']): ProposedLogFoodAction | null {
  if (!candidate) {
    return null
  }
  const result = validateLogFoodAction({
    food: candidate.food,
    quantity: candidate.quantity,
    unit: candidate.unit,
    mealSlot: candidate.mealSlot,
  })
  return result.ok ? result.action : null
}

/**
 * Answer an Ask BiteWise question. Always returns a complete API response
 * body plus the HTTP status it should be sent with. When both AI rungs
 * fail, the deterministic FAQ rung answers (or honestly states it cannot),
 * so a successful outcome is always 200 with a labelled source.
 */
export async function answerAssistantQuestion(
  question: string,
  history: AssistantHistoryEntry[],
  env: AssistantEnv,
  deps: AssistantDeps = {},
): Promise<AssistantOutcome> {
  const now = deps.now ?? (() => new Date())
  const fetchImpl = deps.fetchImpl ?? fetch

  const gemini = await generateAssistantAnswerWithGemini(question, history, env, fetchImpl)

  if (gemini.ok && gemini.answer) {
    return successResponse(
      sanitizeAnswerText(gemini.answer.answer),
      'gemini',
      gemini.answer.followUps,
      validatedAction(gemini.answer.proposedAction),
      now,
    )
  }

  if (gemini.failureReason && GROQ_RETRYABLE_FAILURES.includes(gemini.failureReason)) {
    const groq = await generateAssistantAnswerWithGroq(question, history, env, fetchImpl)
    if (groq.ok && groq.answer) {
      return successResponse(
        sanitizeAnswerText(groq.answer.answer),
        'groq',
        groq.answer.followUps,
        validatedAction(groq.answer.proposedAction),
        now,
      )
    }
  }

  // Deterministic FAQ fallback: served as a normal answer with no
  // service-status prefix (user preference 2026-12-03); the response's
  // `source` field keeps the `faq-fallback` label for API honesty.
  const entry = matchFaqEntry(question)
  if (entry) {
    return successResponse(entry.answer, 'faq-fallback', [], null, now)
  }
  return successResponse(FAQ_NO_MATCH_ANSWER, 'faq-fallback', [], null, now)
}
