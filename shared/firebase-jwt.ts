/**
 * Firebase ID token verification using Web Crypto.
 *
 * Used for the OPTIONAL authentication on POST /api/recipes/generate:
 * a present Authorization header must carry a valid Firebase ID token,
 * otherwise the request is rejected with 401. Guests may omit the header.
 *
 * Never sends tokens to Gemini; only uses the verified `sub` claim as a
 * rate-limit bucket key.
 */

/**
 * Firebase ID tokens are signed by the `securetoken@system.gserviceaccount.com`
 * service account. Google publishes those keys in JWK format here — NOT at
 * oauth2/v3/certs, which holds the keys for Google OAuth tokens and will
 * reject every valid Firebase ID token with an unknown `kid`.
 */
const JWK_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
const EXPECTED_ISSUER_PREFIX = 'https://securetoken.google.com/'

interface CachedJwks {
  keys: FirebaseJwk[]
  fetchedAt: number
}

/** JsonWebKey plus the `kid` header matcher Firebase tokens use. */
export interface FirebaseJwk extends JsonWebKey {
  kid?: string
}

let cachedJwks: CachedJwks | null = null
const JWK_CACHE_MS = 60 * 60 * 1000

export interface VerifiedToken {
  uid: string
}

export type TokenVerificationResult =
  | { status: 'valid'; uid: string }
  | { status: 'invalid' }
  | { status: 'unavailable' }

/** Verify a Firebase ID token against Google's public JWKs. */
export async function verifyFirebaseToken(
  token: string,
  projectId: string,
  fetchImpl: typeof fetch = fetch,
  nowMs: number = Date.now(),
): Promise<TokenVerificationResult> {
  const decoded = decodeJwt(token)
  if (!decoded) {
    return { status: 'invalid' }
  }

  const { header, payloadBytes, signatureBytes, signedContent } = decoded

  if (header.alg !== 'RS256' || typeof header.kid !== 'string') {
    return { status: 'invalid' }
  }

  const payload = parseJsonUtf8(payloadBytes)
  if (!isFirebasePayload(payload)) {
    return { status: 'invalid' }
  }

  const issuer = `${EXPECTED_ISSUER_PREFIX}${projectId}`
  const nowSeconds = Math.floor(nowMs / 1000)
  if (payload.iss !== issuer || payload.aud !== projectId) {
    return { status: 'invalid' }
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSeconds) {
    return { status: 'invalid' }
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSeconds + 60) {
    return { status: 'invalid' }
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
    return { status: 'invalid' }
  }

  const jwks = await getJwks(fetchImpl, nowMs)
  if (!jwks) {
    return { status: 'unavailable' }
  }

  const jwk = jwks.keys.find((key) => key.kid === header.kid)
  if (!jwk || jwk.kty !== 'RSA' || !jwk.n || !jwk.e) {
    return { status: 'invalid' }
  }

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    { ...jwk, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  )

  // Copy into a fresh Uint8Array so the type is backed by a plain ArrayBuffer.
  const signedContentBytes = new Uint8Array(signedContent)
  const signatureBytesCopy = new Uint8Array(signatureBytes)

  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    signatureBytesCopy,
    signedContentBytes,
  )

  if (!valid) {
    return { status: 'invalid' }
  }

  return { status: 'valid', uid: payload.sub }
}

interface DecodedJwt {
  header: { alg?: string; kid?: string; typ?: string }
  payloadBytes: Uint8Array
  signatureBytes: Uint8Array
  signedContent: Uint8Array
}

function decodeJwt(token: string): DecodedJwt | null {
  const parts = token.split('.')
  if (parts.length !== 3) {
    return null
  }
  try {
    const headerBytes = base64UrlDecode(parts[0])
    const payloadBytes = base64UrlDecode(parts[1])
    const signatureBytes = base64UrlDecode(parts[2])
    const header = parseJsonUtf8(headerBytes)
    if (typeof header !== 'object' || header === null) {
      return null
    }
    const encoder = new TextEncoder()
    const signedContent = encoder.encode(`${parts[0]}.${parts[1]}`)
    return {
      header: header as { alg?: string; kid?: string },
      payloadBytes,
      signatureBytes,
      signedContent,
    }
  } catch {
    return null
  }
}

interface FirebasePayload {
  iss: string
  aud: string
  exp: number
  iat: number
  sub: string
}

function isFirebasePayload(value: unknown): value is FirebasePayload {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const v = value as Record<string, unknown>
  return (
    typeof v.iss === 'string' &&
    typeof v.aud === 'string' &&
    typeof v.exp === 'number' &&
    typeof v.iat === 'number' &&
    typeof v.sub === 'string'
  )
}

function parseJsonUtf8(bytes: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

function base64UrlDecode(input: string): Uint8Array {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

async function getJwks(
  fetchImpl: typeof fetch,
  nowMs: number,
): Promise<{ keys: FirebaseJwk[] } | null> {
  if (cachedJwks && nowMs - cachedJwks.fetchedAt < JWK_CACHE_MS) {
    return { keys: cachedJwks.keys }
  }
  try {
    const response = await fetchImpl(JWK_URL, { method: 'GET' })
    if (!response.ok) {
      return null
    }
    const data = (await response.json()) as { keys?: FirebaseJwk[] }
    if (!Array.isArray(data.keys)) {
      return null
    }
    cachedJwks = { keys: data.keys, fetchedAt: nowMs }
    return { keys: data.keys }
  } catch {
    return null
  }
}

/** Test hook: clear the JWK cache. */
export function resetJwkCache(): void {
  cachedJwks = null
}
