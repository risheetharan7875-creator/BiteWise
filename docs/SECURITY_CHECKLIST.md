# BiteWise Security Checklist

Status: **Written**. Security controls are **Planned** unless marked Verified.  
Last reviewed: 2026-12-01

This checklist defines the required security posture for BiteWise. It does not claim that any control is operational. At the time of review, no Firebase project, Cloudflare deployment, backend endpoint or secret has been configured.

## 1. Security principles

1. Private user data belongs only to the authenticated UID that created it.
2. Guest data stays in the browser and never enters private Firestore paths.
3. Secrets stay on Cloudflare, not in source control or the browser.
4. Nothing from the client is trusted without validation.
5. Hiding a UI element is not access control.
6. Fallback and AI output must be sanitised and schema-validated.
7. Allergy safety must be deterministic and conservative.
8. Logs and errors must not expose secrets or private user records.
9. No security feature is claimed verified until tested.

## 2. Current security state

| Area | Current state |
|---|---|
| Firebase Authentication | Not configured |
| Firestore database | Not configured |
| Firestore Security Rules | Not written or published |
| Firebase ID token verification | Not implemented |
| Cloudflare API endpoints | Not implemented |
| Gemini secret | Not created or configured |
| Guest storage | Not implemented |
| Guest-to-account migration | Not implemented |
| CORS/request-size controls | Not implemented |
| Rate limiting | Not implemented |
| Production deployment | Not configured |
| Security tests | Not run |

## 3. Authentication controls

### 3.1 Required controls

| ID | Control | Status |
|---|---|---|
| AUTH-01 | Email/password registration through Firebase Authentication | Planned |
| AUTH-02 | Email/password login | Planned |
| AUTH-03 | Google sign-in | Planned |
| AUTH-04 | Password reset | Planned |
| AUTH-05 | Optional email verification | Planned |
| AUTH-06 | Secure logout | Planned |
| AUTH-07 | No Firebase Anonymous Authentication | Confirmed |
| AUTH-08 | ID token sent as `Authorization: Bearer <token>` for protected endpoints | Planned |
| AUTH-09 | Client clears private in-memory state on logout/user switch | Planned |
| AUTH-10 | Protected routes do not render private records before auth state is resolved | Planned |

### 3.2 Logout requirements

On logout, the client must:

1. Sign out from Firebase Authentication.
2. Clear user-specific in-memory caches.
3. Reset service-layer user context.
4. Navigate to a public page.
5. Prevent previous account data from appearing for another user.

## 4. Firestore Security Rules

### 4.1 Required access model

| Collection/path | Read | Write | Status |
|---|---|---|---|
| `users/{uid}/**` | Only matching `request.auth.uid == uid` | Only matching `request.auth.uid == uid` | Planned |
| `foodCatalog/{foodId}` | Any user, including unauthenticated if exposed publicly | Admin/console only | Planned |
| `groceryCatalog/{itemId}` | Any user, including unauthenticated if exposed publicly | Admin/console only | Planned |

### 4.2 Proposed rule structure

This is a proposed pattern, not a published rule set. It must be adapted and tested before deployment.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;

      match /{document=**} {
        allow read, write: if request.auth != null && request.auth.uid == uid;
      }
    }

    match /foodCatalog/{foodId} {
      allow read: if true;
      allow write: if false;
    }

    match /groceryCatalog/{itemId} {
      allow read: if true;
      allow write: if false;
    }
  }
}
```

### 4.3 Rule requirements

Before launch:

- Validate rule syntax.
- Test owner read/write success.
- Test different UID read/write denial.
- Test unauthenticated private access denial.
- Test catalogue read access.
- Test catalogue write denial from clients.
- Publish rules to the correct Firebase project.
- Record publishing date and project ID in deployment notes.

## 5. Backend API security

| ID | Control | Status |
|---|---|---|
| API-01 | Validate all request bodies with Zod or equivalent schema | Planned |
| API-02 | Validate query parameters for search endpoints | Planned |
| API-03 | Enforce allowed HTTP methods | Planned |
| API-04 | Apply CORS allow-list appropriate to local/preview/production origins | Planned |
| API-05 | Enforce request-size limits | Planned |
| API-06 | Apply request timeouts to Gemini calls | Planned |
| API-07 | Return consistent error JSON without stack traces | Planned |
| API-08 | Verify Firebase ID tokens for protected endpoints | Planned |
| API-09 | Use best-effort rate limits for guest and authenticated requests | Planned |
| API-10 | Do not expose Gemini prompt internals or secrets in responses | Planned |
| API-11 | Sanitise and schema-validate Gemini JSON before returning it | Planned |
| API-12 | Apply deterministic allergen checks after generation | Planned |
| API-13 | Log only non-sensitive diagnostics | Planned |

### 5.1 Token verification requirements

The planned Cloudflare-compatible approach is to verify Firebase ID tokens with Web Crypto by:

1. Reading the `Authorization: Bearer` header.
2. Ensuring the token exists and is a JWT.
3. Verifying the signature against Google/Firebase public certificates.
4. Checking issuer, audience, expiry and issued-at claims.
5. Confirming the token subject is a valid UID.
6. Rejecting invalid or expired tokens with a safe error.

Firebase Admin SDK compatibility with Cloudflare Workers must be tested before being used. The chosen approach must not weaken token verification.

### 5.2 Rate-limit defaults

These are proposed defaults, not implemented values:

| Request type | Proposed limit |
|---|---|
| Guest AI generation | 30 requests per hour per IP |
| Authenticated AI generation | 120 requests per hour per UID |
| Search endpoints | 120 requests per hour per IP |
| Health check | Minimal or no explicit limit |

Cloudflare Workers have distributed short-lived isolates, so in-memory counters are best-effort only. The documentation must not claim globally strict rate limiting unless a durable mechanism is implemented.

## 6. Secrets management

| Secret/config | Location | Status |
|---|---|---|
| `GEMINI_API_KEY` | Cloudflare Pages encrypted secret | Planned |
| Gemini model name | Backend environment setting | Planned |
| Firebase web config | Frontend environment config, public by design | Planned |
| Firebase service account/private key | Not used in frontend; avoid unless strictly required | Confirmed preference |
| GitHub tokens | Only in CI/deployment configuration if needed | Planned |

### 6.1 Never store secrets in

- Frontend TypeScript files.
- `VITE_` environment variables.
- GitHub source code.
- Public configuration files.
- `localStorage`.
- Logs.
- Error messages returned to users.
- Documentation except placeholders.

### 6.2 Placeholder format

Use placeholders such as:

- `<FIREBASE_PROJECT_ID>`
- `<FIREBASE_WEB_API_KEY_PUBLIC_CONFIG>`
- `<PAGES_PROJECT_NAME>`
- `<GEMINI_MODEL_NAME>`
- `GEMINI_API_KEY` as a secret name only, never a value.

## 7. Guest storage security and privacy

| ID | Control | Status |
|---|---|---|
| GUEST-01 | Use versioned key `bitewise_guest_v1` | Planned |
| GUEST-02 | Never store passwords, API keys or auth tokens | Planned |
| GUEST-03 | Handle JSON parse failure safely | Planned |
| GUEST-04 | Handle storage quota/unavailable errors | Planned |
| GUEST-05 | Validate data shape before use | Planned |
| GUEST-06 | Use unique IDs and timestamps | Planned |
| GUEST-07 | Show UI notice that guest data is temporary and device-specific | Planned |
| GUEST-08 | Do not allow guests to read private Firestore records | Planned |

Guest storage is unencrypted browser storage. This limitation must be stated in the product UI and documentation.

## 8. Guest-to-account migration security

| ID | Control | Status |
|---|---|---|
| MIG-01 | Ask explicit user permission before migration | Planned |
| MIG-02 | Validate all guest records before writing | Planned |
| MIG-03 | Use deterministic document IDs based on guest record IDs | Planned |
| MIG-04 | Avoid duplicate records on retry | Planned |
| MIG-05 | Respect Firestore batch limits | Planned |
| MIG-06 | Verify write success before clearing guest data | Planned |
| MIG-07 | Preserve guest data if migration fails | Planned |
| MIG-08 | Never silently overwrite existing user records | Planned |
| MIG-09 | Show migration result and retry option | Planned |

## 9. AI safety and data privacy

| ID | Control | Status |
|---|---|---|
| AI-01 | Gemini key only on backend | Planned |
| AI-02 | Send only minimal structured request data needed for generation | Planned |
| AI-03 | Do not send auth tokens, emails or private user IDs to Gemini | Planned |
| AI-04 | Validate response JSON before use | Planned |
| AI-05 | Apply deterministic allergen checks | Planned |
| AI-06 | Treat unknown ingredients as unsafe for allergy filtering | Planned |
| AI-07 | Display packaging and cross-contamination reminder | Planned |
| AI-08 | Never let Gemini invent authoritative nutrition values | Planned |
| AI-09 | Recalculate nutrition and cost locally | Planned |
| AI-10 | Label fallback source clearly | Planned |

## 10. Input validation

Required validation points:

- Recipe generation form.
- Grocery item form.
- Budget form.
- Expense/actual price form.
- Food log form.
- Meal plan entries.
- Nutrition goals.
- Search query parameters.
- API requests.
- Imported guest data.

Validation rules:

- Reject unexpected types.
- Bound string lengths.
- Validate numeric ranges.
- Validate dates.
- Validate currency/country codes against supported values.
- Validate units against the unit registry.
- Sanitise displayed user text through React escaping; avoid dangerous HTML.

## 11. Data privacy

- Do not collect more personal information than needed.
- Profile fields are limited to those in the database schema.
- Do not place health conditions or sensitive medical details in recipes or logs.
- Nutrition and allergy information is user-provided and should be treated cautiously.
- Do not expose one user’s recipes, budgets, logs or plans to another user.
- Do not include private user data in analytics or logs.

## 12. Hosting and deployment security

| ID | Control | Status |
|---|---|---|
| DEP-01 | HTTPS enforced by Cloudflare Pages | Expected, verify after deployment |
| DEP-02 | Correct build command and output configured | Planned |
| DEP-03 | Cloudflare secret configured for production | Planned |
| DEP-04 | Preview environments configured with appropriate secrets | Planned |
| DEP-05 | Firebase authorised domains include local, preview and production origins | Planned |
| DEP-06 | Firestore rules published to production project | Planned |
| DEP-07 | No secrets committed in Git history | Planned to verify |
| DEP-08 | Direct route refresh verified | Planned |
| DEP-09 | Error pages do not reveal internals | Planned |
| DEP-10 | Deployment URL recorded only after actual deployment | Planned |

## 13. Monitoring and logging

For the MVP:

- Log request method, endpoint, status code and generic error category.
- Do not log tokens, API keys, emails, user IDs in public logs or full request bodies.
- Do not log Gemini key or secret configuration.
- Use Cloudflare dashboard logs for diagnostics where available.
- Firebase console may be used for auth/database diagnostics.
- Deferred: structured alerting and long-term log retention.

## 14. Before-launch checklist

Do not mark these complete until verified.

- [ ] Firebase project created on Spark plan.
- [ ] Email/password provider enabled.
- [ ] Google provider enabled and configured.
- [ ] Authorised domains configured.
- [ ] Firestore database created.
- [ ] Firestore rules published.
- [ ] Owner-only private access tested.
- [ ] Cross-user access denial tested.
- [ ] Catalogue write denial tested.
- [ ] Gemini key configured as Cloudflare secret.
- [ ] Gemini key absent from GitHub and frontend bundle.
- [ ] Gemini model configurable.
- [ ] Gemini timeout and fallback tested.
- [ ] Allergy validation tested.
- [ ] Protected endpoints reject invalid tokens.
- [ ] CORS configured.
- [ ] Request-size limit configured.
- [ ] Rate limits documented and tested.
- [ ] Guest storage validation tested.
- [ ] Migration permission, retry and overwrite protection tested.
- [ ] Logout state clearing tested.
- [ ] Production build succeeded.
- [ ] Direct route refresh succeeded.
- [ ] No private data visible in dashboard empty state or logs.
- [ ] Real deployment URL recorded in deployment documentation.

## 15. Verification evidence log

No security verification has been performed yet. Use this template after testing:

| Check | Command/method | Date | Result | Evidence |
|---|---|---|---|---|
| Firestore owner access | Firebase emulator/security rules test | `<date>` | `<pass/fail>` | `<note>` |
| Cross-user denial | Firebase emulator/security rules test | `<date>` | `<pass/fail>` | `<note>` |
| Invalid token rejection | API test request | `<date>` | `<pass/fail>` | `<note>` |
| Gemini fallback | API test with unavailable/invalid AI response | `<date>` | `<pass/fail>` | `<note>` |
| Secret scan | Repository scan | `<date>` | `<pass/fail>` | `<note>` |
| Route refresh | Browser test on deployment | `<date>` | `<pass/fail>` | `<note>` |

## 16. Incident response basics

If a secret is exposed:

1. Revoke/rotate the secret immediately.
2. Remove it from source and history if necessary.
3. Update Cloudflare secret configuration.
4. Review logs for misuse.
5. Document the incident and remediation.

If unauthorized Firestore access is suspected:

1. Disable or tighten rules immediately.
2. Audit rules and recent access.
3. Identify affected records.
4. Notify the project owner.
5. Re-test before re-enabling access.
