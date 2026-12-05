# BiteWise Development and Deployment Guide

Status: **Implemented and verified**. Phases 1–7 are deployed on Cloudflare Pages at `https://bitewise-7v0.pages.dev`, with Firebase project `bitewise-b88f5`, encrypted `GEMINI_API_KEY` (primary AI) and `GROQ_API_KEY` (secondary AI rung) configured, and `GEMINI_MODEL_NAME` set to `gemini-3.5-flash-lite`. The Phase 8 review on 2026-12-05 confirmed the build settings (command `npm run build`, output `dist`, root-level `/functions`), re-verified all seven routes and the API health endpoint, and recorded the live deployment in the evidence log in §24. Google sign-in and the production Gemini-failure path remain unverified (see the unchecked launch items).  
Last reviewed: 2026-12-05  
Source of truth: BiteWise Master Prompt, `docs/ARCHITECTURE.md`, `docs/API_SPEC.md`, `docs/SECURITY_CHECKLIST.md` and `docs/TEST_PLAN.md`.

## 1. Deployment overview

BiteWise uses the confirmed free-tier architecture:

- **GitHub** — source control and deployment trigger.
- **Firebase Spark** — Authentication and Cloud Firestore.
- **Cloudflare Pages** — static SPA hosting.
- **Cloudflare Pages Functions** — backend API and Gemini integration.
- **Gemini API through Google AI Studio** — recipe and plan generation with fallback.

The Firebase client SDK accesses Firestore under Security Rules. Cloudflare Pages Functions handle backend API and AI operations. No Firebase Cloud Functions, Firebase App Hosting, paid server or paid database is used.

Deployment flow:

```text
Local code -> GitHub repository -> Cloudflare Pages build -> pages.dev deployment
                              -> root-level /functions -> /api/* endpoints
Firebase Console -> Auth providers, authorised domains, Firestore rules/indexes
Google AI Studio -> Gemini key -> Cloudflare encrypted secret GEMINI_API_KEY
```

No real credentials or URLs are included in this document. Use placeholders until values are created and verified.

---

## 2. Required accounts

| Account | Requirement | Current status |
|---|---|---|
| GitHub | Repository access and push permission | Remote repository exists |
| Firebase | Project on Spark plan | Not created/configured |
| Google AI Studio | Gemini API access | Not configured |
| Cloudflare | Pages access and permission to manage secrets | Not configured |
| Google Cloud/Firebase OAuth consent | Required for Google sign-in configuration | Not configured |

Do not enable billing or paid plans. If a provider requires billing information only to keep free-tier access, obtain explicit approval before proceeding.

---

## 3. Local development setup

Local setup is planned until `package.json` and source code exist.

Steps:

1. Clone the repository.
2. Confirm the working branch, normally `main` or a feature branch.
3. Install dependencies with `npm install`.
4. Copy `.env.example` to `.env.local`.
5. Fill only public Firebase web configuration values in `.env.local`.
6. Start the Vite development server with the project script, planned as `npm run dev`.
7. Run Firebase emulators for Auth/Firestore work where configured.
8. Run Cloudflare Functions locally only after the functions directory and Wrangler configuration exist.
9. Never place `GEMINI_API_KEY` in `.env.local`.

Planned local commands:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Planned optional commands once configuration exists:

```bash
npx firebase emulators:start --only auth,firestore
npx wrangler pages dev dist
```

Use actual port values from local configuration. Do not hardcode invented ports in documentation.

---

## 4. Node.js requirements

| Requirement | Recommendation |
|---|---|
| Node.js | Node.js 20 LTS recommended |
| npm | Use the npm version bundled with the selected Node.js version |
| Git | Current stable version |
| Firebase CLI | Needed only for emulator/rules deployment work |
| Wrangler | Needed only for local Cloudflare Functions testing or secret commands |

Rules:

- Pin the chosen Node.js version in `.nvmrc` once repository bootstrap occurs.
- Commit and use `package-lock.json`.
- Avoid Node-only packages in Cloudflare Pages Functions unless compatibility is verified.
- Confirm the Node version used by Cloudflare Pages matches or supports the local version.
- Do not claim local or build compatibility until commands have actually run successfully.

---

## 5. GitHub repository setup

Current repository facts:

- Local folder is `SmartBite`.
- Product branding is **BiteWise**.
- Existing repository/remote should be kept unless the user explicitly approves a rename.

Setup steps:

1. Confirm the GitHub remote exists and is correct.
2. Use `main` as the production branch.
3. Use feature branches for development.
4. Protect `main` if team workflow permits.
5. Ensure `.gitignore` excludes:

```text
node_modules/
dist/
.env
.env.local
.dev.vars
*.log
```

6. Never commit credentials, tokens, service account files or real secrets.
7. Confirm Cloudflare Pages will connect to this repository.

---

## 6. Firebase project creation

1. Sign in to the Firebase Console.
2. Create a project named with an approved BiteWise convention, for example `<FIREBASE_PROJECT_ID>`.
3. Keep the project on the **Spark** plan.
4. Do not enable billing or paid features.
5. Choose a Firestore location appropriate for the target audience, recorded as `<FIRESTORE_LOCATION>`.
6. Record the project ID in deployment notes, but do not invent one in documentation.
7. If separate testing and production Firebase projects are used, record which is which before deployment.

Environment guidance:

| Environment | Firebase project guidance |
|---|---|
| Local | Emulator preferred; otherwise dedicated test project |
| Preview | Test project or explicitly designated preview project |
| Production | Approved production Firebase project |

Never use production user data for local or preview testing.

---

## 7. Firebase web app registration

1. In Firebase project settings, register a Web app.
2. Copy the public web configuration.
3. Map values to frontend variables:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_APP_ID
```

4. Place real values only in local uncommitted config and Cloudflare build environment configuration.
5. Keep placeholders in documentation and `.env.example`.
6. Do not create or download a Firebase service account private key for this architecture.

Firebase web configuration is public by design. Data protection comes from Firestore Security Rules, not from hiding these values.

---

## 8. Authentication provider configuration

In Firebase Console > Authentication:

1. Enable **Email/Password** sign-in.
2. Enable **Google** sign-in.
3. Configure the OAuth consent screen using approved project information.
4. Enable password reset flow through Firebase Authentication.
5. Treat email verification as optional unless explicitly requested.
6. Do not enable Firebase Anonymous Authentication.
7. Confirm provider configuration in each environment that uses Firebase.

Google sign-in may fail until the OAuth consent screen and authorised domains are configured correctly.

---

## 9. Firestore database creation

1. Create a Cloud Firestore database in the correct Firebase project.
2. Choose a region during creation; treat this as a durable decision.
3. Start in production/security-aware mode, not open test mode.
4. Confirm application data paths match `docs/DATABASE_SCHEMA.md`.
5. Prepare seed catalogues only from approved sources.
6. Do not claim live grocery pricing.
7. Apply indexes only after the queries are implemented and verified.

Implemented collections:

```text
users/{uid}/profile/details
users/{uid}/recipes/{recipeId}
users/{uid}/budgets/{budgetId}
users/{uid}/expenses/{expenseId}
users/{uid}/mealPlans/{planId}
users/{uid}/foodLogs/{logId}
users/{uid}/nutritionGoals/primary-goal
users/{uid}/cookingSessions/{sessionId}
users/{uid}/groceryPrices/{ingredientId}
foodCatalog/{foodId}
groceryCatalog/{itemId}
```

---

## 10. Firestore Security Rules deployment

Status: **Published**. The Phase 3 + Phase 4 rules (including `users/{uid}/groceryPrices`) were published from the Firebase Console on 2026-12-02, and signed-in price-override persistence was verified in production. The CLI steps below are an alternative for future updates.

Rule files:

```text
firebase.json
firestore.rules
firestore.indexes.json
```

Deployment steps:

1. Review rules against `docs/SECURITY_CHECKLIST.md`.
2. Verify tests for owner access and cross-user denial have passed.
3. Select the correct Firebase project:

```bash
npx firebase use <FIREBASE_PROJECT_ID>
```

4. Deploy rules:

```bash
npx firebase deploy --only firestore:rules
```

5. Deploy indexes when defined:

```bash
npx firebase deploy --only firestore:indexes
```

6. Confirm published rules in the Firebase Console.
7. Record deployment date and project ID in evidence notes.

Rules must enforce:

- Users access only `users/{uid}` records.
- Catalogues are read-only to normal clients.
- No client can write another user's private data.

---

## 11. Gemini API key creation

1. Sign in to Google AI Studio.
2. Create a Gemini API key for the approved project.
3. Select a currently available model suitable for the expected free quota.
4. Record only the model name as `<GEMINI_MODEL_NAME>`.
5. Add the key to Cloudflare as the encrypted secret `GEMINI_API_KEY`.
6. Apply any key restrictions supported by the provider.
7. Do not put the key in:

- Source code
- `.env`
- `.env.local`
- `VITE_` variables
- GitHub
- Firestore
- localStorage
- Logs or error messages

Gemini free-tier limitations:

- Quota can be exhausted.
- Model names can change.
- Availability and latency are not guaranteed.
- BiteWise does not control provider data handling.
- Prompts must minimise personal information.
- Fallback recipes and source labels are mandatory.

---

## 12. Cloudflare account setup

1. Create or sign in to a Cloudflare account.
2. Confirm permission to create Pages projects and manage secrets.
3. If using Wrangler, authenticate with:

```bash
npx wrangler login
```

4. Use an API token with least-privilege permissions if CI or CLI automation requires one.
5. Never commit Cloudflare tokens.
6. Confirm the account can use free Cloudflare Pages and Pages Functions.

---

## 13. Cloudflare Pages project setup

Create a Pages project from the GitHub repository.

Required build settings:

| Setting | Value |
|---|---|
| Production branch | `main` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Functions directory | Root-level `/functions` |
| Deployment domain | Free `pages.dev` subdomain |

Cloudflare Pages detects a root-level `functions` directory automatically. The routes below are implemented and live:

```text
functions/api/health.ts                  -> /api/health
functions/api/recipes/generate.ts        -> /api/recipes/generate
functions/api/meal-plans/generate.ts     -> /api/meal-plans/generate
functions/api/assistant/ask.ts           -> /api/assistant/ask
```

Planned but not implemented (these files do not exist):

```text
functions/api/substitutions/suggest.ts   -> /api/substitutions/suggest
functions/api/cooking/generate-steps.ts  -> /api/cooking/generate-steps
functions/api/foods/search.ts            -> /api/foods/search
functions/api/groceries/search.ts        -> /api/groceries/search
```

React Router direct refresh requires a SPA fallback. The implemented file is:

```text
public/_redirects
```

Content:

```text
/* /index.html 200
```

Verify this file is copied into `dist` after build.

---

## 14. GitHub connection

1. In Cloudflare Pages, choose **Connect to Git**.
2. Select the GitHub account and BiteWise repository.
3. Select the production branch `main`.
4. Configure build settings from Section 13.
5. Add required build-time frontend environment variables.
6. Add backend secrets separately.
7. Save and trigger an initial build.
8. Confirm preview deployments are created for non-production branches if enabled.
9. Do not record preview or production URLs until Cloudflare displays them and smoke tests pass.

---

## 15. Build configuration

Confirmed values:

```text
Build command:  npm run build
Output dir:     dist
Functions dir:  /functions at repository root
```

Build steps expected from the project:

1. Install dependencies.
2. Validate TypeScript where configured.
3. Run Vite production build.
4. Emit static assets to `dist`.
5. Copy `public/_redirects` to `dist`.
6. Bundle root-level Pages Functions from `/functions`.

Verification:

```bash
npm run build
```

Expected evidence:

- Command exits successfully.
- `dist/index.html` exists.
- `dist/_redirects` exists.
- Function files remain at repository root, not inside `dist`.

If any of these are missing, the deployment is not ready.

---

## 16. Environment variables

### Frontend variables

These variables are injected into Vite builds:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_APP_ID
```

**Important:** Vite exposes all `VITE_` variables to the browser bundle. They must contain only public Firebase web configuration. They must never contain private secrets.

Configure them:

- Locally in `.env.local`, uncommitted.
- In Cloudflare Pages build environment settings for preview and production.

### Backend configuration

```text
GEMINI_MODEL_NAME
```

This is a backend configuration value and should be available to Cloudflare Pages Functions. It is not a `VITE_` variable.

### `.env.example` template

Placeholders only:

```dotenv
# BiteWise frontend configuration
# These VITE_ variables are exposed in browser builds.
# Never put private secrets here.

VITE_FIREBASE_API_KEY=<FIREBASE_WEB_API_KEY_PUBLIC_CONFIG>
VITE_FIREBASE_AUTH_DOMAIN=<FIREBASE_AUTH_DOMAIN>
VITE_FIREBASE_PROJECT_ID=<FIREBASE_PROJECT_ID>
VITE_FIREBASE_APP_ID=<FIREBASE_APP_ID>

# Backend model configuration.
# Configure this for Cloudflare Pages Functions.
GEMINI_MODEL_NAME=<GEMINI_MODEL_NAME>

# GEMINI_API_KEY is NOT a frontend variable.
# Configure it as a Cloudflare Pages encrypted secret.
# Do not add its real value to this file.
```

### Environment comparison

| Item | Local | Preview | Production |
|---|---|---|---|
| Source | Working copy | Non-production branch/PR | `main` branch |
| Frontend config | `.env.local` | Cloudflare build variables | Cloudflare build variables |
| Firebase | Emulator or test project | Test/preview project | Approved production project |
| Gemini key | Local Pages secret only if AI testing is needed | Preview Cloudflare secret | Production Cloudflare secret |
| Data | Synthetic only | Synthetic/test only | Real app data after launch approval |
| Domain | Local origin | `<PREVIEW_URL>` | `<PRODUCTION_URL>` |

---

## 17. Encrypted secrets

### Cloudflare production/preview secret

Set the secret through Cloudflare Dashboard or Wrangler.

Dashboard path:

```text
Cloudflare Pages project -> Settings -> Environment variables -> Secrets
```

Secret names:

```text
GEMINI_API_KEY
GROQ_API_KEY
```

Wrangler example:

```bash
npx wrangler pages secret put GEMINI_API_KEY --project-name <PAGES_PROJECT_NAME>
npx wrangler pages secret put GROQ_API_KEY --project-name <PAGES_PROJECT_NAME>
```

Note: `PEXELS_API_KEY` was removed (2026-12) together with the runtime
TheMealDB/Pexels photo resolution layer; recipe photography was removed
from the app entirely (only the static dashboard hero image remains, in
`public/images/dashboard-hero.jpg`), so the secret is no longer read. If
it is still set, delete it.

Rules:

- Configure separately for each environment that needs AI.
- Do not print the value in terminal output or documentation.
- Do not place it in `VITE_` variables.
- Rotate immediately if exposure is suspected.
- Verify by calling an endpoint that uses the AI chain or fallback, not by displaying the secret.

### Local Pages Functions secrets

For local Cloudflare Pages Function testing, use a gitignored `.dev.vars` file:

```dotenv
GEMINI_API_KEY=<LOCAL_DEV_GEMINI_KEY_PLACEHOLDER>
GEMINI_MODEL_NAME=<GEMINI_MODEL_NAME>
GROQ_API_KEY=<LOCAL_DEV_GROQ_KEY_PLACEHOLDER>
GROQ_MODEL_NAME=<GROQ_MODEL_NAME>
```

Planned `.dev.vars.example` template:

```dotenv
GEMINI_API_KEY=<LOCAL_DEV_GEMINI_KEY_PLACEHOLDER>
GEMINI_MODEL_NAME=<GEMINI_MODEL_NAME>
GROQ_API_KEY=<LOCAL_DEV_GROQ_KEY_PLACEHOLDER>
GROQ_MODEL_NAME=<GROQ_MODEL_NAME>
```

Never commit `.dev.vars`. If AI testing is not needed locally, omit the key and test fallback/error behaviour with a stub.

---

## 18. Firebase authorised domains

In Firebase Console > Authentication > Settings > Authorised domains, add:

| Environment | Domain |
|---|---|
| Local | `localhost` |
| Local if used | `127.0.0.1` |
| Preview | Exact `<PREVIEW_URL>` after creation |
| Production | Exact `<PRODUCTION_URL>` after creation |

Rules:

- Do not add domains before they exist unless the exact domain pattern is confirmed.
- Remove obsolete preview domains when no longer needed.
- Google sign-in and redirect flows may fail if the domain is missing.
- Re-check authorised domains after any deployment URL change.

---

## 19. Deployment steps

### Pre-deployment

1. Confirm all required tests are executed and evidence is recorded.
2. Run type checking if configured.
3. Run production build:

```bash
npm run build
```

4. Confirm `dist/index.html`, `dist/_redirects` and root `/functions`.
5. Run secret scan.
6. Confirm `GEMINI_API_KEY` is absent from code and bundle.
7. Confirm Firestore rules target the correct project.
8. Confirm Cloudflare secrets and variables are configured for the target environment.
9. Confirm Firebase authorised domains include the target origin.
10. Review Git status and avoid committing local files.

### Deploy

1. Merge approved work into `main`.
2. Push to GitHub.
3. Cloudflare Pages starts the configured build.
4. Confirm build command `npm run build`.
5. Confirm output directory `dist`.
6. Confirm Functions are detected.
7. Wait for deployment completion.
8. Record the real URL only after Cloudflare provides it and smoke tests begin.

### Configuration deployment

1. Publish Firestore rules with Firebase CLI or Console.
2. Apply indexes when defined.
3. Configure or update Cloudflare secret `GEMINI_API_KEY`.
4. Configure `GEMINI_MODEL_NAME`.
5. Configure frontend `VITE_` build variables.
6. Update authorised domains.
7. Redeploy if build-time variables changed.

---

## 20. Production verification

Perform these checks after a successful deployment. Mark Pass only after execution.

| ID | Check | Expected evidence |
|---|---|---|
| PV-01 | Home/welcome page loads | Browser screenshot or notes |
| PV-02 | Login and signup pages load | Browser check |
| PV-03 | Guest mode works without account | Guest journey smoke test |
| PV-04 | `GET /api/health` returns safe status | API response |
| PV-05 | Recipe generation works or fallback activates | Response source label |
| PV-06 | Fallback is not labelled AI-generated | UI/API inspection |
| PV-07 | Meal planner loads with empty states | Browser check |
| PV-08 | Budget planner loads and calculates | Manual calculation check |
| PV-09 | Nutrition tracker loads | Browser check |
| PV-10 | Student mode loads | Browser check |
| PV-11 | Cook With Me opens from a recipe | Browser check |
| PV-12 | Dashboard shows real data or honest empty states | Browser check |
| PV-13 | Direct refresh of every route works | Route checklist |
| PV-14 | Email/password auth works | Test account login |
| PV-15 | Google sign-in works if configured | Test account login |
| PV-16 | Firestore cross-user access denied | Security test result |
| PV-17 | Invalid token rejected by protected API | API response |
| PV-18 | No secrets in frontend bundle/source | Scan result |
| PV-19 | No stack traces in error responses | API/UI inspection |
| PV-20 | CORS allow-list works | Allowed/disallowed origin check |

Direct route refresh checklist:

```text
/
/login
/signup
/dashboard
/recipes
/budget
/nutrition
/meal-planner
/student-mode
/cook/<test-recipe-id>
```

---

## 21. Troubleshooting

| Symptom | Likely cause | Action |
|---|---|---|
| Build fails | Missing dependency script or TypeScript error | Inspect build log; fix locally; rerun `npm run build` |
| `dist` missing | Wrong output configuration | Confirm Vite output and Pages settings |
| Functions not available | Functions outside root `/functions` or route path mismatch | Confirm file locations and route names |
| Direct route returns 404 | SPA fallback missing | Confirm `public/_redirects` copied to `dist` |
| Auth domain error | Firebase authorised domain missing | Add current origin in Firebase Console |
| Google sign-in fails | OAuth consent/provider misconfigured | Review provider and consent settings |
| Firestore permission denied | Rules not published or UID mismatch | Verify project, rules and signed-in UID |
| API returns 401 | Missing/invalid Firebase ID token | Confirm token header and auth state |
| Gemini unavailable | Quota, model name or secret issue | Check secret/model config; verify fallback |
| Fallback always used | Gemini key/model/config problem | Inspect generic error category; do not expose key |
| CORS error | Origin not allowed | Update CORS allow-list and redeploy |
| Env variable undefined | Variable not configured for that environment | Check local file and Cloudflare environment settings |
| Secret visible in bundle | Secret was added as `VITE_` variable | Rotate immediately; remove; rebuild |
| Rates reset unexpectedly | In-memory best-effort limits | Document limitation; do not claim strict limiting |
| Preview differs from production | Separate env config/secrets | Compare variables, secrets and Firebase project |

---

## 22. Rollback

Rollback must never involve destructive database changes. No Firestore collection, document or index was deleted during Phases 1–8, and none should be deleted to "fix" a deployment.

### 22.1 Identify a failed deployment

A deployment is failed if any of these is true:

1. The Cloudflare Pages build log shows a failed build, or the deployment status is not "Success".
2. `https://bitewise-7v0.pages.dev/api/health` does not return `{"status":"ok",...}`.
3. The live `index-<hash>.js` in the page HTML does not match the bundle produced by the commit that was pushed.
4. A direct load of `/dashboard`, `/recipes`, `/budget`, `/nutrition`, `/meal-planner`, `/student-mode` or `/cook` returns the SPA but the page renders an error boundary or logs uncaught console errors.
5. Sign-in, Firestore reads/writes or recipe generation fail with 5xx responses that were not present in the previous deployment.

Record the deployment ID, commit SHA, time and the failing check before changing anything.

### 22.2 Return to a previous working deployment

Preferred order:

1. **Cloudflare Pages dashboard:** Project → Deployments → select the last known-good production deployment → "Rollback to this deployment". This is instant and does not require a Git change.
2. **Git revert (if a dashboard rollback is unavailable):**
   ```bash
   git log --oneline -10            # find the last known-good commit
   git revert <bad-commit-sha>      # creates a revert commit, keeps history
   git push origin main             # triggers a new Cloudflare build
   ```
   Use `git revert`, not `git reset --hard`, on a shared branch.
3. Confirm the new/rolled-back deployment reports "Success" and that the live bundle hash changed back.

### 22.3 Restore environment variables and secrets if changed

- Cloudflare Pages → Settings → Environment variables: restore the previous value, then redeploy (variable changes do not apply to an existing deployment).
- `GEMINI_API_KEY`, `GROQ_API_KEY` and `GEMINI_MODEL_NAME` are encrypted secrets; re-enter them through the dashboard, never in `wrangler.toml` or any `VITE_` variable.
- `VITE_FIREBASE_*` values are public and live in `.env.production`; restore the previous file from Git (`git checkout <good-sha> -- .env.production`) and rebuild.
- Rotate a key if exposure or misuse is suspected, then verify generation still returns a real provider response before declaring recovery.

### 22.4 Revert problematic Git commits

- Revert the smallest offending commit, not a whole phase.
- Re-run `npm run typecheck`, `npm run lint`, `npm run test` and `npm run build` on the revert before pushing.
- If a rules file changed, restore the previous published rules from `firestore.rules` history and re-publish through the Firebase console (no Firebase CLI is available in this environment).
- Do not rewrite `main` history.

### 22.5 Verify the rollback

1. `GET /api/health` returns `ok`.
2. The live bundle hash matches the restored build.
3. All seven routes load with real content and zero console errors.
4. Guest generation still works and a signed-in read still returns 200.
5. Cross-tenant reads still return 403 (do not accept a rollback that weakens rules).
6. Record the rollback reason, deployment ID, commit SHA and verification result.

### 22.6 Configuration rollback

- Revert `GEMINI_MODEL_NAME` if a model change causes failures.
- Revert Cloudflare environment variables if they caused build errors.
- Rotate `GEMINI_API_KEY` if exposure or misuse is suspected.
- Publish the previous known-good Firestore rules if access errors occur.
- Remove or correct bad indexes.
- Update Firebase authorised domains if a domain change broke sign-in.

### 22.7 Data and rules rollback

Avoid destructive data operations. If migration or writes caused issues:

1. Stop further writes where practical.
2. Preserve local guest data if still available.
3. Restore from a verified manual Firestore export if one exists.
4. Document affected paths and records.
5. Fix the logic before retrying.
6. Re-test migration on synthetic data before production retry.

Do not delete user documents as a shortcut without approval and verified backup.

Rules rollback: retrieve the previous known-good rules from version history or the repository, validate syntax and tests, deploy to the correct Firebase project, re-run cross-user access tests, and record the evidence.

---

## 23. Post-deployment monitoring

For the MVP:

- Check Cloudflare build and deployment logs after every release.
- Check function error rates and generic error categories.
- Check `/api/health` after configuration changes.
- Monitor Gemini fallback usage manually during demos.
- Check Firebase Auth console for provider/configuration errors.
- Check Firestore rule denials reported by test flows.
- Review logs for secrets, tokens or private records.
- Confirm no new domains require Firebase authorisation.
- Run `npm audit` periodically.
- Document incidents and remediation steps.

Deferred:

- Automated alerts.
- Long-term uptime monitoring.
- Advanced observability.
- Structured analytics.

---

## 24. Launch checklist

Do not mark launch-ready until every item is **Verified**.

### Accounts and repository

- [x] GitHub repository connected to Cloudflare Pages (push to `main` produced a new live deployment on 2026-12-05).
- [x] Production branch set to `main`.
- [x] No credentials committed to Git (bundle and repository scan found only the public Firebase web API key).
- [x] `.gitignore` covers `.env`, `.env.local` and `.dev.vars`.

### Build

- [x] `npm run build` executed successfully (`npm run typecheck && vite build`).
- [x] Output directory is `dist`.
- [x] Root-level `/functions` detected (`/api/health`, `/api/recipes/generate`, `/api/meal-plans/generate`, `/api/assistant/ask` respond live).
- [x] `dist/_redirects` exists (`/* /index.html 200`).
- [x] Direct route refresh verified on all seven routes.

### Firebase

- [ ] Firebase Spark project created (project `bitewise-b88f5` is live; the billing plan was not inspected in this review).
- [x] Web app registered.
- [x] Frontend `VITE_FIREBASE_*` variables configured in `.env.production`.
- [x] Email/password provider enabled (signup and sign-in exercised live).
- [ ] Google provider enabled and sign-in exercised (button renders; no Google sign-in was executed).
- [ ] OAuth consent screen configured (not inspected).
- [x] Authorised domains include the production origin (live auth succeeds).
- [x] Firestore database created.
- [x] Firestore rules published (live owner/cross-tenant matrix matches the rules).
- [ ] Firestore indexes applied where needed (the live queries used in the journeys succeeded; a full index audit was not performed).
- [x] Cross-user denial tests verified (every cross-tenant read/write returned 403).
- [x] No Firebase service account credential exposed.

### AI providers and Cloudflare

- [x] Gemini API key created (live generation returned `source: gemini`).
- [x] `GEMINI_API_KEY` configured as a Cloudflare encrypted secret (confirmed indirectly by live generation; the value was never printed).
- [ ] `GEMINI_MODEL_NAME` configured (generation works; the exact value was not re-read in this review).
- [ ] Groq API key created and `GROQ_API_KEY` configured (the second rung is covered by Vitest; live Groq was not forced).
- [ ] `GROQ_MODEL_NAME` configured or left to the default (not inspected).
- [ ] Stale `PEXELS_API_KEY` secret deleted if it was ever set (not inspected).
- [x] AI keys absent from the frontend bundle.
- [x] AI keys absent from `VITE_` variables.
- [ ] AI timeout and fallback verified (Gemini → Groq → library chain): automated only; not forced on production.
- [x] CORS allow-list verified (disallowed origin returned 403).
- [x] Request-size limit verified (oversized body returned 413).
- [ ] Rate-limit behaviour verified: implemented per-isolate, but the live run stayed below the limit.

### Application verification

- [x] Guest flow verified (generate → save → plan, guest storage persisted).
- [x] Registered-user flow verified (sign-in, Firestore reads/writes, logout).
- [x] Core features verified (all seven features were exercised live).
- [x] All seven features represented.
- [x] No fake charts or invented data (empty states show "None" / no sample data).
- [ ] Fallback source labels verified: provider labels are intentionally hidden in the UI since 2026-12-03; the `source` field is retained in API responses and persistence, and the fallback chain is covered by tests.
- [x] No automatic nutrition logging from planned meals (the log required an explicit confirmation).
- [x] Logout clears private data (Account B saw none of Account A's data).
- [x] Production smoke tests completed.
- [x] Real deployment URL recorded only after verification.

### Evidence log template

| Field | Value |
|---|---|
| Deployment date | 2026-12-05 |
| Git commit | `265c566` (fixes in `e0394c3`) |
| Cloudflare project | `bitewise` (Pages) |
| Preview URL | Not recorded (no preview deployment was created in this review) |
| Production URL | `https://bitewise-7v0.pages.dev` |
| Build result | Pass (`index-7c3fqf1x.js`, `index-BFVTo1Xm.css`) |
| Smoke test result | Pass (all seven routes, guest flow, auth, generation, health) |
| Firestore rules published | Yes (live matrix verified) |
| Gemini secret configured | Yes (indirectly, via live `source: gemini`) |
| Known issues | 5 high transitive dependency advisories; 7.64 MB student-mode chunk; Gemini fallback not forced on production; Google sign-in not exercised |

The values above are recorded from the actual 2026-12-05 deployment. Do not replace placeholders with invented URLs, keys or commit hashes.
