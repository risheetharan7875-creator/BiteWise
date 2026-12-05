# BiteWise System Architecture

Status: **Written**. Phase 1 frontend foundation, Phase 2 authentication/guest mode, Phase 3 AI recipe generator, Phase 4 Smart Budget Planner + Weekly Meal Planner and Phase 5 Nutrition Tracker + Progress Dashboard are **Implemented**. The backend (`GET /api/health`, `POST /api/recipes/generate`, `POST /api/meal-plans/generate`, `POST /api/assistant/ask`), the shared pure-logic layer and the Gemini integration are live on Cloudflare Pages. Firestore Security Rules are published, including the Phase 4 `groceryPrices` rule (signed-in price-override persistence verified in production, 2026-12-02); Phase 5 added no new rules; Phase 7 (Ask BiteWise assistant) added the assistant endpoint and required no new secrets, rules or collections (ADR-013). Remaining Functions endpoints (substitutions, cooking steps, catalogue search) remain **Planned**.  
Last reviewed: 2026-12-05  
Source of truth: BiteWise Master Prompt.  
Repository state: a React + Vite + TypeScript application with editorial landing page, Firebase Authentication, guest mode, Firestore service layer, Cloudflare Pages Functions for recipe and meal-plan generation, Gemini + labelled fallbacks, recipe management, a seven-day meal planner, a budget planner with grocery lists and purchase tracking, Cook With Me sessions, a nutrition tracker with confirmed food logs and estimated Mifflin-St Jeor targets, a progress dashboard with Recharts charts, Student Survival Mode and the Ask BiteWise assistant, with **628 passing Vitest tests across 54 suites**, deployed to Cloudflare Pages at `https://bitewise-7v0.pages.dev`. Student Survival Mode was delivered in Phase 6 A and verified in production in Phase 7.

## 1. System overview

BiteWise is a free-tier web application built around a React single-page application, browser-based guest persistence, Firebase Authentication and Cloud Firestore for registered users, and Cloudflare Pages Functions for backend API and AI operations.

**The Firebase client SDK accesses Firestore under Security Rules while Cloudflare Pages Functions handle backend API and AI operations.** The backend does not act as a general proxy for private user data writes. It validates requests, calls Gemini, applies fallback logic, verifies tokens where required and returns structured JSON.

Core runtime surfaces:

1. React client running in the browser.
2. Guest storage in versioned localStorage.
3. Firebase Authentication and Cloud Firestore for registered users.
4. Cloudflare Pages Functions at `/api/*`.
5. Gemini API through Google AI Studio.
6. Local seed catalogues for fallback recipes, nutrition references and grocery estimates.

The dashboard aggregates from existing module records and does not maintain duplicate authoritative data.

## 2. Architecture goals

| Goal | How the architecture supports it |
|---|---|
| Free-tier operation | Firebase Spark, Cloudflare Pages free plan, free `pages.dev` domain, Gemini free quota |
| Working MVP | Focused React SPA and small stateless API layer |
| Connected features | Shared data models and calculation utilities across modules |
| Guest access | localStorage behind a versioned schema |
| Registered-user persistence | Firestore under UID-owned paths |
| Private data protection | Firestore Security Rules and token verification for protected APIs |
| AI reliability | Gemini with deterministic fallback dataset |
| Accurate arithmetic | Budgets, nutrition and costs calculated in application code |
| Security | Secrets only in Cloudflare, validated inputs, safe errors |
| Maintainability | Modular components, services, shared types and documented decisions |
| Deployability | GitHub to Cloudflare Pages with `npm run build` and `dist` output |

## 3. High-level architecture diagram using Mermaid

```mermaid
flowchart LR
    U[User browser] --> SPA[React + Vite + TypeScript SPA]

    SPA -->|Guest records| LS[localStorage bitewise_guest_v1]
    SPA -->|Firebase client SDK under Security Rules| FB[Firebase Auth + Cloud Firestore]
    SPA -->|REST JSON over HTTPS| CF[Cloudflare Pages Functions /api/*]

    CF -->|Structured prompt| GEM[Gemini API]
    CF -->|Fallback recipes| FBK[Built-in fallback dataset]
    CF -->|Reference data| CAT[Food + grocery seed catalogues]

    CF -->|Validated JSON with source| SPA

    SPA --> CALC[Shared deterministic calculations]
    CALC --> BUD[Budget and grocery summaries]
    CALC --> NUT[Nutrition summaries]
    CALC --> DASH[Dashboard aggregation]

    GH[GitHub repository] --> CP[Cloudflare Pages build and hosting]
    CP --> SPA
    CP --> CF
```

## 4. Confirmed technology stack

### 4.1 Frontend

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

### 4.2 Authentication and database

| Area | Technology | Status |
|---|---|---|
| Platform | Firebase Spark plan | Confirmed |
| Authentication | Email/password and Google sign-in | Confirmed |
| Password reset | Firebase Authentication | Confirmed |
| Email verification | Optional Firebase feature | Confirmed as optional |
| Database | Cloud Firestore | Confirmed |
| Access control | Firestore Security Rules | Confirmed |
| Firebase Anonymous Authentication | Not used | Confirmed |

### 4.3 Backend

| Area | Technology | Status |
|---|---|---|
| Runtime | Cloudflare Pages Functions | Confirmed |
| Language | TypeScript | Confirmed |
| Location | Root-level `/functions` directory | Confirmed |
| Secret | `GEMINI_API_KEY` and `GROQ_API_KEY` as Cloudflare encrypted secrets (the optional `PEXELS_API_KEY` recipe-photography secret was removed 2026-12 with the TheMealDB/Pexels resolution layer) | Confirmed |
| Model configuration | Backend environment setting | Confirmed |
| Firebase Cloud Functions | Not used | Confirmed |
| Firebase App Hosting | Not used | Confirmed |
| Paid backend infrastructure | Not used | Confirmed |

### 4.4 AI and reference data

| Area | Technology/source | Status |
|---|---|---|
| AI provider | Gemini API via Google AI Studio | Confirmed |
| Fallback | Built-in recipe dataset | Confirmed |
| Nutrition references | MyFCD and USDA FoodData Central where useful | Confirmed |
| Grocery price data | Manual seed catalogue and user-entered prices | Confirmed |
| Live grocery pricing | Not implemented | Confirmed |

### 4.5 Hosting

| Area | Technology | Status |
|---|---|---|
| Source control | GitHub | Confirmed |
| Hosting | Cloudflare Pages | Confirmed |
| Backend API | Cloudflare Pages Functions | Confirmed |
| Domain | Free `pages.dev` subdomain | Confirmed |
| Build command | `npm run build` | Confirmed |
| Output directory | `dist` | Confirmed |

## 5. Frontend architecture

The frontend is a React SPA responsible for presentation, routing, form handling, guest state, registered-user Firestore access through the Firebase client SDK, deterministic calculations and display of API results.

### 5.1 Frontend layers

| Layer | Responsibility |
|---|---|
| Pages | Route-level screens such as `/recipes`, `/budget`, `/dashboard` |
| Layout components | App shell, sidebar, mobile navigation, header |
| Feature components | Recipe, budget, nutrition, planner, student, cooking and dashboard UI |
| Common components | Cards, badges, alerts, dialogs, progress bars, empty/loading/error states |
| UI primitives | shadcn/ui components |
| Context/hooks | Auth state, guest mode state, reusable client behaviour |
| Services | Firebase, Firestore, guest storage, API client and domain-specific services |
| Shared logic | Pure types, validation and calculations used by frontend and Functions |

### 5.2 Frontend responsibilities

- Render all UI and states.
- Manage React Router navigation and protected routes.
- Validate forms with React Hook Form and Zod.
- Read and write registered-user Firestore records with the Firebase client SDK.
- Read and write guest records through safe localStorage helpers.
- Call Cloudflare API endpoints for AI generation and reference search.
- Compute budget, nutrition, grocery and dashboard summaries.
- Display source labels, estimate labels and disclaimers.
- Clear private in-memory state on logout.

### 5.3 Frontend restrictions

The frontend must not contain:

- Gemini API keys.
- Firebase service account credentials.
- Backend tokens.
- Private user data hard-coded into source.
- Live price claims.
- Fake chart data presented as real.

Firebase web app configuration is public by design. Data protection comes from Firestore Security Rules, not from hiding the web config.

### 5.4 Phase 1 implementation

The following frontend foundation files are implemented and verified locally:

| Area | Files |
|---|---|
| Routing | `src/app/routes.ts`, `src/app/navigation.ts`, `src/App.tsx` |
| Layout | `src/components/layout/*` — app shell, sidebar, header, public layout, brand mark |
| Shared UI | `src/components/common/*`, `src/components/ui/*` |
| Placeholder pages | `src/features/*` |
| Design tokens | `tailwind.config.ts`, `src/index.css` |
| Types and helpers | `src/types/navigation.ts`, `src/hooks/use-page-meta.ts`, `src/lib/*` |
| Cloudflare compatibility | `public/_redirects`, `wrangler.toml`, root-level `functions/api/.gitkeep` |

React Hook Form and Zod are used for generation and planner forms. Recharts renders the dashboard spending and calorie-trend charts with literal colours (SVG presentation attributes do not support CSS variables). Lucide React is used for navigation and feature icons. The remaining placeholder page (Student Survival Mode) states that no feature data is loaded or saved.

## 6. Backend architecture

The backend consists of Cloudflare Pages Functions under the root-level `/functions` directory. It is stateless apart from local catalogue files and shared pure logic bundled with the functions.

Responsibilities:

- Provide REST endpoints under `/api/*`.
- Validate request bodies and query parameters.
- Apply CORS and request-size controls.
- Verify Firebase ID tokens for protected endpoints.
- Call Gemini with a bounded structured prompt.
- Parse and validate Gemini output.
- Apply deterministic allergen checks.
- Select fallback recipes/plans when appropriate.
- Recalculate cost and nutrition from seed data.
- Return consistent JSON responses and safe errors.
- Apply timeouts and best-effort rate limits.

The backend does not:

- Serve the full SPA.
- Store private user records in its own database.
- Write Firestore records on behalf of the client for normal feature flows.
- Use Firebase Cloud Functions.
- Use a paid server or container platform.

## 7. Firebase Authentication architecture

Firebase Authentication is selected because it provides email/password registration, login, password reset and Google sign-in on the free Spark plan with a mature client SDK.

### 7.1 Supported flows

- Email/password registration.
- Email/password login.
- Google sign-in.
- Password reset.
- Optional email verification.
- Logout.
- ID token issuance for backend authentication.

### 7.2 Client responsibilities

- Initialise Firebase in `src/services/firebase.ts`.
- Expose auth methods through `authService.ts`.
- Subscribe to auth state changes.
- Hold the current user in client context.
- Attach ID tokens to protected API calls.
- Clear private in-memory state on logout.

### 7.3 Protected API usage

When a backend endpoint requires authentication, the client sends:

`Authorization: Bearer <firebase_id_token>`

The function verifies the token before processing the request.

### 7.4 Why Firebase Spark was selected

Firebase Spark was selected because:

- It provides the required authentication methods without payment.
- It includes Cloud Firestore with Security Rules.
- It supports Google sign-in through configured providers.
- It provides a client SDK suitable for the React frontend.
- It avoids building a custom authentication system during a one-week hackathon.

## 8. Firestore architecture

Registered-user data is stored in Cloud Firestore. The client SDK accesses Firestore directly under Security Rules.

### 8.1 Private data path

```text
users/{uid}
  profile/details
  recipes/{recipeId}
  budgets/{budgetId}
  expenses/{expenseId}
  mealPlans/{planId}
    meals/{mealId}
  foodLogs/{logId}
  nutritionGoals/primary-goal
  cookingSessions/{sessionId}
```

### 8.2 Reference collections

```text
foodCatalog/{foodId}
groceryCatalog/{itemId}
```

Reference collections are read-only to normal users.

### 8.3 Security model

- Private records require `request.auth.uid == uid`.
- Users cannot read or write another UID’s records.
- Catalogues allow read and deny client writes.
- Firestore web config is public; Security Rules enforce access.

### 8.4 Why Firestore was selected

Firestore was selected because:

- It integrates with Firebase Authentication.
- It supports per-document Security Rules based on UID.
- It scales without server management.
- It supports subcollections for meal plans and meals.
- It fits the free Spark plan for hackathon usage.

## 9. Cloudflare Pages Functions architecture

Cloudflare Pages Functions are selected to keep the backend close to the static hosting layer while protecting the Gemini key.

### 9.1 Route mapping

| File | Endpoint | Status |
|---|---|---|
| `functions/api/health.ts` | `GET /api/health` | **Implemented** |
| `functions/api/recipes/generate.ts` | `POST /api/recipes/generate` | **Implemented** |
| `functions/api/meal-plans/generate.ts` | `POST /api/meal-plans/generate` | **Implemented** |
| `functions/api/assistant/ask.ts` | `POST /api/assistant/ask` | **Implemented** — Phase 7 (ADR-013) |
| `functions/api/substitutions/suggest.ts` | `POST /api/substitutions/suggest` | Planned |
| `functions/api/cooking/generate-steps.ts` | `POST /api/cooking/generate-steps` | Planned |
| `functions/api/foods/search.ts` | `GET /api/foods/search` | Planned |
| `functions/api/groceries/search.ts` | `GET /api/groceries/search` | Planned |

### 9.2 Shared logic layer

Implemented as the root-level `shared/` directory instead of `functions/lib`, so the exact same pure TypeScript is importable by BOTH Cloudflare Functions and the frontend without duplication (ADR-009):

- `types.ts` — API request/response contracts and registry union types.
- `registries.ts` — allergens, dietary preferences, fitness goals (weight gain added, heart health removed 2026-12), cuisines (incl. African, added 2026-12), limits, option tuples and the free-text entry bounds/warning shared by the forms.
- `ingredient-data.ts` — trusted catalogue: nutrition per 100 g, price per 100 g MYR, aliases, allergen tags.
- `unit-conversion.ts` — quantity → grams conversion with `estimated` flags.
- `allergen-check.ts` — deterministic allergen detection and conflict checking.
- `nutrition.ts` / `cost.ts` — app-owned nutrition and cost computation.
- `fallback-recipes.ts` — the 1300-recipe fallback library and deterministic selection (including the custom-allergy name hard filter). Twelve originals live in this file; 1288 hand-authored additions live in `shared/fallback-library/` (107 grouped across 13 cuisine files, 13 equipment-specific student recipes, 369 thematic additions across 13 collections, and 799 traditional-and-everyday expansion recipes across 20 files — one or two per cuisine — merged into `FALLBACK_RECIPES`, exactly 100 recipes per cuisine). Every recipe declares its equipment tags explicitly (2026-12: `[]` means genuinely no-cook); every non-stove appliance has at least ten single-appliance recipes (2026-12-03 expansion). AI-generated recipes carry the model's own equipment declaration, validated against the registry with the stove as the honest default (see `gemini.ts`).
- `request-schema.ts` — server-side Zod request validation for recipes and meal plans.
- `budget.ts` — budget period normalisation, status, summary and cost-per-serving.
- `grocery.ts` — Malaysian grocery catalogue, gram-based consolidation, price overrides and cheaper alternatives.
- `nutrition-targets.ts` — Mifflin-St Jeor BMR/TDEE, goal multipliers, macro splits, safety floors/ceiling (pure Phase 5).
- `food-log.ts` — portion calculator, recipe portion scaling, daily summaries, zero-filled history, duplicate meal-log guard (pure Phase 5).
- `dashboard.ts` — weekly spending, meal completion and calorie-trend aggregation (pure Phase 5).
- `gemini.ts` — Gemini REST calls, structured-output schemas, 12 s timeout.
- `recipe-generation.ts` — the recipe orchestrator: Gemini → safety review → assemble → fallback.
- `meal-plan-generation.ts` — the meal-plan orchestrator: Gemini → safety review → budget-aware fallback.
- `assistant.ts` — pure Phase 7 module: assistant types and source labels, curated FAQ entries, deterministic keyword-scored FAQ matching, suggested starter questions and catalogue validation of the proposed "log a food" action (importable by frontend and Functions).
- `assistant-generation.ts` — the Phase 7 assistant orchestrator (server-only import): curated knowledge base, Gemini → Groq → FAQ fallback chain and answer schema validation.
- `http.ts` — JSON/error responses, origin check, bearer extraction, best-effort rate limiting.
- `firebase-jwt.ts` — Web Crypto RS256 Firebase ID token verification.

Import restrictions (enforced by convention and review): the frontend may import only `types.ts`, `registries.ts`, `ingredient-data.ts`, `allergen-check.ts`, the pure Phase 4 modules `budget.ts` and `grocery.ts`, the pure Phase 5 modules `nutrition-targets.ts`, `food-log.ts` and `dashboard.ts`, the pure Phase 6 modules, and the pure Phase 7 module `assistant.ts` from `shared/` — never `gemini.ts`, `recipe-generation.ts`, `meal-plan-generation.ts` or `assistant-generation.ts`, so no Gemini code, prompt text or knowledge base enters the browser bundle. Files in `shared/` must not import React, Cloudflare or Firebase.

### 9.3 Why Cloudflare Pages Functions were selected

Cloudflare Pages Functions were selected because:

- They deploy with the same Cloudflare Pages project as the SPA.
- They keep the Gemini key out of frontend code.
- They are stateless and suitable for JSON API endpoints.
- They avoid introducing Firebase Cloud Functions or App Hosting.
- They support the confirmed free-tier hosting plan.

Rejected: Firebase Cloud Functions, Firebase App Hosting, paid Node servers and container hosting.

## 10. Gemini integration

Gemini is the primary generative provider. It is used only where generation adds value.

### 10.1 Appropriate uses

- Recipe generation.
- Weekly meal-plan idea generation.
- Ingredient substitution ideas.
- Optional extra cooking-step guidance if stored steps are insufficient.
- Ask BiteWise assistant Q&A over the curated app knowledge base (Phase 7; the answer text and the optional food-logging proposal are the only generated content).

### 10.2 Prohibited uses

Gemini must not be used for:

- Budget arithmetic.
- Nutrition calculations.
- Cost calculation.
- Allergy safety decisions.
- Timers.
- Meal completion state.
- Dashboard aggregation.
- Authoritative food price data.
- Writing or deleting user data (the assistant may only *propose* an action; the client executes it through the deterministic service layer after explicit user confirmation).

### 10.3 Prompt boundaries

Requests to Gemini include only structured, necessary fields:

- Ingredient names.
- Dietary preferences.
- Allergies.
- Cuisine.
- Goal.
- Time.
- Servings.
- Strict output schema.
- For the assistant (Phase 7): the user's question text, prior assistant conversation text and the curated knowledge base. Nothing else.

Requests must not include:

- Firebase tokens.
- Emails.
- UIDs.
- Private Firestore documents (including food logs, budgets, plans or guest records).
- Secret values.

### 10.4 Model configuration

The model name must be configurable through backend environment settings, for example `GEMINI_MODEL_NAME`. The app must not hardcode assumptions about a free model remaining available.

## 11. Nutrition data integration

Nutrition values are derived from reference food data, not generated by Gemini.

### 11.1 Sources

- Malaysian Food Composition Database where available and usable.
- USDA FoodData Central where useful.
- Documented seed catalogue entries with `dataSource` and `lastUpdated`.

### 11.2 Calculation model

- Store values per 100 g or defined serving unit.
- Scale nutrition by quantity and portion.
- Calculate recipe nutrition per serving.
- Calculate food log totals from consumed portion.
- Label values as estimates.

### 11.3 Safety rule

Gemini may help suggest ingredient combinations, but it must not supply authoritative calorie or macronutrient values. The application recalculates all nutrition from reference data.

## 12. Grocery catalogue architecture

Grocery prices come from a manually maintained seed catalogue and user-entered actual prices.

### 12.1 Catalogue fields

- Item name.
- Category.
- Unit.
- Estimated price.
- Currency.
- Country.
- Price source.
- Last-updated date.
- `estimated: true`.

### 12.2 Actual purchase separation

Actual purchase prices belong to expense records, not the public catalogue. The UI must distinguish:

- Catalogue estimate.
- User-entered actual purchase price.

### 12.3 Search architecture

`GET /api/groceries/search` returns public catalogue estimates with a disclaimer. The endpoint must not claim live supermarket pricing.

## 13. Guest-mode architecture

Guest mode allows the main application to work without an account.

### 13.1 Storage

Versioned key: `bitewise_guest_v1`

Guest groups:

- Profile preferences.
- Saved recipes.
- Budgets.
- Expenses.
- Meal plans.
- Food logs.
- Nutrition goals.
- Cooking sessions.

### 13.2 Rules

- Validate data before use.
- Use unique IDs and `updatedAt`.
- Handle unavailable storage, quota errors and corrupt JSON.
- Never store passwords, API keys or tokens.
- Do not use Firebase Anonymous Authentication.
- Guests cannot read private Firestore records.
- UI must state that guest data is temporary and device-specific.

## 14. Registered-user architecture

Registered users authenticate with Firebase and store private data in Firestore through the Firebase client SDK.

### 14.1 Characteristics

- Cross-device access.
- UID-owned records.
- Security Rules enforcement.
- Firestore persistence for profiles, recipes, budgets, expenses, meal plans, food logs, goals and cooking sessions.
- ID tokens for protected backend endpoints.

### 14.2 Client-to-Firestore rule

The client reads and writes Firestore directly. Cloudflare Pages Functions do not proxy normal Firestore CRUD operations.

## 15. Guest-to-account migration

**Status: Implemented (2026-12-03).** Guest migration transfers supported local records into Firestore automatically when the guest signs in or signs up (product decision 2026-12-03: no permission prompt — the sign-in itself is the transfer trigger; a result notice reports the honest outcome).

```mermaid
flowchart TD
    A[Guest uses app and stores data locally] --> B[Guest signs up or logs in]
    B --> E[Validate guest records]
    E --> F[Map records to Firestore paths with deterministic IDs]
    F --> G[Check for existing user records]
    G --> H[Write in safe batches]
    H --> I{Verification successful?}
    I -->|Yes| J[Clear local guest data]
    I -->|No| K[Preserve local guest data and allow retry]
```

Migration requirements:

- Transfer automatically on the signed-out → signed-in transition (no permission prompt; guest sessions offer a Sign in button in the sidebar and public header instead of Sign out, so the transfer is one click away).
- Use deterministic IDs based on guest record IDs.
- Avoid duplicate records on retry.
- Respect Firestore batch limits.
- Verify successful transfer.
- Clear local data only after verification.
- Never silently overwrite existing user records.

Implementation: `src/services/guest-migration-service.ts` (planning, execution and verification) plus the `GuestMigrationResult` notice card in the app shell. The auth context triggers the migration from its Firebase auth-state subscription on the signed-out → signed-in transition whenever guest data with migratable records exists. All 30 of its Vitest cases run offline (19 service cases against an in-memory Firestore, 6 result-notice component cases, 5 auth-context wiring cases); see the README's guest-migration section for the production verification record.

## 16. Application routing

Planned routes:

| Route | Purpose |
|---|---|
| `/` | Welcome page |
| `/login` | Login |
| `/signup` | Registration |
| `/dashboard` | Main dashboard |
| `/recipes` | AI Recipe Generator |
| `/budget` | Smart Budget Planner |
| `/nutrition` | Nutrition Tracker |
| `/meal-planner` | Weekly Meal Planner |
| `/student-mode` | Student Survival Mode |
| `/cook/:recipeId` | Cook With Me |
| `/cook` | Foundation-only Cook With Me index used by sidebar navigation; no recipe ID is invented |

All routes must work when directly refreshed. Cloudflare Pages SPA fallback handling is implemented with `public/_redirects` (`/* /index.html 200`) and `wrangler.toml` declares `dist` as the Pages build output directory. Direct route loads were verified with the local preview server; no Cloudflare deployment has been performed.

## 17. Component architecture

### 17.1 Component groups

| Group | Examples |
|---|---|
| Layout | `AppShell`, sidebar, mobile navigation, header |
| Common | `Card`, `Badge`, `Alert`, `EmptyState`, `LoadingState`, `ErrorState`, `Progress` |
| Auth | Login form, signup form, migration result notice |
| Recipes | Ingredient selector, recipe card, recipe detail, nutrition breakdown |
| Budget | Budget form, grocery list, expense row, spending chart |
| Nutrition | Goal form, food log form, macro progress, trend chart |
| Meal planner | Week grid, meal slot, meal card, serving control |
| Student mode | Preset cards, equipment selector, experience selector |
| Cooking | Step card, ingredient checklist, timer, completion screen |
| Dashboard | Summary cards, quick links, charts |

### 17.2 Component rules

- Reuse shared components instead of duplicating layouts.
- Keep business calculations outside presentational components.
- Use consistent shadcn/ui primitives.
- Define loading, error, empty and success states.
- Use clear source and estimate badges.

## 18. Service-layer architecture

Implemented services (`src/services/`):

| Service | Responsibility |
|---|---|
| `firebase.ts` | Firebase app initialisation and exported SDK instances |
| `auth-context.tsx` | Auth state, guest session, guest-data refresh and migration |
| `firestore-service.ts` | UID-owned Firestore CRUD for all record types, including food logs and nutrition goals |
| `guest-storage.ts` | Safe versioned localStorage read/write/validation (schema v2) |
| `recipe-api.ts` / `meal-plan-api.ts` | Cloudflare API calls and response handling |
| `assistant-api.ts` | Ask BiteWise API calls and Zod response validation (Phase 7) |
| `recipe-store.ts` | Saved recipe persistence (guest + Firestore) |
| `meal-planner-service.ts` | Week plans, meal updates, serving changes |
| `budget-service.ts` | Budget, expense and purchase persistence |
| `nutrition-service.ts` | Nutrition goals and food logs: target calculation entry points, manual/recipe logging with duplicate prevention, history ranges |
| `cooking-session.ts` | Cook With Me session persistence |

Service rules:

- Services own side effects.
- Components call services rather than handling SDK/storage details directly.
- Pure calculations live in shared logic where possible.
- Sensitive operations stay out of UI components.

## 19. Data flow diagrams

The primary data flows are:

| Diagram | Section |
|---|---|
| Overall system | Section 3 |
| Guest and registered-user data flows | Below |
| Recipe generation | Section 22 |
| Meal planner to grocery list to budget | Section 24 |
| Guest migration | Section 15 |

### Guest and registered-user data flows

```mermaid
flowchart TD
    U[User opens BiteWise] --> M{Choose mode}

    M -->|Continue as guest| G[Guest session]
    G --> GL[Load bitewise_guest_v1]
    GL --> GV[Validate guest data]
    GV --> GC[Guest feature services]
    GC --> GW[Write validated records back to localStorage]

    M -->|Sign up or log in| R[Firebase Authentication]
    R --> RT[Receive user and ID token]
    RT --> FS[Firebase client SDK accesses Firestore under Security Rules]
    FS --> RU[Read/write users/{uid} records]
    RT --> API[Cloudflare API calls with bearer token where required]
```

## 20. API communication flow

```mermaid
sequenceDiagram
    participant UI as React client
    participant API as Cloudflare Pages Function
    participant AUTH as Firebase Auth
    participant GEM as Gemini API
    participant FB as Fallback dataset

    UI->>API: POST /api/recipes/generate with optional bearer token
    API->>API: Validate request body and size
    opt Protected endpoint
        API->>AUTH: Verify ID token signature and claims
    end
    API->>GEM: Structured prompt with timeout
    alt Valid Gemini response
        GEM-->>API: JSON recipe suggestion
        API->>API: Validate schema and allergens
        API-->>UI: Recipe with source gemini
    else Failure or invalid response
        API->>FB: Find matching fallback recipe
        FB-->>API: Fallback recipe
        API->>API: Recalculate cost and nutrition
        API-->>UI: Recipe with source fallback
    end
```

API rules:

- All requests are JSON over HTTPS.
- Inputs are validated with Zod or equivalent schema.
- Protected endpoints verify tokens.
- Responses use consistent error shapes.
- No stack traces or secrets are returned.

## 21. Authentication flow

```mermaid
sequenceDiagram
    participant U as User
    participant UI as React client
    participant FA as Firebase Authentication
    participant FS as Firestore
    participant API as Cloudflare Function

    U->>UI: Enter credentials or choose Google
    UI->>FA: Sign in
    FA-->>UI: User object and ID token
    UI->>FS: Read/write UID-owned records via client SDK
    FS-->>UI: Data allowed by Security Rules
    UI->>API: Protected request with bearer token
    API->>API: Verify token claims and expiry
    API-->>UI: API response
    U->>UI: Log out
    UI->>FA: Sign out
    UI->>UI: Clear private in-memory state
```

Logout must clear user-specific data from memory so it cannot appear in another account session.

## 22. Recipe generation flow

**Status: Implemented.** The client is `src/services/recipe-api.ts` (Zod response validation, optional Firebase ID token), the orchestrator is `shared/recipe-generation.ts`, and persistence/save flows run through `src/services/recipe-store.ts` (guest localStorage or Firestore).

```mermaid
flowchart TD
    A[User selects ingredients and preferences] --> B[Client Zod validation]
    B --> C[POST /api/recipes/generate]
    C --> D[Function validates request]
    D --> E[Check allergy registry and normalise inputs]
    E --> F[Build limited structured prompt]
    F --> G[Call configured Gemini model with timeout]
    G --> H{Valid JSON schema?}
    H -->|Yes| I[Validate allergens deterministically]
    H -->|No| J[Select fallback recipe]
    I --> K{Allergen safe?}
    K -->|Yes| L[Calculate nutrition from food catalogue]
    K -->|No| J
    J --> L
    L --> M[Calculate cost from grocery catalogue]
    M --> N[Return recipe with source gemini or fallback]
    N --> O[Display recipe detail]
    O --> P[Save, regenerate, add to planner or Cook With Me]
```

Generation rules:

- Unknown ingredients are not marked safe.
- Allergen checks do not rely on AI statements.
- Nutrition and cost are recalculated locally.
- Fallback is never labelled AI-generated.

## 23. Weekly meal planning flow

1. User opens the meal planner and selects a week.
2. User chooses manual planning or generated plan.
3. For manual planning, user adds recipes or manual meals to slots, then adjusts servings or replaces/removes meals.
4. For generated planning, client calls `POST /api/meal-plans/generate` with start date, duration, budget, servings, goal, cuisine, allergies, dietary preferences and meals per day.
5. Backend validates the request, reviews restrictions and calls Gemini.
6. If Gemini fails, is unsafe or over time, backend assembles a budget-aware plan from the recipe library.
7. Backend returns a structured plan with source, trusted nutrition/cost totals and warnings.
8. Client validates the success response with Zod and shows a preview.
9. User confirms saving the plan.
10. Client writes the plan to guest storage or Firestore under `users/{uid}`.
11. Grocery list and budget summaries are derived from the saved plan.

Rules:

- Planned meals do not create food logs.
- Serving changes recalculate ingredient quantities and nutrition.
- Plan source is preserved.
- The plan is written only after user confirmation.

## 24. Grocery and budget calculation flow

```mermaid
flowchart LR
    A[Weekly meal plan] --> B[Expand each meal ingredients by servings]
    B --> C[Normalise ingredient names and units]
    C --> D[Combine duplicate ingredients]
    D --> E[Lookup grocery catalogue estimates]
    E --> F[Estimated grocery cost]
    F --> G[Compare with active budget]
    G --> H[Remaining budget and warnings]
    H --> I[Cheaper alternatives]
    J[Actual purchase records] --> K[Actual spending]
    K --> G
    F --> L[Dashboard spending overview]
    K --> L
```

Calculation rules:

- Application code performs all arithmetic.
- Estimates and actual prices remain separate.
- Budget warnings are derived state, not separate records.
- Duplicate dashboard records are not created.
- Cost per serving is derived from planned servings.

## 25. Nutrition logging flow

```mermaid
sequenceDiagram
    participant U as User
    participant MP as Meal Planner
    participant UI as Nutrition UI
    participant CALC as Nutrition service
    participant ST as Guest storage or Firestore

    U->>MP: Plan a recipe
    MP-->>ST: Save meal only
    Note over ST: No food log created
    U->>UI: Confirm I ate this meal
    UI->>U: Ask portion size
    U-->>UI: Portion quantity
    UI->>CALC: Calculate nutrition from reference data
    CALC-->>UI: Calories and macros
    UI->>ST: Create food log
    ST-->>UI: Updated log list
    UI->>UI: Update daily summary and dashboard
```

Rules:

- Planning a meal never logs nutrition.
- Marking a meal completed never logs nutrition.
- Only explicit eating confirmation creates a food log.
- Nutrition values are estimates and are labelled.

## 26. Deployment architecture

```mermaid
flowchart LR
    DEV[Local development] --> GH[GitHub repository main branch]
    GH --> CF[Cloudflare Pages project]
    CF --> BUILD[npm run build]
    BUILD --> DIST[dist static SPA]
    CF --> FN[functions directory Pages Functions]
    CF --> DOMAIN[free pages.dev domain]
    SECRET[Cloudflare GEMINI_API_KEY secret] --> FN
    SECRET2[Cloudflare GROQ_API_KEY secret] --> FN
    CONFIG[GEMINI_MODEL_NAME config] --> FN
    FA[Firebase Auth domains] --> DOMAIN
    FS[Firestore rules and indexes] --> DOMAIN
```

Deployment requirements:

- Build command `npm run build`.
- Output directory `dist`.
- Root-level `/functions`.
- `public/_redirects` for SPA route refresh.
- Cloudflare secrets `GEMINI_API_KEY` and `GROQ_API_KEY`.
- Firebase authorised domains for local, preview and production.
- Published Firestore rules and indexes.

## 27. Development, staging and production environments

| Environment | Source | Purpose | Status |
|---|---|---|---|
| Development | Local working copy | Feature implementation, unit tests, Firebase emulator if used | Planned |
| Staging/preview | Cloudflare Pages preview deployment | Integration testing with preview URL | Planned, not configured |
| Production | `main` branch deployed by Cloudflare Pages | Public hackathon demo | Planned, not configured |

Environment rules:

- Use placeholders for project IDs and URLs.
- Configure Firebase authorised domains per environment.
- Configure Gemini secret for environments that test AI.
- Do not use production user data for testing.
- Publish correct Firestore rules to each Firebase project.
- Verify preview/production route refresh.

The free `pages.dev` domain is the production default. A custom domain is deferred and not required.

## 28. Error handling

### 28.1 Client errors

- Form validation errors beside fields.
- Loading states during async work.
- Empty states for no data.
- Error states with retry actions.
- Success feedback after writes.
- Safe guest storage fallback when localStorage fails.

### 28.2 API errors

Consistent error shape:

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The request body is invalid.",
    "details": []
  }
}
```

Expected codes include `INVALID_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `RATE_LIMITED`, `PAYLOAD_TOO_LARGE`, `AI_UNAVAILABLE`, `FALLBACK_UNAVAILABLE`, `ALLERGEN_CONFLICT` and `INTERNAL_ERROR`.

### 28.3 Firebase errors

- Show permission-denied errors as clear access messages.
- Do not expose raw Firestore error internals.
- Log out or reauthenticate when auth state is invalid.

### 28.4 Logging

- Log generic status codes and error categories.
- Do not log tokens, API keys, emails or private user records.
- Do not return stack traces to clients.

## 29. Fallback architecture

Fallback is required for reliability.

### 29.1 Trigger conditions

- Gemini HTTP 429 or quota exhaustion.
- Gemini HTTP 5xx.
- Network timeout.
- Invalid JSON.
- Invalid response schema.
- Deterministic allergen validation failure.

### 29.2 Fallback behaviour

- Match fallback recipes by ingredients, cuisine, diet, restrictions and time.
- Assemble weekly plans from suitable fallback recipes.
- Recalculate cost and nutrition locally.
- Return `source: "fallback"`.
- Never describe fallback as AI-generated.

### 29.3 If fallback fails

Return a safe error such as `FALLBACK_UNAVAILABLE` or `ALLERGEN_CONFLICT`. Do not fabricate a recipe or mark an unknown ingredient safe.

## 30. Scalability considerations

- The SPA is static and served by Cloudflare’s edge network.
- Pages Functions are stateless and can scale horizontally within platform limits.
- Firestore scales document reads/writes without server management.
- Public catalogues are read-only and small enough for seed JSON/search.
- Shared pure logic reduces inconsistent calculations as features grow.
- Quiz-free rate limits are best-effort because Worker memory is not globally shared.
- Future durable rate limiting would require additional infrastructure and approval.
- Gemini quota remains the main scaling bottleneck; fallback preserves basic functionality.
- Dashboard aggregation should avoid unbounded client-side history rendering.

## 31. Technical limitations

| Limitation | Impact |
|---|---|
| Gemini free quota can be exhausted | AI generation may fail; fallback required |
| Gemini model names can change | Model must be configurable |
| Firebase Spark quotas can be exceeded | Auth/Firestore operations may be throttled or paused |
| Cloudflare Pages Functions have CPU/time limits | Functions must remain small and fast |
| In-memory rate limits are not globally consistent | Cannot claim strict distributed rate limiting |
| Firebase Admin SDK may not fit Workers | Token verification should use Web Crypto or tested compatible approach |
| Grocery prices are manual estimates | No live market price claims |
| Nutrition data is reference-based | Values are estimates, not medical advice |
| Guest localStorage is unencrypted and device-specific | Data can be lost or cleared |
| No automated backups assumed | Manual export before risky operations |
| No custom domain assumed | Use free `pages.dev` domain |
| One-week timeline | Supporting features must be focused |

## 32. Architecture decisions and rationale

| Decision | Rationale | Status |
|---|---|---|
| React + Vite + TypeScript SPA | Fast development, strong typing, confirmed stack | Confirmed |
| Tailwind + shadcn/ui | Consistent UI without paid design tooling | Confirmed |
| Guest localStorage instead of anonymous Firebase auth | Explicit user requirement and simpler guest model | Confirmed |
| Firebase Auth + Firestore | Managed auth/database with UID rules on free tier | Confirmed |
| Firebase client SDK accesses Firestore directly | Uses Security Rules and avoids unnecessary backend proxying | Confirmed |
| Cloudflare Pages Functions for API/AI | Keeps Gemini key server-side and matches hosting stack | Confirmed |
| Gemini for generation | Suitable structured recipe/plan generation | Confirmed |
| Built-in fallback dataset | Reliability when AI quota or response fails | Confirmed |
| Deterministic cost/nutrition calculations | Accuracy and auditability | Confirmed |
| Web Crypto token verification | Better fit for Cloudflare Workers than assuming Firebase Admin SDK | Adopted proposal, must be tested |
| Shared pure logic directory | Avoids duplicated calculations across client and Functions | Adopted proposal |
| Free `pages.dev` domain | No domain cost | Confirmed |
| No Firebase Cloud Functions or paid backend | Cost and scope constraint | Confirmed |

## 33. Architecture Decision Records

### ADR-001 — Use a React SPA with Vite and TypeScript

- **Decision:** Build the frontend as a React SPA using Vite and TypeScript.
- **Rationale:** Fast iteration, component reuse, strong typing and compatibility with the confirmed stack.
- **Alternatives rejected:** Server-rendered framework, plain JavaScript SPA, native mobile app.
- **Consequences:** Direct route refresh requires SPA fallback configuration on Cloudflare Pages.

### ADR-002 — Use Firebase Authentication on the Spark plan

- **Decision:** Use Firebase Authentication for email/password, Google sign-in and password reset.
- **Rationale:** Meets authentication requirements without building a custom auth system or paying.
- **Alternatives rejected:** Custom JWT auth, Auth0, paid identity providers.
- **Consequences:** Requires authorised domain configuration and careful client state clearing on logout.

### ADR-003 — Use Cloud Firestore with UID ownership rules

- **Decision:** Store registered-user data in Firestore under `users/{uid}`.
- **Rationale:** Integrates with Firebase Auth and supports per-user Security Rules.
- **Alternatives rejected:** Client-side database only for registered users, custom SQL database, paid managed database.
- **Consequences:** Security Rules must be tested; data structure must avoid duplicate records.

### ADR-004 — Use localStorage for guest mode

- **Decision:** Store guest data in `bitewise_guest_v1`.
- **Rationale:** Explicit user requirement; no account needed; no Firebase Anonymous Authentication.
- **Alternatives rejected:** Firebase Anonymous Authentication, account required for all usage.
- **Consequences:** Data is temporary, unencrypted and device-specific; UI must disclose this.

### ADR-005 — Use Cloudflare Pages Functions for backend API

- **Decision:** Implement `/api/*` endpoints with Cloudflare Pages Functions at root-level `/functions`.
- **Rationale:** Same hosting platform as SPA, serverless free tier, keeps secrets out of frontend.
- **Alternatives rejected:** Firebase Cloud Functions, Firebase App Hosting, paid Node server, container backend.
- **Consequences:** Functions must remain lightweight; in-memory rate limits are best-effort.

### ADR-006 — Keep Gemini key as Cloudflare secret

- **Decision:** Store `GEMINI_API_KEY` and `GROQ_API_KEY` only as encrypted Cloudflare secrets.
- **Rationale:** Prevents key exposure in GitHub, frontend bundles and localStorage.
- **Alternatives rejected:** Vite environment variable, frontend constant, repository secret file.
- **Consequences:** Local AI testing requires configured Cloudflare/local secret handling.

### ADR-007 — Use Gemini with deterministic fallback

- **Decision:** Use Gemini for generation and a built-in dataset when generation fails.
- **Rationale:** Provides an AI attraction while keeping the app usable on free quota limits.
- **Alternatives rejected:** AI-only generation, static recipes only, paid AI provider.
- **Consequences:** Source labels and fallback validation are mandatory.

### ADR-008 — Do not let AI calculate nutrition, cost or allergy safety

- **Decision:** Calculate nutrition and cost from seed data; check allergies deterministically.
- **Rationale:** AI output is not authoritative for numerical or safety-critical values.
- **Alternatives rejected:** Accepting Gemini nutrition/cost values as final, trusting AI allergen statements.
- **Consequences:** Reference catalogues and allergen metadata must be maintained.

### ADR-009 — Use shared pure logic between client and Functions

- **Decision:** Add a small `shared/` directory for types, validation and calculations.
- **Rationale:** Prevents duplicated arithmetic and inconsistent schemas.
- **Alternatives rejected:** Copying logic into frontend and backend separately.
- **Consequences:** Shared modules must remain dependency-light and compatible with both environments.

### ADR-010 — Use Web Crypto token verification approach

- **Decision:** Plan Firebase ID token verification in Cloudflare Functions using Web Crypto and public signing keys.
- **Rationale:** Better fit for Cloudflare Workers than assuming Firebase Admin SDK compatibility.
- **Alternatives rejected:** Firebase Admin SDK without compatibility testing, skipping token verification.
- **Consequences:** Must be tested before any protected endpoint is claimed operational.

### ADR-011 — Free `pages.dev` domain only

- **Decision:** Use the free Cloudflare Pages domain.
- **Rationale:** No cost and sufficient for hackathon submission.
- **Alternatives rejected:** Paid custom domain.
- **Consequences:** Firebase authorised domains must include the exact deployment domain.

### ADR-012 — No Firebase Cloud Functions or paid backend infrastructure

- **Decision:** Do not introduce Firebase Cloud Functions, Firebase App Hosting, paid servers or containers.
- **Rationale:** Confirmed architecture and free-tier constraint.
- **Alternatives rejected:** Firebase Functions, Node hosting providers, container platforms.
- **Consequences:** Backend features must fit Pages Functions limits.

### ADR-013 — Ask BiteWise assistant: grounded Q&A plus one confirmation-gated action

- **Decision (2026-12-03):** Add a floating in-app assistant ("Ask BiteWise", PRD §26) that answers questions about the app via a new `POST /api/assistant/ask` Pages Function, and can propose exactly one write action ("log a food") which executes only after explicit user confirmation through the existing client-side nutrition service.
- **Rationale:** The feature was user-requested after seeing the "Ask AI" assistant in the Cloudflare dashboard (Agent Lee). It fits the existing architecture with zero new infrastructure: the same Gemini/Groq rungs, the same labelled fallback philosophy (a deterministic FAQ replaces the recipe library as the final rung), the same rate-limiting and token-verification helpers, and the same explicit-confirmation culture as the "I ate this meal" flow. The curated knowledge base is small enough to fit whole in a prompt, so no retrieval infrastructure (RAG) is introduced.
- **Design constraints:**
  - The assistant prompt contains only the question, prior conversation text and the curated knowledge base; no private user data ever leaves the browser for the AI (ARCHITECTURE §10.3).
  - The AI may return a `proposedAction` (food, quantity, unit, meal slot), which the server validates deterministically against the trusted catalogue; an invalid proposal is dropped, never displayed.
  - The endpoint is stateless and never touches Firestore. All writes happen on the client through `logManualFood` after the user presses Confirm; nutrition is catalogue-computed, never AI-computed (ADR-008).
  - The conversation is ephemeral React state: no localStorage, no Firestore, no migration (PRD §26.4).
  - The fallback chain is Gemini → Groq → deterministic FAQ (`source: "faq-fallback"`); the FAQ either answers from a curated entry or states honestly that it cannot.
- **Alternatives rejected:** a free-form agent with many actions (each action needs its own confirmation UX and test surface; disproportionate to the MVP); RAG with a vector store (corpus too small; adds infrastructure); Workers AI inference (smaller free allocation than the already-configured Gemini/Groq rungs); persisting conversations (new collection, privacy review, no MVP value).
- **Consequences:** One more AI-backed endpoint to rate-limit and monitor; the FAQ and knowledge base must be maintained as the app evolves; future actions must each add a deterministic validator, a confirmation card and tests before shipping.

```mermaid
flowchart TD
    A[User asks a question in the panel] --> B[POST /api/assistant/ask<br/>question + history only]
    B --> C{Gemini available and valid?}
    C -- yes --> D[Validate answer + proposedAction<br/>against the catalogue]
    C -- retryable failure --> E[Groq rung]
    E -- valid --> D
    E -- failure/timeout --> F[Deterministic FAQ match]
    C -- timeout/bad output --> F
    D -- action invalid --> G[Drop action, keep answer]
    D -- action valid --> H[Return answer + proposedAction + source]
    G --> H
    F -- entry matched --> I[Return canned answer<br/>source faq-fallback]
    F -- no match --> J[Honest cannot-answer reply]
    I --> K
    J --> K
    H --> K[Panel renders the answer]
    K -- action present --> L[Confirmation card:<br/>catalogue-computed nutrition]
    L -- Confirm --> M[logManualFood on the client<br/>guest localStorage or Firestore foodLogs]
    L -- Cancel --> N[Nothing is written]
```

## 34. Architecture review checklist

Before each implementation phase:

- Confirm no confirmed stack element was changed.
- Confirm no paid infrastructure was introduced.
- Confirm frontend and backend responsibilities remain separated as documented.
- Confirm Firebase client SDK remains the Firestore access path for registered users.
- Confirm Cloudflare Functions remain responsible for API and AI operations.
- Confirm private data paths remain UID-owned.
- Confirm fallback and source labels are preserved.
- Confirm no AI authoritative calculation was introduced.
- Update this document when architecture changes.
