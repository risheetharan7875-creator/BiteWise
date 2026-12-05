# BiteWise API Specification

Status: **Partially implemented**. `GET /api/health`, `POST /api/recipes/generate`, `POST /api/meal-plans/generate` and `POST /api/assistant/ask` (Phase 7) are implemented and match the contracts in §18, §19, §20 and §25; all other endpoints remain **Planned — not implemented**.  
Last reviewed: 2026-12-05  
Backend: Cloudflare Pages Functions with TypeScript.  
Source of truth: BiteWise Master Prompt, `docs/ARCHITECTURE.md`, `docs/PRD.md`, `docs/SECURITY_CHECKLIST.md` and the current repository state.

## Implementation status evidence

Repository inspection at the time of review found:

- `functions/api/health.ts` implements `GET /api/health` (§18).
- `functions/api/recipes/generate.ts` implements `POST /api/recipes/generate` (§19) on top of the shared, Vitest-tested generation core in `shared/recipe-generation.ts`.
- `functions/api/meal-plans/generate.ts` implements `POST /api/meal-plans/generate` (§20) on top of `shared/meal-plan-generation.ts`, `shared/grocery.ts` and `shared/budget.ts`.
- `functions/api/assistant/ask.ts` implements `POST /api/assistant/ask` (§21) on top of the curated knowledge base and confirmation-gated action validation.
- No other `functions/` routes exist yet; their sections remain planned contracts.

For the implemented endpoints, request and response behaviour is enforced by code: server-side Zod validation (`shared/request-schema.ts`), the generation orchestrators (`shared/recipe-generation.ts`, `shared/meal-plan-generation.ts`) and HTTP adapters in `functions/`. The shared layer has 628 passing Vitest tests (54 suites) covering validation, allergen safety (including free-text custom-allergy name matching), nutrition/cost computation, budget arithmetic, grocery consolidation, the Groq second rung, fallback triggers, multi-suggestion generation with per-suggestion source labels and library top-up (2026-12-05), specific-dish steering of the AI prompt and the fallback title match (2026-12-05), the six-tier ingredient-hierarchy centerpiece steering and suggestion-variety rules (2026-12-05), fallback-library consistency (6500 hand-authored recipes, exactly 500 per cuisine, explicit equipment tags on every recipe, at least ten single-appliance recipes per non-stove appliance, cuisine/diet/allergen coverage), AI equipment-tag defaulting and response shape. Live production behaviour was verified on the deployed Cloudflare Pages URL after the Phase 3 deployment (2026-12-02) and again after the Phase 4 deployment (2026-12-02): `GET /api/health` returns `ok`, the Phase 4 build is live on all routes, and `POST /api/meal-plans/generate` returned a validated labelled fallback plan (source `fallback`, seven days, four slots per day, app-computed cost and nutrition, budget over-spend warning) with correct 400/405/415 error shapes. During the Phase 4 check the Gemini API was quota-limited, so both generation endpoints served the designed fallback path. A recheck after the Groq rung deployment (2026-12-02) confirmed the full chain live: nine consecutive `POST /api/meal-plans/generate` requests were served by Gemini (`source: "gemini"`), Groq (`source: "groq"`) and the labelled library fallback (`source: "fallback"`), and `/api/recipes/generate` returned a real Gemini recipe; nutrition, cost, allergens and warnings were app-computed in every response.

Phase 8 live re-verification (2026-12-05): `GET /api/health` returned 200; `GET /api/recipes/generate` returned 405 `METHOD_NOT_ALLOWED`; `text/plain` returned 415; invalid JSON and invalid bodies returned 400 `INVALID_REQUEST`; an invalid ID token returned 401 `UNAUTHORIZED`; a disallowed `Origin` returned 403 `FORBIDDEN`; an oversized body returned 413 `PAYLOAD_TOO_LARGE`; signed-in and guest recipe generation returned 200; `POST /api/assistant/ask` returned 401 with an invalid token and 200 with a valid one; `POST /api/meal-plans/generate` returned 400 for `days: 0`/`days: 8` and 200 with `source: gemini` for `days: 7`. The production Gemini-failure path was not forced.

Before any endpoint is marked Implemented, its function file must exist at the documented route path and its request/response behaviour must match this specification. If implementation differs, the code and this document must be updated together.

---

## 1. API overview

BiteWise exposes a small REST-style JSON API from Cloudflare Pages Functions. The API handles operations that must stay server-side:

- Gemini recipe and meal-plan generation.
- Fallback recipe and plan assembly.
- Ingredient substitution suggestions.
- Optional extra cooking-step generation.
- Reference food and grocery catalogue search.
- Lightweight health checking.

The React client must not call Gemini directly. Firebase client SDK reads and writes Firestore under Security Rules; Cloudflare Functions do not proxy normal private-data CRUD.

All implemented endpoints are under `/api/*`. Routes are file-based under the root-level `functions/` directory. For example:

```text
functions/api/recipes/generate.ts -> POST /api/recipes/generate
functions/api/foods/search.ts     -> GET /api/foods/search
```

### Endpoint inventory

| Endpoint | Status |
|---|---|
| `GET /api/health` | **Implemented** — `functions/api/health.ts` |
| `POST /api/recipes/generate` | **Implemented** — `functions/api/recipes/generate.ts` |
| `POST /api/meal-plans/generate` | **Implemented** — `functions/api/meal-plans/generate.ts` |
| `POST /api/assistant/ask` | **Implemented** — `functions/api/assistant/ask.ts` (Phase 7, §25) |
| `POST /api/substitutions/suggest` | Planned — not implemented |
| `POST /api/cooking/generate-steps` | Planned — not implemented |
| `GET /api/foods/search` | Planned — not implemented |
| `GET /api/groceries/search` | Planned — not implemented |

---

## 2. Base URL

Base URL depends on environment. Real URLs are not created or recorded in this document.

| Environment | Base URL placeholder | Status |
|---|---|---|
| Local development | `<LOCAL_API_BASE_URL>` | Not configured |
| Cloudflare preview | `<PREVIEW_URL>` | Not created |
| Production | `<PRODUCTION_URL>` | Not deployed |

Endpoint paths are appended to the base URL:

```text
<PRODUCTION_URL>/api/recipes/generate
<PRODUCTION_URL>/api/foods/search?q=egg
```

Use `<PRODUCTION_URL>` only after a real deployment has been verified.

---

## 3. Environment configuration

| Configuration item | Type | Location | Status |
|---|---|---|---|
| `GEMINI_API_KEY` | Secret | Cloudflare encrypted secret | Configured |
| `<GEMINI_MODEL_NAME>` | Backend setting | Cloudflare environment/config | Configured (`gemini-3.5-flash-lite`) |
| `GROQ_API_KEY` | Secret | Cloudflare encrypted secret | Configured |
| `<GROQ_MODEL_NAME>` | Backend setting | Cloudflare environment/config | Optional (default `openai/gpt-oss-120b`) |
| `PEXELS_API_KEY` | Secret | Cloudflare encrypted secret | Removed (2026-12): the runtime TheMealDB/Pexels photo resolution layer was deleted for licensing reasons, and recipe photography was removed from the app entirely |
| `<FIREBASE_PROJECT_ID>` | Public config | Frontend Firebase config | Configured |
| `<FIREBASE_WEB_API_KEY_PUBLIC_CONFIG>` | Public config | Frontend Firebase config | Configured |
| `<PAGES_PROJECT_NAME>` | Project identifier | Deployment documentation placeholder | `bitewise` |
| Firebase authorised domains | Dashboard config | Firebase Console | Configured |

Rules:

- `GEMINI_API_KEY` and `GROQ_API_KEY` must never appear in frontend code, `VITE_` variables, Git history, localStorage or logs.
- Firebase web config is public by design; protection comes from Firestore Security Rules.
- Firebase service account credentials are not used in this architecture and must not be created or exposed for the API.
- Model names must be configurable because free AI model availability can change.

---

## 4. Content types

| Direction | Content type | Notes |
|---|---|---|
| Request body | `application/json` | Required for all POST endpoints |
| GET request | No body | Parameters are in the query string |
| Success response | `application/json` | All endpoints |
| Error response | `application/json` | All errors |

A POST request with a non-JSON content type should be rejected with `415 Unsupported Media Type` during implementation. If 415 is not implemented, it must be documented as a deviation.

---

## 5. Authentication method

BiteWise uses Firebase Authentication for registered users.

Authentication classes:

| Class | Meaning |
|---|---|
| Public | No token required; no private data used |
| Optional | Guest requests allowed; valid token enables authenticated rate bucket |
| Required | Valid Firebase ID token mandatory |

For optional endpoints:

- If no `Authorization` header is provided, the request is treated as guest.
- If an `Authorization` header is provided, it must be valid.
- An invalid token must not be silently ignored; return `401 UNAUTHORIZED`.

---

## 6. Firebase ID token usage

Protected and optional-authenticated requests use:

```http
Authorization: Bearer <firebase_id_token>
```

The client must:

- Obtain tokens through the Firebase SDK.
- Send tokens only in the `Authorization` header.
- Never place tokens in query strings, request bodies, localStorage or logs.

The server must:

1. Read the bearer token.
2. Ensure it is a well-formed JWT.
3. Verify its signature against Google/Firebase public keys.
4. Validate `iss`, `aud`, `exp`, `iat` and `sub` claims.
5. Use the verified `sub` as the UID only where needed for authenticated rate limiting.
6. Reject invalid or expired tokens with `401 UNAUTHORIZED`.
7. Never send tokens to Gemini.

Firebase Admin SDK compatibility with Cloudflare Workers must be tested before use. The documented approach is Web Crypto-compatible verification using public signing keys.

---

## 7. Guest endpoint access

Guest access is allowed for endpoints that do not require private user records:

| Endpoint | Guest access |
|---|---|
| `GET /api/health` | Allowed |
| `POST /api/recipes/generate` | Allowed with stricter limits |
| `POST /api/meal-plans/generate` | Allowed with stricter limits |
| `POST /api/substitutions/suggest` | Allowed with stricter limits |
| `POST /api/cooking/generate-steps` | Not allowed |
| `GET /api/foods/search` | Allowed |
| `GET /api/groceries/search` | Allowed |

Guest requests must:

- Use lower rate limits.
- Never read or write Firestore private data.
- Never include another user's identifiers or records.
- Be labelled by behaviour where needed, but the API must not infer permanent guest identity.

---

## 8. Request validation

All POST request bodies and GET query parameters must be validated server-side with Zod or an equivalent schema.

Validation requirements:

- Reject unexpected field types.
- Bound string lengths.
- Bound array lengths.
- Validate integers and numeric ranges.
- Validate ISO dates.
- Validate country, currency, unit, meal type, diet and cuisine values against supported registries.
- Reject unknown fields where strictness is practical.
- Reject oversized bodies before expensive processing.
- Return field-level validation details for `400 INVALID_REQUEST`.

Client-side validation is required for usability but is never the security boundary.

---

## 9. Response structure

Success responses use named root keys appropriate to the endpoint:

| Response type | Root keys |
|---|---|
| Health | `status`, `service`, `checkedAt` |
| Recipe generation | `suggestions` (array of `{ recipe, source }`), `generatedAt` (2026-12-05) |
| Meal-plan generation | `plan`, `source`, `generatedAt` |
| Substitution | `original`, `alternatives`, `warnings` |
| Cooking steps | `recipeId`, `steps`, `source`, `generatedAt` |
| Search | `results`, `query`, plus endpoint-specific metadata |

Common rules:

- Timestamps use ISO 8601 strings.
- Generated source values must be explicit where applicable.
- Nutrition and price values must be labelled as estimates where relevant.
- Responses must not include stack traces, secrets, tokens, emails or private Firestore documents.

---

## 10. Error response format

All errors use one shape:

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The request could not be processed.",
    "details": []
  }
}
```

Field-level example:

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The request body is invalid.",
    "details": [
      {
        "field": "servings",
        "message": "Must be an integer between 1 and 12."
      }
    ]
  }
}
```

`details` may be an empty array when no safe field-level detail exists.

---

## 11. HTTP status codes

| Code | Meaning | BiteWise use |
|---|---|---|
| 200 | OK | Successful request |
| 400 | Bad Request | Invalid request body or query parameters |
| 401 | Unauthorized | Missing, invalid or expired Firebase ID token |
| 403 | Forbidden | Valid identity but operation not allowed; includes disallowed CORS origin where applicable |
| 404 | Not Found | Unknown route or referenced resource not found |
| 405 | Method Not Allowed | Wrong HTTP method for route |
| 413 | Payload Too Large | Body or query exceeds configured limit |
| 415 | Unsupported Media Type | Non-JSON body on POST |
| 429 | Too Many Requests | Rate limit or AI quota exceeded |
| 500 | Internal Server Error | Unexpected server failure |
| 502 | Bad Gateway | External AI provider error unsuitable for fallback |
| 503 | Service Unavailable | Required service/config unavailable |
| 504 | Gateway Timeout | Gemini request timed out |

### Error codes

| Error code | Typical status | Meaning |
|---|---|---|
| `INVALID_REQUEST` | 400 | Request validation failed |
| `UNAUTHORIZED` | 401 | Token missing, invalid or expired |
| `FORBIDDEN` | 403 | Caller not allowed to perform operation |
| `NOT_FOUND` | 404 | Route or resource not found |
| `METHOD_NOT_ALLOWED` | 405 | Wrong method |
| `PAYLOAD_TOO_LARGE` | 413 | Request too large |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | JSON body required |
| `RATE_LIMITED` | 429 | Application rate limit exceeded |
| `AI_QUOTA_EXCEEDED` | 429 | Gemini quota exhausted and fallback unavailable |
| `AI_UNAVAILABLE` | 502 | Gemini unavailable or invalid and fallback unavailable |
| `FALLBACK_UNAVAILABLE` | 502 or 503 | No safe fallback could be assembled |
| `ALLERGEN_CONFLICT` | 400 or 422 | Request cannot be satisfied safely |
| `INTERNAL_ERROR` | 500 | Unexpected failure |
| `SERVICE_UNAVAILABLE` | 503 | Required configuration or dependency unavailable |
| `AI_TIMEOUT` | 504 | Gemini timeout and fallback unavailable |

### Required error cases

| Case | Expected behaviour |
|---|---|
| 400 invalid request | Return `INVALID_REQUEST` with field details where safe. |
| 401 unauthenticated | Return `UNAUTHORIZED` for missing/invalid/expired token. |
| 403 forbidden | Return `FORBIDDEN`; do not reveal private data or internal reasons. |
| 404 not found | Return `NOT_FOUND` for unknown routes/resources. |
| 413 request too large | Return `PAYLOAD_TOO_LARGE` before parsing expensive JSON where practical. |
| 429 rate limit or AI quota | Return `RATE_LIMITED` or `AI_QUOTA_EXCEEDED`; include safe retry guidance. |
| 500 internal server error | Return `INTERNAL_ERROR`; never expose stack traces. |
| 502 external AI provider error | Return `AI_UNAVAILABLE` or `FALLBACK_UNAVAILABLE` if no safe fallback. |
| 503 service unavailable | Return `SERVICE_UNAVAILABLE` when required config/dependency is unavailable. |
| 504 timeout | Return `AI_TIMEOUT` when Gemini times out and fallback cannot satisfy request. |

---

## 12. Rate limits

Recipe-generation rate limits are **implemented** (`shared/http.ts` `checkRateLimit`); the rest remain proposed defaults.

| Endpoint group | Guest | Authenticated | Notes |
|---|---:|---:|---|
| `GET /api/health` | Minimal/no explicit limit | Minimal/no explicit limit | Diagnostic only — implemented without a limiter |
| Recipe generation | 30/hour/IP | 120/hour/UID | **Implemented**; in-memory counters are best effort |
| Meal-plan generation | 30/hour/IP | 120/hour/UID | Same as recipe generation |
| Assistant Q&A | 20/hour/IP | 80/hour/UID | **Implemented** (Phase 7); chat is higher-frequency than generation, so limits are tighter per request |
| Substitution suggestion | 30/hour/IP | 120/hour/UID | Catalogue-first where possible |
| Cooking-step generation | Not allowed | 60/hour/UID | Protected endpoint |
| Food search | 120/hour/IP | 120/hour/IP | Public reference data |
| Grocery search | 120/hour/IP | 120/hour/IP | Public estimate data |

Rate-limit responses:

- Status `429`.
- Error code `RATE_LIMITED`.
- `Retry-After` header — implemented.
- No token, UID or private record in the message.

Cloudflare Workers use distributed short-lived isolates, so in-memory counters are best-effort only. The API must not be documented as having globally strict distributed rate limiting unless durable storage is added.

---

## 13. Timeout behaviour

Timeouts are implemented for the recipe generation endpoint; other endpoints remain proposed:

| Operation | Timeout | Status |
|---|---:|---|
| Recipe generation (Gemini) | 12 seconds | **Implemented** (`AbortController` in `shared/gemini.ts`) |
| Recipe generation (Groq) | 12 seconds | **Implemented** (`AbortController` in `shared/groq.ts`) |
| Meal-plan generation (Gemini) | 12 seconds | **Implemented** (`AbortController` in `shared/gemini.ts`) |
| Meal-plan generation (Groq) | 12 seconds | **Implemented** (`AbortController` in `shared/groq.ts`) |
| Assistant Q&A (Gemini) | 12 seconds | **Implemented** (`AbortController` in `shared/assistant-generation.ts`) |
| Assistant Q&A (Groq) | 12 seconds | **Implemented** (`AbortController` in `shared/assistant-generation.ts`) |
| Substitution suggestion | 8 seconds | Proposed |
| Cooking-step generation | 10 seconds | Proposed |

Rules:

- Every AI call (Gemini and Groq) must have an explicit timeout.
- The Groq second rung is attempted only when Gemini fails with a retryable failure (quota `429`, HTTP 5xx, misconfiguration, network error, invalid JSON or schema rejection). A Gemini timeout does **not** trigger Groq, so a single request can never wait two full AI timeouts; it falls straight to the labelled library fallback.
- On timeout, attempt deterministic fallback where applicable.
- If fallback succeeds, return `200` with the correct source label (plus a timeout hint warning).
- If fallback cannot satisfy the request, return `422 ALLERGEN_CONFLICT` (the implemented no-safe-recipe path; the `504 AI_TIMEOUT` case cannot arise because the fallback library is local and never times out).
- Do not retry repeatedly in a way that worsens quota exhaustion.
- Do not log prompts containing private user data.

---

## 14. AI fallback behaviour

The AI chain is **Gemini (primary) → Groq (secondary) → BiteWise library fallback**. Recipes and plans are returned from the library only when neither provider can safely satisfy the request. This behaviour is **implemented** for `/api/recipes/generate` and `/api/meal-plans/generate` and covered by tests. For the Phase 7 assistant (`POST /api/assistant/ask`) the final rung is the **deterministic FAQ** instead of the recipe library: a keyword-scored match over curated entries answers from `shared/assistant.ts`, and when no entry matches the endpoint returns an honest cannot-answer reply. The same retry rules apply: Groq is attempted only after a retryable Gemini failure, never after a Gemini timeout.

### Groq second rung

- Groq is called only after a retryable Gemini failure: quota `429`, HTTP 5xx, `not-configured`, network error, invalid JSON or schema rejection.
- A Gemini **timeout** does not trigger Groq (a request must never wait two full AI timeouts); it falls directly to the library fallback.
- A Gemini response that fails the deterministic safety review (allergen/diet conflict, wrong day/slot shape, time violation) does **not** trigger Groq either — the AI answered, just unsafely.
- Groq output is parsed into the same Zod schemas and passes the same safety review, nutrition/cost recomputation and labelling as Gemini output (`source: "groq"`).

### Fallback triggers

All of these are implemented triggers (each has a Vitest case in `src/test/shared-recipe-generation.test.ts`):

- Gemini HTTP 429 or quota exhaustion (and Groq unavailable or also failing).
- Gemini HTTP 5xx.
- Network failure.
- Request timeout (12 s AbortController).
- Invalid JSON.
- Valid JSON that fails the required schema.
- Deterministic allergen validation failure.
- Missing required recipe or meal fields after generation.
- `GEMINI_API_KEY` and `GROQ_API_KEY` not configured in the environment.
- Recipe exceeds the requested cooking time.
- Gemini returns a different serving count (quantities are scaled instead of failing).

### Fallback response rules

- Recipe and meal-plan responses must set `source: "fallback"` (implemented).
- Fallback output must never be described as AI-generated (enforced in the UI labels and tests).
- Nutrition must be recalculated from reference data (implemented — Gemini's schema excludes nutrition entirely).
- Cost must be recalculated from the grocery catalogue (implemented — Gemini's schema excludes cost entirely).
- Known allergens must be excluded (implemented as a hard filter).
- Unknown ingredients must not be marked safe (implemented — warnings, `partial-reference-data` basis).
- If no safe fallback exists, return `422 ALLERGEN_CONFLICT` with the standard error body (implemented; the fine-grained `AI_QUOTA_EXCEEDED` / `AI_UNAVAILABLE` / `AI_TIMEOUT` codes from the original plan were consolidated because fallback makes those outcomes indistinguishable from a normal 200 fallback response).

### What is not fallback

- Catalogue substitution suggestions are deterministic results, not Gemini fallback recipes.
- Stored recipe instructions used by Cook With Me are not AI-generated fallback.
- Client-side empty states are not fallback recipe results.

---

## 15. CORS policy

Implemented CORS policy:

- Prefer same-origin requests between the Cloudflare Pages SPA and Pages Functions.
- Allow only known origins:

```text
<LOCAL_DEV_ORIGIN>
<PREVIEW_ORIGIN>
<PRODUCTION_ORIGIN>
```

- Do not use wildcard origin with credentials.
- Allow only required methods per route.
- Allow only required headers, including `Content-Type` and `Authorization`.
- Reject disallowed origins with a safe `403 FORBIDDEN` or standard CORS preflight failure.
- CORS is not authentication; token verification remains mandatory for protected endpoints.

---

## 16. Security rules

API security requirements:

- Keep `GEMINI_API_KEY` as a Cloudflare encrypted secret.
- Never expose Gemini key in frontend, GitHub, localStorage, logs or errors.
- Validate all request bodies and query parameters.
- Validate all Gemini output before display or persistence.
- Verify Firebase ID tokens for protected endpoints.
- Never send tokens, emails, UIDs or private documents to Gemini.
- Recalculate nutrition, cost and allergy decisions outside Gemini.
- Keep responses free of private user records.
- Log only method, route, status and generic error category.
- Do not log raw tokens, secrets or full request bodies.
- Do not write Firestore from Cloudflare Functions for normal application CRUD flows.
- Keep the API stateless apart from bundled catalogues and shared pure logic.

---

## 17. Endpoint summary

| Method | Route | Auth | Status |
|---|---|---|---|
| GET | `/api/health` | Public | **Implemented** |
| POST | `/api/recipes/generate` | Optional | **Implemented** |
| POST | `/api/meal-plans/generate` | Optional | **Implemented** |
| POST | `/api/assistant/ask` | Optional | **Implemented** — Phase 7 |
| POST | `/api/substitutions/suggest` | Optional | Planned — not implemented |
| POST | `/api/cooking/generate-steps` | Required | Planned — not implemented |
| GET | `/api/foods/search` | Public | Planned — not implemented |
| GET | `/api/groceries/search` | Public | Planned — not implemented |

---

## 18. GET `/api/health`

**Status:** Implemented — `functions/api/health.ts` (onRequestGet handler only; other methods are not routed).

### Purpose

Provide a lightweight availability check for the API function layer.

### HTTP method and route

```http
GET /api/health
```

### Authentication requirements

Public. No Firebase ID token required.

### Request headers

| Header | Required | Value |
|---|---|---|
| `Accept` | No | `application/json` |
| `Origin` | Browser requests | Allowed origin from CORS policy |

### Request parameters

No path, query or body parameters.

### Example request JSON

No request body is used.

```http
GET /api/health
```

### Validation rules

None beyond allowed method, allowed origin and request-size safety.

### Example success response JSON — implemented

```json
{
  "status": "ok",
  "service": "bitewise-api",
  "checkedAt": "<iso-8601-timestamp>"
}
```

### Example error response JSON — implemented

Disallowed origins receive the standard error shape:

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Origin not allowed.",
    "details": []
  }
}
```

### Possible HTTP status codes

| Code | When |
|---|---|
| 200 | Function is reachable |
| 403 | Disallowed CORS origin where enforced |
| 405 | Non-GET method |
| 500 | Unexpected function failure |
| 503 | Function unavailable |

### Rate-limit behaviour

Minimal or no explicit limit. This endpoint must not call Gemini or Firebase.

### Relevant business rules

- Do not expose model names, keys, environment values or internal paths.
- Do not claim Gemini or Firestore availability unless explicitly checked.
- Keep response fast and dependency-free.

---

## 19. POST `/api/recipes/generate`

**Status:** Implemented — `functions/api/recipes/generate.ts` on top of the shared generation core (`shared/recipe-generation.ts`, `shared/gemini.ts`, `shared/fallback-recipes.ts`). The `budget` request field from the original plan is **not yet accepted** and is deferred to a later phase; the optional `seed` field was added for deterministic regenerate rotation, and the optional `dishName` and `recipeCount` fields plus the multi-suggestion response shape arrived with the 2026-12-05 expansion.

### Purpose

Generate a structured recipe from available ingredients and preferences using the AI chain (Gemini primary, Groq secondary) or a labelled fallback recipe.

### HTTP method and route

```http
POST /api/recipes/generate
```

### Authentication requirements

Optional. Guests may call with stricter limits. If an `Authorization` header is present, it must contain a valid Firebase ID token.

### Request headers

| Header | Required | Value |
|---|---|---|
| `Content-Type` | Yes | `application/json` |
| `Accept` | No | `application/json` |
| `Authorization` | No | `Bearer <firebase_id_token>` |
| `Origin` | Browser requests | Allowed origin from CORS policy |

### Request parameters

No path or query parameters. Body fields are defined in the validation rules.

### Example request JSON — implemented

```json
{
  "availableIngredients": ["egg", "rice", "tofu", "broccoli"],
  "purchasableIngredients": ["soy sauce"],
  "allergies": ["peanut"],
  "dietaryPreferences": ["balanced"],
  "cuisine": "indian",
  "fitnessGoal": "balanced_eating",
  "maxCookingMinutes": 20,
  "servings": 2,
  "country": "MY",
  "currency": "MYR",
  "seed": 0,
  "dishName": "nasi lemak",
  "recipeCount": 3
}
```

`allergies`, `dietaryPreferences`, `cuisine` and `fitnessGoal` use the registry ids defined in `shared/registries.ts` (e.g. `balanced_eating`, `indian`, `peanut`). `customAllergies` (2026-12) accepts free-text allergies beyond the registry: they are passed to the AI as strict requirements and deterministically matched against recipe ingredient names (conservative substring match — see `checkCustomAllergens` in `shared/allergen-check.ts`). `seed` (optional, 0–1000) rotates fallback selection deterministically; the client increments it on regenerate. `dishName` (optional, 2026-12-05) names the specific dish the user wants to cook: it steers the AI prompts toward that exact dish and, on the fallback path, filters the library by title match (an honest "dish not found" warning is attached when nothing matches). `recipeCount` (optional, 2026-12-05, 1–10 since the custom-count expansion, default 1 for pre-existing clients) asks for several distinct recipe suggestions in one request; the AI is asked for that many distinct recipes and any unfilled slots are topped up from the BiteWise library. The AI prompts group the user's ingredients into a fixed cooking hierarchy (centerpiece proteins first, then base staples, fats and liquids, aromatics, seasonings, herbs and garnishes — `shared/ingredient-roles.ts`) and instruct the model to anchor the dish on one tier-1 protein without using every entered ingredient, to vary the dish format away from repeated fried rice or rice bowls, and to mix cuisines when `cuisine` is `any`. The library top-up applies the same steering deterministically: it prefers recipes built around the user's tier-1 centerpiece, rotates cuisines across the set when `cuisine` is `any`, and adds at most one fried-rice or rice-bowl format per set (unless a specific dish was named, which outranks variety).

### Validation rules

Server-side validation is Zod (`shared/request-schema.ts`) and is the security boundary; client validation is convenience only. Unknown keys are stripped.

| Field | Type | Required | Rules |
|---|---|---|---|
| `availableIngredients` | string[] | Yes | 1–30 items; each 1–60 chars; `A–Z a–z 0–9 space - ' ( )` only |
| `purchasableIngredients` | string[] | No | Max 30 items; same per-item rules; default `[]` |
| `allergies` | string[] | No | Only registry values (11 allergens) |
| `customAllergies` | string[] | No | Max 10 items; each 1–40 chars; `A–Z a–z space - '` only; default `[]` |
| `dietaryPreferences` | string[] | No | Only registry values (6 preferences) |
| `cuisine` | string | Yes | One of 14 registry cuisines (incl. `any`) |
| `fitnessGoal` | string | Yes | One of 5 registry goals |
| `maxCookingMinutes` | integer | Yes | One of the offered options: 15, 20, 30, 45, 60, 90, 120 |
| `servings` | integer | Yes | 1–12 |
| `country` | string | No | Literal `MY`; default `MY` |
| `currency` | string | No | Literal `MYR`; default `MYR` |
| `seed` | integer | No | 0–1000; used for deterministic fallback rotation |
| `dishName` | string | No | 1–80 chars after trim; `A–Z a–z 0–9 space - ' ( ) , .` only; steers the AI prompt and the fallback title match (2026-12-05) |
| `recipeCount` | integer | No | 1–10 (2026-12-05 custom-count expansion); default 1 (pre-existing clients); how many distinct suggestions to return |
| `budget` | object | Deferred | Not accepted in this phase |

### Example success response JSON — implemented

```json
{
  "suggestions": [
    {
      "recipe": {
        "recipeId": "<uuid-for-gemini | fallback-<id>-s<seed> for fallback>",
        "recipeName": "<recipe-name>",
        "description": "<short-description>",
        "cuisine": "Indian",
        "dietTags": ["balanced"],
        "ingredients": [
          {
            "name": "egg",
            "quantity": 2,
            "unit": "piece",
            "isAvailable": true,
            "estimatedPrice": 0,
            "currency": "MYR",
            "priceSource": "<source-or-null>",
            "priceLastUpdated": "<iso-date-or-null>"
          }
        ],
        "instructions": ["<step-1>", "<step-2>"],
        "preparationTime": 5,
        "cookingTime": 15,
        "servings": 2,
        "nutritionPerServing": {
          "calories": 0,
          "protein": 0,
          "carbohydrates": 0,
          "fat": 0,
          "basis": "reference-data"
        },
        "estimatedCost": {
          "total": 0,
          "perServing": 0,
          "currency": "MYR",
          "basis": "estimated"
        },
        "allergens": ["egg"],
        "warnings": ["Check packaging and cross-contamination information."],
        "equipment": ["stove"]
      },
      "source": "gemini"
    },
    {
      "recipe": { "recipeId": "fallback-<library-id>-s<seed>", "...": "..." },
      "source": "fallback"
    }
  ],
  "generatedAt": "<iso-8601-timestamp>"
}
```

The response shape changed on 2026-12-05: the former top-level `recipe`/`source` pair was replaced by a `suggestions` array of `{ recipe, source }` entries (one per requested suggestion). Suggestions are ordered AI-first: recipes the AI produced and that passed the deterministic safety review (deduplicated by name) come first, library fallbacks fill the remaining slots so the client always receives the requested count whenever safe recipes exist. Each suggestion carries its own honest `source` (`gemini`, `groq` or `fallback`); a mixed set is normal. A model answering with a bare single recipe object instead of the requested `{"recipes": [...]}` wrapper is accepted and normalised (one AI suggestion plus library top-ups).

If fallback is used, the same recipe structure applies with `source` `"fallback"` and a `recipeId` of the form `fallback-<library-id>-s<seed>`. When `dishName` is set but no library title matches it, the fallback recipes carry the honest warning that no library recipe matched the dish. `nutritionPerServing.basis` is `partial-reference-data` when any ingredient is missing from the reference catalogue. `equipment` (2026-12) lists the registry appliance ids the recipe needs — trusted hand-authored tags for library recipes; for AI recipes the model's own declaration, validated against the registry, with `["stove"]` as the honest default when the model states nothing valid (`[]` means genuinely no-cook). Recipe photography was removed entirely (2026-12): the `imageUrl` field no longer exists in responses (the runtime TheMealDB/Pexels resolution layer and the client's local dish photo library were both deleted), and recipe cards render without images. The client re-validates this entire shape with Zod before displaying anything.

### Example error response JSON — implemented

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The request body is invalid.",
    "details": [
      {
        "field": "servings",
        "message": "Servings must be at least 1."
      }
    ]
  }
}
```

When no safe recipe exists (declared allergens conflict with every fallback candidate under the hard vegetarian/vegan constraints), the endpoint returns `422 ALLERGEN_CONFLICT` with the standard error body.

### Possible HTTP status codes

| Code | When |
|---|---|
| 200 | Recipe generated or fallback returned |
| 400 | Body validation failure, invalid JSON, or oversized body |
| 401 | Authorization header present but token invalid or expired |
| 403 | Disallowed CORS origin |
| 405 | Non-POST method |
| 413 | Body exceeds 16 KB limit |
| 415 | Non-JSON content type |
| 422 | Allergen conflict with no safe fallback (`ALLERGEN_CONFLICT`) |
| 429 | Rate limit exceeded (`RATE_LIMITED`, includes `Retry-After`) |
| 503 | Firebase token verification temporarily unavailable |

Gemini quota errors (429/5xx), timeouts, invalid JSON, schema violations and failed safety validation never surface as API errors — they always produce labelled fallback suggestions with status 200.

### Rate-limit behaviour

- Guest: 30/hour/IP via `CF-Connecting-IP`.
- Authenticated: 120/hour/verified UID.
- Invalid token on optional endpoint returns 401 rather than downgrading to guest.
- Rate-limit errors use `429 RATE_LIMITED` with a `Retry-After` header.
- Implementation note: counters are per-isolate and in-memory, so limits are **best-effort** on Cloudflare Workers (deterministic enforcement would require Durable Objects, out of scope for this phase).

### Relevant business rules

- Every suggestion's `source` must be exactly `gemini`, `groq` or `fallback` (per suggestion, not per response, since 2026-12-05).
- Nutrition is calculated from reference data, never accepted from Gemini.
- Cost is calculated from catalogue estimates, never accepted from Gemini.
- Known allergens are filtered deterministically.
- Unknown ingredients are not marked safe.
- Fallback is never labelled AI-generated.
- Packaging and cross-contamination warnings are included where allergens are relevant.
- The API returns recipe suggestions (as many as `recipeCount`, whenever safe recipes exist); saving is performed by the client through guest storage or Firestore.

---

## 20. POST `/api/meal-plans/generate`

**Status:** Implemented — `functions/api/meal-plans/generate.ts`, `shared/meal-plan-generation.ts`, `shared/request-schema.ts`.

### Purpose

Generate a structured seven-day meal-plan suggestion using the AI chain (Gemini primary, Groq secondary) or a budget-aware fallback recipe plan. AI plans are reviewed deterministically before use; nutrition, cost, allergens and per-day totals are always recomputed by application code.

### HTTP method and route

```http
POST /api/meal-plans/generate
```

### Authentication requirements

Optional. Guests may call with stricter limits. A present `Authorization` header must be valid.

### Request headers

| Header | Required | Value |
|---|---|---|
| `Content-Type` | Yes | `application/json` |
| `Accept` | No | `application/json` |
| `Authorization` | No | `Bearer <firebase_id_token>` |
| `Origin` | Browser requests | Allowed origin from CORS policy |

### Request parameters

No path or query parameters. Body fields are defined in the validation rules.

### Example request JSON

```json
{
  "startDate": "2026-12-07",
  "days": 7,
  "budget": 150,
  "currency": "MYR",
  "country": "MY",
  "servings": 2,
  "goal": "balanced_eating",
  "cuisine": "malaysian",
  "allergies": ["peanut"],
  "mealsPerDay": 3,
  "dietaryPreferences": ["vegetarian"],
  "seed": 0
}
```

### Validation rules

| Field | Type | Required | Rules |
|---|---|---|---|
| `startDate` | string | Yes | Real ISO calendar date, `YYYY-MM-DD` |
| `days` | integer | Yes | 1–7 |
| `budget` | number | Yes | 1–100000 MYR for the whole plan |
| `currency` | string | No | Only `MYR`; defaults to `MYR` |
| `country` | string | No | Only `MY`; defaults to `MY` |
| `servings` | integer | Yes | 1–12 servings per meal |
| `goal` | string | Yes | Registry fitness goal id |
| `cuisine` | string | Yes | Registry cuisine id, including `any` |
| `allergies` | string[] | Yes | Registry allergen ids only |
| `customAllergies` | string[] | No | Max 10 items; each 1–40 chars; `A–Z a–z space - '` only; default `[]`; strict AI requirement plus deterministic ingredient-name matching |
| `mealsPerDay` | integer | Yes | 1–4; maps to breakfast, lunch, dinner, snack in that order |
| `dietaryPreferences` | string[] | Yes | Registry dietary preference ids only |
| `equipment` | string[] | No | Registry equipment ids (Student Survival Mode); hard filter for the library fallback, prompt constraint for AI plans |
| `customEquipment` | string[] | No | Max 8 items; each 1–40 chars; `A–Z a–z 0–9 space - ' ( )` only; default `[]`; prompt-only (never claims to filter) |
| `seed` | integer | No | 0–100000, deterministic fallback rotation |

### Example success response JSON

The production response contains seven day objects and a recipe pool. This example shows one day for brevity.

```json
{
  "plan": {
    "planId": "plan-2026-12-07-<uuid>",
    "planName": "Malaysian meal plan",
    "startDate": "2026-12-07",
    "endDate": "2026-12-13",
    "days": [
      {
        "date": "2026-12-07",
        "meals": [
          { "slot": "breakfast", "recipeId": "<recipe-id>", "servings": 2 },
          { "slot": "lunch", "recipeId": "<recipe-id>", "servings": 2 },
          { "slot": "dinner", "recipeId": "<recipe-id>", "servings": 2 },
          { "slot": "snack", "recipeId": null, "servings": 2 }
        ]
      }
    ],
    "recipes": [
      {
        "recipeId": "<recipe-id>",
        "recipeName": "<recipe-name>",
        "description": "<description>",
        "cuisine": "Malaysian",
        "dietTags": ["balanced"],
        "ingredients": [
          {
            "name": "White rice",
            "quantity": 150,
            "unit": "g",
            "isAvailable": false,
            "estimatedPrice": 0.9,
            "currency": "MYR",
            "priceSource": "<catalogue-source>",
            "priceLastUpdated": "2026-01-01"
          }
        ],
        "instructions": ["Step one.", "Step two."],
        "preparationTime": 5,
        "cookingTime": 10,
        "servings": 2,
        "nutritionPerServing": {
          "calories": 0,
          "protein": 0,
          "carbohydrates": 0,
          "fat": 0,
          "basis": "reference-data"
        },
        "estimatedCost": {
          "total": 0,
          "perServing": 0,
          "currency": "MYR",
          "basis": "estimated"
        },
        "allergens": [],
        "warnings": []
      }
    ],
    "estimatedWeeklyCost": 0,
    "currency": "MYR",
    "nutritionPerDay": [
      { "date": "2026-12-07", "calories": 0, "protein": 0, "carbohydrates": 0, "fat": 0 }
    ],
    "warnings": ["Check packaging and cross-contamination information."]
  },
  "source": "fallback",
  "generatedAt": "<iso-8601-timestamp>"
}
```

### Example error response JSON

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The meal plan request is invalid.",
    "details": [
      {
        "field": "days",
        "message": "Number must be less than or equal to 7."
      }
    ]
  }
}
```

### Possible HTTP status codes

| Code | When |
|---|---|
| 200 | Plan generated or fallback returned |
| 400 | Validation failure |
| 401 | Authorization header present but token invalid |
| 403 | Disallowed CORS origin where enforced |
| 405 | Non-POST method |
| 413 | Body exceeds limit |
| 415 | Non-JSON content type |
| 429 | Rate limit or Gemini quota exceeded without fallback |
| 500 | Unexpected failure |
| 502 | Gemini invalid/error and no safe fallback |
| 503 | Required configuration unavailable |
| 504 | Gemini timeout and fallback unavailable |

### Rate-limit behaviour

- Guest: 30 requests/hour/IP (best-effort per isolate).
- Authenticated: 120 requests/hour/verified UID (best-effort per isolate).
- Invalid present token returns 401.
- Rate-limit errors use `429 RATE_LIMITED` with `Retry-After`.

### Relevant business rules

- The endpoint returns a plan suggestion only.
- The client validates the success payload with Zod and writes the plan to guest storage or Firestore only after user confirmation.
- Planned meals must never create food logs.
- Cost and nutrition are calculated by application code from reference data, never accepted from Gemini.
- Source must be explicit: `gemini`, `groq` or `fallback`.
- AI plans are reviewed deterministically; a plan failing allergen, diet or day/slot shape checks is rejected and replaced by the fallback.
- Fallback plans assemble suitable recipes from the built-in dataset, preferring a plan within the requested budget and otherwise the cheapest safe plan found.
- Serving changes recalculate quantities and estimates through shared logic.
- Incompatible units are never summed together in derived grocery lists.

---

## 21. POST `/api/substitutions/suggest`

**Status:** Planned — not implemented.

### Purpose

Suggest affordable alternatives for an ingredient while respecting dietary restrictions and allergies.

### HTTP method and route

```http
POST /api/substitutions/suggest
```

### Authentication requirements

Optional. Guests may call with stricter limits. A present `Authorization` header must be valid.

### Request headers

| Header | Required | Value |
|---|---|---|
| `Content-Type` | Yes | `application/json` |
| `Accept` | No | `application/json` |
| `Authorization` | No | `Bearer <firebase_id_token>` |
| `Origin` | Browser requests | Allowed origin from CORS policy |

### Request parameters

No path or query parameters. Body fields are defined in the validation rules.

### Example request JSON — planned

```json
{
  "ingredient": "chicken breast",
  "country": "MY",
  "currency": "MYR",
  "reason": "budget",
  "allergies": ["peanut"],
  "dietaryPreferences": ["halal"],
  "maxPrice": 12
}
```

### Validation rules

| Field | Type | Required | Rules |
|---|---|---|---|
| `ingredient` | string | Yes | 1–60 chars |
| `country` | string | No | Supported country code; default `MY` |
| `currency` | string | No | Supported currency; default `MYR` |
| `reason` | string | No | `budget`, `availability` or `diet` |
| `allergies` | string[] | No | Registry values where possible |
| `dietaryPreferences` | string[] | No | Registry values where possible |
| `maxPrice` | number | No | Non-negative and bounded |

### Example success response JSON — planned

```json
{
  "original": {
    "name": "chicken breast",
    "estimatedPrice": 0,
    "currency": "MYR",
    "basis": "estimated"
  },
  "alternatives": [
    {
      "name": "<alternative-ingredient>",
      "estimatedPrice": 0,
      "currency": "MYR",
      "saving": 0,
      "reason": "lower estimated cost",
      "source": "catalogue",
      "warnings": ["Estimates only; actual prices vary by store and date."]
    }
  ],
  "warnings": ["Estimates only; not live supermarket pricing."]
}
```

### Example error response JSON — planned

```json
{
  "error": {
    "code": "ALLERGEN_CONFLICT",
    "message": "No safe alternative could be suggested for the selected restrictions.",
    "details": []
  }
}
```

### Possible HTTP status codes

| Code | When |
|---|---|
| 200 | Alternatives found |
| 400 | Validation failure |
| 401 | Authorization header present but token invalid |
| 403 | Disallowed CORS origin where enforced |
| 405 | Non-POST method |
| 413 | Body exceeds limit |
| 415 | Non-JSON content type |
| 429 | Rate limit or AI quota exceeded |
| 500 | Unexpected failure |
| 502 | External AI suggestion failed and catalogue fallback unavailable |
| 503 | Catalogue/config unavailable |
| 504 | External AI timeout where no catalogue result exists |

### Rate-limit behaviour

- Guest: proposed 30/hour/IP.
- Authenticated: proposed 120/hour/verified UID.
- Catalogue-first results should avoid unnecessary Gemini calls.
- Invalid present token returns 401.

### Relevant business rules

- Alternatives must be filtered by allergies and dietary preferences.
- Unknown alternatives must not be claimed safe.
- Price differences are deterministic.
- Gemini may suggest culinary alternatives only; catalogue values determine estimated prices.
- Prices are estimates, not live supermarket prices.
- If no safe alternative exists, return a safe error rather than inventing one.

---

## 22. POST `/api/cooking/generate-steps`

**Status:** Planned — not implemented. Optional endpoint.

### Purpose

Generate extra step guidance only when stored recipe instructions are insufficient. Basic Cook With Me navigation must not call this endpoint.

### HTTP method and route

```http
POST /api/cooking/generate-steps
```

### Authentication requirements

Required. A valid Firebase ID token is mandatory.

### Request headers

| Header | Required | Value |
|---|---|---|
| `Content-Type` | Yes | `application/json` |
| `Accept` | No | `application/json` |
| `Authorization` | Yes | `Bearer <firebase_id_token>` |
| `Origin` | Browser requests | Allowed origin from CORS policy |

### Request parameters

No path or query parameters. Body fields are defined in the validation rules.

### Example request JSON — planned

```json
{
  "recipeId": "<recipe-id>",
  "recipeName": "<recipe-name>",
  "ingredients": ["egg", "rice"],
  "existingSteps": ["<existing-step>"],
  "skillLevel": "beginner",
  "equipment": ["pot", "stove"]
}
```

### Validation rules

| Field | Type | Required | Rules |
|---|---|---|---|
| `recipeId` | string | Yes | 1–120 chars |
| `recipeName` | string | No | 1–120 chars |
| `ingredients` | string[] | No | Max 30 items |
| `existingSteps` | string[] | No | Max 40 items |
| `skillLevel` | string | No | `beginner`, `intermediate` or `advanced` |
| `equipment` | string[] | No | Max 20 items |

### Example success response JSON — planned

```json
{
  "recipeId": "<recipe-id>",
  "steps": [
    {
      "order": 1,
      "instruction": "<validated-step-instruction>",
      "timerSeconds": null,
      "tip": "<optional-tip>"
    }
  ],
  "source": "gemini",
  "generatedAt": "<iso-8601-timestamp>",
  "warnings": ["Stored recipe instructions remain the primary guide."]
}
```

### Example error response JSON — planned

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "A valid Firebase ID token is required.",
    "details": []
  }
}
```

### Possible HTTP status codes

| Code | When |
|---|---|
| 200 | Additional validated steps returned |
| 400 | Validation failure |
| 401 | Token missing, invalid or expired |
| 403 | Valid token but operation not allowed |
| 404 | Referenced recipe resource not found where applicable |
| 405 | Non-POST method |
| 413 | Body exceeds limit |
| 415 | Non-JSON content type |
| 429 | Rate limit or AI quota exceeded |
| 500 | Unexpected failure |
| 502 | Gemini unavailable and no usable stored steps |
| 503 | Required configuration unavailable |
| 504 | Gemini timeout |

### Rate-limit behaviour

- Authenticated only: proposed 60/hour/verified UID.
- Guest access is not allowed.
- Repeated requests for the same recipe should be avoided by the client.

### Relevant business rules

- Must not be called for next/previous navigation.
- Must not be called for timers, checklist state or progress state.
- Stored recipe instructions remain the authoritative source.
- Output must be schema-validated.
- Gemini output must not introduce allergens or unsafe cooking guidance without validation.
- If the client has usable stored steps, use them instead of calling Gemini.

---

## 23. GET `/api/foods/search`

**Status:** Planned — not implemented.

### Purpose

Search the nutrition reference catalogue used for estimated calorie and macronutrient calculations.

### HTTP method and route

```http
GET /api/foods/search
```

### Authentication requirements

Public. No token required.

### Request headers

| Header | Required | Value |
|---|---|---|
| `Accept` | No | `application/json` |
| `Origin` | Browser requests | Allowed origin from CORS policy |

### Request parameters

| Name | Location | Type | Required | Rules |
|---|---|---|---|---|
| `q` | Query | string | Yes | 1–60 chars |
| `limit` | Query | integer | No | 1–50; default 20 |

### Example request JSON

No request body is used.

```http
GET /api/foods/search?q=egg&limit=10
```

### Validation rules

- `q` must be present and non-empty after trimming.
- `q` must not exceed 60 characters.
- `limit` must be an integer between 1 and 50.
- Unknown query parameters should be ignored or rejected consistently.
- Query string must respect the planned size limit.

### Example success response JSON — planned

```json
{
  "results": [
    {
      "foodId": "<food-id>",
      "foodName": "<food-name>",
      "servingUnit": "100 g",
      "caloriesPer100g": 0,
      "proteinPer100g": 0,
      "carbohydratesPer100g": 0,
      "fatPer100g": 0,
      "dataSource": "<reference-source>",
      "lastUpdated": "<iso-date-or-null>"
    }
  ],
  "query": "egg",
  "limit": 10
}
```

### Example error response JSON — planned

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The search query is invalid.",
    "details": [
      {
        "field": "q",
        "message": "Must be between 1 and 60 characters."
      }
    ]
  }
}
```

### Possible HTTP status codes

| Code | When |
|---|---|
| 200 | Search completed |
| 400 | Missing or invalid query parameter |
| 403 | Disallowed CORS origin where enforced |
| 404 | Route unavailable |
| 405 | Non-GET method |
| 413 | Query string exceeds limit |
| 429 | Rate limit exceeded |
| 500 | Unexpected failure |
| 503 | Catalogue unavailable |

### Rate-limit behaviour

Public: proposed 120/hour/IP. Authenticated requests do not receive private-data access.

### Relevant business rules

- Values are reference estimates.
- Return `dataSource` and `lastUpdated` when available.
- Do not claim medical accuracy.
- Do not send private user data to Gemini from this endpoint.
- Search must never claim live grocery pricing.

---

## 24. GET `/api/groceries/search`

**Status:** Planned — not implemented.

### Purpose

Search the manually maintained grocery catalogue used for estimated ingredient costs.

### HTTP method and route

```http
GET /api/groceries/search
```

### Authentication requirements

Public. No token required.

### Request headers

| Header | Required | Value |
|---|---|---|
| `Accept` | No | `application/json` |
| `Origin` | Browser requests | Allowed origin from CORS policy |

### Request parameters

| Name | Location | Type | Required | Rules |
|---|---|---|---|---|
| `q` | Query | string | Yes | 1–60 chars |
| `country` | Query | string | No | Supported country code; default `MY` |
| `currency` | Query | string | No | Supported currency; default based on country |
| `limit` | Query | integer | No | 1–50; default 20 |

### Example request JSON

No request body is used.

```http
GET /api/groceries/search?q=rice&country=MY
```

### Validation rules

- `q` must be present, non-empty and at most 60 characters.
- `country` must be supported when provided.
- `currency` must be supported and consistent with country where possible.
- `limit` must be an integer between 1 and 50.
- Query string must respect the planned size limit.

### Example success response JSON — planned

```json
{
  "results": [
    {
      "itemId": "<item-id>",
      "itemName": "<item-name>",
      "category": "grain",
      "unit": "kg",
      "estimatedPrice": 0,
      "currency": "MYR",
      "country": "MY",
      "priceSource": "<manual-source-or-null>",
      "lastUpdated": "<iso-date-or-null>"
    }
  ],
  "query": "rice",
  "country": "MY",
  "disclaimer": "Estimated prices only; not live supermarket pricing."
}
```

### Example error response JSON — planned

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The grocery search request is invalid.",
    "details": [
      {
        "field": "country",
        "message": "Unsupported country code."
      }
    ]
  }
}
```

### Possible HTTP status codes

| Code | When |
|---|---|
| 200 | Search completed |
| 400 | Missing or invalid query parameter |
| 403 | Disallowed CORS origin where enforced |
| 404 | Route unavailable |
| 405 | Non-GET method |
| 413 | Query string exceeds limit |
| 429 | Rate limit exceeded |
| 500 | Unexpected failure |
| 503 | Catalogue unavailable |

### Rate-limit behaviour

Public: proposed 120/hour/IP. Authenticated requests do not receive private-data access.

### Relevant business rules

- Never present catalogue values as live market prices.
- Include source and last-updated metadata where available.
- Distinguish catalogue estimates from user-entered actual purchase prices.
- Price calculations remain deterministic and application-owned.
- Gemini must not be used as the authoritative price source.

---

## 25. POST `/api/assistant/ask`

**Status:** Implemented — Phase 7 (2026-12-03). The Ask BiteWise in-app assistant endpoint (PRD §26, ARCHITECTURE ADR-013).

### Purpose

Answer a user's question about how the BiteWise app works, grounded in the curated knowledge base, and optionally propose a "log a food" action for the user to confirm client-side. This endpoint never reads or writes Firestore and never receives private user data.

### HTTP method and route

```http
POST /api/assistant/ask
```

### Authentication requirements

Optional. Guests may call with stricter rate limits; a present `Authorization` header must contain a valid Firebase ID token (identical semantics to `/api/recipes/generate`).

### Request headers

| Header | Required | Value |
|---|---|---|
| `Content-Type` | Yes | `application/json` |
| `Accept` | No | `application/json` |
| `Authorization` | No | `Bearer <firebase_id_token>` (higher rate bucket) |
| `Origin` | Browser requests | Allowed origin from CORS policy |

### Request parameters

No path or query parameters. Body fields:

```json
{
  "question": "What does the 'I ate this meal' button do?",
  "history": [
    { "role": "user", "text": "How do I plan a week?" },
    { "role": "assistant", "text": "Open the meal planner and add meals to slots." }
  ]
}
```

### Validation rules

| Field | Type | Required | Rules |
|---|---|---|---|
| `question` | string | Yes | 3–500 chars after trimming |
| `history` | array | No | Max 6 items; each `{role: "user"\|"assistant", text: 1–500 chars}` |

The request body is capped by the shared `MAX_BODY_BYTES` limit (16 KiB).

### Example success response JSON — implemented

```json
{
  "answer": "Planning a meal never logs what you ate. After you actually eat it, open the meal planner and press 'I ate this meal' on that meal, choose the portion and confirm. Only then does a food log appear, and the nutrition tracker and dashboard update from it.",
  "source": "gemini",
  "followUps": ["How do I delete a food log?", "What is a portion?"],
  "proposedAction": null,
  "answeredAt": "2026-12-03T12:00:00.000Z"
}
```

With a proposed action (only when the AI proposal passes deterministic catalogue validation):

```json
{
  "answer": "I can add 2 boiled eggs to your breakfast for today. Check the details and confirm below, then it will be logged.",
  "source": "gemini",
  "followUps": [],
  "proposedAction": {
    "kind": "log-food",
    "foodId": "egg",
    "displayName": "Egg",
    "quantity": 2,
    "unit": "piece",
    "mealSlot": "breakfast"
  },
  "answeredAt": "2026-12-03T12:00:00.000Z"
}
```

Rules for `proposedAction`:

- `kind` is always `log-food` (the only Phase 7 action).
- `foodId` must resolve to a trusted catalogue item (by id, display name or alias); the server normalises it to the canonical id and display name.
- `quantity` must be a finite number between 0.1 and 2000; `unit` must be one of `g`, `kg`, `ml`, `piece`, `cup`, `tbsp`, `tsp`; `mealSlot` must be one of `breakfast`, `lunch`, `dinner`, `snack`.
- An invalid or absent proposal is returned as `null`; the answer text still displays. The assistant never executes the action: the client shows a confirmation card and only a user press of Confirm writes anything (through the existing nutrition service).

`source` values: `gemini` (primary AI rung), `groq` (secondary rung), `faq-fallback` (deterministic keyword-scored match over the curated FAQ, used when both AI rungs fail or are unconfigured).

### Example error response JSON — implemented

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The request body is invalid.",
    "details": [{ "field": "question", "message": "Question must be at least 3 characters." }]
  }
}
```

### Possible HTTP status codes

| Status | Meaning |
|---|---|
| 200 | Answer served (from any rung, including the FAQ fallback) |
| 400 | Invalid JSON or body failing validation |
| 401 | Present token invalid or expired |
| 403 | Origin not allowed |
| 405 | Non-POST method |
| 413 | Body too large |
| 429 | Rate limit exceeded |
| 503 | Token verification temporarily unavailable |

Note: there is no AI-unavailable error code for this endpoint. When both AI rungs fail, the deterministic FAQ rung answers (or honestly states it cannot), so the response is always `200` with a labelled `source`.

### Rate-limit behaviour

- Guest: 20/hour/IP (implemented, best-effort in-memory).
- Authenticated: 80/hour/verified UID (implemented, best-effort).
- Invalid present token returns `401`.

### Relevant business rules

- The prompt sent to the AI contains only the question, the prior conversation text and the curated knowledge base: no UIDs, emails, tokens, Firestore documents or guest records.
- The AI never supplies nutrition, cost or allergen values; the confirmation card computes nutrition client-side from the trusted catalogue.
- Answers must be bounded, plain-language and free of em-dashes; answers not supportable by the knowledge base must be refused honestly rather than invented.
- The FAQ fallback answer is shown to the user as a normal answer with no service-status prefix (user preference 2026-12-03); the response `source` field (`faq-fallback`) keeps the label for API honesty.
- The endpoint is stateless: no conversation storage, no Firestore access, no cookies.

---

## 26. API completion checklist

Before any endpoint may be marked Implemented or Verified, all applicable checks must be completed.

| Check | Status |
|---|---|
| Function file exists at correct route path | Not started |
| Implemented method matches this specification | Not started |
| Request validation implemented | Not started |
| Authentication implemented where required | Not started |
| Optional endpoints reject invalid presented tokens | Not started |
| CORS implemented with explicit allow-list | Not started |
| Request-size limits implemented | Not started |
| Rate-limit behaviour implemented or explicitly documented as best effort | Not started |
| Gemini timeout implemented | Not started |
| Fallback behaviour implemented where applicable | Not started |
| Source labels returned for generated content | Not started |
| Allergen checks applied deterministically | Not started |
| Nutrition and cost recalculated outside Gemini | Not started |
| Safe error responses implemented | Not started |
| No secrets or private records returned in responses or logs | Not started |
| Example request verified against implementation | Not started |
| Example success response verified against implementation | Not started |
| Example error responses verified against implementation | Not started |
| `docs/API_SPEC.md` statuses updated to Verified only after evidence exists | Not started |
