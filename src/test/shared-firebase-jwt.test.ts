import { webcrypto } from 'node:crypto'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import {
  resetJwkCache,
  verifyFirebaseToken,
} from '@shared/firebase-jwt'
import type { FirebaseJwk } from '@shared/firebase-jwt'

// jsdom does not provide crypto.subtle; use Node's Web Crypto implementation,
// which matches the Workers runtime API surface.
const nodeCrypto = webcrypto as unknown as typeof crypto

const PROJECT_ID = 'bitewise-b88f5'
const ISSUER = `https://securetoken.google.com/${PROJECT_ID}`
const KID = 'test-key-1'

let keyPair: CryptoKeyPair
let jwk: FirebaseJwk

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function encodeJson(value: unknown): string {
  return base64UrlEncode(new TextEncoder().encode(JSON.stringify(value)))
}

interface TokenClaims {
  iss?: string
  aud?: string
  exp?: number
  iat?: number
  sub?: string
}

/** Mint a Firebase-shaped ID token signed with the test key. */
async function mintToken(claims: TokenClaims, nowSeconds: number): Promise<string> {
  const header = encodeJson({ alg: 'RS256', kid: KID, typ: 'JWT' })
  const payload = encodeJson({
    iss: claims.iss ?? ISSUER,
    aud: claims.aud ?? PROJECT_ID,
    exp: claims.exp ?? nowSeconds + 3600,
    iat: claims.iat ?? nowSeconds - 60,
    sub: claims.sub ?? 'user-123',
  })
  const signedContent = `${header}.${payload}`
  const signature = await nodeCrypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    keyPair.privateKey,
    new TextEncoder().encode(signedContent),
  )
  return `${signedContent}.${base64UrlEncode(new Uint8Array(signature))}`
}

/** Stub fetch to serve our test JWK for the securetoken endpoint. */
function stubJwkFetch(): void {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify({ keys: [jwk] }), { status: 200 }))))
}

beforeAll(async () => {
  vi.stubGlobal('crypto', nodeCrypto)
  keyPair = await nodeCrypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify'],
  )
  const exported = await nodeCrypto.subtle.exportKey('jwk', keyPair.publicKey)
  jwk = { ...exported, kid: KID, alg: 'RS256', use: 'sig' } as FirebaseJwk
})

afterEach(() => {
  vi.unstubAllGlobals()
  // Keep crypto stubbed across tests (re-stubbed in the next stubJwkFetch or
  // restored by the module-level beforeAll on the next file run).
  vi.stubGlobal('crypto', nodeCrypto)
  resetJwkCache()
})

describe('verifyFirebaseToken', () => {
  it('accepts a correctly signed token with valid claims', async () => {
    stubJwkFetch()
    const now = Math.floor(Date.now() / 1000)
    const token = await mintToken({}, now)

    const result = await verifyFirebaseToken(token, PROJECT_ID)

    expect(result).toEqual({ status: 'valid', uid: 'user-123' })
  })

  it('rejects a tampered signature', async () => {
    stubJwkFetch()
    const now = Math.floor(Date.now() / 1000)
    const token = await mintToken({}, now)
    const parts = token.split('.')
    // Deterministically flip the first signature character, which changes the
    // numeric value of the signature and must break verification.
    const first = parts[2][0]
    const replacement = first === 'A' ? 'B' : 'A'
    const tamperedSignature = `${replacement}${parts[2].slice(1)}`
    const tampered = `${parts[0]}.${parts[1]}.${tamperedSignature}`

    const result = await verifyFirebaseToken(tampered, PROJECT_ID)

    expect(result).toEqual({ status: 'invalid' })
  })

  it('rejects an expired token', async () => {
    stubJwkFetch()
    const now = Math.floor(Date.now() / 1000)
    const token = await mintToken({ exp: now - 10 }, now)

    const result = await verifyFirebaseToken(token, PROJECT_ID)

    expect(result).toEqual({ status: 'invalid' })
  })

  it('rejects a token for a different audience (project)', async () => {
    stubJwkFetch()
    const now = Math.floor(Date.now() / 1000)
    const token = await mintToken({ aud: 'other-project' }, now)

    const result = await verifyFirebaseToken(token, PROJECT_ID)

    expect(result).toEqual({ status: 'invalid' })
  })

  it('rejects a token with the wrong issuer', async () => {
    stubJwkFetch()
    const now = Math.floor(Date.now() / 1000)
    const token = await mintToken({ iss: 'https://accounts.google.com' }, now)

    const result = await verifyFirebaseToken(token, PROJECT_ID)

    expect(result).toEqual({ status: 'invalid' })
  })

  it('rejects a token whose kid is unknown (wrong key set)', async () => {
    stubJwkFetch()
    const now = Math.floor(Date.now() / 1000)
    const token = await mintToken({}, now)
    // Overwrite the kid in the header so lookup fails, mimicking a token
    // signed by a key set the verifier does not know.
    const parts = token.split('.')
    const otherHeader = encodeJson({ alg: 'RS256', kid: 'unknown-kid', typ: 'JWT' })
    const unknown = `${otherHeader}.${parts[1]}.${parts[2]}`

    const result = await verifyFirebaseToken(unknown, PROJECT_ID)

    expect(result).toEqual({ status: 'invalid' })
  })

  it('rejects a malformed token (not three segments)', async () => {
    stubJwkFetch()
    const result = await verifyFirebaseToken('not-a-jwt', PROJECT_ID)
    expect(result).toEqual({ status: 'invalid' })
  })

  it('returns unavailable when the JWK endpoint cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('network down'))))
    const now = Math.floor(Date.now() / 1000)
    const token = await mintToken({}, now)

    const result = await verifyFirebaseToken(token, PROJECT_ID)

    expect(result).toEqual({ status: 'unavailable' })
  })

  it('fetches the securetoken JWK endpoint, not the OAuth certs endpoint', async () => {
    let calledUrl = ''
    const fetchMock = vi.fn((url: unknown) => {
      calledUrl = String(url)
      return Promise.resolve(new Response(JSON.stringify({ keys: [jwk] }), { status: 200 }))
    })
    vi.stubGlobal('fetch', fetchMock)
    const now = Math.floor(Date.now() / 1000)
    const token = await mintToken({}, now)

    await verifyFirebaseToken(token, PROJECT_ID)

    expect(calledUrl).toContain('securetoken@system.gserviceaccount.com')
    expect(calledUrl).not.toContain('oauth2/v3/certs')
  })
})
