# BiteWise Architecture

Status: **Written**. Confirmed stack is documented; implementation is **Planned**.  
Last reviewed: 2026-12-01  
Source of truth: BiteWise Master Prompt.

## 1. Architecture summary

BiteWise is a free-tier web application with four main runtime surfaces:

1. **React client application** running in the browser.
2. **Guest storage** in the browser using versioned localStorage.
3. **Firebase Authentication and Cloud Firestore** for registered users.
4. **Cloudflare Pages Functions** for validated AI and search endpoints.

The client handles presentation, forms, routing, derived calculations and user interaction. The backend protects the Gemini key, communicates with Gemini and returns validated structured JSON. Firestore stores private user records under UID-owned paths. The dashboard aggregates from the same records used by the feature pages.

```mermaid
flowchart LR
    U[User browser] --> R[React + Vite SPA]

    R -->|Guest data| LS[localStorage bitewise_guest_v1]
    R -->|Auth + private data| FB[Firebase Auth + Cloud Firestore]
    R -->|AI and search API| CF[Cloudflare Pages Functions /api/*]

    CF -->|Gemini request| G[Gemini API]
    CF -->|Fallback when needed| FR[Built-in fallback dataset]
    CF -->|Reference lookup| CD[Food + grocery seed catalogues]

    CF --> R

    R --> D[Dashboard aggregation from existing module data]
```

## 2. Confirmed technology stack

### 2.1 Frontend

| Area | Technology | Status |
|---|---|---|
| Language | TypeScript | Confirmed |
| UI library | React | Confirmed |
| Build tool | Vite | Confirmed |
| Styling | Tailwind CSS | Confirmed |
| Component system | shadcn/ui | Confirmed |
| Routing | React Router | Confirmed |
| Forms | React Hook Form | Confirmed |
| Schema validation | Zod | Confirmed |
| Charts | Recharts | Confirmed |
| Icons | Lucide React | Confirmed |

### 2.2 Authentication and database

| Area | Technology | Status |
|---|---|---|
| Platform | Firebase Spark plan | Confirmed |
| Authentication | Email/password and Google sign-in | Confirmed |
| Password reset | Firebase Authentication | Confirmed |
| Email verification | Optional Firebase feature | Confirmed as optional |
| Database | Cloud Firestore | Confirmed |
| Access control | Firestore Security Rules | Confirmed |
| Anonymous Firebase auth | Not used | Confirmed |

### 2.3 Backend

| Area | Technology | Status |
|---|---|---|
| Runtime | Cloudflare Pages Functions | Confirmed |
| Language | TypeScript | Confirmed |
| Location | Root-level `/functions` directory | Confirmed |
| API key storage | Cloudflare secret `GEMINI_API_KEY` | Confirmed |
| Model configuration | Backend environment setting | Confirmed |
| Paid backend services | Not used | Confirmed |

### 2.4 AI and data

| Area | Technology/source | Status |
|---|---|---|
| AI provider | Gemini API via Google AI Studio | Confirmed |
| Fallback | Built-in recipe dataset | Confirmed |
| Nutrition references | MyFCD and USDA FoodData Central where useful | Confirmed |
| Grocery prices | Manual seed catalogue and user-entered prices | Confirmed |
| Live grocery pricing | Not implemented | Confirmed |

### 2.5 Hosting

| Area | Technology | Status |
|---|---|---|
| Source control | GitHub | Confirmed |
| Hosting | Cloudflare Pages | Confirmed |
| Functions | Cloudflare Pages Functions | Confirmed |
| Domain | Free `pages.dev` subdomain | Confirmed |
| Build command | `npm run build` | Confirmed |
| Output directory | `dist` | Confirmed |

## 3. Component responsibilities

### 3.1 React client

Responsibilities:

- Render all pages and reusable components.
- Manage client-side routing and protected route behaviour.
- Handle guest and registered user state.
- Validate forms with React Hook Form and Zod.
- Read and write registered-user records through Firebase client SDK.
- Read and write guest records through safe localStorage helpers.
- Call Cloudflare API endpoints for AI and search.
- Calculate budget, nutrition, grocery and dashboard summaries in application code.
- Display loading, error, empty and success states.

The client must not contain:

- Gemini API keys.
- Firebase service account credentials.
- Private server tokens.
- Hard-coded personal user data.

Firebase web app configuration is public by design and is acceptable in client configuration when protected by Security Rules.

### 3.2 Guest storage

Guest data is stored under a versioned key:

`bitewise_guest_v1`

Planned guest record groups:

- Profile preferences.
- Saved recipes.
- Budgets.
- Expenses.
- Meal plans.
- Food logs.
- Nutrition goals.
- Cooking sessions.

Rules:

- Use unique IDs and `updatedAt` timestamps.
- Handle storage unavailable, quota exceeded and corrupt JSON cases.
- Never store passwords, API keys, auth tokens or private credentials.
- Guest storage is device/browser-specific and not encrypted.
- UI must clearly state that guest data can be lost.

### 3.3 Firebase Authentication

Responsibilities:

- Email/password registration and login.
- Google sign-in.
- Password reset.
- Optional email verification.
- Logout.
- Provide ID tokens for protected backend requests.

Logout must clear private in-memory state so another account cannot see previous account data.

### 3.4 Cloud Firestore

Private user data path:

`users/{uid}/...`

Planned collections:

- `users/{uid}/profile/details`
- `users/{uid}/recipes/{recipeId}`
- `users/{uid}/budgets/{budgetId}`
- `users/{uid}/expenses/{expenseId}`
- `users/{uid}/mealPlans/{planId}`
- `users/{uid}/mealPlans/{planId}/meals/{mealId}`
- `users/{uid}/foodLogs/{logId}`
- `users/{uid}/nutritionGoals/current`
- `users/{uid}/cookingSessions/{sessionId}`

Reference collections:

- `foodCatalog/{foodId}`
- `groceryCatalog/{itemId}`

Reference collections must be read-only to normal users.

### 3.5 Cloudflare Pages Functions

Responsibilities:

- Validate request bodies and query parameters.
- Apply CORS and request-size controls.
- Verify Firebase ID tokens for protected endpoints where required.
- Call Gemini with a limited structured prompt.
- Parse and validate Gemini output.
- Apply deterministic allergy checks.
- Use fallback recipes when Gemini is unavailable or output invalid.
- Return structured JSON with source indicators.
- Apply timeouts, basic rate limits and safe error handling.
- Never return private keys or internal stack traces.

### 3.6 Gemini integration

Gemini is used only where generative assistance is valuable:

- Recipe generation.
- Weekly meal-plan idea generation.
- Substitution suggestions.
- Optional cooking-step generation only if stored recipe instructions are insufficient.

Gemini must not be used for:

- Budget arithmetic.
- Nutrition calculations.
- Timers.
- Meal completion state.
- Dashboard aggregation.
- Allergy safety decisions.
- Authoritative cost data.

### 3.7 Fallback system

Fallback behaviour:

- Triggered on HTTP 429, quota exhaustion, HTTP 5xx, timeout, invalid JSON, invalid schema or allergen validation failure.
- Uses a built-in recipe dataset.
- Matches user ingredients, cuisine, diet, time and restrictions where possible.
- Assembles weekly plans from suitable dataset recipes.
- Recalculates cost and nutrition using application data.
- Returns `source: "fallback"`.

Fallback recipes must never be described as AI-generated.

### 3.8 Shared calculation layer

A small `shared/` directory is adopted as a proposal so the client and Functions can share pure logic:

- Type definitions.
- Cost calculations.
- Nutrition calculations.
- Validation helpers.
- ID helpers.
- Seed catalogues.

This avoids duplicated arithmetic between frontend and backend.

## 4. Data flows

### 4.1 Guest flow

1. User selects “Continue as Guest”.
2. Client creates or loads `bitewise_guest_v1`.
3. Guest performs recipe, budget, meal plan and nutrition actions.
4. Client writes changes to localStorage through safe storage helpers.
5. UI labels data as temporary and device-specific.

### 4.2 Registered-user flow

1. User signs in with email/password or Google.
2. Firebase returns a user and ID token.
3. Client reads/writes Firestore records under `users/{uid}`.
4. Security Rules allow only UID-owned access.
5. Client clears in-memory user state on logout.

### 4.3 Recipe generation flow

1. User submits validated recipe preferences.
2. Client calls `POST /api/recipes/generate` with optional bearer token.
3. Function validates input.
4. Function constructs a limited structured prompt.
5. Function calls configured Gemini model with timeout.
6. Function parses and validates response schema.
7. Function checks allergens deterministically.
8. Function calculates cost and nutrition from reference data.
9. Function returns structured recipe JSON with source.
10. Client displays result and supports save/meal-plan/cook actions.

### 4.4 Meal plan to grocery list flow

1. Client reads planned meals for the selected week.
2. Client expands each recipe into ingredient quantities adjusted by servings.
3. Client combines duplicate ingredients.
4. Client looks up estimated prices from the grocery catalogue or user-entered prices.
5. Client calculates estimated total and cost per serving.
6. Client compares total with active budget.
7. Budget page and dashboard consume the derived result.

### 4.5 Explicit eaten-meal logging flow

1. User plans a meal.
2. No food log is written.
3. User confirms they ate the meal.
4. User may adjust portion size.
5. Client calculates nutrition from reference food data.
6. Client writes a food log to localStorage or Firestore depending on mode.
7. Nutrition tracker and dashboard update.

### 4.6 Guest-to-account migration flow

1. Guest signs up or logs in.
2. Client asks permission to import guest data.
3. Client validates guest records.
4. Client maps each supported record type to Firestore documents with deterministic IDs.
5. Client writes in batches within Firestore limits.
6. Client verifies successful transfer.
7. Local guest data is cleared only after verification.
8. On failure, local data remains and retry is available.
9. Existing user records are never silently overwritten.

## 5. Proposed API surface

All endpoints are **Planned** and not yet implemented.

| Endpoint | Purpose | Auth |
|---|---|---|
| `GET /api/health` | Basic service health check | Public |
| `POST /api/recipes/generate` | Generate recipe with Gemini or fallback | Guest allowed with rate limit; authenticated optional |
| `POST /api/meal-plans/generate` | Generate weekly plan ideas | Guest allowed with rate limit; authenticated optional |
| `POST /api/substitutions/suggest` | Suggest cheaper ingredient alternatives | Guest allowed with rate limit |
| `POST /api/cooking/generate-steps` | Optional extra cooking-step assistance | Protected/planned |
| `GET /api/foods/search?q=egg` | Search reference food catalogue | Public |
| `GET /api/groceries/search?q=rice&country=MY` | Search grocery estimate catalogue | Public |

Detailed contracts are in [API_SPEC.md](./API_SPEC.md).

## 6. Key architecture decisions

| Decision | Status | Reason |
|---|---|---|
| React + Vite + TypeScript SPA | Confirmed | Fast, familiar, suitable for hackathon |
| Tailwind + shadcn/ui | Confirmed | Consistent modern UI without paid design system |
| Guest localStorage instead of anonymous Firebase auth | Confirmed | Meets user requirement and avoids anonymous account complexity |
| Firebase Auth + Firestore for registered users | Confirmed | Cross-device persistence and UID rules |
| Cloudflare Pages Functions instead of Firebase Functions | Confirmed | Aligns with hosting stack and keeps separate backend layer |
| Gemini key only as Cloudflare secret | Confirmed | Keeps private key out of frontend and GitHub |
| Built-in fallback dataset | Confirmed | Keeps app usable when Gemini unavailable |
| Deterministic cost/nutrition calculations | Confirmed | Accuracy and auditability |
| Web Crypto token verification rather than Firebase Admin SDK assumption | Adopted proposal | Better fit for Cloudflare Workers; must be tested |
| Shared pure logic directory | Adopted proposal | Prevents duplicated calculations |
| Free pages.dev domain | Confirmed | No custom domain cost |

## 7. Environments

### 7.1 Local development

- Vite dev server.
- Firebase project used for local auth/Firestore testing.
- Cloudflare Functions tested locally if supported by the chosen tooling.
- Placeholder environment values documented; real secrets kept outside source control.

### 7.2 Cloudflare preview deployments

- Created automatically from GitHub branches if configured.
- Separate Firebase authorised domain required if preview uses Firebase.
- Backend secrets must be configured for preview if AI testing is needed.

### 7.3 Production

- Cloudflare Pages production branch connected to GitHub.
- Production Firebase project or production-mode configuration.
- Gemini secret configured in Cloudflare.
- Firestore rules and indexes published.
- Direct route refresh verified.

## 8. Repository structure

The current repository contains only `README.md`. The planned structure is:

```text
SmartBite/
  public/
    _redirects
    images/

  src/
    components/
      common/
      layout/
      auth/
      recipes/
      budget/
      nutrition/
      meal-planner/
      student-mode/
      cooking/
      dashboard/
      ui/
    pages/
    services/
    hooks/
    context/
    data/
    utils/
    types/
    App.tsx
    main.tsx
    index.css

  shared/
    types/
    data/
      fallbackRecipes.json
      foodCatalog.json
      groceryCatalog.json
    lib/

  functions/
    api/
      health.ts
      recipes/generate.ts
      meal-plans/generate.ts
      substitutions/suggest.ts
      cooking/generate-steps.ts
      foods/search.ts
      groceries/search.ts
    lib/

  docs/
  firestore.rules
  firestore.indexes.json
  .env.example
  .gitignore
  package.json
  tsconfig.json
  vite.config.ts
  tailwind.config.ts
  README.md
```

The repository name remains `SmartBite`; application branding is BiteWise unless the product owner approves a repository rename.

## 9. Technical risks and mitigations

| Risk | Status | Mitigation |
|---|---|---|
| Gemini free quota exhausted | Planned mitigation | Fallback dataset and explicit source label |
| Gemini model availability changes | Planned mitigation | Backend model setting, not frontend hardcoding |
| Firebase Admin SDK incompatibility with Workers | Open implementation risk | Verify Web Crypto JWT approach early |
| In-memory rate limits are not globally consistent | Known free-tier limitation | Document as best effort; do not claim strong distributed limiting |
| Firestore rules misconfiguration | Security risk | Rules review and tests before launch |
| Guest migration retries | Data integrity risk | Deterministic IDs and verification |
| localStorage corruption | Reliability risk | Safe parsing and validation with recovery defaults |
| Price data staleness | Trust risk | Source and last-updated metadata |
| Route refresh failure on hosting | Deployment risk | `public/_redirects` and post-deploy route checks |
| One-week schedule pressure | Delivery risk | Core features first; no fake functionality |

## 10. Implementation order

1. Repository bootstrap, configuration and documentation.
2. Design system, layout, routing and landing page.
3. Shared types, seed data and safe guest storage.
4. Firebase Auth, Firestore services, rules and migration.
5. Recipe Generator plus backend AI/fallback.
6. Budget Planner and grocery engine.
7. Nutrition Tracker.
8. Weekly Meal Planner and integrations.
9. Student Survival Mode, Cook With Me and Dashboard.
10. Security verification, tests, production build and deployment.

## 11. Architecture review checklist

Before each phase, verify:

- The phase does not change the confirmed stack.
- No paid service is introduced.
- New dependencies are necessary and documented.
- Reusable components are used instead of duplicated UI.
- Shared calculations are used instead of repeated arithmetic.
- Guest and registered-user paths remain separate and clear.
- Sensitive values remain outside frontend source.
- Documentation status labels are updated after the phase.
