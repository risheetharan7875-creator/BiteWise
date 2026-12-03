import { answerAssistantQuestion } from '../../../shared/assistant-generation'
import { verifyFirebaseToken } from '../../../shared/firebase-jwt'
import {
  checkRateLimit,
  errorResponse,
  extractBearerToken,
  hasJsonContentType,
  isAllowedOrigin,
  jsonResponse,
  MAX_BODY_BYTES,
  RATE_LIMITS,
  type RouteEnv,
} from '../../../shared/http'
import {
  assistantAskRequestSchema,
  toFieldDetails,
} from '../../../shared/request-schema'

interface FunctionContext {
  request: Request
  env: RouteEnv
}

const FIREBASE_PROJECT_ID_DEFAULT = 'bitewise-b88f5'

/**
 * POST /api/assistant/ask (Phase 7, PRD §26, API_SPEC §25).
 *
 * Ask BiteWise Q&A endpoint. Guests may call with stricter rate limits; a
 * present Authorization header MUST contain a valid Firebase ID token.
 *
 * PRIVACY: the request body carries only the question and prior
 * conversation text. The prompt adds the curated knowledge base and nothing
 * else (ARCHITECTURE §10.3). This endpoint never reads or writes Firestore
 * and never executes the proposed action; the client confirms and executes
 * through the existing nutrition service.
 */
export const onRequestPost = async (context: FunctionContext) => {
  const { request, env } = context

  if (!isAllowedOrigin(request)) {
    return errorResponse(403, 'FORBIDDEN', 'Origin not allowed.')
  }

  if (!hasJsonContentType(request)) {
    return errorResponse(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'A JSON request body with Content-Type application/json is required.',
    )
  }

  const contentLength = Number(request.headers.get('Content-Length') ?? '0')
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return errorResponse(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.')
  }

  let rawBody: string
  try {
    rawBody = await request.text()
  } catch {
    return errorResponse(400, 'INVALID_REQUEST', 'Request body could not be read.')
  }

  if (rawBody.length > MAX_BODY_BYTES) {
    return errorResponse(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.')
  }

  let parsedBody: unknown
  try {
    parsedBody = JSON.parse(rawBody)
  } catch {
    return errorResponse(400, 'INVALID_REQUEST', 'Request body is not valid JSON.')
  }

  const validation = assistantAskRequestSchema.safeParse(parsedBody)
  if (!validation.success) {
    return errorResponse(400, 'INVALID_REQUEST', 'The request body is invalid.', toFieldDetails(validation.error))
  }

  // Optional authentication.
  const bearerToken = extractBearerToken(request)
  let rateKey: string
  let rateLimit: number

  if (bearerToken !== null) {
    const verification = await verifyFirebaseToken(
      bearerToken,
      env.FIREBASE_PROJECT_ID ?? FIREBASE_PROJECT_ID_DEFAULT,
    )
    if (verification.status === 'invalid') {
      return errorResponse(401, 'UNAUTHORIZED', 'The provided token is invalid or expired.')
    }
    if (verification.status === 'unavailable') {
      return errorResponse(
        503,
        'SERVICE_UNAVAILABLE',
        'Authentication could not be verified right now. Please retry shortly.',
      )
    }
    rateKey = `uid:${verification.uid}`
    rateLimit = RATE_LIMITS.authenticatedAssistantPerHour
  } else {
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    rateKey = `ip:${ip}`
    rateLimit = RATE_LIMITS.guestAssistantPerHour
  }

  // Best-effort per-isolate rate limiting (documented in docs/API_SPEC.md).
  const rate = checkRateLimit(rateKey, rateLimit, RATE_LIMITS.windowMs, Date.now())
  if (!rate.allowed) {
    const body = JSON.stringify({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many assistant questions. Please try again later.',
        details: [],
      },
    })
    return new Response(body, {
      status: 429,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Retry-After': String(rate.retryAfterSeconds ?? 60),
      },
    })
  }

  const outcome = await answerAssistantQuestion(
    validation.data.question,
    validation.data.history,
    env,
  )
  return jsonResponse(outcome.status, outcome.body)
}

/** Non-POST methods get an explicit 405 with the standard error shape. */
export const onRequest = async (context: FunctionContext) => {
  if (!isAllowedOrigin(context.request)) {
    return errorResponse(403, 'FORBIDDEN', 'Origin not allowed.')
  }
  return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Use POST for this endpoint.')
}
