/**
 * HTTP helpers for the Cloudflare Pages Functions.
 * Pure so tests can exercise them without the Workers runtime.
 */

import type { ApiErrorBody, ErrorDetail } from './types'

export const MAX_BODY_BYTES = 16 * 1024

export interface RouteEnv {
  GEMINI_API_KEY?: string
  GEMINI_MODEL_NAME?: string
  GROQ_API_KEY?: string
  GROQ_MODEL_NAME?: string
  FIREBASE_PROJECT_ID?: string
}

const JSON_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
}

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS })
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  details: ErrorDetail[] = [],
): Response {
  const body: ApiErrorBody = { error: { code, message, details } }
  return jsonResponse(status, body)
}

/** Deviation guard: only JSON bodies are accepted on POST routes. */
export function hasJsonContentType(request: Request): boolean {
  const contentType = request.headers.get('Content-Type') ?? ''
  return contentType.toLowerCase().startsWith('application/json')
}

/**
 * Same-origin enforcement. The SPA and the Functions share the same
 * Cloudflare Pages origin, so cross-origin browser requests are rejected.
 * Local Vite dev uses a same-origin proxy, so it stays unaffected.
 */
export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin')
  if (!origin) {
    // Non-browser clients (curl, server-to-server) send no Origin.
    return true
  }
  try {
    const originUrl = new URL(origin)
    const requestUrl = new URL(request.url)
    if (originUrl.host === requestUrl.host) {
      return true
    }
    // Local development servers.
    const host = originUrl.hostname
    if (
      (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') &&
      (originUrl.protocol === 'http:' || originUrl.protocol === 'https:')
    ) {
      return true
    }
    return false
  } catch {
    return false
  }
}

/** Extract the bearer token from an Authorization header, if present. */
export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get('Authorization')
  if (!header) {
    return null
  }
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  return match ? match[1] : header
}

// ---------------------------------------------------------------------------
// Best-effort in-memory rate limiting.
//
// Cloudflare Workers run many short-lived isolates, so these counters are
// per-isolate and best-effort only. Deterministic abuse protection would
// require Durable Objects, which is out of scope for Phase 3.
// ---------------------------------------------------------------------------

interface RateBucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, RateBucket>()

export interface RateLimitResult {
  allowed: boolean
  retryAfterSeconds?: number
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  nowMs: number,
): RateLimitResult {
  const existing = buckets.get(key)
  if (!existing || existing.resetAt <= nowMs) {
    buckets.set(key, { count: 1, resetAt: nowMs + windowMs })
    return { allowed: true }
  }
  existing.count += 1
  if (existing.count > limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000)),
    }
  }
  return { allowed: true }
}

/** Test hook: clear all in-memory buckets. */
export function resetRateLimits(): void {
  buckets.clear()
}

export const RATE_LIMITS = {
  guestRecipesPerHour: 30,
  authenticatedRecipesPerHour: 120,
  guestMealPlansPerHour: 30,
  authenticatedMealPlansPerHour: 120,
  /** Phase 7 assistant: chat is higher-frequency than generation, so the
   * per-request limits are tighter (API_SPEC §12). */
  guestAssistantPerHour: 20,
  authenticatedAssistantPerHour: 80,
  windowMs: 60 * 60 * 1000,
}
