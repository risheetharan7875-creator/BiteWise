# BiteWise

**Eat Smart. Spend Less.**

BiteWise is a budget-aware meal planning and nutrition web application designed to help people turn the ingredients they already have into affordable meals, plan a seven-day week, build grocery lists, record actual spending and monitor nutrition estimates in one connected place.

> **Current status:** This repository is documentation-first. The frontend, Firebase integration, Cloudflare Functions, Gemini integration, tests and deployment are **Planned**. No live demo URL, credentials, API keys or test results are included. The product brand is **BiteWise**; the repository folder and remote currently remain **SmartBite**.

---

## Short project introduction

BiteWise connects five everyday decisions:

1. What can I cook with what I already have?
2. How do I turn that into a weekly meal plan?
3. What groceries do I need, and what will they cost?
4. How much have I actually spent?
5. What have I actually eaten, and how does that compare with my nutrition goals?

Instead of keeping recipes, budgets, grocery lists and nutrition notes in separate tools, BiteWise is designed to make them work together. A saved recipe can become a planned meal. Planned meals can generate a combined grocery list. Grocery estimates can inform a budget. Actual purchases can update spending. Only food the user explicitly confirms eating becomes a nutrition log.

---

## Current status

| Area | Status |
|---|---|
| Product documentation | Written |
| Frontend application | Planned |
| Root-level Cloudflare Pages Functions | Planned |
| Firebase Authentication | Planned, not configured |
| Cloud Firestore schema and Security Rules | Planned, not published |
| Gemini API integration | Planned, not configured |
| Tests | Planned, not run |
| Deployment | Planned, not deployed |
| Screenshots | Pending real application UI |

See [docs/README.md](./docs/README.md) for the documentation index and status legend.

---

## Problem statement

Students, young adults and budget-conscious households often struggle to:

- Decide what to cook with limited ingredients.
- Eat affordably without relying on unverified live prices.
- Balance cost, time, equipment and nutrition.
- Plan meals for a full week without duplicates or food waste.
- Understand calorie and macronutrient intake from real food logs.
- Keep actual grocery spending separate from rough estimates.
- Cook confidently with simple, step-by-step guidance.

Existing tools often focus on only one part of the problem. Recipe apps do not always understand a budget. Budget apps do not always help plan meals. Nutrition trackers do not always connect to what the user planned or cooked.

---

## Solution

BiteWise is designed as one connected workflow:

```text
Available ingredients + preferences
        ↓
Recipe ideas
        ↓
Seven-day meal plan
        ↓
Combined grocery list with marked estimates
        ↓
Budget summary and actual expense tracking
        ↓
Nutrition tracking from explicitly confirmed eaten meals
        ↓
Progress dashboard based on real records
```

Budget, nutrition, grocery cost, timers and dashboard aggregation are handled by deterministic application logic. Gemini is planned for recipe, meal-plan, substitution and cooking-step generation only. When Gemini is unavailable or returns unsafe or invalid output, BiteWise is designed to use clearly labelled fallback content or a safe error state.

---

## Target users

BiteWise is intended for:

- **Students** managing tight weekly budgets and limited cooking equipment.
- **Young adults** learning to cook affordable meals at home.
- **Budget-conscious households** planning groceries for several people.
- **Beginner cooks** who need clear instructions and simple ingredients.
- **Nutrition-conscious users** who want estimate-based tracking without clinical claims.
- **Hackathon judges and evaluators** reviewing a complete product specification and implementation plan.

---

## Key value proposition

BiteWise brings affordability, planning and nutrition into one simple flow:

- **Discover affordable meals** from ingredients already available.
- **Plan a realistic week** with breakfast, lunch, dinner and snack slots.
- **Generate a grocery list** by combining duplicate ingredients and compatible units.
- **Keep estimates honest** by labelling catalogue prices and nutrition values as estimates.
- **Track real spending** through user-entered actual purchases.
- **Monitor nutrition** only from food logs the user explicitly confirms.
- **Support guest use** before requiring an account.
- **Protect private data** with Firebase UID ownership and Firestore Security Rules.
- **Stay within a free-tier architecture** using Firebase Spark and Cloudflare Pages.

---

## All seven features

All features below are **Planned**.

1. **AI Recipe Generator**
2. **Smart Budget Planner**
3. **Nutrition Tracker**
4. **Weekly Meal Planner**
5. **Student Survival Mode**
6. **Cook With Me**
7. **Complete Progress Dashboard**

---

## Feature descriptions

| Feature | Description | Important behaviour |
|---|---|---|
| **AI Recipe Generator** | Generates recipe ideas from available ingredients, allergies, diet, cuisine, goal, time and servings. | Gemini output must be validated. Nutrition and cost are recalculated locally. Fallback content must be labelled `fallback`, never AI-generated. |
| **Smart Budget Planner** | Creates daily, weekly or monthly budgets and compares estimated grocery costs with actual purchases. | Catalogue prices are estimates. Actual purchase prices are stored as expenses. Mixed-currency totals are not supported in the MVP. |
| **Nutrition Tracker** | Sets calorie and macro targets and records food consumed. | Manual and recipe-based food logs require user confirmation. Planned or completed meals never create food logs automatically. |
| **Weekly Meal Planner** | Provides a seven-day calendar with meal slots, servings, costs and nutrition estimates. | Meal plans feed grocery estimates. A meal may reference a saved recipe without duplicating it as authoritative data. |
| **Student Survival Mode** | Filters or ranks affordable, beginner-friendly meals by budget, equipment, experience, time and allergies. | Known allergens are excluded deterministically. Unknown ingredients are not marked safe. |
| **Cook With Me** | Presents stored recipe steps, an ingredient checklist, timer and session progress. | Basic step navigation and timers do not call Gemini. Session state can be paused and resumed. |
| **Complete Progress Dashboard** | Aggregates budget, spending, meal completion and nutrition trends. | Displays real records or honest empty states. It does not create duplicate authoritative dashboard data. |

---

## Technology stack

| Layer | Technology | Status |
|---|---|---|
| Frontend | TypeScript, React, Vite | Planned |
| Styling and UI | Tailwind CSS, shadcn/ui | Planned |
| Routing and forms | React Router, React Hook Form, Zod | Planned |
| Charts and icons | Recharts, Lucide React | Planned |
| Authentication | Firebase Authentication — email/password and Google | Planned, not configured |
| Database | Cloud Firestore with UID ownership rules | Planned, not published |
| Backend API | Cloudflare Pages Functions at repository root `/functions` | Planned |
| AI | Gemini API through Google AI Studio with fallback content | Planned, not configured |
| Nutrition references | MyFCD and USDA FoodData Central references | Planned |
| Grocery prices | Manually maintained seed catalogue and user-entered prices | Planned |
| Hosting | Cloudflare Pages on a free `pages.dev` domain | Planned, not deployed |
| Source control | GitHub | Repository exists |

No Firebase Cloud Functions, Firebase App Hosting, paid backend services or live supermarket price integrations are part of the confirmed MVP.

---

## System architecture overview

BiteWise uses two data paths:

- **Guest path:** React application → versioned browser localStorage.
- **Registered-user path:** React application → Firebase Authentication → Cloud Firestore under Security Rules.

AI requests go to root-level Cloudflare Pages Functions. Those functions validate input, call Gemini when configured, validate returned JSON and use fallback content when appropriate. The Gemini key stays server-side as an encrypted Cloudflare secret and is never exposed to frontend builds.

Budget, nutrition, grocery cost, timers and dashboard calculations are performed by application logic, not by Gemini.

---

## Architecture diagram using Mermaid

```mermaid
flowchart LR
    User[User] --> SPA[React + Vite SPA]

    subgraph Browser[Browser]
        SPA --> Routes[React Router pages]
        SPA --> GuestStorage["Guest localStorage<br/>bitewise_guest_v1"]
        SPA --> Logic[Shared deterministic calculations]
    end

    SPA -->|Firebase client SDK| Auth[Firebase Authentication]
    SPA -->|Firestore client SDK| Firestore[(Cloud Firestore)]

    SPA -->|JSON over /api/*| Functions[Cloudflare Pages Functions]

    subgraph Server[Backend API]
        Functions --> Validate[Validation + auth checks]
        Validate --> Gemini[Gemini API]
        Validate --> Fallback[Fallback recipes]
        Validate --> Reference[Reference catalogues]
    end

    Firestore --> Rules[UID ownership Security Rules]

    Note1[Normal private CRUD stays between the browser and Firestore]
    Note2[Gemini key exists only as a Cloudflare secret]
```

The diagram shows the intended architecture. It is not a claim that the services are currently connected or deployed.

---

## Screenshots section

Real screenshots are not available yet because the application UI has not been implemented. The following placeholders should be replaced with actual captures after the frontend is running.

| Area | Placeholder |
|---|---|
| Welcome and guest entry | `docs/screenshots/welcome.png` — pending |
| Recipe generator | `docs/screenshots/recipe-generator.png` — pending |
| Weekly meal planner | `docs/screenshots/meal-planner.png` — pending |
| Budget and grocery list | `docs/screenshots/budget.png` — pending |
| Nutrition tracker | `docs/screenshots/nutrition.png` — pending |
| Cook With Me | `docs/screenshots/cook-with-me.png` — pending |
| Progress dashboard | `docs/screenshots/dashboard.png` — pending |
| Mobile navigation | `docs/screenshots/mobile.png` — pending |

Do not replace these placeholders with generated mockups and label them as real screenshots.

---

## Project folder structure

Only `README.md` and `docs/` exist in the repository today. The structure below shows the planned implementation layout.

```text
SmartBite/
├── README.md
├── docs/
│   ├── README.md
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── AI_AGENT_RULES.md
│   ├── DESIGN_SYSTEM.md
│   ├── SECURITY_CHECKLIST.md
│   ├── API_SPEC.md
│   ├── DATABASE_SCHEMA.md
│   ├── TEST_PLAN.md
│   └── DEPLOY_GUIDE.md
├── public/                         # planned static assets
│   └── _redirects                  # planned SPA fallback
├── src/                            # planned frontend source
│   ├── app/
│   ├── components/
│   ├── features/
│   ├── hooks/
│   ├── lib/
│   └── types/
├── shared/                         # planned shared code
│   ├── catalogues/
│   ├── lib/
│   └── types/
├── functions/                      # planned root-level Cloudflare Pages Functions
│   └── api/
├── tests/                          # planned test files
├── .env.example                    # planned placeholder template
├── .dev.vars.example               # planned local Pages Functions template
├── firebase.json                   # planned Firebase config
├── firestore.rules                 # planned Security Rules
├── firestore.indexes.json          # planned index definitions
├── package.json                    # planned scripts and dependencies
├── package-lock.json               # generated after dependency install
└── vite.config.ts                  # planned Vite config
```

---

## Installation instructions

These instructions will become runnable after the planned source files and `package.json` are added. They are documented now so contributors can prepare the correct environment.

1. Install Node.js 20 LTS or a compatible supported version.
2. Confirm npm is available:

   ```bash
   node --version
   npm --version
   ```

3. Clone the repository using the real remote URL:

   ```bash
   git clone <REPOSITORY_URL>
   cd SmartBite
   ```

4. Install dependencies:

   ```bash
   npm install
   ```

5. Create a local environment file:

   ```bash
   cp .env.example .env.local
   ```

6. Add only public Firebase web configuration values to `.env.local`.

7. Start the development server when scripts exist:

   ```bash
   npm run dev
   ```

Do not commit `.env.local`, `.dev.vars`, service account files, tokens or Gemini keys.

---

## Local development instructions

Planned npm scripts:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Run TypeScript checks |
| `npm run test:unit` | Run unit tests |
| `npm run test:component` | Run component tests |
| `npm run test:api` | Run API tests |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run build` | Create a production build in `dist` |
| `npm run preview` | Preview the production build locally |

Planned optional services:

```bash
npx firebase emulators:start --only auth,firestore
npx wrangler pages dev dist
```

Local development should use synthetic data and either Firebase emulators or a dedicated test project. Do not use production user data.

---

## Environment variables

Frontend variables are injected by Vite and are visible in browser builds:

```dotenv
VITE_FIREBASE_API_KEY=<FIREBASE_WEB_API_KEY_PUBLIC_CONFIG>
VITE_FIREBASE_AUTH_DOMAIN=<FIREBASE_AUTH_DOMAIN>
VITE_FIREBASE_PROJECT_ID=<FIREBASE_PROJECT_ID>
VITE_FIREBASE_APP_ID=<FIREBASE_APP_ID>
```

Backend configuration:

```dotenv
GEMINI_MODEL_NAME=<GEMINI_MODEL_NAME>
```

Local Cloudflare Functions secret template:

```dotenv
GEMINI_API_KEY=<LOCAL_DEV_GEMINI_KEY_PLACEHOLDER>
GEMINI_MODEL_NAME=<GEMINI_MODEL_NAME>
```

Important rules:

- `VITE_` variables are public by design.
- Never place `GEMINI_API_KEY` in a `VITE_` variable.
- Never commit real values to GitHub.
- Configure production secrets in Cloudflare, not in frontend code.
- Firebase web config is public; Firestore Security Rules protect data.

---

## Firebase configuration

Planned Firebase setup:

1. Create a Firebase project on the **Spark** plan.
2. Register a Web app in project settings.
3. Copy the public web configuration into the four `VITE_FIREBASE_*` variables.
4. Enable **Email/Password** authentication.
5. Enable **Google** authentication and configure the OAuth consent screen.
6. Create a Cloud Firestore database in an approved region.
7. Add `localhost` and any real preview/production origins to Firebase authorised domains.
8. Publish `firestore.rules` from `firebase.json`.
9. Apply `firestore.indexes.json` after queries are implemented.
10. Verify owner access and cross-user denial with rules tests.

Do not create or commit a Firebase service account private key. This architecture uses the Firebase client SDK under Security Rules.

---

## Gemini configuration

Planned Gemini setup:

1. Create an API key in Google AI Studio.
2. Record only the approved model name in configuration.
3. Store the key as the Cloudflare Pages encrypted secret `GEMINI_API_KEY`.
4. Configure the secret separately for environments that need AI functionality.
5. Validate all model responses before using them.
6. Recalculate nutrition and cost values locally.
7. Use labelled fallback content when Gemini fails, returns invalid JSON or violates validation.

Gemini free-tier quota, model availability and latency are not guaranteed. BiteWise must remain usable or fail safely when Gemini is unavailable.

The key must never appear in:

- Source code
- `.env` or `.env.local`
- `VITE_` variables
- GitHub
- Firestore
- localStorage
- Logs or error messages
- Frontend bundles

---

## Cloudflare setup

Planned Cloudflare Pages setup:

| Setting | Value |
|---|---|
| Production branch | `main` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Functions directory | Root-level `/functions` |
| Deployment domain | Free `pages.dev` subdomain |

Steps:

1. Create or sign in to a Cloudflare account.
2. Connect the GitHub repository to Cloudflare Pages.
3. Select the production branch.
4. Set the build configuration shown above.
5. Add frontend `VITE_FIREBASE_*` build variables.
6. Add backend secret `GEMINI_API_KEY`.
7. Add backend variable `GEMINI_MODEL_NAME`.
8. Trigger a build and verify preview output.
9. Record the real preview or production URL only after deployment succeeds.

Cloudflare Pages Functions are planned at repository root, for example:

```text
functions/api/health.ts
functions/api/recipes/generate.ts
functions/api/meal-plans/generate.ts
functions/api/substitutions/suggest.ts
functions/api/cooking/generate-steps.ts
functions/api/foods/search.ts
functions/api/groceries/search.ts
```

---

## API overview

All endpoints below are **Planned**.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Basic service status |
| `POST` | `/api/recipes/generate` | Generate a structured recipe from ingredients and preferences |
| `POST` | `/api/meal-plans/generate` | Generate a seven-day meal plan |
| `POST` | `/api/substitutions/suggest` | Suggest ingredient substitutions |
| `POST` | `/api/cooking/generate-steps` | Generate optional cooking-step guidance |
| `GET` | `/api/foods/search` | Search nutrition reference foods |
| `GET` | `/api/groceries/search` | Search the manually maintained grocery catalogue |

API design rules:

- Requests and responses use JSON.
- Input is validated with schemas such as Zod.
- Protected endpoints require a valid Firebase ID token.
- Responses must not expose secrets, tokens or stack traces.
- Cost and nutrition values from Gemini are not trusted.
- Generated content must carry an honest `source` value such as `gemini` or `fallback`.

Full contracts are in [docs/API_SPEC.md](./docs/API_SPEC.md).

---

## Database overview

Registered-user data is planned in Cloud Firestore:

```text
users/{uid}/profile/details
users/{uid}/recipes/{recipeId}
users/{uid}/budgets/{budgetId}
users/{uid}/expenses/{expenseId}
users/{uid}/mealPlans/{planId}
users/{uid}/mealPlans/{planId}/meals/{mealId}
users/{uid}/foodLogs/{logId}
users/{uid}/nutritionGoals/current
users/{uid}/cookingSessions/{sessionId}
foodCatalog/{foodId}
groceryCatalog/{itemId}
```

Key rules:

- Private records are owned by the authenticated UID in the path.
- `foodCatalog` and `groceryCatalog` are read-only to normal users.
- The dashboard derives data from these records instead of storing duplicate authoritative values.
- Firestore does not cascade-delete nested subcollections.
- Account deletion is deferred and must explicitly handle nested meal documents if implemented later.

Full field tables, examples, indexes and migration mapping are in [docs/DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md).

---

## Guest mode explanation

Guest mode lets users explore BiteWise without creating an account.

- Guest data is stored in browser localStorage under `bitewise_guest_v1`.
- It is device/browser-specific and temporary.
- It is not encrypted and is not protected by Firestore Security Rules.
- It must not contain passwords, API keys, tokens or service account credentials.
- Guest records use the same logical shapes as Firestore records where practical.
- Import into an account requires explicit user permission.
- Migration uses deterministic IDs, validation, conflict checks, batching and verification.
- Guest data is cleared only after a verified successful migration.
- Existing account records are never silently overwritten.

---

## Authentication explanation

Registered users use Firebase Authentication:

- Email/password sign-up and sign-in.
- Google sign-in.
- Password reset through Firebase.
- No anonymous authentication.
- Firebase UID determines ownership of private Firestore documents.

Authentication behaviour:

- Protected routes must not render private data before auth state resolves.
- Logout must clear token and in-memory user state.
- Switching accounts must not show the previous account's records.
- Protected API endpoints validate Firebase ID tokens where required.
- Cross-user read, write, list and count operations must be denied.

---

## Testing instructions

No tests have been executed. The test suite is planned and documented in [docs/TEST_PLAN.md](./docs/TEST_PLAN.md).

Planned commands:

| Command | Purpose | Current status |
|---|---|---|
| `npm run typecheck` | Static TypeScript validation | Not runnable yet |
| `npm run test:unit` | Unit tests for calculations and validation | Not runnable yet |
| `npm run test:component` | Component state and interaction tests | Not runnable yet |
| `npm run test:api` | API contract and error tests | Not runnable yet |
| `npm run test:rules` | Firestore Security Rules tests | Not runnable yet |
| `npm run test:e2e` | Browser journeys with Playwright | Not runnable yet |
| `npm run build` | Production build check | Not runnable yet |

Evidence rules:

- **Pass** only after a command actually succeeds.
- **Fail** with retained failure details.
- **Not run** when no execution happened.
- **Blocked** when configuration or credentials are missing.
- Never infer success from code presence or documentation.

---

## Deployment instructions

Deployment is planned through Cloudflare Pages.

Planned release flow:

1. Execute and record required checks from the Test Plan.
2. Run `npm run build`.
3. Confirm `dist/index.html` exists.
4. Confirm `dist/_redirects` exists for React Router refresh support.
5. Confirm root-level `/functions` is present and detected.
6. Confirm Firebase rules target the correct project.
7. Confirm Cloudflare variables and secrets are configured for the target environment.
8. Merge approved work into `main`.
9. Push to GitHub.
10. Verify the preview or production deployment with smoke tests.
11. Record the real URL only after verification.

Deployment settings:

```text
Build command:  npm run build
Output dir:     dist
Functions dir:  /functions at repository root
```

Troubleshooting, rollback, monitoring and the launch checklist are in [docs/DEPLOY_GUIDE.md](./docs/DEPLOY_GUIDE.md).

---

## Security considerations

BiteWise security depends on the following planned controls:

- Firestore Security Rules enforce UID ownership for every private path.
- Catalogue collections are public-read and write-denied to normal clients.
- The Gemini key exists only as a Cloudflare encrypted secret.
- `VITE_` variables contain only public Firebase web configuration.
- No Firebase service account credentials are used or committed.
- No repository secrets, tokens, passwords or private keys are stored in localStorage.
- Input is validated with Zod or equivalent validators before writes and API calls.
- Unknown ingredients are not marked safe for allergy filtering.
- Known allergens are handled deterministically from structured metadata.
- Nutrition and price values are labelled as estimates.
- Actual prices are stored only as user-entered expenses.
- Planned meals never create food logs automatically.
- API errors must not expose stack traces or internal paths.
- CORS, request size and rate-limit behaviour must be verified where implemented.
- Cross-user access tests are required before launch.

Guest localStorage is convenient but not secure. Users should not store sensitive information there.

---

## Known limitations

- The application is not implemented yet; this repository currently contains documentation only.
- No live demo, deployment URL or production environment exists.
- No tests or builds have been executed.
- Grocery prices are manually maintained estimates, not live supermarket prices.
- Nutrition values are reference-based estimates, not medical or clinical advice.
- Gemini quota, model availability and latency are outside BiteWise's control.
- Firestore does not cascade-delete nested subcollections.
- The MVP does not support mixed-currency totals.
- Firestore does not provide full-text search; catalogue search is expected to be prefix-based or client-side.
- Guest localStorage can be unavailable, cleared or limited by the browser.
- In-memory rate limiting is best-effort and not a strict security guarantee.
- Account deletion is deferred.
- Automated alerts, advanced observability and structured analytics are deferred.
- The repository name remains `SmartBite` while the product brand is BiteWise.

---

## Future improvements

Planned or possible improvements after the MVP:

- Implement the frontend, shared logic and root-level Pages Functions.
- Complete and execute the full test suite.
- Add CI checks for type checking, tests, build and secret scanning.
- Expand the manually reviewed food and grocery catalogues.
- Add deterministic export/import of user data.
- Define archive rules for old meal plans and cooking sessions.
- Improve catalogue search with a dedicated search service if justified.
- Add offline-first behaviour for guest mode.
- Add monitored error reporting without private data or secrets.
- Add user-controlled data retention and account-deletion workflows after approval.
- Refine responsive layouts and accessibility based on real UI testing.
- Publish screenshots only after the real interface exists.

---

## Documentation links

All project documentation is available in [`docs/`](./docs/README.md):

- [Documentation index](./docs/README.md)
- [Product Requirements Document](./docs/PRD.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [AI Agent Rules](./docs/AI_AGENT_RULES.md)
- [Design System](./docs/DESIGN_SYSTEM.md)
- [Security Checklist](./docs/SECURITY_CHECKLIST.md)
- [API Specification](./docs/API_SPEC.md)
- [Database Schema](./docs/DATABASE_SCHEMA.md)
- [Test Plan](./docs/TEST_PLAN.md)
- [Deployment Guide](./docs/DEPLOY_GUIDE.md)

---

## Contributors

The current contributor is the repository owner/maintainer. Individual names can be added here as collaborators join the project.

Contributors should follow:

- [docs/AI_AGENT_RULES.md](./docs/AI_AGENT_RULES.md) for implementation boundaries.
- [docs/DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md) for UI consistency.
- [docs/TEST_PLAN.md](./docs/TEST_PLAN.md) before reporting results.
- [docs/DEPLOY_GUIDE.md](./docs/DEPLOY_GUIDE.md) before release work.

No contributor should add credentials, invent test results or change the confirmed architecture without explicit approval.
