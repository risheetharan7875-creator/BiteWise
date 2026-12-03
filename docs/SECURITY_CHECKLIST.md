# BiteWise Security Checklist

Status: **Written**. Phase 1–6 security controls (meal-plan generation API, budget/grocery logic, planner persistence, nutrition targets/food logs, dashboard aggregation, Student Survival Mode, the guided Cook With Me flow and the user-driven ingredient substitution) are **Implemented**; Phase 7 (Ask BiteWise assistant) security controls are **Implemented**: the assistant prompt carries only question and conversation text, the endpoint is stateless and never touches Firestore, and the confirmed action executes client-side through the existing `foodLogs` path. Controls with direct Vitest coverage in the repository are marked **Verified**. Firestore rules are published, including the Phase 4 `groceryPrices` rule; the Phase 6 student profile lives at `users/{uid}/profile/student` inside the already-published Phase 1 `profile` rule (verified in production 2026-12-03), while Phase 6 B and C required no new rules (the ingredient checklist lives on the existing `cookingSessions` path and substitutions on the existing `recipes` path). Phase 7 required no new rules or secrets.  
Last reviewed: 2026-12-03  
Source of truth: BiteWise Master Prompt, `docs/ARCHITECTURE.md`, `docs/AI_AGENT_RULES.md` and the current repository state.

## Status and scope legend

Use only these status values in this checklist:

| Status | Meaning |
|---|---|
| Not started | Work has not been implemented or configured. |
| In progress | Work has begun but is incomplete or unverified. |
| Implemented | Code or configuration exists, but no verification evidence has been recorded. |
| Verified | Implementation was executed and passed a documented test or inspection. |
| Not applicable | The control is excluded from the MVP or deliberately not used. |

Scope indicates where a control belongs:

| Scope | Meaning |
|---|---|
| Code | Frontend, shared logic, or Cloudflare Pages Functions source. |
| Dashboard | Firebase Console, Cloudflare Dashboard, Google Cloud Console or GitHub configuration. |
| Both | Requires code and dashboard configuration. |
| Process | Manual review, operational procedure or documented decision. |

Security controls for Phases 1–5 are implemented in code and verified. Verification evidence: the Vitest suite (280 passing tests across 24 suites covering authentication, guest storage, request validation, allergen safety, nutrition/cost computation, budget arithmetic, grocery consolidation, meal-plan generation, the Groq second rung, nutrition targets and food logs, duplicate meal-log prevention, dashboard aggregation, fallback behaviour, fallback-library consistency and coverage, token verification and response validation) plus a completed production end-to-end review on 2026-12-02 (sign-in, Gemini generation, fallback path, Firestore persistence with published rules). Phase 5 required no new Firestore rules: the `foodLogs` and `nutritionGoals` subcollections were already covered by the published rules, and all nutrition values are computed in application code from the trusted per-100 g reference catalogue — Gemini is never asked for nutritional values.

---

## 1. Security overview

BiteWise must protect user data, secrets and API access while remaining a free-tier hackathon MVP.

### 1.1 Security principles

1. Private data belongs only to the authenticated Firebase UID that owns it.
2. Guest data stays in the browser and must never be treated as secure storage.
3. Secrets stay on Cloudflare; frontend code must never contain API keys or service account credentials.
4. All external inputs and AI outputs must be validated.
5. UI hiding is not access control.
6. Allergy safety is deterministic and conservative.
7. Budget, nutrition and cost values are calculated by application code, not Gemini.
8. Errors and logs must not expose secrets, tokens or private records.
9. A control is Verified only after a documented test or inspection.
10. The app must minimise personal information sent to third parties, especially Gemini.

### 1.2 Current security state

| Area | Scope | Status |
|---|---|---|
| Firebase Authentication configuration | Dashboard | Verified (production sign-in, 2026-12-02) |
| Firestore database and rules | Dashboard | Verified (Phase 3 + Phase 4 `groceryPrices` published; signed-in persistence and price overrides confirmed, 2026-12-02) |
| Frontend auth state handling | Code | Verified (Vitest) |
| Guest localStorage implementation | Code | Verified (Vitest, schema v2 migration) |
| Cloudflare Pages Functions | Code | Verified (production recipe generation + fallback, 2026-12-02; meal-plan endpoint production-verified 2026-12-02 with labelled fallback, validation and error paths) |
| Gemini secret configuration | Dashboard | Verified (real Gemini responses in production, 2026-12-02) |
| Assistant privacy boundary (Phase 7) | Code | Implemented — the `/api/assistant/ask` prompt contains only question and conversation text plus the curated knowledge base; no UIDs, emails, tokens or private records; the endpoint never reads or writes Firestore (Vitest privacy cases) |
| Assistant action safety (Phase 7) | Code | Implemented — AI-proposed actions are validated against the trusted catalogue server-side; writes happen only client-side after explicit user confirmation through the existing `foodLogs` service |
| Firebase ID token verification | Code | Verified (Vitest crypto tests + production signed-in generation, 2026-12-02) |
| CORS, request-size and rate-limit controls | Code | Implemented (best-effort, `shared/http.ts`) |
| Security tests | Code | Verified (280 Vitest tests across 24 suites) |
| Production deployment security review | Both | Verified (end-to-end checklist, 2026-12-02) |

---

## 2. Authentication

| ID | Required control | Scope | Status |
|---|---|---|---|
| AUTH-01 | Use Firebase Authentication for all registered-user identity operations. | Both | Not started |
| AUTH-02 | Enable email/password authentication. | Dashboard | Not started |
| AUTH-03 | Enable Google sign-in. | Both | Not started |
| AUTH-04 | Support password reset through Firebase. | Both | Not started |
| AUTH-05 | Treat email verification as optional unless explicitly required later. | Dashboard | Not started |
| AUTH-06 | Do not build a custom password store or custom session database. | Code | Not applicable |
| AUTH-07 | Do not use Firebase Anonymous Authentication. | Dashboard | Not applicable |
| AUTH-08 | Use Firebase UID as the ownership key for all private records. | Code | Not started |
| AUTH-09 | Resolve auth state before rendering private data. | Code | Not started |

---

## 3. Email/password authentication

| ID | Required control | Scope | Status |
|---|---|---|---|
| EMAIL-01 | Registration must use Firebase Authentication SDK methods only. | Code | Not started |
| EMAIL-02 | Login errors must be shown with safe, non-sensitive messages. | Code | Not started |
| EMAIL-03 | Password reset must use Firebase reset flows. | Code | Not started |
| EMAIL-04 | Password reset responses must not reveal whether an email is registered beyond Firebase's standard behaviour. | Code | Not started |
| EMAIL-05 | The client must never store passwords in localStorage, Firestore or analytics. | Code | Not started |
| EMAIL-06 | Password fields must use appropriate input types and autocomplete attributes. | Code | Not started |
| EMAIL-07 | Email/password provider must be enabled in the correct Firebase project. | Dashboard | Not started |

---

## 4. Google authentication

| ID | Required control | Scope | Status |
|---|---|---|---|
| GOOGLE-01 | Enable the Google provider in Firebase Authentication. | Dashboard | Not started |
| GOOGLE-02 | Configure OAuth consent details using approved project information only. | Dashboard | Not started |
| GOOGLE-03 | Request only the minimum standard scopes needed for sign-in. | Dashboard | Not started |
| GOOGLE-04 | Configure authorised domains for local, preview and production origins. | Dashboard | Not started |
| GOOGLE-05 | Handle popup closed, network and provider errors safely. | Code | Not started |
| GOOGLE-06 | Do not store Google access tokens in localStorage or Firestore. | Code | Not started |
| GOOGLE-07 | Test sign-in only after real credentials/project configuration exist. | Both | Not started |

Use placeholders until configuration exists:

- `<FIREBASE_PROJECT_ID>`
- `<FIREBASE_WEB_API_KEY_PUBLIC_CONFIG>`
- `<PRODUCTION_ORIGIN>`
- `<PREVIEW_ORIGIN>`
- `<LOCAL_DEV_ORIGIN>`

---

## 5. Session handling

| ID | Required control | Scope | Status |
|---|---|---|---|
| SESSION-01 | Use Firebase SDK-managed auth state rather than a custom session store. | Code | Not started |
| SESSION-02 | Never place Firebase ID tokens or refresh tokens in localStorage. | Code | Not started |
| SESSION-03 | Attach ID tokens only to protected Cloudflare API requests. | Code | Not started |
| SESSION-04 | Refresh or retrieve current ID tokens through the Firebase SDK. | Code | Not started |
| SESSION-05 | Clear user-specific caches when auth identity changes. | Code | Not started |
| SESSION-06 | Prevent stale account data from rendering during sign-in or sign-out transitions. | Code | Not started |
| SESSION-07 | Protected routes must redirect or show a safe state when authentication is unavailable. | Code | Not started |

---

## 6. Guest-mode limitations

Guest mode is a convenience mode, not a secure account mode.

Explicit limitations:

- Guest data is stored only in the current browser.
- Guest data is **not encrypted** by BiteWise.
- Guest data is readable by scripts executing on the same origin and may be affected by browser extensions, device sharing, cache clearing or storage failure.
- Guest data does not sync across devices.
- Guest data is not protected by Firebase UID Security Rules because it is not in Firestore.
- Guests must not be able to read private Firestore records.
- Guest mode must not imply account-level security or permanence.

| ID | Required control | Scope | Status |
|---|---|---|---|
| GUEST-01 | Show a UI notice that guest data is temporary and device-specific. | Code | Not started |
| GUEST-02 | Do not describe guest storage as secure or encrypted. | Code | Not applicable |
| GUEST-03 | Do not allow guests to access `users/{uid}` data. | Code | Not started |
| GUEST-04 | Do not store passwords, API keys or tokens in guest storage. | Code | Not started |
| GUEST-05 | Keep guest data separate from authenticated-user Firestore data until explicit migration. | Code | Verified (2026-12-03 — guests write only to localStorage; the sign-in-triggered automatic migration is the single transfer path) |
| GUEST-06 | Handle storage quota, unavailable storage and corrupt data safely. | Code | Not started |

---

## 7. localStorage security

| ID | Required control | Scope | Status |
|---|---|---|---|
| LS-01 | Use the versioned key `bitewise_guest_v1`. | Code | Not started |
| LS-02 | Validate the stored shape with Zod or equivalent before use. | Code | Not started |
| LS-03 | Use unique record IDs and `updatedAt` timestamps. | Code | Not started |
| LS-04 | Catch JSON parse failures without crashing the app. | Code | Not started |
| LS-05 | Quota errors must produce a visible warning and preserve user input where possible. | Code | Not started |
| LS-06 | Never store secrets, auth tokens or passwords. | Code | Not started |
| LS-07 | Avoid storing sensitive personal or medical details beyond required product fields. | Code | Not started |
| LS-08 | Clear guest data only after verified successful migration or explicit user action. | Code | Verified (2026-12-03, Vitest — the auth context clears only on `verified: true`; also covers the user's explicit clear-guest action) |

**Security statement:** localStorage is unencrypted browser storage. BiteWise must not present it as secure storage.

---

## 8. Guest-to-account migration security

| ID | Required control | Scope | Status |
|---|---|---|---|
| MIG-01 | Ask explicit user permission before migration. | Code | Superseded by product decision (2026-12-03): the migration is automatic on sign-in — the user's own sign-in or sign-up action is the explicit trigger, and guest data never leaves the browser without it; no separate import permission prompt exists |
| MIG-02 | Validate every guest record before writing to Firestore. | Code | Verified (records come from the schema-validated `readGuestData` payload; typed document mapping, Vitest) |
| MIG-03 | Map guest records to the authenticated user's UID only. | Code | Verified (Vitest — ownerId/uid set on every planned document from the signed-in user) |
| MIG-04 | Use deterministic document IDs derived from guest record IDs. | Code | Verified (Vitest — `guest_` prefixes, preserved recipe ids, fixed singletons) |
| MIG-05 | Check for existing user records before writing. | Code | Verified (Vitest — pre-seeded destinations are detected) |
| MIG-06 | Never silently overwrite existing user records. | Code | Verified (Vitest — skip-if-exists with honest reporting; singletons replaced by design and reported) |
| MIG-07 | Use Firestore batch writes within documented limits. | Code | Verified (Vitest — refuses above 450 documents) |
| MIG-08 | Verify writes before clearing localStorage. | Code | Verified (Vitest — post-commit re-read gate; production exercise 2026-12-03) |
| MIG-09 | Preserve guest data on failure and allow retry. | Code | Verified (Vitest — unverified/batch-failure summaries keep the data; retry notice and automatic retry on the next sign-in) |
| MIG-10 | Display an honest migration result with failed-record details where safe. | Code | Verified (Vitest — written/skipped/replaced summary shown) |
| MIG-11 | Do not send auth tokens or private user documents to Gemini during migration. | Code | Not applicable |

Migration security tests:

| Test ID | Test | Expected result | Status |
|---|---|---|---|
| MIG-T01 | Start migration with existing destination record ID conflict. | Existing record is not overwritten; conflict is reported. | Verified (Vitest — skip-if-exists suite cases) |
| MIG-T02 | Interrupt migration midway and retry. | Retry creates no duplicate authoritative records. | Verified (Vitest — idempotent retry case) |
| MIG-T03 | Force a write failure. | Guest localStorage remains intact. | Verified (Vitest — batch failure and verification failure cases; clearing is gated on `verified`) |
| MIG-T04 | Force successful migration. | Local data clears only after verification. | Verified (Vitest + production exercise 2026-12-03) |

---

## 9. Firebase ID token verification

Cloudflare Pages Functions must verify Firebase ID tokens for protected endpoints.

| ID | Required control | Scope | Status |
|---|---|---|---|
| TOKEN-01 | Require `Authorization: Bearer <firebase_id_token>` for protected endpoints. | Code | Verified (optional auth on `/api/recipes/generate`; signed-in generation confirmed in production) |
| TOKEN-02 | Reject missing, malformed or expired tokens. | Code | Verified (Vitest) |
| TOKEN-03 | Verify signature using Google/Firebase public signing keys. | Code | Verified (Vitest, securetoken JWK endpoint) |
| TOKEN-04 | Verify issuer, audience, expiry, issued-at and subject claims. | Code | Verified (Vitest) |
| TOKEN-05 | Do not trust client-supplied UID fields as authority. | Code | Implemented (UID only ever derived from the verified token) |
| TOKEN-06 | Do not log raw tokens. | Code | Implemented (no logging of tokens anywhere in Functions) |
| TOKEN-07 | Test Firebase Admin SDK compatibility before using it in Cloudflare Workers. | Code | Not applicable (Admin SDK not used) |
| TOKEN-08 | Use a Web Crypto-compatible verification approach if Admin SDK is incompatible. | Code | Implemented (Web Crypto RSASSA-PKCS1-v1_5, SHA-256, JWK cache) |
| TOKEN-09 | Do not expose Firebase service account credentials in frontend, source control or Cloudflare configuration. | Process | Not applicable |

The confirmed architecture does not require a Firebase service account. Service account credentials must not be created, committed or exposed for this MVP.

---

## 10. Firestore Security Rules

### 10.1 Access matrix

| Path | Read | Write | Scope | Status |
|---|---|---|---|---|
| `users/{uid}/**` | Only matching authenticated UID | Only matching authenticated UID | Dashboard | Verified (rules published, including Phase 4 `groceryPrices`) |
| `users/{uid}/groceryPrices/{ingredientId}` | Only matching authenticated UID | Only matching authenticated UID | Budget | Verified (published; signed-in price-override persistence confirmed, 2026-12-02). The same rule path also covers user line prices for non-catalogue grocery items — the document id is the grocery line key |
| `users/{uid}/profile/student` | Only matching authenticated UID | Only matching authenticated UID (create/update; delete denied) | Student survival mode | Verified (2026-12-03): stored inside the Phase 1 owner-only `profile` rule, already published — signed-in student profile persistence confirmed in production. The redundant `studentProfile` block was removed from `firestore.rules` |
| `foodCatalog/{foodId}` | Public read if exposed through app | Client write denied | Dashboard | Not applicable (catalogues are bundled in `shared/`) |
| `groceryCatalog/{itemId}` | Public read if exposed through app | Client write denied | Dashboard | Not applicable (catalogues are bundled in `shared/`) |

### 10.2 Required rule properties

| ID | Required control | Scope | Status |
|---|---|---|---|
| FS-01 | Require `request.auth != null` for all private records. | Dashboard | Implemented (published Phase 3 rules) |
| FS-02 | Require `request.auth.uid == uid` for every private document and subcollection. | Dashboard | Verified (all rules published, including Phase 4) |
| FS-03 | Deny client writes to reference catalogues. | Dashboard | Implemented |
| FS-04 | Avoid rules that rely on client-supplied owner fields. | Dashboard | Implemented |
| FS-05 | Publish rules only to the correct Firebase project. | Dashboard | Verified (published to `bitewise-b88f5`) |
| FS-06 | Test rules before publishing. | Dashboard | Implemented (manual production verification; automated emulator tests pending) |

### 10.3 Implemented rule pattern

The rules below are implemented in `firestore.rules`. The Phase 4 `groceryPrices` rule is published (2026-12-02). The Phase 6 student profile is stored at `users/{uid}/profile/student` inside the Phase 1 `profile` rule that the published rules already permit — verified in production on 2026-12-03 (the redundant `studentProfile` block was removed from `firestore.rules` after the move).

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;

      // Subcollections (abridged): profile (delete denied), recipes,
      // budgets, expenses, mealPlans, foodLogs, nutritionGoals,
      // cookingSessions, groceryPrices — all owner-only. The Phase 6
      // student profile lives at profile/student inside the profile
      // subcollection; there is no separate studentProfile rule.
      match /profile/{profileId} {
        allow read, create, update: if request.auth != null && request.auth.uid == uid;
        allow delete: if false;
      }

      match /groceryPrices/{ingredientId} {
        allow read, create, update, delete: if request.auth != null && request.auth.uid == uid;
      }
    }

    // Catalogues are bundled in shared/ — no public catalogue documents
    // exist, and the catch-all below denies every other path.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

### 10.4 Specific unauthorised-access tests

These tests must be executed with the Firebase emulator or a dedicated test project. Never use production user data. Owner-path access (including `groceryPrices` writes by the signed-in owner) was verified in production on 2026-12-02; cross-user denial remains to be exercised in the emulator.

| Test ID | Test description | Expected result | Status |
|---|---|---|---|
| FS-T01 | User A reads own `users/{uidA}/recipes/{recipeId}`. | Allowed. | Not started |
| FS-T02 | User B reads `users/{uidA}/recipes/{recipeId}`. | Denied with permission-denied. | Not started |
| FS-T03 | User B reads `users/{uidA}/mealPlans/{planId}`. | Denied with permission-denied. | Not started |
| FS-T03a | User B reads `users/{uidA}/groceryPrices/{ingredientId}`. | Denied with permission-denied. | Not started |
| FS-T04 | Unauthenticated client reads `users/{uidA}/profile/details`. | Denied with permission-denied. | Not started |
| FS-T05 | User B creates a document under `users/{uidA}/expenses`. | Denied with permission-denied. | Not started |
| FS-T06 | User B updates another user's `nutritionGoals/primary-goal`. | Denied with permission-denied. | Not started |
| FS-T07 | User B deletes another user's `foodLogs/{logId}`. | Denied with permission-denied. | Not started |
| FS-T08 | User B submits a batch containing one own-path write and one other-UID write. | Entire batch denied; no unauthorised write persists. | Not started |
| FS-T09 | Any signed-in or unauthenticated client writes to `foodCatalog/{foodId}`. | Denied with permission-denied. | Not started |
| FS-T10 | Any signed-in or unauthenticated client writes to `groceryCatalog/{itemId}`. | Denied with permission-denied. | Not started |
| FS-T11 | Unauthenticated client reads a public catalogue document. | Allowed, if catalogue read access is intended. | Not started |
| FS-T12 | User B uses a crafted client UID field to access User A records. | Denied; rules rely on `request.auth.uid`, not request body. | Not started |

---

## 11. User data ownership

| ID | Required control | Scope | Status |
|---|---|---|---|
| OWN-01 | All private records live under `users/{uid}`. | Code | Not started |
| OWN-02 | No private record is stored in a global or shared collection. | Code | Not started |
| OWN-03 | Dashboard reads only the signed-in user's records. | Code | Not started |
| OWN-04 | Derived dashboard values create no duplicate authoritative records. | Code | Not started |
| OWN-05 | Guest-to-account migration targets only the authenticated UID. | Code | Verified (2026-12-03, Vitest — every planned document carries the signed-in user's uid) |
| OWN-06 | Logout clears user-specific in-memory state. | Code | Not started |
| OWN-07 | Account switching cannot display previous user data. | Code | Not started |
| OWN-08 | Catalogue data is public reference data, not private user data. | Dashboard | Not started |

---

## 12. API endpoint protection

| ID | Required control | Scope | Status |
|---|---|---|---|
| API-01 | Reject unsupported HTTP methods. | Code | Implemented (405 on non-POST for recipe and meal-plan generation) |
| API-02 | Validate all request bodies and query parameters. | Code | Verified (Vitest, `shared/request-schema.ts`) |
| API-03 | Verify Firebase ID tokens on protected endpoints. | Code | Implemented (optional-auth pattern, 401 on invalid) |
| API-04 | Allow guest requests only on explicitly planned endpoints. | Code | Implemented (recipe and meal-plan generation are the only guest-accessible AI endpoints) |
| API-05 | Apply CORS restrictions. | Code | Implemented (same-origin + localhost dev, 403 otherwise) |
| API-06 | Apply request-size limits. | Code | Implemented (16 KB, 413 `PAYLOAD_TOO_LARGE`) |
| API-07 | Apply Gemini timeouts. | Code | Implemented (12 s AbortController, fallback on timeout) |
| API-08 | Return consistent JSON error responses. | Code | Implemented (standard `{ error: { code, message, details } }` shape) |
| API-09 | Do not expose stack traces, secrets, prompts with private data or internal paths. | Code | Implemented (no logging or echoing of internals) |
| API-10 | Sanitise and schema-validate Gemini output before returning it. | Code | Verified (Vitest, `shared/gemini.ts` schema) |
| API-11 | Apply deterministic allergen checks after generation. | Code | Verified (Vitest, `shared/allergen-check.ts`) |
| API-12 | Apply best-effort rate limits. | Code | Implemented (per-isolate, 429 + Retry-After) |
| API-13 | Constrain free-text fields that enter AI prompts to a conservative character allowlist and bounded counts. | Code | Verified (Vitest, 2026-12: `customAllergies`/`customEquipment` in `shared/request-schema.ts` — letters/space/hyphen/apostrophe plus digits/parentheses for equipment, max 10/8 items, max 40 chars each; reject-and-fallback, never echo, on violation) |
| API-14 | Enforce free-text custom allergies deterministically, independent of AI cooperation. | Code | Verified (Vitest, 2026-12: `checkCustomAllergens` conservative name matching in the safety review and the fallback hard filter; every response using custom allergies carries the honest limits warning) |

---

## 13. AI provider key management

| ID | Required control | Scope | Status |
|---|---|---|---|
| GEM-01 | Store `GEMINI_API_KEY` only as a Cloudflare encrypted secret. | Dashboard | Verified (real Gemini responses in production, 2026-12-02) |
| GEM-02 | Never use a `VITE_` variable for the Gemini key. | Code | Implemented (key only read via `env` in the Function) |
| GEM-03 | Never commit the key to GitHub. | Process | Implemented (code review of commit history) |
| GEM-04 | Never store the key in localStorage, Firestore or logs. | Code | Implemented (key never leaves the Function runtime) |
| GEM-05 | Configure a separate secret value for each environment that needs AI. | Dashboard | In progress (single production Pages project) |
| GEM-06 | Use a configurable model name such as `<GEMINI_MODEL_NAME>`. | Dashboard | Implemented (`GEMINI_MODEL_NAME` optional, default `gemini-3.5-flash-lite` — free tier ~500 requests/day) |
| GEM-07 | Rotate the key if exposure is suspected. | Process | Not started (contingency) |
| GEM-08 | Verify absence from the production frontend bundle. | Code | Implemented (verified: no `VITE_` Gemini variables; Gemini code not importable from `src/`) |
| GRQ-01 | Store `GROQ_API_KEY` only as a Cloudflare encrypted secret. | Dashboard | Implemented (second-rung Groq responses verified in tests) |
| GRQ-02 | Never use a `VITE_` variable for the Groq key. | Code | Implemented (key only read via `env` in the Function) |
| GRQ-03 | Never commit the Groq key to GitHub. | Process | Implemented (`.dev.vars` git-ignored; only placeholders committed) |
| GRQ-04 | Never store the Groq key in localStorage, Firestore or logs. | Code | Implemented (key never leaves the Function runtime) |
| GRQ-05 | Use a configurable model name such as `<GROQ_MODEL_NAME>`. | Dashboard | Implemented (optional, default `openai/gpt-oss-120b`) |
| GRQ-06 | Verify absence from the production frontend bundle. | Code | Implemented (Groq code not importable from `src/`) |

The public Firebase web configuration is not an AI provider key and must not be confused with secret storage.

---

## 14. Cloudflare encrypted secrets

| ID | Required control | Scope | Status |
|---|---|---|---|
| CF-SEC-01 | Create `GEMINI_API_KEY` and `GROQ_API_KEY` through Cloudflare secret configuration. | Dashboard | Implemented |
| CF-SEC-02 | Configure backend-only environment settings, including the model name. | Dashboard | Implemented |
| CF-SEC-03 | Do not inline secret values in `wrangler.toml` or source files. | Code | Implemented (no wrangler config in repository) |
| CF-SEC-04 | Confirm secrets are available to Pages Functions without printing them. | Dashboard | Implemented (fallback path works when key missing) |
| CF-SEC-05 | Confirm preview and production use intended configuration values. | Dashboard | In progress |
| CF-SEC-06 | Restrict access to Cloudflare project settings to authorised maintainers. | Dashboard | Implemented (single-maintainer account) |

Do not record real secret values in documentation. Only the secret names `GEMINI_API_KEY` and `GROQ_API_KEY` may appear.

---

## 15. Environment variables

| Variable/config | Sensitivity | Expected location | Status |
|---|---|---|---|
| `GEMINI_API_KEY` | Secret | Cloudflare encrypted secret | Implemented |
| `GROQ_API_KEY` | Secret | Cloudflare encrypted secret | Implemented |
| `<GEMINI_MODEL_NAME>` | Configuration | Cloudflare backend environment | Implemented |
| `<GROQ_MODEL_NAME>` | Configuration | Cloudflare backend environment (optional) | Implemented |
| `<FIREBASE_PROJECT_ID>` | Public config | Frontend Firebase config (Function default `bitewise-b88f5`, env override) | Implemented |
| `<FIREBASE_WEB_API_KEY_PUBLIC_CONFIG>` | Public config | Frontend Firebase config | Implemented |
| `<PAGES_PROJECT_NAME>` | Configuration | Deployment documentation placeholder | Implemented (`bitewise`) |
| Firebase service account credential | Secret | Not used in this architecture | Not applicable |

| ID | Required control | Scope | Status |
|---|---|---|---|
| ENV-01 | Add local environment files to `.gitignore`. | Code | Implemented |
| ENV-02 | Keep no real credentials in documentation. | Process | Implemented |
| ENV-03 | Validate required configuration at startup or first use with safe errors. | Code | Implemented (missing key → labelled fallback, never an error leak) |
| ENV-04 | Do not log full environment objects. | Code | Implemented |

---

## 16. Input validation

| ID | Required control | Scope | Status |
|---|---|---|---|
| IN-01 | Use Zod or equivalent schemas for API request bodies. | Code | Verified (Vitest, `shared/request-schema.ts`) |
| IN-02 | Validate query parameters for search endpoints. | Code | Not started (endpoints not implemented) |
| IN-03 | Validate forms with React Hook Form and Zod. | Code | Verified (Vitest, recipe generator form) |
| IN-04 | Bound string lengths for ingredient names, recipe text and notes. | Code | Verified (Vitest, 1–60 chars + character allow-list) |
| IN-05 | Validate numeric ranges for budgets, prices, servings and portions. | Code | Verified (Vitest, servings 1–12, registry time options) |
| IN-06 | Validate dates and week ranges. | Code | Verified (Vitest, ISO meal-plan start date and 1–7 day range) |
| IN-07 | Validate country, currency and unit values against supported registries. | Code | Verified (Vitest, `MY`/`MYR` literals, registry enums) |
| IN-08 | Validate imported guest data before migration. | Code | Verified (Vitest, v1 → v2 normalisation in `readGuestData`) |
| IN-09 | Render user text through React escaping; do not use raw HTML injection. | Code | Implemented (no `dangerouslySetInnerHTML` anywhere) |
| IN-10 | Reject unexpected field types rather than coercing silently. | Code | Implemented (Zod strict typing; unknown keys stripped server-side) |

Validation must happen on both client and server. Client validation improves usability; server validation is the security boundary.

---

## 17. Output validation

| ID | Required control | Scope | Status |
|---|---|---|---|
| OUT-01 | Validate Gemini JSON against the documented schema. | Code | Verified (Vitest) |
| OUT-02 | Reject recipes with missing or malformed required fields. | Code | Verified (Vitest, schema fallback trigger) |
| OUT-03 | Recalculate nutrition from reference data. | Code | Verified (Vitest, Gemini schema excludes nutrition) |
| OUT-04 | Recalculate costs from the grocery catalogue. | Code | Verified (Vitest, Gemini schema excludes cost) |
| OUT-05 | Apply deterministic allergen checks after generation. | Code | Verified (Vitest) |
| OUT-06 | Treat unknown ingredients as unsafe for allergy filtering. | Code | Verified (Vitest) |
| OUT-07 | Preserve valid `source` values: `gemini` or `fallback`. | Code | Verified (Vitest, client-side Zod enum too) |
| OUT-08 | Never label fallback output as AI-generated. | Code | Verified (Vitest, UI labels) |
| OUT-09 | Return consistent API error shapes. | Code | Implemented |
| OUT-10 | Do not return internal exception details to clients. | Code | Implemented |
| OUT-11 | Review generated meal plans deterministically before use. | Code | Verified (Vitest, allergen/diet/day-slot safety review) |
| OUT-12 | Prefer a budget-fitting safe fallback plan. | Code | Verified (Vitest, budget-aware deterministic rotation) |
| OUT-13 | Never combine incompatible units in grocery totals. | Code | Verified (Vitest, gram-based merge + incompatible-unit separation) |
| OUT-14 | Validate meal-plan responses on the client before display. | Code | Verified (Vitest, `src/services/meal-plan-api.ts` Zod schema) |

---

## 18. API rate limiting

Implemented for recipe and meal-plan generation; search endpoints remain proposed:

| Request type | Limit | Scope | Status |
|---|---|---|---|
| Guest AI generation | 30 requests/hour per client IP | Code | Implemented for both AI endpoints (best-effort, per-isolate) |
| Authenticated AI generation | 120 requests/hour per verified UID | Code | Implemented for both AI endpoints (best-effort, per-isolate) |
| Search endpoints | 120 requests/hour per client identifier | Code | Not started |
| Health check | Minimal or no explicit limit | Code | Implemented (no limiter) |

| ID | Required control | Scope | Status |
|---|---|---|---|
| RL-01 | Document that Worker in-memory counters are best-effort only. | Process | Implemented (documented in `docs/API_SPEC.md` §12) |
| RL-02 | Do not claim globally strict distributed rate limiting without durable storage. | Process | Not applicable |
| RL-03 | Return safe rate-limit errors with retry guidance. | Code | Implemented (429 + `Retry-After`) |
| RL-04 | Avoid logging full tokens or private records in rate-limit diagnostics. | Code | Implemented |
| RL-05 | Review limits after deployment against actual usage. | Process | Not started |

---

## 19. Request-size limits

Implemented for recipe and meal-plan generation (16 KB, stricter than the original 64 KB proposal); other endpoints remain proposed:

| Endpoint type | Request limit | Scope | Status |
|---|---|---|---|
| Recipe generation | 16 KB JSON body | Code | Implemented (Content-Length + re-read guard, 413) |
| Weekly plan generation | 16 KB JSON body | Code | Implemented (same guard, 413) |
| Substitution request | 32 KB JSON body | Code | Not started |
| Search query | 2 KB query string | Code | Not started |

| ID | Required control | Scope | Status |
|---|---|---|---|
| SIZE-01 | Reject oversized bodies before parsing where practical. | Code | Implemented (Content-Length pre-check) |
| SIZE-02 | Return a safe `PAYLOAD_TOO_LARGE` error. | Code | Implemented |
| SIZE-03 | Bound array lengths for ingredients and meal slots. | Code | Verified (Vitest, max 30 ingredients) |
| SIZE-04 | Bound prompt size sent to Gemini. | Code | Implemented (bounded inputs bound the prompt) |

---

## 20. CORS

| ID | Required control | Scope | Status |
|---|---|---|---|
| CORS-01 | Prefer same-origin requests from the deployed SPA to Cloudflare Functions. | Code | Implemented (origin check in `shared/http.ts`) |
| CORS-02 | Use an explicit origin allow-list for local, preview and production. | Code | Implemented (same Pages origin + localhost/127.0.0.1/::1 for dev) |
| CORS-03 | Do not use wildcard origin with credentials. | Code | Implemented (no wildcard) |
| CORS-04 | Allow only required methods and headers. | Code | Implemented (POST + JSON content type; 405/415 otherwise) |
| CORS-05 | Test preflight requests for allowed and disallowed origins. | Code | Verified (production smoke test, 2026-12-02) |
| CORS-06 | Keep CORS separate from authentication; CORS is not access control. | Process | Implemented (auth handled independently via token verification) |

Use `<LOCAL_DEV_ORIGIN>`, `<PREVIEW_ORIGIN>` and `<PRODUCTION_ORIGIN>` until real origins are known.

---

## 21. Error handling

| ID | Required control | Scope | Status |
|---|---|---|---|
| ERR-01 | Return safe JSON errors with stable codes and messages. | Code | Not started |
| ERR-02 | Do not expose stack traces, file paths, tokens or secrets. | Code | Not started |
| ERR-03 | Show plain-language frontend errors with retry where useful. | Code | Not started |
| ERR-04 | Preserve user input after validation failures. | Code | Not started |
| ERR-05 | Map Firestore permission errors to safe access messages. | Code | Not started |
| ERR-06 | Map Gemini failures to fallback or a safe error. | Code | Not started |
| ERR-07 | Do not report success if persistence was not verified. | Code | Not started |
| ERR-08 | Do not log full request bodies containing personal data. | Code | Not started |

Standard error shape:

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The request could not be processed.",
    "details": []
  }
}
```

---

## 22. Personal information minimisation

| ID | Required control | Scope | Status |
|---|---|---|---|
| PII-01 | Collect only profile fields required by the product. | Code | Not started |
| PII-02 | Do not collect names, phone numbers, addresses or precise location for the MVP. | Code | Not applicable |
| PII-03 | Do not store medical diagnoses or sensitive health records. | Code | Not applicable |
| PII-04 | Treat allergy and dietary inputs carefully and store only what is needed for filtering. | Code | Not started |
| PII-05 | Do not include private user data in analytics or logs. | Code | Not started |
| PII-06 | Do not expose user emails or UIDs in frontend UI beyond necessary account context. | Code | Not started |
| PII-07 | Do not send private Firestore documents to Gemini. | Code | Not started |

---

## 23. Gemini data-processing considerations

Gemini is a third-party AI service used through the free tier or available quota.

Limitations and considerations:

- Free-tier quota and request limits can change.
- Availability, latency and response consistency are not guaranteed.
- BiteWise does not control the provider's retention, logging or data-handling practices.
- Data sent to Gemini may be processed according to the current provider terms.
- The product must review those terms before public launch.
- No sensitive personal data should be sent to Gemini.
- Fallback recipes must preserve functionality when AI is unavailable.

| ID | Required control | Scope | Status |
|---|---|---|---|
| AIP-01 | Send only minimal structured generation fields. | Code | Not started |
| AIP-02 | Do not send auth tokens, emails, UIDs or private records. | Code | Not started |
| AIP-03 | Do not send passwords, secrets or payment information. | Code | Not applicable |
| AIP-04 | Do not send medical records or unnecessary personal details. | Code | Not started |
| AIP-05 | Keep Gemini calls behind Cloudflare Functions. | Code | Not started |
| AIP-06 | Test fallback when quota is exhausted or output is invalid. | Code | Not started |
| AIP-07 | Review current Gemini provider terms before launch. | Process | Not started |
| AIP-08 | Document that nutrition, cost and allergy decisions are not made by Gemini. | Process | Not started |

Allowed prompt data is limited to necessary fields such as ingredient names, dietary preferences, allergies, cuisine, goal, time, servings and strict output schema.

---

## 24. Logging and monitoring

| ID | Required control | Scope | Status |
|---|---|---|---|
| LOG-01 | Log request method, endpoint, status and generic error category. | Code | Not started |
| LOG-02 | Do not log tokens, API keys, emails, full request bodies or private records. | Code | Not started |
| LOG-03 | Use Cloudflare dashboard logs for function diagnostics where available. | Dashboard | Not started |
| LOG-04 | Use Firebase Console for auth/database diagnostics where available. | Dashboard | Not started |
| LOG-05 | Restrict dashboard access to authorised maintainers. | Dashboard | Not started |
| LOG-06 | Review logs for repeated unauthorised attempts after launch. | Process | Not started |
| LOG-07 | Keep long-term structured alerting deferred for the MVP. | Process | Not applicable |

---

## 25. Dependency security

| ID | Required control | Scope | Status |
|---|---|---|---|
| DEP-01 | Commit and use a package lockfile. | Code | Not started |
| DEP-02 | Avoid unnecessary dependencies. | Process | Not started |
| DEP-03 | Do not introduce paid services or paid SDKs without approval. | Process | Not applicable |
| DEP-04 | Run `npm audit` or equivalent before launch where available. | Code | Not started |
| DEP-05 | Review package versions and maintenance status for new dependencies. | Process | Not started |
| DEP-06 | Avoid Node-only packages in Cloudflare Functions unless compatibility is verified. | Code | Not started |
| DEP-07 | Remove unused dependencies after confirming they are unused. | Code | Not started |

---

## 26. Account logout

| ID | Required control | Scope | Status |
|---|---|---|---|
| LOGOUT-01 | Call Firebase sign-out on logout. | Code | Not started |
| LOGOUT-02 | Clear user-specific in-memory caches and service state. | Code | Not started |
| LOGOUT-03 | Unsubscribe from user-specific Firestore listeners where applicable. | Code | Not started |
| LOGOUT-04 | Navigate to a public page after logout. | Code | Not started |
| LOGOUT-05 | Prevent previous account data from appearing for the next user. | Code | Not started |
| LOGOUT-06 | Test Account A logout followed by Account B login. | Code | Not started |

---

## 27. Account deletion considerations

Account deletion is not part of the hackathon MVP.

| ID | Consideration | Scope | Status |
|---|---|---|---|
| DEL-01 | Do not implement account deletion without explicit approval. | Process | Not applicable |
| DEL-02 | If added later, require explicit confirmation and identity reauthentication. | Code | Not applicable |
| DEL-03 | If added later, delete all records under the user's UID. | Code | Not applicable |
| DEL-04 | If added later, define whether Firebase Auth user deletion is required and how it will be authorised. | Both | Not applicable |
| DEL-05 | Do not expose Firebase service account credentials to implement deletion in the frontend. | Process | Not applicable |
| DEL-06 | If added later, update privacy documentation and backup handling. | Process | Not applicable |

---

## 28. Backup and recovery

| ID | Required control | Scope | Status |
|---|---|---|---|
| BACK-01 | Do not assume automated backups are included in the free tier. | Process | Not started |
| BACK-02 | Document a manual export/restore procedure before launch if data loss is unacceptable. | Process | Not started |
| BACK-03 | Never use production user data for testing or development. | Process | Not started |
| BACK-04 | Verify Firestore rules after any restore. | Dashboard | Not started |
| BACK-05 | Verify Cloudflare secrets after environment recreation. | Dashboard | Not started |
| BACK-06 | Keep recovery documentation free of real credentials. | Process | Not started |

---

## 29. Pre-launch security checklist

All items must reach **Verified** before public launch. Marking launch-ready is not allowed while any blocking item is Not started, In progress, Implemented but unverified, or Not applicable without an approved scope decision.

| ID | Pre-launch check | Scope | Status | Evidence required |
|---|---|---|---|---|
| PRE-01 | Firebase project exists on the approved plan. | Dashboard | Not started | Project ID recorded; no credentials in docs. |
| PRE-02 | Email/password provider enabled. | Dashboard | Not started | Firebase Console inspection. |
| PRE-03 | Google provider enabled and consent details approved. | Dashboard | Not started | Console inspection and test sign-in. |
| PRE-04 | Authorised domains configured for local/preview/production. | Dashboard | Not started | Domain list inspection. |
| PRE-05 | Firestore database created in correct project. | Dashboard | Not started | Console inspection. |
| PRE-06 | Firestore rules published. | Dashboard | Not started | Published rules snapshot. |
| PRE-07 | Owner access tests pass. | Code | Not started | FS-T01 result. |
| PRE-08 | Cross-user denial tests pass. | Code | Not started | FS-T02 to FS-T08 results. |
| PRE-09 | Catalogue client write denial tests pass. | Code | Not started | FS-T09 and FS-T10 results. |
| PRE-10 | Protected endpoints reject invalid tokens. | Code | Not started | API test result. |
| PRE-11 | Guest endpoints cannot access private Firestore data. | Code | Not started | API/UI test result. |
| PRE-12 | `GEMINI_API_KEY` configured as Cloudflare secret. | Dashboard | Not started | Cloudflare inspection without printing value. |
| PRE-13 | Gemini key absent from Git history and frontend bundle. | Code | Not started | Secret scan and bundle scan. |
| PRE-14 | Gemini timeout and fallback tested. | Code | Not started | Forced failure test. |
| PRE-15 | Gemini receives no tokens, emails, UIDs or private records. | Code | Not started | Request payload inspection using test data. |
| PRE-16 | Deterministic allergen checks tested. | Code | Not started | Known and unknown allergen cases. |
| PRE-17 | Input validation tested. | Code | Not started | Valid and invalid payload tests. |
| PRE-18 | Output validation tested. | Code | Not started | Malformed Gemini response test. |
| PRE-19 | CORS allow-list tested. | Code | Not started | Allowed/disallowed origin results. |
| PRE-20 | Request-size limits tested. | Code | Not started | Oversized request rejection. |
| PRE-21 | Rate-limit behaviour tested. | Code | Not started | Limited request result. |
| PRE-22 | Guest storage validation and failure handling tested. | Code | Not started | Corrupt/quota simulation. |
| PRE-23 | Migration trigger, retry and overwrite protection tested. | Code | Verified (2026-12-03 — MIG-T01 to MIG-T04 plus the auth-context auto-migration wiring suite; the permission prompt was superseded by the automatic sign-in trigger per the 2026-12-03 product decision) |
| PRE-24 | Logout and account-switch state clearing tested. | Code | Not started | LOGOUT-06 result. |
| PRE-25 | Safe error responses confirmed. | Code | Not started | Error response samples. |
| PRE-26 | Logging contains no secrets or private records. | Code | Not started | Log sample review. |
| PRE-27 | Dependencies reviewed with `npm audit` or equivalent. | Code | Not started | Audit result. |
| PRE-28 | Production build succeeded. | Code | Not started | Build command output. |
| PRE-29 | Direct route refresh works on deployment. | Dashboard | Not started | Browser test on real URL. |
| PRE-30 | No fake data or private data appears in empty dashboard state. | Code | Not started | UI inspection. |
| PRE-31 | Real deployment URL recorded only after verification. | Process | Not started | Deployment documentation entry. |
| PRE-32 | Incident contact and secret rotation procedure documented. | Process | Not started | Document review. |

---

## 30. Post-launch monitoring

| ID | Ongoing check | Scope | Status |
|---|---|---|---|
| POST-01 | Monitor failed sign-in and password reset activity. | Dashboard | Not started |
| POST-02 | Monitor Cloudflare Function error rates and generic error categories. | Dashboard | Not started |
| POST-03 | Monitor Gemini fallback usage and quota errors. | Dashboard | Not started |
| POST-04 | Review rate-limit events for abuse patterns. | Dashboard | Not started |
| POST-05 | Re-test Firestore rules after any rules change. | Both | Not started |
| POST-06 | Re-test authorised domains after deployment URL changes. | Dashboard | Not started |
| POST-07 | Rotate secrets if exposure is suspected. | Dashboard | Not started |
| POST-08 | Review dependency vulnerabilities periodically. | Process | Not started |
| POST-09 | Review bug reports involving allergy, estimate or privacy labels. | Process | Not started |
| POST-10 | Confirm logs remain free of tokens, secrets and private records. | Process | Not started |

### Incident response basics

If a secret is exposed:

1. Revoke or rotate it immediately.
2. Remove it from source and history if needed.
3. Update Cloudflare secret configuration.
4. Review logs for misuse.
5. Document the incident and remediation.

If unauthorised Firestore access is suspected:

1. Tighten or disable affected rules immediately.
2. Audit rules and recent access.
3. Identify affected records.
4. Notify the project owner.
5. Re-test before restoring normal access.

No incident has occurred or been investigated at the time of this document's review.
