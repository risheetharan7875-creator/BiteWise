# BiteWise

**Eat Smart. Spend Less.**

BiteWise is a budget-aware meal planning and nutrition web application designed to turn ingredients people already have into affordable meals, plan a seven-day week, build grocery lists, record actual spending and monitor nutrition estimates in one connected place.

> **Current status:** Phases 1–7 are complete and production-verified (latest review 2026-12-05). Phase 6 added Student Survival Mode, the guided Cook With Me flow and recipe-editor ingredient substitution; Phase 7 added the Ask BiteWise assistant with confirmation-gated food logging. Student Survival Mode works end-to-end: a student profile (budget preset RM 30/50/75 or custom, seven-item kitchen equipment selection incl. oven, free-text custom equipment, preferred cuisine, cooking experience, maximum prep+cook time, allergies and free-text custom allergies) persists for guests (`bitewise_guest_v1`) and registered users (`users/{uid}/profile/student`); suggestions are ranked from the saved recipes and the 6500-recipe fallback library (exactly 500 recipes per cuisine, every recipe explicitly equipment-tagged, 2026-12) with deterministic equipment/time/allergen/cuisine hard filters and cost-per-serving ranking (one-pot, batch-friendly and beginner-friendly boosts), and a "Regenerate suggestions" button rotates the ranked list deterministically; "Generate my student week" reuses the existing meal-plan pipeline with the equipment and cuisine constraints (library fallback is equipment-filtered; AI plans carry an honest "cannot verify AI cooking methods" warning); and a budget overview shows the weekly budget, plan estimate and recorded spending. Cook With Me has the guided flow: a checkable ingredient prep checklist persisted in the session, one-step-at-a-time navigation (buttons and ← → arrow keys, focus resumed with the session), a step-progress bar, timer pre-fill from the step's own stated time, curated keyword-matched cooking tips (honestly omitted when none apply), a deterministic catalogue-based measurement guide, and a completion "log this meal" call-to-action through the existing confirmed food-log flow. The recipe editor (`/recipes/:recipeId/edit`) implements user-driven ingredient substitution: a non-catalogue ingredient can be replaced with any catalogue item the user picks for a role they assign (BiteWise never guesses either); candidates respect the allergies and dietary preferences of the plans that cook the recipe; a live preview recomputes cost, nutrition and allergens from the trusted catalogue before saving; the substitution is recorded on the recipe and labelled "your substitution" (never an equivalence claim) in the saved-recipes list, meal planner and cook completion; unknown grocery rows on the budget page gain "Replace in recipe" deep-links beside "Set your price". A full-site bug hunt (2026-12-03) re-tested the API and every route as guest and signed-in, and fixed the reported signed-in student-profile save/load failure: the profile moved to `users/{uid}/profile/student` (a path the published Firestore rules already permit — the original `studentProfile` path was never published), the student page degrades gracefully when a single part fails to load, and the header badge reflects the real auth state. Guest-to-account migration is implemented (2026-12-03): signing in or creating an account with guest data transfers it into Firestore automatically (no permission prompt; a result notice reports the honest outcome) with deterministic ids, skip-if-exists protection and post-write verification, clearing the browser copy only after verified success; guest sessions show a Sign in button (no Sign out) in the sidebar and public header so the transfer is one click away, the login and signup pages' Continue as guest enters the app directly (no welcome-page detour), and the app header keeps only a permanent Go-to-homepage button (the session type and current page are already visible in the sidebar). The welcome page is session-aware: authenticated visitors (guest or account) see a profile chip plus a workspace menu button in the public header for one-click access to any page (no Dashboard detour, no Continue-as-guest/Create-account/Sign-in CTAs when already signed in; active guests get Sign in as the hero CTA). The app is deployed to Cloudflare Pages at `https://bitewise-7v0.pages.dev`. Phases 1–6 are complete and production-verified. The 2026-12-03 UX expansion (shipped at HEAD after Phase 6) adds: free-text custom allergies in the recipe generator, weekly planner and student mode (strict AI prompt requirement plus deterministic conservative ingredient-name matching, with the honest limits warning on every response using them); the `weight_gain` fitness goal replacing `heart_health`; African cuisine across the generator, student mode and the fallback library (9 new recipes); the student cuisine preference, custom equipment and suggestions regenerate button described above. The same-day hardening pass (shipped at HEAD) makes every library recipe explicitly equipment-tagged, has AI recipes self-declare their equipment (registry-validated, stove default) so it persists on saved recipes and feeds the student equipment filters, keeps suggestion-card meta right-aligned with wrapping descriptions, removes the Gemini/Groq/library and Manual/Recipe badges from the UI (the source field stays in the API data), and renders the editor substitution flow inline below the ingredient row. A final same-day pass (also at HEAD) removes em-dashes from every user-visible sentence site-wide (natural full stops, commas and the app's middle-dot separators instead; the AI prompts now forbid em-dashes in generated text too) and turns the mobile workspace navigation into a drawer fixed under the header, visible from any scroll position.

---

## Latest verification (2026-12-05)

Phase 7 executed a full evidence-based review of the seven features and six journeys on the production deployment (`https://bitewise-7v0.pages.dev`). Automated gates: typecheck pass, lint 0 errors (4 known warnings), **628 Vitest tests across 54 suites pass**, production build pass. Live security: every cross-tenant Firestore read/write was denied 403, owner reads returned 200, and the API returned the documented 405/415/400/401/403/413 codes. Two real defects were fixed (WCAG AA contrast on `text-subtle` and the success badge; missing valid `robots.txt`), and the post-fix live Lighthouse audit is **1.0 accessibility / 1.0 best practices / 1.0 SEO with zero failures**. Known limitations: 5 high transitive dependency advisories (breaking fix not applied), a 7.64 MB student-mode chunk, best-effort rate limits, and the production Gemini-failure path not forced without Cloudflare secret access. Details: `docs/TEST_PLAN.md` §27 and `docs/SECURITY_CHECKLIST.md` §31.

## Phase status

### Phase 1 — Frontend Foundation (Complete)

| Area | Status |
|---|---|
| React + Vite + TypeScript | Implemented |
| Tailwind CSS and BiteWise design tokens | Implemented |
| shadcn/ui setup and base primitives | Implemented |
| React Router routes and navigation | Implemented |
| Responsive app shell, sidebar and header | Implemented |
| Editorial landing page with art-directed food imagery | Implemented |
| Feature placeholders with honest empty states | Implemented |
| Cloudflare Pages deployment | Deployed |

### Phase 2 — Firebase, Guest Mode and Authentication (Complete)

| Area | Status |
|---|---|
| Firebase client SDK installed | Implemented |
| Firebase configuration from environment variables | Implemented |
| Firebase Authentication (email/password) | Implemented |
| Firebase Authentication (Google sign-in) | Implemented |
| Password reset | Implemented |
| Authentication state listener | Implemented |
| Protected routes | Implemented |
| Guest mode with localStorage | Implemented |
| Guest profile, recipes, budgets, expenses, meal plans, food logs, nutrition goals, cooking sessions | Implemented |
| Guest-to-account migration service | Implemented |
| Firestore service layer | Implemented |
| Firestore Security Rules | Published (Phase 3 + Phase 4 `groceryPrices`, verified 2026-12-02; full live cross-tenant matrix 2026-12-05) |
| Firestore indexes configuration | Single-field indexes are automatic; composite indexes not yet required |
| Vitest test setup | Implemented |
| Guest storage tests | 17 tests passing |
| Firebase auth smoke tests (real account) | Verified in production (2026-12-02; signup, logout and account isolation re-verified 2026-12-05) |
| Guest-to-account migration (real data) | Verified in production (2026-12-05 — "Imported 3 records", guest storage cleared, records present under the new UID) |

### Phase 3 — AI Recipe Generator (Complete)

| Area | Status |
|---|---|
| Shared pure-logic layer (`shared/`) importable by Functions and frontend | Implemented |
| Trusted ingredient catalogue (~58 Malaysian ingredients, MYR pricing, allergen tags) | Implemented |
| Deterministic allergen checking with aliases and unknown-ingredient warnings | Implemented |
| Nutrition computed from reference data per 100 g | Implemented |
| Cost computed from catalogue estimates (available ingredients priced 0) | Implemented |
| 6500-recipe labelled fallback library with deterministic seed rotation (12 originals + 107 cuisine additions incl. African + 13 equipment student recipes + 369 thematic additions + 799 traditional-and-everyday expansion recipes + 5200 traditional-and-everyday expansion recipes across 52 further files, exactly 500 per cuisine, every one a proper named traditional or everyday dish of its cuisine) and explicit equipment tags on every recipe, at least ten single-appliance recipes per non-stove appliance | Implemented |
| `GET /api/health` Cloudflare Pages Function | Implemented |
| `POST /api/recipes/generate` Cloudflare Pages Function | Implemented |
| Server-side Zod request validation | Implemented |
| Gemini REST integration with structured JSON output and 12 s timeout | Implemented |
| Groq second rung (OpenAI-compatible, JSON mode, 12 s timeout) for quota resilience | Implemented |
| `GEMINI_API_KEY` and `GROQ_API_KEY` as Cloudflare encrypted secrets (never in frontend) | Configured |
| Optional Firebase ID token verification (Web Crypto RS256) | Implemented |
| Best-effort rate limiting (guest 30/h, authed 120/h) | Implemented |
| Recipe generator form with 11 validated inputs and reusable controls (incl. the optional specific-dish name and the suggestion-count select, 2026-12-05) | Implemented |
| Full recipe result display (nutrition, cost, allergens; provider labels deliberately not shown — the API keeps `source`) | Implemented |
| Multiple recipe suggestions per generate: one AI call asks for N distinct recipes (2/3/4 presets or any custom number 1 to 10), each safety-reviewed, library top-up with per-suggestion sources, suggestion grid + set-level regenerate (2026-12-05) | Implemented |
| Ingredient-hierarchy main-ingredient steering: the user's ingredients are classified into six cooking tiers (centerpiece proteins, base staples, fats and liquids, aromatics, seasonings, herbs and garnishes), the AI anchors each dish on the tier-1 protein without needing every entered ingredient, and the library fill prefers recipes built around the same centerpiece (2026-12-05) | Implemented |
| Suggestion variety steering: AI prompts and the library fill vary dish formats (at most one fried-rice or rice-bowl format per set) and rotate cuisines across the set when cuisine is "any"; a named specific dish outranks variety (2026-12-05) | Implemented |
| Save / remove / regenerate recipes (guest + Firestore) | Implemented |
| Add recipe to meal planner (next free dinner slot) | Implemented |
| Cook With Me step checklist, timer and persistent sessions | Implemented |
| Cook With Me guided flow (checkable ingredients, guided step navigation + keyboard, timer pre-fill, cooking tips, measurement guide, log-this-meal) | Implemented (Phase 6 B) |
| Recipe editor with user-picked ingredient substitution (role + replacement chosen by the user, catalogue recompute, substitution records, budget deep-link) | Implemented (Phase 6 C) |
| Shared-logic, service and component tests | 119 tests passing at Phase 3 completion (628 total today: 170 after Phase 4, 29 added by the Groq rung, 63 added by Phase 5, 18 added by the fallback-library expansion, 5 added by grocery line pricing, 37 added by Phase 6 A, 30 added by Phase 6 B, 29 added by Phase 6 C, 5 added by the 2026-12-03 bug hunt, 30 added by the guest-to-account migration, 3 added by the header/guest-entry UI simplification, 8 added by the session-aware public header/hero CTAs, 3 added by the password visibility toggles, 1 added by the signup guest entry, 1 added by the meal-planner cook deep-link, 33 added by the 2026-12-03 UX expansion, 4 added by the 2026-12-03 equipment-completeness and UI-cleanup pass, 5 added by the button contrast fix, 7 added by the natural-copy and mobile-drawer pass, 8 added by the 2026-12-03 library-expansion and search/sticky-sidebar pass, 6 added by the 2026-12-03 cook-flow and card-layout pass, 61 added by Phase 7, 34 added by the 2026-12-05 recipe-generator multi-suggestion pass, 35 added by the 2026-12-05 ingredient-hierarchy, variety-steering and 6500-recipe library pass) |
| Real Gemini call verified in production | Verified (2026-12-02, manual test on production URL) |
| Signed-in persistence to Firestore verified | Verified (2026-12-02, save + reload on production URL) |

### Phase 4 — Smart Budget Planner and Weekly Meal Planner (Complete)

| Area | Status |
|---|---|
| Shared budget calculations (daily/weekly/monthly normalisation, warnings, per-person) | Implemented |
| Malaysian grocery catalogue with estimated MYR prices, source and last-updated labels | Implemented |
| Grocery list generation with gram-based consolidation for known items | Implemented |
| Unit-safe merging: incompatible unknown units never summed | Implemented |
| User-editable prices (per 100 g) with catalogue reset | Implemented |
| Self-service pricing for items not in the catalogue (user enters a total MYR estimate for the line; scaled if the plan quantity changes; persisted for guests and signed-in users) | Implemented |
| Cheaper alternatives that respect allergies and vegetarian/vegan preferences | Implemented |
| `POST /api/meal-plans/generate` Cloudflare Pages Function | Implemented |
| Gemini meal-plan generation with strict response schema and 12 s timeout | Implemented |
| Groq second rung for meal plans (same schemas, same safety review) | Implemented |
| Deterministic safety review of every AI recipe (allergens, diet, day/slot shape) | Implemented |
| Budget-aware deterministic fallback across the BiteWise recipe library | Implemented |
| Seven-day × four-slot weekly planner (breakfast, lunch, dinner, snack) | Implemented |
| Add, remove, replace meals and adjust servings | Implemented |
| Generated-planner persistence (guest localStorage + Firestore) | Implemented |
| Grocery list built from the current week's plan | Implemented |
| Actual purchase recording, purchased marking and purchase history | Implemented |
| Cost per serving, weekly estimate and per-day nutrition estimates | Implemented |
| Phase 4 unit tests (budget, grocery, meal-plan generation, planner persistence) | 170 Phase 4 tests plus 29 Groq-rung tests — 628 total passing across 54 suites after the fallback-library expansion, grocery line pricing, Phases 6 A/B/C, the 2026-12-03 bug hunt, the guest-to-account migration, the 2026-12-03 UX expansion, the 2026-12-03 equipment-completeness and UI-cleanup pass, the 2026-12-03 library expansion, the 2026-12-03 cook-flow and card-layout pass and Phase 7 |

### Phase 5 — Nutrition Tracker and Progress Dashboard (Complete)

| Area | Status |
|---|---|
| Nutrition profile (sex, age, height, weight, activity level, goal) | Implemented |
| Estimated calorie target (Mifflin-St Jeor, labelled estimate, never AI) | Implemented |
| Estimated protein / carbohydrate / fat targets with goal-based splits | Implemented |
| Safety floors (1,200/1,500 kcal) and ceiling (4,000 kcal) on targets | Implemented |
| Manual food logging from the trusted per-100 g catalogue (USDA FDC / MyFCD-adapted) | Implemented |
| Meal category selection (breakfast, lunch, dinner, snack) | Implemented |
| Portion calculator with live preview (g, kg, ml, piece, cup, tbsp, tsp) | Implemented |
| Portion conversion and per-100 g → portion nutrition arithmetic | Implemented |
| Add food from saved recipes with per-serving scaling | Implemented |
| Food log calculations: daily calorie and macronutrient summaries | Implemented |
| Daily progress indicators (calories ±10% band, macro progress bars) | Implemented |
| Nutrition history (last 14 days, grouped by day, deletable) | Implemented |
| "I ate this meal" explicit confirmation in the weekly planner | Implemented |
| Planned meals are never logged automatically | Implemented |
| Duplicate meal logging prevention (same date + slot + recipe) | Implemented |
| Dashboard: welcome, budget, remaining grocery budget, warnings | Implemented |
| Dashboard: daily calorie summary, macro progress, goal progress | Implemented |
| Dashboard: weekly meal completion (past days only) | Implemented |
| Dashboard: grocery purchase overview | Implemented |
| Dashboard: weekly spending BarChart and calorie trend LineChart (Recharts) | Implemented |
| Dashboard: quick navigation shortcuts | Implemented |
| Dashboard derived entirely from existing records (no duplicate storage) | Implemented |
| Honest empty states everywhere; no sample data outside labelled demos | Implemented |
| Phase 5 unit and component tests | 63 new tests (280 total across 24 suites after the fallback-library expansion) |

### Phase 5+ — Remaining

| Area | Status |
|---|---|
| Publish updated Firestore Security Rules (adds `groceryPrices`) | Done — published and production-verified (2026-12-02) |
| Nutrition tracker (food logs, goals, Recharts dashboard) | Done — implemented in Phase 5 |
| Dashboard aggregation | Done — implemented in Phase 5 |
| Student Survival Mode | Done — implemented in Phase 6 A |
| Cook With Me guided flow | Done — implemented in Phase 6 B |
| Ingredient substitution / recipe editor (Phase 6 C) | Done — implemented in Phase 6 C |
| Ask BiteWise in-app assistant | Done — implemented in Phase 7 |
| Playwright browser tests | Planned |

### Phase 7 — Ask BiteWise In-App Assistant (Complete)

| Area | Status |
|---|---|
| `POST /api/assistant/ask` Cloudflare Pages Function (optional auth, guest 20/h / authed 80/h) | Implemented |
| Server-side Zod request validation (question 3–500 chars, ≤6 history entries) | Implemented |
| Curated knowledge base and prompts in server-only `shared/assistant-generation.ts` | Implemented |
| Gemini → Groq → deterministic FAQ fallback chain with labelled `source` | Implemented |
| Groq attempted only after retryable Gemini failures, never after a timeout | Implemented |
| Deterministic FAQ keyword matching over curated entries in pure `shared/assistant.ts` | Implemented |
| Honest cannot-answer reply when no FAQ entry matches | Implemented |
| AI-proposed "log a food" action validated against the trusted catalogue server-side | Implemented |
| Invalid proposals dropped, never displayed; the answer text still displays | Implemented |
| Floating Ask BiteWise button on every app page (guests and signed-in) | Implemented |
| Responsive panel: 380 px fixed card on desktop, bottom sheet below `lg` | Implemented |
| Suggested starter questions, follow-up chips, clear-conversation control | Implemented |
| Confirmation card with catalogue-computed nutrition and Confirm / Cancel | Implemented |
| Confirmed action executes through the existing `logManualFood` service (guest localStorage / Firestore `foodLogs`) | Implemented |
| Conversation is ephemeral React state (never localStorage or Firestore) | Implemented |
| Prompt privacy: only question + history text + knowledge base (no UIDs, emails, tokens, private documents) | Implemented |
| No new secrets, Firestore rules or collections | Implemented |
| Phase 7 unit and component tests | 61 new tests (628 total across 54 suites after the 2026-12-05 review; typecheck, lint and build pass) |
| Production verification (browser) | Verified in production (2026-12-03) |

---

## Technology stack

| Layer | Technology |
|---|---|
| Language | TypeScript |
| UI | React 19, Vite, React Router |
| Styling | Tailwind CSS with central design tokens |
| UI primitives | shadcn/ui, Lucide React |
| Forms and validation | React Hook Form, Zod, `@hookform/resolvers` |
| Charts | Recharts |
| Authentication and database | Firebase Authentication and Cloud Firestore — implemented |
| Backend | Root-level Cloudflare Pages Functions — implemented (health, recipes/generate, meal-plans/generate) |
| AI | Google Gemini primary + Groq secondary via Cloudflare Functions, with labelled, budget-aware library fallback — implemented |
| Hosting | Cloudflare Pages, free `pages.dev` domain — deployed |

No paid services are configured.

---

## Application routes

All routes render from a single SPA. The built `dist/_redirects` file provides the Cloudflare Pages SPA fallback.

| Route | Page | Status |
|---|---|---|
| `/` | Welcome page | Foundation implemented |
| `/login` | Login page (email/password + Google) | Implemented |
| `/signup` | Signup page | Implemented |
| `/dashboard` | Progress dashboard (budget, spending, nutrition, charts) | **Implemented** |
| `/recipes` | AI Recipe Generator | **Implemented** |
| `/budget` | Smart Budget Planner | **Implemented** |
| `/nutrition` | Nutrition Tracker | **Implemented** |
| `/meal-planner` | Weekly Meal Planner | **Implemented** |
| `/student-mode` | Student survival profile, equipment-aware suggestions, student week generation, budget overview | Implemented (Phase 6 A) |
| `/cook` | Cook With Me recipe picker | **Implemented** |
| `/cook/:recipeId` | Cook With Me session (guided steps + checklist + timer + measurement guide) | **Implemented (Phase 6 B guided flow)** |
| `/recipes/:recipeId/edit` | Recipe editor — user-picked ingredient substitution with catalogue recompute | **Implemented (Phase 6 C)** |
| `*` | Not found page | Foundation implemented |

The `/cook` index lists saved recipes so the sidebar can reach Cook With Me without a recipe id; `/cook/:recipeId` runs the guided cooking session (ingredient checklist, focused-step navigation, timer, tips, measurement guide, "log this meal" on completion). `/recipes/:recipeId/edit` is reached from the saved-recipes list ("Edit") and from "Replace in recipe" on the budget page's unknown grocery rows.

---

## Project structure

```text
SmartBite/
├── public/
│   ├── _redirects                 # Cloudflare Pages SPA fallback
│   └── favicon.svg
├── shared/                        # Pure logic shared by Functions AND frontend
│   ├── types.ts                   # API contracts and registry union types
│   ├── registries.ts              # Allergens, diets, cuisines, goals, limits
│   ├── ingredient-data.ts         # Trusted catalogue (nutrition, MYR prices, aliases)
│   ├── unit-conversion.ts         # Quantity → grams
│   ├── allergen-check.ts          # Deterministic allergen safety
│   ├── nutrition.ts / cost.ts     # App-owned nutrition and cost computation
│   ├── fallback-recipes.ts        # Labelled fallback library (6500) + selection
│   ├── fallback-library/          # 489 hand-authored recipes: 13 cuisine files, 3 student-equipment files, 13 thematic collections
│   ├── request-schema.ts          # Server-side Zod validation
│   ├── budget.ts                  # Budget normalisation, status and warnings
│   ├── grocery.ts                 # Catalogue, consolidation, alternatives
│   ├── nutrition-targets.ts       # Mifflin-St Jeor targets (pure Phase 5)
│   ├── food-log.ts                # Portion calc, summaries, duplicate guard (pure Phase 5)
│   ├── dashboard.ts               # Aggregation helpers (pure Phase 5)
│   ├── gemini.ts                  # Gemini REST call (server-only import)
│   ├── groq.ts                    # Groq second rung, OpenAI-compatible (server-only import)
│   ├── recipe-generation.ts       # Recipe orchestrator (server-only import)
│   ├── meal-plan-generation.ts    # Meal-plan orchestrator (server-only import)
│   ├── assistant.ts               # FAQ data, action validation (pure Phase 7)
│   ├── assistant-generation.ts    # Assistant orchestrator (server-only import)
│   ├── http.ts                    # Responses, CORS, rate limiting
│   └── firebase-jwt.ts            # Web Crypto token verification
├── functions/
│   └── api/
│       ├── health.ts              # GET /api/health
│       ├── recipes/generate.ts    # POST /api/recipes/generate
│       ├── meal-plans/generate.ts # POST /api/meal-plans/generate
│       └── assistant/ask.ts       # POST /api/assistant/ask (Phase 7)
├── src/
│   ├── app/                       # routes.ts, navigation, not-found
│   ├── auth/                      # AuthContext
│   ├── components/
│   │   ├── common/                # PageHeader, ChipInput, OptionChipGroup…
│   │   ├── layout/                # AppShell, AppSidebar, AppHeader
│   │   └── ui/                    # shadcn/ui primitives
│   ├── features/
│   │   ├── auth/                  # Login, signup
│   │   ├── recipes/               # Generator form, result, saved list, page
│   │   ├── budget/                # Budget, grocery list, purchases
│   │   ├── nutrition/             # Targets, manual/recipe logging, history
│   │   ├── dashboard/             # Aggregated progress dashboard with charts
│   │   ├── meal-planner/          # Seven-day grid and plan generator
│   │   ├── cooking/               # Cook index, session, timer
│   │   └── assistant/             # Ask BiteWise widget, panel, hook (Phase 7)
│   ├── services/                  # recipe-api, recipe-store, meal-planner,
│   │                              # meal-plan-api, assistant-api, budget-service,
│   │                              # grocery-store, nutrition-service, cooking-session,
│   │                              # firestore, guest-storage, auth
│   ├── test/                      # Vitest suites (628 tests)
│   ├── lib/                       # cn helper and brand constants
│   └── types/                     # recipe, firestore, guest types
├── .env.example / .dev.vars.example
├── firestore.rules / firestore.indexes.json
├── components.json                # shadcn/ui configuration
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.ts             # Central design tokens
├── tsconfig.json
├── vite.config.ts
└── wrangler.toml                  # Cloudflare Pages build output config
```

Import rule: the frontend may import only `shared/types.ts`, `shared/registries.ts`, `shared/ingredient-data.ts`, `shared/allergen-check.ts`, the pure Phase 4 modules `shared/budget.ts` and `shared/grocery.ts`, the pure Phase 5 modules `shared/nutrition-targets.ts`, `shared/food-log.ts` and `shared/dashboard.ts`, the pure Phase 6 modules `shared/student-mode.ts`, `shared/guided-cooking.ts` (Cook With Me guided flow) and `shared/recipe-substitution.ts` (user-picked ingredient substitution), plus the pure labelled dataset `shared/fallback-recipes.ts` (used by the Student Survival Mode suggestions). Server-only modules (`gemini.ts`, `groq.ts`, `recipe-generation.ts`, `meal-plan-generation.ts`) are never imported by frontend code. Files in `shared/` never import React, Cloudflare or Firebase.

---

## Getting started

Requirements: Node.js 20.19+ or a compatible supported version and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Environment files: `.env.local` holds the public Firebase web config for local development. Cloudflare Functions need `GEMINI_API_KEY` and `GROQ_API_KEY` as encrypted secrets (see Environment variables below); copy `.dev.vars.example` to `.dev.vars` only when running Pages Functions locally.

### npm scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Run TypeScript checks with no emit |
| `npm run lint` | Run ESLint |
| `npm run build` | Type-check then create a production build in `dist` |
| `npm run preview` | Preview the production build locally |
| `npm run test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:coverage` | Run Vitest with coverage |

### Design tokens

Brand colours, typography, radii and shadows are centralised in `tailwind.config.ts`. shadcn/ui semantic CSS variables live in `src/index.css`. Both follow `docs/DESIGN_SYSTEM.md`. Do not create feature-specific colours.

### Hackathon demo guide

A five-minute demo that shows every feature without inventing data:

1. **Landing page** — open `https://bitewise-7v0.pages.dev` and point out the editorial hero and the guest entry.
2. **Guest → account** — sign in with the demo account (or sign up). Guest data created before sign-up is imported automatically and the guest store is cleared.
3. **AI Recipe Generator** — `/recipes` → pick a few ingredients → generate. Show several distinct suggestions, the per-serving cost estimate and the allergen note. Save one.
4. **Weekly Meal Planner** — `/meal-planner` → generate a week. Show 21 meals, the estimate, and "I ate this" (which asks for confirmation before logging).
5. **Smart Budget Planner** — `/budget` → set RM 80/week → show the grocery list, the estimate vs actual split, and "Mark purchased".
6. **Nutrition Tracker** — `/nutrition` → show the confirmed log, daily totals, macros and the 14-day history.
7. **Student Survival Mode** — `/student-mode` → set a tight budget, equipment and time limit → show the ranked, filtered suggestions.
8. **Cook With Me** — open a saved recipe → guided steps, timer, checklist → complete and log.
9. **Progress Dashboard** — `/dashboard` → the same budget, spending, calories and completion numbers, with no sample data.
10. **Ask BiteWise** — open the assistant, ask a question, and confirm a proposed food log only if you want it recorded.

What to say honestly: costs are estimates from the app catalogue, AI output can be imperfect, and the production Gemini-failure path was not forced (the fallback chain is covered by automated tests). See `docs/DEPLOY_GUIDE.md` for rollback.

### Known limitations (2026-12-05)

- `npm audit --omit=dev` reports 5 high advisories in transitive Firebase packages; the offered fix is a breaking Firebase downgrade and was not applied.
- The student-mode chunk is 7.64 MB (1.53 MB gzip) and should be code-split.
- Rate limits are per-isolate and best-effort; a live 429 was not observed.
- Google sign-in and password reset are implemented but were not exercised end-to-end in this review.
- The production Gemini-failure path was not forced without Cloudflare secret access.
- Mobile layout was checked at a 912px viewport (below the `lg` breakpoint), not on physical devices.
- Playwright E2E and Firebase-emulator rules tests are planned, not implemented.

### Remaining post-hackathon improvements

- Code-split the Student Survival Mode library and review the main bundle size.
- Add Playwright journeys and emulator-backed Firestore rules tests to CI.
- Force the Gemini-failure path in a preview environment and verify the labelled fallback live.
- Exercise Google sign-in and password reset end-to-end.
- Upgrade Firebase when a non-breaking advisory fix is available.
- Add account deletion and a data-export path.
- Add monitoring/alerting for Functions errors and Firestore denials.

---

## Cloudflare Pages compatibility

```text
Build command:    npm run build
Output directory: dist
Functions path:   /functions at repository root
SPA fallback:     public/_redirects → /* /index.html 200
```

`wrangler.toml` declares `pages_build_output_dir = "dist"` for local Pages tooling. The repository is connected to Cloudflare Pages and auto-deploys on push to `main`; the live URL is `https://bitewise-7v0.pages.dev`.

Rollup is declared as the WASM build (`@rollup/wasm-node`) because this development machine's Application Control policy blocks native Node addons. This keeps `npm run build` working without changing application behaviour.

---

## Environment variables

Frontend Firebase variables are **public by design** because Vite injects them into browser builds. They live in two files:

- `.env.local` — gitignored, for local development
- `.env.production` — **committed to the repo** on purpose: Cloudflare builds from GitHub, where `.env.local` doesn't exist, and the project uses config-as-code (`wrangler.toml`), which locks out dashboard plain-text variables. `.env.production` is therefore the delivery mechanism for the public Firebase config. It must **never** contain a real secret.

```dotenv
VITE_FIREBASE_API_KEY=<FIREBASE_WEB_API_KEY_PUBLIC_CONFIG>
VITE_FIREBASE_AUTH_DOMAIN=<FIREBASE_AUTH_DOMAIN>
VITE_FIREBASE_PROJECT_ID=<FIREBASE_PROJECT_ID>
VITE_FIREBASE_APP_ID=<FIREBASE_APP_ID>
```

Backend variables in `.dev.vars.example` are for Cloudflare Pages Functions:

```dotenv
GEMINI_API_KEY=<LOCAL_DEV_GEMINI_KEY_PLACEHOLDER>
GEMINI_MODEL_NAME=<GEMINI_MODEL_NAME>
GROQ_API_KEY=<LOCAL_DEV_GROQ_KEY_PLACEHOLDER>
GROQ_MODEL_NAME=<GROQ_MODEL_NAME>
```

Rules:

- Never put `GEMINI_API_KEY` or `GROQ_API_KEY` in a `VITE_` variable, a frontend file, or `.env.production`.
- Never commit `.env.local`, `.dev.vars`, tokens or service account keys.
- The Firebase web config (including its API key) is public; Firestore Security Rules enforce access control.
- `GEMINI_API_KEY` and `GROQ_API_KEY` are set as encrypted Cloudflare secrets; model names as Cloudflare environment settings (Groq model name optional, defaults to `openai/gpt-oss-120b`).

---

## Verification results

Executed in this repository; the latest full gate run was 2026-12-05, and the Phase 7/8 production checks were performed on the deployed site.

| Check | Result | Evidence |
|---|---|---|
| `npm run typecheck` | Verified | No TypeScript errors across `src/`, `shared/` and `functions/` |
| `npm run lint` | Verified | 0 ESLint errors (4 non-blocking warnings) |
| `npm run test` | Verified | 628 Vitest tests passing across 54 suites (170 Phase 4 + 29 Groq rung + 63 Phase 5 + 18 fallback-library expansion + 5 grocery line pricing + 37 Phase 6 A + 30 Phase 6 B + 29 Phase 6 C + 5 bug hunt 2026-12-03 + 30 guest-to-account migration + 8 public-header/hero CTAs + 3 password visibility toggles + 1 signup guest entry + 1 meal-planner cook deep-link + 33 UX expansion + 4 equipment completeness + 5 button contrast + 7 natural-copy/mobile-drawer + 8 library expansion and search/sticky-sidebar + 6 cook-flow and card-layout pass + 61 Phase 7) |
| `npm run build` | Verified | Vite build completed; `dist/index.html` created |
| `dist/_redirects` | Verified | Contains `/* /index.html 200` |
| Request validation | Verified | Zod schemas reject invalid dates, durations, budgets, servings, registries |
| Allergen safety | Verified | Deterministic conflicts, unknown-ingredient warnings, cross-contamination notice |
| Meal-plan safety review | Verified | Gemini plans rejected on allergen conflict, diet conflict or wrong day/slot shape |
| Fallback triggers | Verified | 429, 5xx, timeout, invalid JSON, schema failure, missing key, allergen conflict, time overrun; Groq rung tried on retryable failures only, never after a Gemini timeout |
| Nutrition/cost integrity | Verified | Computed from reference data; Gemini output never trusted for nutrition, cost or allergens |
| Budget arithmetic | Verified | Daily/weekly/monthly normalisation, 80% near-limit threshold, per-person figures |
| Grocery consolidation | Verified | Same item merged in grams; incompatible unknown units kept separate |
| Price estimates | Verified | Catalogue source/last-updated shown; user overrides apply and reset |
| Cheaper alternatives | Verified | Respect declared allergies and vegetarian/vegan preferences |
| Planner persistence | Verified | Add/replace/remove/servings survive guest reload; stale context copy is ignored |
| Response shape | Verified | Client-side Zod rejects malformed success responses before display |
| Token verification | Verified | Locally-signed JWT crypto tests plus production checks |
| Production end-to-end | Verified | 2026-12-02: sign-in, Gemini recipe generation, fallback, save, reload and Firestore rules confirmed |
| AI chain in production | Verified | 2026-12-02: 9 live meal-plan generations returned `gemini` (3), `groq` (4) and labelled `fallback` (2); recipe generation returned real Gemini responses |
| Nutrition target calculations | Verified | Mifflin-St Jeor BMR/TDEE, goal multipliers, macro splits, sex-specific floors and ceiling, profile clamping |
| Portion calculator | Verified | g, kg, ml, piece, cup, tbsp, tsp conversion via the trusted catalogue; estimated-portion flagging |
| Food logging | Verified | Manual catalogue logging, recipe logging with per-serving scaling, daily summaries, 14-day history |
| Meal confirmation rule | Verified | Planner meals are only logged via the explicit "I ate this" action; manual logs never count as meal confirmations |
| Duplicate logging prevention | Verified | Same date + slot + recipe returns `duplicate` and writes nothing; other slots/days are allowed |
| Dashboard aggregation | Verified | Budget/remaining tiles, weekly spending series, calorie trend with target line, meal completion (past days only) |
| Charts | Verified | Recharts BarChart and LineChart render from real records; empty states replace charts when no records exist |
| Nutrition persistence | Verified | Guest localStorage and Firestore paths for nutrition goals and food logs; reload-safe |

All Phase 4 local verification is complete, and the build was committed (commit `1e232db`), pushed to `main` and verified on the production deployment on 2026-12-02: all routes serve the Phase 4 asset, `/api/health` returns `ok`, `POST /api/meal-plans/generate` returns a validated labelled fallback plan with correct cost/nutrition/warnings, and 400/405/415 error paths behave per contract. The Phase 4 `groceryPrices` Firestore rule was published and signed-in price-override persistence was verified in production on 2026-12-02. During the initial Phase 4 production check the Gemini API was quota-limited, so both generation endpoints served the designed fallback path. A recheck after the Groq rung deployment (2026-12-02) confirmed the full chain live: nine consecutive `POST /api/meal-plans/generate` requests were served by Gemini (`source: "gemini"`), Groq (`source: "groq"`) and the labelled library fallback (`source: "fallback"`) — an AI rung failure (shape rejection, timeout or provider error) still lands on the labelled fallback by design — and `/api/recipes/generate` returned a real Gemini recipe. Guest-to-account migration with real data remains untested in production (Phase 2 feature, not yet exercised).

Phase 5 local verification is complete (all 262 tests, typecheck, lint and build pass). Phase 5 reuses the already-published `foodLogs` and `nutritionGoals` Firestore rules, so no rule changes or new secrets were needed. The Phase 5 build was pushed to `main` (commit `5d0c330`) and verified on the production deployment on 2026-12-02: the deployed bundle contains the Phase 5 code, `/api/health` returns `ok`, and guest-mode browser flows were exercised live — saving a nutrition goal (1942 kcal / 97 g / 243 g / 65 g with profile and `mifflin-st-jeor` method stored), manual food logging (Egg 100 g → 143 kcal), recipe logging (492 kcal, scaled to 984 kcal for 2 servings via the planner), duplicate meal-log rejection, "I ate this meal" confirmation with the logged badge and persistence after reload, and the dashboard aggregating the real budget, spending, calorie and meal-completion records with both Recharts charts rendering and no console errors.

### Fallback library expansion (2026-12-02)

The built-in fallback library was expanded from 12 to 100 hand-authored recipes (88 additions in `shared/fallback-library/`, one file per cuisine) so the offline path covers all 12 offered cuisines, broader diet coverage (vegetarian, vegan, halal, high-protein) and single- and double-allergen avoidance. Every recipe references the trusted catalogue by canonical ingredient name, so nutrition, cost and allergen derivation are unchanged. Label consistency (vegetarian/vegan tags vs ingredients, halal recipes avoid shellfish condiments), cuisine/diet/allergen coverage, unique ids and catalogue breadth are enforced by 18 new deterministic Vitest cases in `src/test/shared-fallback-recipes.test.ts`; the new consistency check also caught and fixed a pre-existing mislabel (`fallback-maggi-sayur` was tagged vegetarian but contained fish sauce — now soy sauce). `selectFallbackRecipe` gained an optional `pool` parameter used only by tests to exercise soft-relaxation warnings deterministically; runtime behaviour is unchanged. All 280 tests, typecheck, lint and build pass. Production was verified on 2026-12-02 after the deployment of commit `1a0957a`: a 45-request burst exercised the full chain (`gemini` 18, `groq` 6, labelled `fallback` 21), and the fallback meal plans for an Indian vegetarian peanut-free request were assembled entirely from the new library recipes (e.g. `fallback-chana-masala`, `fallback-palak-tofu`, `fallback-dal-spinach`), which did not exist in the 12-recipe library — confirming the expanded library is live.

### Grocery catalogue and user line pricing (2026-12-02)

Two follow-ups closed the last honest-warning gaps on the budget planner. First, unit conversion was hardened (grams/each/tbs/tblsp and plural forms such as "cloves"/"slices" now convert exactly; new AI prompts forbid "to taste"/"a pinch"), the not-in-catalogue warning now names the unknown items, and the 7 items reported from a live generated plan (`chicken pieces` as a chicken-thigh alias, `frozen roti canai`, `mung beans`, `palm sugar`, `sambal paste`, `shrimp paste`, `water`) were added to the trusted catalogue with USDA FDC/MyFCD-adapted nutrition, MYR price estimates and conservative allergen tags (sambal/belacan carry shellfish). Second, real users gained a self-service fix for any remaining non-catalogue item: unknown grocery rows now offer "Set your price" (a total MYR estimate for the listed quantity, scaled linearly if the plan quantity changes) plus "Mark purchased", with "Your price" labelling and persistence for guests (`groceryLinePriceOverrides` in `bitewise_guest_v1`) and signed-in users (the existing `users/{uid}/groceryPrices` rule path with the grocery line key as the document id — no new Firestore rules). All 285 tests, typecheck, lint and build pass. Production was verified on 2026-12-02 after the deployment of commit `7039ee1` (bundle `index-Cdb78m8a.js`): a temporary non-catalogue recipe ingredient ("Quail eggs", 6 pieces) added to the guest weekly plan appeared as "Not in catalogue / Unpriced" with the item-naming warning; entering RM 8.00 via "Set your price" immediately included it in the total (RM 102.83 → RM 110.83), cleared the warning, showed the "Your price" badge with the user source label, survived a page reload, and "Reset" restored the unpriced state and the warning. Zero console errors; the verification data was removed afterwards.

### Student Survival Mode — Phase 6 A (2026-12-02)

Student Survival Mode is implemented as a lens over the existing modules, never a parallel system. A new pure module `shared/student-mode.ts` holds the deterministic logic: budget presets (RM 30/50/75 weekly or custom), the equipment registry (six items at Phase 6 A; seven since the 2026-12-03 oven addition), the stove default for untagged AI recipes (library recipes are all explicitly tagged since 2026-12), prep+cook time limits, beginner/batch friendliness rules, allergen-aware ranking (cost per serving dominant, one-pot and batch boosts, experience-scaled step weight) and catalogue-based cost estimation that returns null for unknown ingredients so nothing looks artificially cheap. The fallback library gained 11 equipment-specific hand-authored recipes (rice cooker, microwave, kettle, air fryer, pressure cooker — every non-stove appliance has at least two single-appliance recipes; two oven-only recipes joined in 2026-12, making 13) plus `equipment`/`onePot` tags and 21 one-pot tags across existing cuisines. `selectFallbackRecipe` treats equipment as a hard constraint; the Gemini and Groq meal-plan prompts state the equipment restriction; AI-generated plans carry the honest warning that BiteWise cannot verify AI cooking methods (no warning for stove-only or unrestricted users). The `/student-mode` page replaces the placeholder with the profile form (guest localStorage `studentProfile` and Firestore `users/{uid}/profile/student`, both sanitised on read), ranked suggestions from saved recipes and the library, "Generate my student week" through the existing meal-plan pipeline, and a budget overview from the existing plan/expense data. The student profile is stored inside the Phase 1 `users/{uid}/profile` subcollection (document id `student`) — already permitted by the published Firestore rules, so signed-in persistence works without any manual rules publish. (An earlier revision used a new `users/{uid}/studentProfile` collection; that path was never permitted by the published rules and failed with permission-denied in production. Bug hunt 2026-12-03: moved the path, made the page degrade gracefully when one subcollection fails instead of blocking the whole page, and made the header session badge reflect the actual auth state.) 37 new deterministic Vitest cases cover the module, the library tags, the equipment-aware fallback selection and the honest AI warning (322 tests / 25 suites at Phase 6 A; see the current count below); typecheck, lint and build pass.

Production verification: done (2026-12-02) after the deployment of commit `1c02ff3` (bundle `index-B1QvZ6b2.js`). Using the guest session on the live `/student-mode` page: the profile form saved a rice-cooker-only, tight-preset (RM 30/week) profile to `bitewise_guest_v1` and the chips stayed selected after a hard reload (the first chip click before saving revealed only a hydration race, not a state bug — toggling worked immediately after). With a 30-minute cap the page showed the honest empty state ("No recipes match your profile yet" — the rice-cooker recipes need 38–58 minutes); raising the limit to 60 minutes produced exactly the three rice-cooker library recipes, correctly ranked, with "BiteWise library" badges. "Generate my student week" produced a Gemini plan ("Rice Cooker Budget Plan") whose recipes all match the rice-cooker restriction, with the honest "cannot verify AI cooking methods" warning and a correct over-budget warning (RM 39.89 estimate vs RM 30.00). The budget overview showed Weekly budget RM 30.00 / Plan estimate RM 39.89 (flagged above budget) / Recorded spending RM 2.50, all labelled estimates. Zero console errors. The verification data was removed afterwards and the guest storage was restored byte-for-byte to its pre-verification state (5 recipes, 1 plan, no `studentProfile` field).

### Cook With Me guided flow — Phase 6 B (2026-12-02)

The guided flow turns the Phase 4 cooking screen into a one-step-at-a-time experience with zero AI calls. A new pure module `shared/guided-cooking.ts` holds the deterministic logic: `stepImpliedMinutes` parses the focused step's own stated time (minutes or hours, first mention, no invented values — null when the step states none), `stepCookingTips` returns at most two curated keyword-matched tips (chili/water safety and knife handling first; empty list when nothing matches, and the UI honestly omits the section), and `buildMeasureGuide` builds the per-ingredient measurement reference from the trusted catalogue (tsp/tbsp/cup/piece → grams per unit plus the recipe quantity converted to grams with an "estimate" flag; unknown ingredients are flagged "not in the BiteWise catalogue", never guessed). The session gains a `checkedIngredients` prep checklist persisted for guests (`bitewise_guest_v1` → `cookingSessions`) and signed-in users (`users/{uid}/cookingSessions` — the existing rule path, no new rules); sessions saved before Phase 6 B read with an empty checklist and non-string entries are dropped on read. The `/cook/:recipeId` page now offers Guided / All steps views: guided mode focuses one step with a progress bar, large Previous / Done—next / Skip-ahead buttons, ← → keyboard navigation (skipped while typing in the log form), the focused step's tips, and a timer suggested-minutes chip ("N min (step)") when the step states a time; All steps keeps Phase 4's tappable list for un-marking steps. Completing every step shows the banner with a "log this meal" form (meal slot + portions eaten) that calls the existing confirmed food-log flow — duplicate-safe, never automatic. 30 new deterministic Vitest cases cover the pure module, the guided component flow (navigation, keyboard, checklist, tips, timer pre-fill, measurement guide, completion → logging, session resume) and the guest session persistence (352 tests / 28 suites); typecheck, lint and build pass.

Production verification: done (2026-12-02) after the deployment of commit `6af7b70` (bundle `index-BAFVUg8u.js`). Using the guest session on the live `/cook/:recipeId` pages: Simple Mee Goreng opened in guided mode ("Step 1 of 6", progress bar, ingredient checklist, measurement guide with catalogue conversions such as "1 tsp ≈ 3 g" for garlic); tapping "Instant noodles" checked it ("1 of 8 gathered") and the session stored `checkedIngredients: ["Instant noodles"]` in `bitewise_guest_v1`; "Done — next step" marked step 1 and advanced, and the ← arrow key moved the focused step (pure navigation — the skipped step stayed undone, which is correct); step 3 matched two keyword tips (wok + garlic, with the third egg rule correctly dropped by the two-tip cap). Completing all six steps (finishing the skipped one via the All steps list) showed the completion banner with the log form; choosing lunch + 2 portions logged "Simple Mee Goreng (2 servings)" at 984 kcal through the existing confirmed food-log flow, and a second click was rejected as a duplicate ("was not added twice" — only one log written). On Turmeric Chicken Rice the step stating "about 4 minutes per side" produced the "4 min (step)" timer chip; step 2 ("Start steaming the rice while the chicken marinates") matched both the steam and marinate tips. A hard reload resumed the session exactly (focused step 2, 1/6 steps done, "Chicken thigh" still checked). Zero console errors. The verification data (2 cooking sessions, 1 food log) was removed afterwards and the guest storage restored byte-for-byte to its pre-verification state.

### Recipe editor / ingredient substitution — Phase 6 C (2026-12-02)

The recipe editor lets the user fix recipes containing ingredients BiteWise cannot price or nutrition-track, without any AI involvement. A new pure module `shared/recipe-substitution.ts` holds the deterministic logic: `listSubstitutionCandidates` returns catalogue items for a user-picked role (the nine catalogue categories), filtered by the allergies and dietary preferences of the plans that cook the recipe and ranked by per-100 g price with a display-name tie-break; `substituteIngredient` applies the user's chosen replacement and recomputes `estimatedCost`, `costPerServing`, calories/macros and the allergen labels from the trusted catalogue (via the existing `computeCost`/`computeNutrition`/`deriveAllergenLabels`), producing a `SubstitutionRecord` `{ from, to, role, quantity, unit, at }`; blocked results — allergen conflict, dietary conflict, non-catalogue replacement, invalid index/quantity/unit — are returned with an explanation instead of being silently applied; `findPlansUsingRecipe` lists every saved plan that schedules the recipe so the editor can warn before the edit propagates. Recipes gain an optional `substitutions` array persisted for guests (`bitewise_guest_v1` → `recipes`) and signed-in users (`users/{uid}/recipes` — existing rule path, no new rules); recipes saved before Phase 6 C read with an empty list and corrupt entries are dropped on read. The `/recipes/:recipeId/edit` page (reached via "Edit" on the saved-recipes list and "Replace in recipe" on the budget page's unknown grocery rows, which keep "Set your price" for the pricing problem) walks the flow: pick the role (explicitly the user's choice), pick a catalogue item (price per 100 g and allergen tags shown), set quantity/unit with the original as reference, review a live before/after preview (cost, per-serving cost, calories, macros, allergens, remaining unknowns) plus the plan-reference warning, then apply. The applied substitution is stored on the recipe and labelled "your substitution" (never an equivalence claim) in the saved-recipes detail, the meal-planner meal cards and the Cook With Me completion banner; the grocery list, budget estimate, nutrition and food logs all recompute automatically because the recipe itself is edited. 29 new deterministic Vitest cases cover the pure module (roles, filtering, ranking, recompute, blocking, plan references), the editor component flow and the persistence round-trip (381 tests / 30 suites); typecheck, lint and build pass.

Production verification: done (2026-12-02) after the deployment of commit `d73b63d` (bundle `index-rFFa-hBs.js`). Using the guest session on the live app with a temporary verification recipe ("Quail Egg Fried Rice", containing the non-catalogue ingredients "quail eggs" and "dragon fruit", scheduled for dinner in the current week's plan): the editor at `/recipes/verify-quail-egg-rice/edit` showed honest "In catalogue" / "Not in the BiteWise catalogue" badges with "Replace with a catalogue ingredient" offered only on the two unknown rows; picking the protein role listed all 13 catalogue proteins cheapest-first (Tempeh RM 0.50, Firm tofu RM 0.60, Egg RM 1.00 …) with allergen badges and the plan-filter note; choosing Egg and 2 piece produced a live preview recomputed from the catalogue (cost RM 1.50 → RM 3.20 for the default quantity, calories 250 → 476, allergens none → Egg) that still flagged "dragon fruit — they stay unpriced and unchecked", stated "BiteWise does not claim quail eggs and Egg are equivalent", and warned that the "Malaysian meal plan (2026-12-03)" cooks the recipe; applying persisted the recomputed recipe (Egg 2 piece, RM 2.20 total / RM 1.10 per serving, 404 kcal, allergens ["Egg"]) with the substitution record in `bitewise_guest_v1`. The budget page's grocery list then priced Egg from the catalogue (RM 5.63 across the week) with no "quail eggs" row left, kept "Set your price" and gained a working "Replace in Quail Egg Fried Rice" deep-link on the remaining unknown dragon-fruit row (navigating straight back into the editor), and the budget estimate recomputed (RM 100.11, 83.4% of budget). The meal-planner card for the dinner showed the recomputed values plus "Cooked with your substitution: quail eggs → Egg", and completing both steps in Cook With Me showed the same line next to the "log this meal" confirmation. Zero console errors on every page visited. The verification recipe, plan edit and cooking session were removed afterwards and the guest storage restored byte-for-byte to its pre-verification state (12,545 bytes, 5 recipes, 1 plan, 3 food logs, 0 sessions).

### Full-site bug hunt — signed-in student profile fix (2026-12-03)

User report: the student profile could not be saved and the page said "Your student data could not be loaded. Please try again." A complete re-test of the site ran first: `/api/health` (200), recipe and meal-plan generation happy paths plus their error paths (400 `INVALID_REQUEST`, 405 `METHOD_NOT_ALLOWED`, 415 `UNSUPPORTED_MEDIA_TYPE` all correct; Gemini live with catalogue-recomputed costs), and every app route as both guest and signed-in (zero console errors).

Root cause: Phase 6 A stored the signed-in student profile at `users/{uid}/studentProfile/profile` — a path the *published* Firestore rules never permitted (proved by REST probes: `recipes`/`expenses`/`budgets`/`profile` return 200, `studentProfile` returns 403 `PERMISSION_DENIED`). Every signed-in load and save therefore failed, and the page's single `catch` turned that one denial into a full-page error. The rule existed in the repo's `firestore.rules` but had never been published to Firebase, and no CLI credentials exist on this machine to publish it.

Fixes (commit `30e203e`, bundle `index-DuatO-jr.js`): the profile document moved to `users/{uid}/profile/student` (document id `student`) inside the Phase 1 profile subcollection the published rules already permit — no manual rules publish, no data migration (the old path was never writable); the redundant `studentProfile` block was removed from `firestore.rules`; the student page now loads profile/recipes/plan/expenses with `Promise.allSettled` so one failed part degrades gracefully with an error naming just that part instead of blocking the page; the app header's session badge was hardcoded "Guest preview" and now reflects the actual auth state ("Signed in" / "Guest mode", matching the sidebar). 5 new component tests cover the degradation and save paths (386 tests / 31 suites; typecheck, lint and build pass).

Production verification: done (2026-12-03) after the deployment of commit `30e203e`. Signed in on the live site with a test account: `/student-mode` loads with no error and the header shows "Signed in"; saving a profile (tight preset, 45 minutes, rice cooker + microwave, peanut allergy) succeeds, and a hard reload restores every field from Firestore — the REST read of `users/{uid}/profile/student` confirms the document (`preset: tight`, `maxCookTimeMinutes: 45`, `equipment: [stove, rice-cooker, microwave]`, `allergies: [peanut]`, id `student`, correct `ownerId`). All seven app routes re-swept signed-in with zero console errors and the correct badge; guest mode re-verified end-to-end (guest profile from `bitewise_guest_v1` loads, badge "Guest mode"). The backend API sweep and the local suite both pass.

### Guest-to-account data migration (2026-12-03)

The documented Journey D / ARCHITECTURE §15 flow is implemented, with one deliberate product change on 2026-12-03: **the migration is automatic — there is no permission prompt.** When a guest with saved data signs in or creates an account (email or Google), their localStorage guest data is transferred into Firestore immediately; the only UI is a result notice reporting the honest outcome. Guests also no longer see a Sign out button (a guest session is not a sign-in) — the sidebar and public header show a Sign in button instead, so a guest can sign in directly from inside the app without returning to the welcome page, which is exactly what triggers the automatic migration.

A new service `src/services/guest-migration-service.ts` holds the logic: `summariseGuestRecords` counts the migratable groups (recipes, budgets, expenses, meal plans, food logs, nutrition goals, cooking sessions, grocery price overrides, student profile); `planGuestMigration` maps every guest record to its Firestore destination exactly per DATABASE_SCHEMA §31 — recipe ids are **preserved** (the documented option) so the `recipeId` references inside migrated meal plans, food logs and cooking sessions keep resolving, while budgets/expenses/meal plans/food logs/cooking sessions get `guest_<id>` deterministic ids, price overrides keep their ingredient id / line key, the newest nutrition goal becomes `nutritionGoals/primary-goal` (extras honestly reported as not migrated), and the student profile becomes `profile/student`; `executeGuestMigration` checks every destination first (existing account documents are **skipped and reported, never silently overwritten** — the two singleton documents, the nutrition goal and student profile, are replaced by design and the replacement is reported), writes one batch within the 500-operation Firestore limit, prunes `undefined` optional fields (Firestore rejects them), then re-reads every expected destination to verify. The auth context triggers the migration from its Firebase auth-state subscription on the signed-out → signed-in transition (sign-in, sign-up or a session restore after a reload; re-emissions for the same session never re-trigger) whenever guest localStorage data with at least one migratable record exists, and the `GuestMigrationResult` card in the app shell shows the honest result (written / skipped / replaced counts, or the failure reason with a retry). The guest localStorage is cleared **only** after `verified: true` (LS-08); on any failure it is preserved and the notice offers a retry (also automatic on the next sign-in). The superseded `batchMigrateGuestData` helper (which overwrote instead of skipping and knew nothing of the student profile or verification) was removed from `firestore-service.ts`. All destinations are rule paths permitted since Phases 1–6, so no Firestore rules publish is needed. 30 Vitest cases cover the feature: 19 for the service (mapping, skip/replace rules, idempotent retry, batch limit, write failure, verification failure, undefined-field pruning) against an in-memory Firestore, 6 for the result notice component (running state, verified result, dismissal, failure with reason, retry), and 5 for the auth-context wiring (auto-trigger on the sign-in transition, no records → no migration, failure preserves data with a working retry, no re-trigger on repeated emissions, result cleared on sign-out).

Production verification of the prompt-based design: done (2026-12-03) after the deployments of commits `8c13458` and `86dce97` (bundle `index-BOEFK_xS.js`). Using the guest session on the live site with a prepared guest payload (2 saved recipes — one with no optional `cuisine` field, 1 meal plan, 1 food log, 1 cooking session, 1 nutrition goal, 2 grocery price overrides, 1 student profile): the first import attempt failed honestly — the failure card kept the guest data intact and offered a retry — because Firestore rejects `undefined` field values and the absent optional guest fields flowed into the batch; the fix prunes undefined values recursively (absent optional fields stay absent in Firestore, exactly like the direct save paths). After the fix, signing in showed the prompt card with the correct 9-record breakdown; accepting imported everything — the Firestore REST read confirmed every destination document under `users/{uid}/` with the deterministic ids (`guest_`-prefixed plans/logs/sessions, preserved recipe ids so the food log and cooking session still reference `guest-verify-r1`, `groceryPrices/rice` and the line-key document, `profile/details`, `profile/student`), the honest result card reported the written and replaced counts, and the guest localStorage was cleared only after the verified success. Signing out, re-injecting an identical guest payload, and signing in again re-ran the migration idempotently (8 records skipped — nothing overwritten, only the two singleton documents replaced, no duplicates). Declining on a third run kept the guest data in the browser. Zero console errors throughout; the verification documents were deleted from the test account afterwards.

Production verification of the automatic (no-prompt) design: done (2026-12-03) after the deployment of commit `62c71ee` (bundle `index-CkpOKfbQ.js`). With a prepared guest session on the live site (1 recipe, 1 meal plan, 1 food log, 1 nutrition goal, 1 cooking session, 1 grocery price override, 1 student profile): the guest sidebar showed a **Sign in** button and **no Sign out button** (a guest session is not a sign-in); one click on it landed on `/login` without detouring through the welcome page. Signing in transferred the guest data **automatically** — no prompt, no button — and the result notice reported "Imported 7 records from this browser into your account", with 1 existing record skipped (`profile/details`, nothing overwritten) and 1 singleton replaced (`profile/student`), while the guest localStorage was cleared only after the verified success. The Firestore REST read confirmed every destination document under `users/{uid}/` with the deterministic ids and the preserved `recipeId` references. Reloading the page afterwards re-triggered nothing (no card, no writes; the same-session auth re-emission guard holds) and the account-mode sidebar showed Sign out as before. Zero console errors throughout; the verification documents were deleted from the test account afterwards (the student profile was restored to its pre-verification values since profile deletes are rules-denied by design).

### Guest entry and app-shell header simplification (2026-12-03)

Three UX decisions from the same day: the login page's **Continue as guest** button now enters the app directly — it calls `enterGuestMode()` and navigates to the intended page (the page that redirected to `/login`, else the dashboard) instead of detouring to the welcome page first; the app header dropped the session badge ("Signed in"/"Guest mode") and the "Current page" label + title, since the sidebar's bottom section already shows the session type and the active workspace item already shows the current page; and the header gained a permanent **Go to homepage** button (top right, home icon, links to `/`) for both guest and signed-in sessions. The now-dead `usePageMeta` hook, `PAGE_META` registry and `PageMeta` type were removed (the header text was their only consumer). 3 new Vitest cases cover the login-page guest entry (enters guest mode, no welcome-page detour) and the header (homepage link target; no session/current-page duplication). Production verification: done (2026-12-03) after the deployment of commit `26b2db5` (bundle `index-BlzrkyoT.js`). On `/login` (signed out), clicking **Continue as guest** entered the app directly on `/dashboard` — no welcome-page detour; the guest header showed only the brand and the **Go to homepage** button (no session badge, no "Current page" label; the sidebar's bottom section carried the session type), and clicking **Go to homepage** landed on `/`. Signing in with the test account afterwards kept the header identical (brand + Go to homepage only) with the sidebar showing "Account session / Signed in" at the bottom, and — because that guest session had no records — no migration result card appeared, which is the correct empty-guest behaviour. Zero console errors throughout.

### Session-aware welcome page and public header (2026-12-03)

Returning visitors now see who is browsing and can jump straight to any workspace page from the homepage. The public header (welcome/login/signup pages) for **authenticated sessions** — guest or account — replaced its Dashboard and Sign-in links with a profile chip (user icon, display name, "Account session"/"Guest session" caption, mirroring the app sidebar's session section) plus a 3-line **workspace menu button** that drops the full navigation list (Dashboard, Recipe generator, Budget planner, Nutrition tracker, Weekly meal planner, Student survival mode, Cook With Me) so any page is one click away — no forced Dashboard detour; account users keep the Sign out button, guests get neither sign-in nor sign-out in the header. Fresh visitors still see Sign in / Create account. The welcome hero CTAs follow the session too: a fresh visitor gets Continue as guest / Create account, an **active guest** gets **Sign in** as the primary CTA (the upgrade path that also migrates their guest data), and a **signed-in account** gets neither — only the "See how it connects" anchor. The app sidebar's redundant "Guest mode"/"Signed in" badge pill was removed (the "Guest session"/"Account session" caption under the name remains the single source of the session type). 7 new Vitest cases cover the public header (fresh-visitor links, guest profile chip + workspace menu with all destinations and menu-close behaviour, account profile + sign out) and the hero CTAs per session state. Production verification: done (2026-12-03) after the deployment of commit `1998050` (bundle `index-BymTqFEz.js`). Fresh visitor: the hero still offers Continue as guest / Create account. Entering as a guest, using the app, and returning to the homepage: the public header showed the profile chip ("Guest user / Guest session") with the workspace menu button and no Dashboard, Sign in or Sign out links, and the hero's primary CTA became **Sign in** (no "Continue as guest"); the workspace menu listed all seven pages and clicking "Weekly meal planner" navigated directly to `/meal-planner` — no dashboard detour. Signed-in account returning to the homepage: the header showed "BiteWise Test Account / Account session" with the workspace menu and Sign out, and the hero offered no Continue-as-guest, Create-account or Sign-in CTAs. The app sidebar shows the session caption without the removed Guest-mode/Signed-in badge pill. Zero console errors throughout.

### Homepage header de-clutter and honest-content cleanup (2026-12-03)

Following the session-aware header, the public header was re-arranged to keep it calm: the **profile chip (icon + name + Account/Guest session caption) sits at the far right** and is **pressable** — it opens a small menu holding the session action (**Sign out** for accounts, **Sign in** for guests) instead of showing a sign-out button in the open — and the **workspace menu (3-line) button sits immediately to the right of the profile chip**, dropping the full page list (right-aligned) so any page is one click away. (The button was first moved to the left beside the brand, then returned to the right of the profile chip after user feedback; both placements were production-verified on their respective bundles.) The welcome page's stale preview copy was removed as dishonest in a shipped product: the hero's "Phase 1 foundation preview — these capabilities are planned, not yet active." note, the three "Planned workflow — no feature data is loaded or saved." notes under the editorial features, the dark "Colour contrast / Forest, charcoal, cream." design-system panel (with its colour swatches), and the footer's "App shell" and "Sign in" links (the footer now holds only the brand mark) — the features they previewed have all been real since Phase 5/6. 1 new Vitest case (guest profile chip reveals Sign in; account chip reveals Sign out — 1 test replaced by 2), and the workspace-menu assertions were re-scoped to the menu container since the menu moved out of the nav element. Production verification: done (2026-12-03). The left-beside-brand placement was verified on commit `5b13588` (bundle `index-CqhbyaGX.js`): signed-in account on the homepage — the menu button sat 12px after the brand and dropped its 7-item list from that position (clicking "Budget planner" navigated directly to `/budget`), the profile chip at the far right revealed **Sign out** when pressed with no visible sign-out button, and the guest chip ("Guest user / Guest session") revealed **Sign in** (`/login`); signing out through the chip returned the fresh-visitor header (Sign in / Create account); all the removed copy was gone from the live page and the footer's only link was the brand mark; zero console errors. The final right-of-profile-chip placement (commit `9549633`) was verified on the following deployment (bundle `index-DUs7J0f7.js`): the workspace menu button sits immediately to the right of the profile chip (8px gap, last control in the header) and drops its right-aligned 7-item list — clicking "Recipe generator" navigated directly to `/recipes` — for both the guest session ("Guest user / Guest session") and the signed-in account ("BiteWise Test Account / Account session", chip still revealing Sign out). Zero console errors throughout.

### Password visibility toggles (2026-12-03)

Every password box on the auth forms — the sign-in page's password field and the create-account page's password and confirm-password fields — now carries a **show-password eye button inside the input** (a new shared `PasswordInput` component wrapping `Input`): the field is masked by default (`type="password"`), and pressing the eye switches it to plain text (`type="text"`) with the icon flipping to eye-off and the label toggling between "Show password"/"Hide password" so screen readers stay informed; the button is `type="button"` so it never submits the form, and typing, validation and autofill behaviour are unchanged. 3 new Vitest cases: the toggle round-trip (masked → plain with the typed value visible → masked again) and the presence of the toggle on both forms (one on sign-in, two on create-account). Production verification: done (2026-12-03) after the deployment of commit `a5202f8` (bundle `index-CFsRABjG.js`). On `/login`: typing into the password box kept it masked (`type="password"`, toggle labelled "Show password"); pressing the eye switched the field to plain text showing the typed value with the label flipping to "Hide password", and pressing again re-masked it. On `/signup`: both password boxes carry the toggle and start masked. Zero console errors.

### Continue-as-guest on the signup page (2026-12-03)

The create-account page gained the same **Continue as guest** button as the login page (below the "Already have an account? Sign in" link): pressing it calls `enterGuestMode()` and navigates straight to the dashboard — no detour back to the welcome page — for visitors who land on `/signup` and then decide to browse without an account. The button is disabled while a sign-up submission is in flight, exactly like the login page's guest button. 1 new Vitest case (enters guest mode, lands on the dashboard, no welcome-page detour). Production verification: done (2026-12-03) after the deployment of commit `19fd5b9` (bundle `index-D8JNmcdb.js`). With a cleared session on `/signup`, the Continue as guest button appeared below the sign-in link; one press entered the app directly on `/dashboard` (app shell with the sidebar showing "Guest session", `bitewise_guest_v1` set in localStorage) — no welcome-page detour. Zero console errors.

### Meal-planner Cook deep-link (2026-12-03)

Every planned meal in the weekly planner now carries a **Cook button** (chef-hat icon) alongside "I ate this" and "Replace": it links straight to that meal's Cook With Me session (`/cook/{recipeId}`) so users can start cooking immediately instead of opening the `/cook` index and finding the dish manually. The link is safe by construction — the plan-generation pipeline saves every referenced recipe to the store before the plan, so the session's recipe lookup always resolves. 1 new Vitest case (the Cook link targets `/cook/recipe-under-test` and is offered next to the existing actions); the meal-planner test suite now renders inside a `MemoryRouter` since the page uses `Link`. Production verification: done (2026-12-03) after the deployment of commit `e5e2174` (bundle `index-krp40sNY.js`). In a fresh guest session, generating a week filled all 21 meal slots, each showing the Cook button next to "I ate this" and "Replace"; clicking Cook on the first planned meal ("Roti Telur") landed **directly on `/cook/{recipeId}`** with its guided session (2 servings · 5 min prep · 10 min cook · 0/5 steps) — no `/cook` index detour, no manual recipe lookup. Zero console errors.

### UX expansion — custom allergies, goal swap, student cuisine/equipment, regenerate, African cuisine (2026-12-03)

Five user-facing changes shipped as one pass, all inside the existing trusted pipeline:

1. **Free-text custom allergies.** The recipe generator, the weekly planner and Student Survival Mode each gained an "Other allergies" chip input (`customAllergies`, max 10 entries, 1–40 characters, letters/space/hyphen/apostrophe — the same character class the request schema enforces server-side). They travel with every generation request: the Gemini/Groq prompts state them as a strict requirement, and the app enforces them deterministically regardless of AI cooperation — `checkCustomAllergens` (`shared/allergen-check.ts`) matches ingredient names conservatively (case-insensitive substring, so "corn" disqualifies "corn flour"); the AI safety review rejects recipes with a name conflict; the fallback library hard-filters. Every response using custom allergies carries the honest warning that name matching has limits and the AI is instructed but cannot be guaranteed. Saved plans record custom allergies alongside the registry ids.
2. **Goal options changed.** `weight_gain` replaces `heart_health` in the fitness-goal registry (types, registries, forms, docs); the schema now rejects `heart_health` outright.
3. **Student profile expansion.** The student profile gains a preferred cuisine (hard-filters suggestions by label match — saved free-text cuisines like "West African" match `african`; untagged recipes are excluded when a specific cuisine is chosen), free-text custom equipment (max 8; shared with the AI prompt for student weeks, honestly never claimed as a deterministic filter) and the custom allergies above. All three persist for guests and registered users, sanitise on read, and are carried by guest-to-account migration.
4. **Suggestions regenerate.** A "Regenerate suggestions" button on the student page deterministically rotates the combined ranked list (offset by a counter, no randomness) to surface the next batch of six.
5. **African cuisine.** Added to the cuisine registry across the generator, student mode and the fallback library — 9 new hand-authored recipes (jollof rice, chicken groundnut stew, misir wot, chickpea spinach stew, sukuma wiki, Kenyan chapati, beef suya, peri-peri chicken, banana fritters) using catalogue-only ingredients with halal rules respected; the library is now 130 recipes (12 originals + 107 cuisine + 11 equipment).

33 new deterministic Vitest cases cover `checkCustomAllergens`, the schema fields (including `weight_gain` accepted / `heart_health` rejected and `african` accepted), AI-review rejection by name match, fallback hard filtering, the honest warning on both `gemini` and `fallback` sources, student ranking cuisine/custom-allergy filters, `matchesStudentCuisine`, the storage guards and the request mapping (465 tests / 44 suites; typecheck, lint and build pass).

Production verification: done (2026-12-03) after the deployment of commit `8a2c975` (bundle `index-CtILpgIA.js`). On the live site: the recipe generator form shows the "Other allergies" free-text input, the African cuisine option and the `weight_gain` goal (`heart_health` is gone); a live generation with `customAllergies: ["banana"]` and African cuisine returned a Gemini recipe ("African Style Fried Rice with Eggs", "Generated with Gemini") with the honest custom-allergy warning displayed and no banana-containing ingredient. `POST /api/recipes/generate` with a junk custom allergy (`banana<script>`) is rejected with `400 INVALID_REQUEST` naming `customAllergies.0`. The meal-planner form shows the same custom-allergy input, African cuisine and `weight_gain`. On `/student-mode`: the profile form offers the Preferred cuisine select (incl. African), "Other equipment you own" and "Other allergies" chip inputs — saving with cuisine African, custom equipment "toaster oven" and custom allergy "banana" persisted all three fields in `bitewise_guest_v1` and survived a hard reload; the suggestion list then contained only African library recipes (Sukuma Wiki, North African Chickpea and Spinach Stew, Suya-Spiced Beef), and the "Regenerate suggestions" button deterministically rotated the list. Zero console errors on every page visited. The verification student profile was removed afterwards, restoring the guest storage to its pre-verification state.

### Equipment-tag completeness and UI cleanups (2026-12-03)

Five user-reported issues shipped as one pass:

1. **Complete equipment tags on the library.** Every one of the 132 library recipes now declares its `equipment` array explicitly — previously only the 11 dedicated appliance recipes were tagged and a missing tag silently meant "stove", so a student without a stove saw almost nothing. Tags were assigned by honestly reading each recipe's steps: 115 stove recipes, 2 genuinely no-cook recipes (`[]` — Banana Overnight Oats, Thai Cucumber Salad), 2 stove+oven recipes whose steps really say "bake at 180–200°C" (Baked Eggplant Parmesan Stacks, Loaded Sweet Potato with Chickpeas) and the 13 dedicated appliance recipes. `oven` joined the equipment registry (labelled "Oven / toaster oven", with `equipmentLabel` support) together with two new oven-only student recipes — Oven-Roasted Chickpea and Sweet Potato Tray and Oven-Baked Chicken and Potato Tray — so every non-stove appliance still has at least two single-appliance recipes. `FallbackRecipe.equipment` is now a required field, and a Vitest completeness test guards it.
2. **AI recipes declare their equipment.** The Gemini and Groq prompts (recipe and meal-plan) instruct the model to return an `equipment` array using only registry ids ("a recipe cooked in a pot or pan on a hob is [\"stove\"]", "a no-cook recipe is an empty array"); the Zod schemas validate it (non-registry values collapse to undefined via `catch`), and the orchestrators default to `["stove"]` when the model states nothing valid. `GeneratedRecipe` carries the field, and saved recipes persist it — guest storage and Firestore both gained the optional `equipment` array, sanitised on read against the registry — so Student Survival Mode now filters saved AI recipes by the user's real equipment instead of assuming a stove.
3. **Suggestion cards keep their layout.** Long descriptions (e.g. "Roti Bakar with Kaya") now wrap inside their own column while the price-per-serving and time badges stay right-aligned at the top of the card, instead of being pushed into a left-aligned row below the text.
4. **No source labels in the UI.** The recipe result, the saved-recipes list, the meal-planner "last generated" badge and the student suggestions no longer show Gemini/Groq/"BiteWise library" badges, and the nutrition page no longer shows Manual/Recipe badges (nor the "from recipe" note) on food-log entries. The `source` field stays in the API responses and persistence — labelled responses remain a project requirement — only the visible provider labels are gone; the recipe-result component dropped its `source` prop and a regression test guards the absence.
5. **Editor substitution panel inline.** On `/recipes/:recipeId/edit`, the "Replace with a catalogue ingredient" flow (role question, candidates, quantity, live preview, plan warning) now renders directly below the ingredient row being replaced instead of at the bottom of the page — the panel lives inside the same list item.

4 new Vitest cases cover the library-wide equipment completeness, the `oven` registry id and label, the AI equipment declaration/default/junk-collapse behaviour and the inline editor placement (481 tests / 44 suites; typecheck, lint and build pass).

Production verification: done (2026-12-03) after the deployment of commit `3fe3aa0` (bundle `index-DimiQEtg.js`). On the live site, using the guest session: a live generation on `/recipes` (Egg) returned a Gemini recipe ("Simple Boiled Eggs") whose result card shows no provider label, and saving it wrote the model-declared `equipment: ["stove"]` into `bitewise_guest_v1` — the field travels through the API response, the client Zod schema and the save path in production (the recipe was removed afterwards). On `/student-mode`: the equipment selector shows the new "Oven / toaster oven" option; a stove-less, oven-only profile saved with `equipment: ["oven"]` and `maxCookTimeMinutes: 60` produced four suggestions — Banana Overnight Oats (no-cook), Oven-Roasted Chickpea and Sweet Potato Tray and Oven-Baked Chicken and Potato Tray (both oven-only) and Thai Cucumber Salad (no-cook) — where the old build showed nothing for a stove-less student; the card DOM confirms long descriptions wrap inside their own `min-w-0 flex-1` column with the price/time badges right-aligned (`shrink-0 justify-end`) and no "BiteWise library" badge. On `/planner`: no Gemini/Groq/fallback/"last generated" text anywhere. On `/nutrition`: both a manual log ("Egg (100 g) · Lunch · 143 kcal") and a recipe log ("Pan-Fried Tofu with Soy Sauce (1 serving) · Dinner · 217 kcal") render with no Manual/Recipe badge and no "from recipe" note. On `/recipes/:recipeId/edit` (Stovetop Pasta with Tomato Sauce): clicking "Replace with a catalogue ingredient" on the pasta row renders the whole flow ("Replace pasta (200 g)", "What role does pasta play?", role select, Apply/Cancel) inside the same list item, directly below the "200 g — pasta" row. Zero console errors on every page visited. The verification student profile was removed afterwards, restoring the guest storage to its pre-verification state (38 recipes, 1 plan, 2 food logs, no `studentProfile`).

### Button contrast fix — custom font sizes vs tailwind-merge (2026-12-03)

User report: on `/budget`, the small "Save" and "Confirm purchase" buttons in the grocery table rendered dark charcoal text on the dark forest-green background. Root cause (app-wide, not budget-specific): `cn()` wrapped tailwind-merge with its **default** config, which knows nothing about the project's custom `fontSize` theme keys (`text-h1` … `text-caption`, `text-body-sm`, `text-number-lg/md`). Unknown `text-*` classes fall into tailwind-merge's catch-all text-**colour** group, so the `sm` button size's `text-body-sm` wrongly "overrode" the default variant's `text-white` — every small primary button in the app silently lost its white label, and every `Badge` silently lost its `text-caption` size the same way. Fix: `src/lib/utils.ts` now builds its twMerge via `extendTailwindMerge` registering the thirteen custom font-size utilities as font sizes, so a size class never conflicts with a colour class (explicit colour overrides still work, last-wins, and the destructive→`text-danger` icon-button override is regression-tested). 5 new Vitest cases in `src/test/cn-utils.test.ts` guard the merge behaviour (481 tests / 44 suites; typecheck, lint and build pass).

Production verification: done (2026-12-03) after the deployment of commit `748a49a` (bundle `index-1jHD5KU8.js`). On the live `/budget` page: the grocery-row price editor's "Save" button and the purchase flow's "Confirm purchase" button both render computed colour `rgb(255, 255, 255)` (`#FFFFFF`) on `bg-primary-800` (forest green), with `text-white` and `text-body-sm` both present in the class list — before the fix the computed colour was `rgb(30, 39, 34)` (charcoal). Badges site-wide carry their `text-caption` size again (computed 12px on the dashboard "Live" badge). Zero console errors. No data was written during the check (the editor/purchase flows were opened but never submitted).

### Natural copy (no em-dashes) and mobile navigation drawer (2026-12-03)

Two user-reported issues shipped as one pass:

1. **Em-dashes removed from all user-visible copy.** Heavy em-dash use is an easy machine-writing tell, so every user-visible sentence across the app now uses plain full stops and commas instead. This covers all page copy in `src/features` and `src/components` (form helper texts, notices, warnings, empty states, editorial copy), the shared copy strings (guided-cooking tips, budget preset labels, registry helper texts, nutrition-target notes, migration result strings), the whole 132-recipe fallback library (titles, descriptions and steps), `index.html` (title and description now "BiteWise: Eat Smart. Spend Less."), and the AI prompts — which now also explicitly instruct Gemini and Groq to never use em-dashes in generated names, descriptions and instructions, so future AI output stays clean too. Structural separators that were em-dashes became the app's existing middle-dot style ("Egg · 2 piece", "Tight · RM 30 / week", "1 · breakfast") or parentheses where that reads better; empty-value placeholders that rendered a bare "—" became honest words ("None", "No plan yet", "unpriced"). A Vitest regression test (`src/test/no-em-dash-copy.test.ts`) scans the copy source files and asserts the fallback library, preset labels and cooking tips stay em-dash free.
2. **Mobile workspace drawer.** On screens narrower than a laptop the workspace navigation used to live in the page flow at the very top, so a user who had scrolled down and pressed the menu button saw nothing until they scrolled back up. The drawer is now `fixed` directly under the sticky header (visible from any scroll position), with a dimmed scrim that closes it on tap, Escape-to-close, a scrollable max-height for short viewports, and the header's menu icon flipping to an X while open. Navigating from the drawer still closes it as before. Four Vitest cases cover the fixed placement, link navigation, scrim close and Escape close.

7 new Vitest cases (481 tests / 44 suites; typecheck, lint and build pass). Existing assertions that quoted the old em-dash copy were updated to the new wording.

Production verification: done (2026-12-03) after the deployment of commit `20b8a97` (bundle `index-BYSssOcq.js`). On the live site: the page title and meta description now read "BiteWise: Eat Smart. Spend Less." and a text scan of the welcome page plus the signed-in dashboard, recipes, nutrition, budget, meal-planner and student-mode pages found zero em-dashes in the rendered copy (the fallback-library descriptions and the student-mode helper texts included). With a 912 px-wide viewport and the student-mode page scrolled to ~1962 px, pressing the header menu button opened the workspace drawer with computed `position: fixed` at `top: 64 px` (directly under the sticky header) and fully inside the viewport, over a scrim; the header icon flipped to an X; Escape closed the drawer; tapping the "Budget planner" link closed it and navigated to `/budget`. Zero console errors. No data was written during the check.

### Library expansion to 501 recipes, saved-recipe search, sticky sidebar, grocery search (2026-12-03)

Three user-reported issues shipped as one pass:

1. **Saved-recipes search and alphabetical order.** The saved-recipes list on `/recipes` gained a search box (title or ingredient name, case-insensitive) with a live match-count ("1 of 3 saved recipes match") and an honest empty state when nothing matches. The list is now always alphabetical by recipe name regardless of the order recipes were saved in. Filtering is display-only; the underlying saved records are never modified by the search.
2. **Sticky desktop sidebar.** The desktop workspace sidebar is now `lg:sticky` pinned just under the sticky header (`lg:top-16`), keeps viewport height minus the header (`lg:h-[calc(100dvh-4rem)]`) and scrolls internally (`lg:overflow-y-auto`) instead of stretching to the page height — so a user deep-scrolled on a long page (e.g. many saved recipes) can switch pages without scrolling back to the top. Mobile keeps the fixed drawer.
3. **Grocery-list search on the budget planner.** `/budget` gained a search box over the grocery list rows (item name, case-insensitive) with a match count ("X of Y items match") and an honest no-match row. The unfiltered list remains the source of truth for the estimated total and purchases: searching never changes totals.
4. **Library expanded to 501 recipes.** 369 new hand-authored, catalogue-only recipes across 13 thematic files (`everyday-rice`, `noodle-meals`, `skillet-proteins`, `vegetarian-mains`, `eggs-and-breakfast`, `soups-and-one-pot`, `fish-and-seafood`, `chicken-mains`, `beef-mains`, `street-food-snacks`, `salads-and-bowls`, `desserts-and-sweets`, `pantry-staples`) plus 23 new single-appliance student recipes: every non-stove appliance in Student Survival Mode now has **at least ten** recipes cookable with that appliance alone (rice cooker, microwave, electric kettle, air fryer, pressure cooker and oven each have 10+ single-tag recipes; stove has 400+ and there are genuinely no-cook `[]` recipes). Equipment tags are honest: single-appliance recipes were authored for that appliance specifically. All recipes use only the 75-item trusted catalogue with correct units, diet-tag consistency (vegetarian/vegan/halal), 3+ steps, 5–120 minutes total and no em-dashes; the existing library-invariant test was tightened to require 500+ recipes and ten single-appliance recipes per appliance.

8 new Vitest cases (489 tests / 47 suites; typecheck, lint and build pass): saved-recipe alphabetical order, title search, ingredient search and no-match state; sticky-sidebar placement and non-fixed assertion; grocery search filtering with untouched totals and the no-match row.

Production verification: done (2026-12-03) after the deployment of commit `46fd10d` (bundle `index-Bp9mbv-X.js`, matching the local build hash). Signed in with the Firebase test account on the live site: on `/recipes` the 38 saved recipes render alphabetically ("Ayam Masak Lemak Cili Padi" first, "Tofu Goreng Berlada" last) with the "Search saved recipes" box; typing "tofu" narrowed the list to 6 cards ("6 of 38 saved recipes match"), including recipes matched only by their ingredient names (Chap Chye with Rice, Mee Goreng Mamak); typing "marmite" showed the honest no-match state ("No saved recipe matches \"marmite\"", "0 of 38 saved recipes match"); clearing the search restored all 38. On `/budget` the grocery table (16 rows, "Total estimate: RM 38.00") gained the "Search the grocery list" box: typing "rice" filtered the table to the 2 rice rows with "2 of 16 items match" while the estimated total stayed RM 38.00 (the unfiltered list remains the source of truth). The desktop sidebar carries `hidden lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] lg:self-start lg:overflow-y-auto` on the live `nav[aria-label="Main navigation"]`, and the deployed stylesheet contains all six matching rules inside the `@media (min-width: 1024px)` block (`position: sticky`, `top: 4rem`, `height: calc(100dvh - 4rem)`, `overflow-y: auto`, `align-self: flex-start`, `display: flex`); the in-app viewport was 912 px (mobile-drawer width, where the sidebar is correctly hidden), so the computed-style check at desktop width is covered by the Vitest DOM test plus the live CSS/DOM verification. The library expansion is live: with a rice-cooker-only student profile (max time 60), the suggestions page served the new single-appliance recipes (Rice Cooker Sweet Potato Rice, Rice Cooker Vegetable Congee, Rice Cooker Lentil Rice) plus no-cook additions (Simple Coleslaw, Banana Overnight Oats, Carrot Lime Slaw), and "Regenerate suggestions" rotated in Orange Onion Salad — the old library offered only two rice-cooker recipes. Zero console errors on every page visited. The verification profile was restored afterwards (stove-only, 30 minutes), leaving the account in its pre-verification state.

### Cook With Me flow polish, card layout and dashboard refresh (2026-12-03)

Six user-reported issues shipped as one pass:

1. **Dashboard refresh button.** The welcome card's Refresh button now uses the `RefreshCw` icon like the weekly meal planner's refresh button (it previously showed a loading spinner icon at rest).
2. **Cook index cards.** The "Start cooking" button is pinned to the right of each card and never wraps to a new row; a long recipe name wraps inside its own block instead (`min-w-0`, `break-words`).
3. **Allergen badge beside the name.** The "N allergens" badge sits in the same row as the recipe name, top-aligned with the first line, on every cook index card.
4. **"Skip ahead" removed.** The guided flow keeps only Previous and the primary step button; skipping was redundant with the arrow keys and Next.
5. **Next + arrow keys.** The primary button reads "Next" ("Mark step done" on the final step). The → arrow key triggers exactly the same completion-and-advance as Next, so the progress bar and saved progress stay in sync; ← goes back. Both keys are ignored while typing in inputs (the custom timer and the log-meal form).
6. **Custom step timer + step numbering.** The step timer accepts any custom length in minutes ("Custom minutes" + "Set timer") alongside the presets. Step text that carries its own numbering (AI-authored recipes often do, e.g. "2. Heat the oil") is stripped of one leading "N." / "N)" / "N:" / "Step N:" prefix before display, in both the guided view and the all-steps list, so the UI's own counter is never doubled; quantities like "2 cups of water" are untouched.

6 new Vitest cases (495 tests / 48 suites; typecheck, lint and build pass): `stripStepNumbering` prefix/quantity behaviour, no doubled numbering in the guided and list views, arrow-key completion syncing the progress bar, the custom timer, the pinned-right Start-cooking button with a wrapping long title, and the badge-in-the-title-row assertion.

Production verification: done (2026-12-03) after the deployment of commit `74db7ee` (bundle `index-BCED3z3F.js`, matching the local build hash). Signed in with the Firebase test account on the live site: on `/dashboard` the welcome card's Refresh button now carries the `lucide-refresh-cw` icon (read via the DOM), matching the meal planner's refresh button. On `/cook` all 38 recipe cards render with the card row `flex items-center justify-between gap-3` (no `flex-wrap`), every "Start cooking" link carries `shrink-0`, every title carries `min-w-0 break-words` (long names wrap in place instead of pushing the button down), and the allergen-count badge sits in the same row as the recipe name on every card that has one. On the exact session the issues were reported on (`/cook/plan-2026-11-30-23cd3177-...-r6-s0`, "Pan-Fried Tofu with Soy Sauce", 5 steps): the guided step reads "2. Heat cooking oil in a pan on the stove over medium heat." with the counter rendered once (the stored "2." prefix stripped; a body scan found no `N.N.` doubling anywhere, and the all-steps list reads "1. Cut the firm tofu into bite-sized cubes." the same way); the buttons are Previous and "Next" with no "Skip ahead"; the step timer offers the new "Custom minutes" field, and entering 7 with "Set timer" started a 07:00 countdown (then reset); pressing → completed step 2 and advanced to step 3 with the progress bar moving 1 → 2 in sync, and ← returned to step 2. The step-2 completion was then undone via the all-steps toggle, restoring the session to its pre-verification state (1 of 5, step 2). Zero console errors on every page visited.

### Guided progress direction and uniform allergen labels (2026-12-03)

Two follow-ups on the cook flow from the same day:

1. **The progress bar now goes back too.** The guided progress bar is position-based: it tracks the focused step (step N of M) rather than the count of completed steps. It advances with Next/→ exactly as before and now recedes with Previous/←, matching how a progress bar is expected to behave in both directions. Completion tracking is unchanged and still persisted: the header "N/M steps done" badge, the per-step checkmarks and the session resume behaviour all still follow completed steps, so going back never erases progress.
2. **Uniform allergen labels on cook index cards.** The allergen-count badge now renders directly below the recipe name on every card, whatever the name's length (previously it shared the title's row and wrapped below only when a long name pushed it, so cards looked different from each other).

Existing assertions were updated rather than added (495 tests / 48 suites; typecheck, lint and build pass): the guided-flow tests now assert the bar value at every navigation step in both directions and the resume position, and the cook-index card test checks the badge row sits directly after the title on every card that has allergens.

Production verification: done (2026-12-03) after the deployment of commit `d608cbd` (bundle `index-D_lOSIfi.js`, matching the local build hash). On the same live cooking session as before (`/cook/plan-2026-11-30-23cd3177-...-r6-s0`): at step 2 the progress bar read `aria-valuenow="2"` at 40% width with the label "Guided step 2 of 5"; pressing ← moved to step 1 and the bar receded to `aria-valuenow="1"` at 20% (the step still showed "· done", proving completion is not erased by going back); pressing → returned to step 2 with the bar back at 2 and the header badge still "1/5 steps done" — the account's session ended in its pre-verification state. On `/cook` all 38 cards were scanned: every one of the 26 cards with an allergen badge renders it in the row directly below the recipe name (uniform across short and long titles), and the remaining 12 cards simply have no badge row. Zero console errors on every page visited.

### Phase 7 — Ask BiteWise in-app assistant (2026-12-03)

The user-requested "Ask AI"-style assistant (inspired by the Cloudflare dashboard's Agent Lee) is implemented as two connected capabilities (PRD §26, ARCHITECTURE ADR-013, API_SPEC §25): **A** a floating Q&A panel on every app page that answers questions about how BiteWise works, and **B** one confirmation-gated "log a food" action in the Agent Lee spirit — the AI proposes, the user confirms, the existing trusted service executes.

- **Endpoint.** `POST /api/assistant/ask` (`functions/api/assistant/ask.ts`) with the same guard rails as the recipe endpoint: origin check, JSON-only, 16 KiB body cap, Zod validation (question 3–500 chars, at most 6 history entries), optional Firebase ID token verification (guest 20/h per IP, signed-in 80/h per UID). It is stateless and never touches Firestore.
- **Answer chain.** Gemini (structured JSON) → Groq (secondary rung, only after retryable failures, never after a timeout) → deterministic FAQ fallback with `source: "faq-fallback"`. The FAQ (`shared/assistant.ts`) matches curated entries by deterministic keyword scoring; when nothing matches, the assistant honestly says it cannot answer and will not guess.
- **Knowledge base.** Server-only `shared/assistant-generation.ts` holds the curated knowledge base (13 sections covering every shipped feature and the honesty rules). The prompt contains ONLY the question, the prior conversation text and this knowledge base — no UIDs, emails, tokens or private documents ever reach an AI provider (guarded by tests).
- **The action gate.** The AI may propose `{food, quantity, unit, mealSlot}`. The server validates it deterministically against the trusted catalogue (id/display name/alias resolution, 0.1–2000 quantity, the portion-calculator unit whitelist, the meal-slot enum); an invalid proposal is dropped, never displayed. The client renders a warning-coloured confirmation card ("Proposed action. Nothing is saved until you confirm.") with catalogue-computed nutrition (via the existing `computeManualPortion`), and only a press of Confirm writes anything — through the existing `logManualFood` service, byte-identical in path and shape to the manual logging form. Cancel writes nothing. The AI never computes nutrition.
- **Privacy and persistence.** The conversation is ephemeral React state (documented decision, PRD §26.4): never localStorage, never Firestore. No new secrets, collections or Firestore rules.
- **Responsive UI.** Desktop (`lg` and up): a fixed 380 × 560 px card bottom-right with the dialog shadow. Mobile: a full-width bottom sheet with rounded top corners, at most 85 dvh, input pinned above the on-screen keyboard. Both: Escape closes, focus is trapped inside the open panel, the persistent disclaimer states that prices and nutrition are labelled estimates and that a built-in FAQ answers when the AI service is unavailable.

61 new deterministic Vitest cases across 4 new suites (556 tests / 52 suites; typecheck, lint and build pass): FAQ matching and copy integrity, catalogue resolution and action validation, the orchestrator chain (Gemini success, Groq-only-after-retryable, timeout skips Groq, fenced-JSON salvage, em-dash sanitisation, FAQ fallback labels, honest no-match), the prompt privacy boundary, the API client (validation, source enum, error mapping, headers, body shape), and the widget (open/close via button and Escape, responsive class split, starter chips, ask flow with history, error alert, clear, the confirmation card, Confirm calling `logManualFood` with the exact payload, Cancel writing nothing, honest failure) plus the app-shell integration (the button renders on every app page).

Production verification: done (2026-12-03) after the deployment of commit `af5c08b` (Phase 7, merged in `main` with the later helper-copy commits). Signed in with the Firebase test account on the live site: the green "Ask BiteWise" floating button renders bottom-right on `/dashboard` (and on `/recipes`, `/nutrition`), `GET /api/assistant/ask` returns 405 per contract. A real question ("How do I log a meal I actually ate?") was answered by the Gemini rung (rephrased answer plus three follow-up chips, which the FAQ fallback never returns), so the primary AI rung is live in production. The action gate was exercised end to end: "I just ate 2 eggs for breakfast, please log them for me" produced the yellow "Proposed action. Nothing is saved until you confirm." card with the catalogue-computed estimate "Egg (2 piece), breakfast, today, 143 kcal · 12.6 g protein · 0.7 g carbs · 9.5 g fat"; Confirm wrote the log through the existing `logManualFood` path (dashboard "Today's calories" rose from 360 to 503 after a reload, and the entry appeared in the `/nutrition` history with the standard "Remove" control); the entry was then deleted, restoring the account to its pre-verification state. Mobile layout verified on a 912-px-wide viewport (below `lg`): the panel renders as the full-width bottom sheet (`inset-x-0 bottom-0`, `max-h-[85dvh]`, `rounded-t-xl`) with stacked starter chips and the persistent disclaimer. Reloading the page cleared the conversation, confirming ephemerality. The FAQ fallback rung and the guest path were verified on the local dev environment (wrangler `POST /api/assistant/ask 200 OK` with the plain, prefix-free FAQ answer) because production serves Gemini successfully; a production guest-session spot check remains open. Zero console errors on every page visited.

### Form helper-copy removal (2026-12-03)

Nine explanatory paragraphs under the form fields were removed at the user's request; the labels, options and validation are unchanged:

- `/student-mode`: the "Equipment you own" fieldset note ("Recipes needing anything else are never suggested…") and the "Other equipment you own" / "Other allergies" chip-input descriptions.
- `/meal-planner`: the Allergies "Hard filter…" note, the Dietary preferences "Vegetarian and vegan are hard filters." note and the "Other allergies" chip-input description.
- `/recipes`: the "Other allergies" chip-input description.
- `/recipes`: the "Saved recipes" card's storage sentence ("Saved to your BiteWise account (Firestore)…", with its guest-mode variant) and the idle search status line ("N saved recipes, alphabetical by name"); the match-count line ("N of M saved recipes match") still appears while searching, and the alphabetical sort itself is unchanged.

No new tests (556 tests / 52 suites; typecheck, lint and build pass): the saved-recipes search suite's assertion was updated to expect the idle status sentence to be absent while the match-count behaviour stays covered.

Production verification: done (2026-12-03) after the deployment of commit `38ed1f8` (bundle `index-Bl7OoH_e.js`, matching the local build hash). Signed in on the live site, a text scan of `/student-mode`, `/meal-planner` and `/recipes` confirmed every removed sentence is gone from the rendered pages ("Recipes needing anything else are never suggested", "Add appliances that are not in the list above", "Add allergies that are not in the list above", "Hard filter: recipes containing these are never planned", "Vegetarian and vegan are hard filters", "N saved recipes, alphabetical by name" and the Firestore/guest storage sentence under Saved recipes) while the forms and their labels are untouched ("Equipment you own", "Other equipment you own", "Other allergies" on all three pages; Allergies and Dietary preferences on the planner). The kept search behaviour still works: typing "tofu" narrows the saved list and announces "6 of 38 saved recipes match". Zero console errors on every page visited; no data was written.

### Student-mode allergies note removal and full-site sweep (2026-12-03)

The one helper sentence the earlier pass had left ("Hard filter: recipes containing these are never suggested." under Allergies on `/student-mode`) was removed at the user's request (commit `627d235`, bundle `index-CF27I69a.js`, matching the local build hash; 556 tests / 52 suites, typecheck, lint and build pass). Verified gone on the live page; the Allergies chip group still toggles (`aria-pressed` false → true → restored).

A full live-site sweep followed on the same deployment, signed in as the Firebase test account, with zero console errors on every page:

- `/dashboard`: tiles render; "Refresh" refetches (360 kcal stable before and after).
- `/recipes`: generator form renders; saved list shows all 38 recipes alphabetically; "Search saved recipes by name or ingredient" narrows to "6 of 38 saved recipes match" for "tofu", shows the honest no-match state for garbage input and restores on clear; per-recipe "View" expands the card inline (12 ingredient rows, button flips to "Hide"); "Cook" deep-links into a guided session; "Edit" opens the recipe editor page (`/recipes/:id/edit`, ingredient rows intact).
- `/cook`: index renders all 38 cards with allergen counts; "Start cooking" loads the persisted session (ingredient checklist, timer, progress bar).
- Guided session: "Next"/"Previous" move steps and the progress bar tracks (`aria-valuenow` 1 → 2, "Step 2 of 5").
- `/budget`: grocery table (16 items), search narrows to "2 of 16 items match" for "rice" while "Total estimate: RM 38.00" stays computed from the unfiltered list; budget settings form renders with "Save budget".
- `/meal-planner`: the week of Mon, 30 Nov – Sun, 6 Dec renders with all four slots per day, weekly totals (RM 37.98, 13,126 kcal) and per-meal controls (Cook, I ate this, Replace, Remove, Add meal); "Next week" / "Previous week" navigate correctly and return.
- `/nutrition`: profile and target forms render; the manual log form (Food 75 options, Unit, Quantity, Date) added "White rice (1 cup)" to the log, which was then removed — account restored.
- Assistant: verified in full earlier the same day (see the Phase 7 note above).
- Public pages: `/` (hero), `/login`, `/signup` render; the assistant button is correctly absent on all three.
- Mobile drawer: "Open navigation" expands (`aria-expanded` false → true) with all seven nav links and Escape closes it.

Not exercised in this sweep (to avoid writing data or ending the signed-in session): the three AI generation endpoints (`/api/recipes/generate`, `/api/meal-plans/generate`, student week) — all previously production-verified — and the sign-out / sign-in round trip (Firebase auth production-verified 2026-12-02).

### Live badge removal (2026-12-03)

The "Live" status badge next to every feature page heading was removed at the user's request (commit `3f2e6d7`, bundle `index-DBco3qR5.js`, matching the local build hash). Fourteen `badgeLabel="Live"` props were dropped across the eight feature pages (`/dashboard`, `/recipes`, `/recipes/:id/edit`, `/budget`, `/nutrition`, `/meal-planner`, `/student-mode`, `/cook`); the `PageHeader` badge prop itself is kept because the (currently unused) placeholder components still use it. No tests referenced the badge (556 tests / 52 suites; typecheck, lint and build pass).

Production verification: done (2026-12-03). A live scan of all seven feature pages confirmed no "Live" text or header badge remains anywhere (dashboard and nutrition have zero badges; the badges still present on recipes, budget, meal planner, student mode and cook are content badges — "38 saved", allergen counts, library badges). Page headings and descriptions are unchanged and zero console errors on every page visited; no data was written.

### Upcoming meals removal and cook-session hint trim (2026-12-03)

Two user-requested UI changes (commits `3d07aee` and `579a66e`, bundle `index-Dcv_Tcsb.js`, matching a clean build of the committed tree): the dashboard's "Upcoming meals" card was removed entirely (title, description, meal grid and empty state; the `upcomingMeals` memo stays because the hero-band image still uses it, and the now-unused `MEAL_SLOT_LABELS` import was dropped), and the guided-mode step hint was trimmed to "One step at a time. Next completes the step." (the arrow-key sentence is gone; keyboard navigation itself is unchanged and still covered by tests).

The first push of `3d07aee` failed on Cloudflare: the committed `cook-session.tsx` accidentally carried a single line of concurrent in-progress work (`imageUrl={recipe.imageUrl}`) whose dependencies were not yet committed, so the deployment typecheck failed. Commit `579a66e` dropped that one line from the committed tree via index plumbing without touching the in-progress working files; the committed tree was then verified in a throwaway git worktree (typecheck and build pass, 577 tests / 53 suites in the main tree) and deployed successfully.

Production verification: done (2026-12-03, after `579a66e`). The live dashboard no longer shows any "Upcoming meals" section while "Weekly spending" and "Quick shortcuts" render unchanged; the guided cook session shows the trimmed hint and no arrow-key sentence. Zero console errors on both pages; no data was written.

### Day-pill unification and red budget delete (2026-12-04)

Two user-requested style changes (commit `9c05771`, bundle `index-0-nQhpcT.js`, matching a clean build of the committed tree): the meal-planner's "today" day pill no longer renders in chilli red — all seven weekday pills now use the same `bg-primary-50 text-primary-900` styling (the `isToday` check, its `localIsoDate` helper and the now-unused `cn` import were removed), and the budget page's expense "Delete" icon button is now red (`text-danger hover:bg-danger-bg`, the same destructive styling as the recipes' Remove button). No functional changes; 558 tests / 52 suites in the working tree at commit time (the count reflects concurrent in-progress work), typecheck, lint and build pass, and the committed tree was verified in a throwaway git worktree.

Production verification: done (2026-12-04). On the live `/meal-planner` all seven day pills (Monday through Sunday, including today's Friday) carry the identical primary styling with no chilli pill remaining; on `/budget` the "Delete" button carries `text-danger hover:bg-danger-bg`. Zero console errors on both pages; no data was written.

### Today-pill restoration (2026-12-04)

At the user's request the red "today" day pill was restored one day after its removal (commit `107b6ba`, file restored byte-for-byte from the pre-removal commit `00192c3`): the current weekday renders in `bg-chilli-600 text-white` while all other days keep the `bg-primary-50 text-primary-900` styling. No functional changes; typecheck and the full suite pass. Production verification: done (2026-12-04) — on the live `/meal-planner` Friday (the current day) renders as the only red pill and the other six days carry the primary styling; zero console errors.

### Bold Malaysian food-tech UI refresh for the seven internal pages (2026-12-03)

The seven internal app pages (dashboard, recipe generator incl. the editor page, budget planner, nutrition tracker, meal planner, student mode and Cook With Me) plus the app shell were restyled to the user's approved "Bold Modern Malaysian Food-Tech" reference design, while the public homepage, login and signup pages keep their original editorial design byte-for-byte (they render through `PublicLayout`, which was not touched). All changes are strictly presentational: every feature's logic, services, persistence, labels, aria attributes, honest empty/error states and test-visible behaviour are unchanged (556 tests / 52 suites, typecheck, lint and build all pass).

- **New additive design tokens** (`tailwind.config.ts`, documented in DESIGN_SYSTEM §5.2): `chilli-600/700` (vibrant red `#D02F2C` primary actions and active states), `chilli-500/50/100`, `turmeric-300/400/500/600` (warm yellow/orange decorative shapes and chart accents) and `mango`. No existing token was changed, so the landing page is untouched. A new `Button` variant `chilli` (rounded red pill) is additive; the default green variant is unchanged.
- **App shell** (`AppShell`/`AppSidebar`/`AppHeader`): the sidebar is now a deep forest-green rail (`bg-forest`) with a turmeric leaf badge, white navigation labels and a red `chilli-600` active page pill; the mobile drawer shares the same dark design; a new compact bottom tab bar (`MobileTabBar`) gives phones a Dashboard/Recipes/Planner/Nutrition/More navigation with a red active indicator (the full drawer remains reachable via More); the Ask BiteWise floating button sits above the tab bar on mobile. The sticky-sidebar and drawer tests still pass unchanged.
- **Real food photography**: 18 genuine Wikimedia Commons photographs of Malaysian and Southeast Asian dishes (nasi lemak, Hainanese chicken rice, nasi goreng kampung, mee goreng mamak, maggi goreng, a sardine rice dish, ayam masak merah, ayam kicap, ayam goreng kunyit, roti canai with teh tarik, chicken curry, kangkung stir-fry, sayur lodeh, telur dadar, mee soup, tahu goreng, beehoon, a Malaysian table spread) live in `public/images/food/` with per-file author and license credits in `CREDITS.md`. A new `FoodImage` component (`src/components/common/food-image.tsx` + `src/lib/food-images.ts`) keyword-matches recipe names to the photographs with a generic table-spread fallback; images are local (no hotlinking), lazy-loaded except above-the-fold heroes, and never AI-generated. The photographs are representative of the dish type and are never presented as pictures of the user's own cooking.
- **Shared page header**: a new `AppHeroHeader` renders the bold reference-style headers (red eyebrow pill, large display heading, warm yellow/orange decorative shapes) on all seven pages and the recipe editor, keeping each page's exact previous title and description text (the title remains the page's single h1).
- **Per page**: the dashboard gained a time-of-day greeting hero band with a real photo and quick stat chips, an SVG circular calorie indicator with red macro bars and recoloured charts; the recipe generator/result/saved lists show food photography and a red Generate button; the budget planner became a grocery-themed page (big red remaining figure, status-coloured progress bar, brand-palette category donut, shopping-list restyle); the nutrition tracker gained the SVG calorie ring, macro bars and a 14-day calorie bar chart; the meal planner's fixed-width grid became responsive stacked day cards with photo meal cards and pill controls; student mode gained bold preset pills, an equipment icon-chip grid and photo suggestion cards with price-per-serving pills; Cook With Me gained photo cards and a photo hero band with pill tabs and a red step-progress bar.
- **Deliberately not implemented from the mockup**: the reference's header search bar and notification bell (BiteWise has no search-across-pages or notification feature, and the project's honesty rules forbid non-functional placeholder controls); the photographs are representative rather than exact user-dish photos for the same honesty reason.

Local verification: 556 tests / 52 suites, typecheck, lint (0 errors) and build all pass; browser verification on the dev server found zero console errors and zero broken images on `/dashboard`, `/recipes`, `/budget`, `/nutrition`, `/meal-planner`, `/student-mode`, `/cook`, a cook session (verified with a temporary guest recipe, removed afterwards) and the unchanged homepage; the desktop sidebar's computed styles confirm the forest-green rail (`rgb(23,63,46)`) and red active pill (`rgb(208,47,44)`), and the mobile viewport (912 px) shows the bottom tab bar with the red active state.

### Professional food-photography upgrade (2026-12-04)

Sixteen of the eighteen dish photographs in `public/images/food/` were replaced with curated, professionally photographed stock images (Pexels, 1200 px, `object-cover` ready), selected per dish against the user's quality bar: real cooked-dish close-ups with clean compositions, appetising colours and good lighting, no restaurant-table clutter, no people or hands in frame, no AI-generated or illustrative images. The two strongest originals (telur dadar, mee soup) were kept. File names were preserved so the `food-images.ts` recipe-to-photo registry is unchanged apart from two matcher/comment touch-ups; `CREDITS.md` was rewritten with per-file photo URL, author and license (Pexels License; the two retained Wikimedia files keep their original attribution).

- Each image was individually inspected before selection, and several candidate IDs were rejected during inspection (a temple photo returned for a "bee hoon" search, fried tofu returned for "fried chicken", a busy communal-table laksa, an ayam penyet for ayam masak merah, and others with hands, phones or market/stall backgrounds).
- `FoodImage` gained a graceful `onError` fallback to the generic dish photograph, so a missing file can never leave a broken image icon. No business logic, persistence or copy changed.
- The meehoon matcher now also catches "meehoon"/"mee hoon" spellings (previously only "bee hoon"/"bihun"/"vermicelli"), so "Meehoon Goreng" recipes get the vermicelli photograph instead of the generic fallback.

Local verification: 556 tests / 52 suites, typecheck, lint and build all pass. Browser verification on the dev server (seeded guest session with all 16 dish recipes, a current-week meal plan, food logs, a budget and a default student profile) confirmed every rendered photograph loads (naturalWidth 1200/960) and maps to the correct dish on all seven pages: the recipes grid (16 cards), the dashboard hero and all six upcoming-meal thumbnails, the meal-planner day cards, the Cook With Me index and a guided session hero, the budget summary photo strip, the nutrition log-a-recipe reference photo and the student-mode suggestion cards. The public homepage and auth pages were untouched.

Production verification: done (2026-12-04) after the deployment of commit `8083370` (bundle `index-DaP2hxOd.js`). All 18 photographs under `/images/food/` were byte-compared against the committed files (all 18 MATCH, e.g. `sambal-sardin.jpg` 188195 bytes); the deployed bundle contains the meehoon matcher and the `onError` image fallback; `/api/health` returns `ok`.

### Recipe photography removal (2026-12-04)

User decision: recipe and meal cards now carry **no photographs at all**; the only remaining food image is the static dashboard hero. Everything else related to recipe imagery was deleted:

- The `FoodImage` component (`src/components/common/food-image.tsx`) and the local dish photo library (`src/lib/food-images.ts`) were deleted; the seventeen dish photographs in `public/images/food/` were removed and the generic table-spread photograph was kept as `public/images/dashboard-hero.jpg`, now rendered as a plain `<img>` on the dashboard (the now-orphaned `upcomingMeals` memo, `UpcomingMeal` type, `SLOT_ORDER` and `SERVINGS_SUFFIX` helpers were dropped from the dashboard page).
- The `imageUrl` field was removed end-to-end: `GeneratedRecipe` in `shared/types.ts`, the client Zod schemas (`recipe-api.ts`, `meal-plan-api.ts`), the storable `RecipeRecord`/`GuestRecipe`/`RecipeDocument` types and every mapping in `recipe-store.ts` (including the `sanitiseImageUrl` guard), and the Student Survival suggestion view. The unused `imageQuery` photo-hint prompt instructions and schema entries were also dropped from `shared/gemini.ts` and `shared/groq.ts` (reverted to their committed state). Previously persisted records that still contain an `imageUrl` key keep working — Zod strips unknown keys and the store no longer copies the field.
- Image blocks were removed from the recipe result, saved-recipes list, meal-planner day cards, Cook With Me index and session hero, nutrition log-a-recipe preview, student-mode suggestion cards and the budget summary photo strip (its `foodStripRecipeNames` memo went with it). The welcome/landing page's four lifestyle photographs and decorative ingredient SVGs are untouched, as is the dashboard hero.
- Docs updated: `API_SPEC.md` (no `imageUrl` in responses), `DESIGN_SYSTEM.md`, `DEPLOY_GUIDE.md` and `public/images/CREDITS.md` (now covers only the dashboard hero, which is a Pexels photograph by Kent Ng; the four welcome-page lifestyle photographs still need their sources documented before any public commercial launch).

Local verification: typecheck, lint and the full test suite pass (the two shared generation tests now assert that no photo provider is ever called; the removed photograph-resolution test expectations were dropped with the feature).

---

### Library expansion to 1300 recipes — 100 per cuisine (2026-12-05)

User request: grow the fallback library to 100 recipes for every offered cuisine, with mixed equipment-tag categories, and make sure each cuisine includes its traditional foods.

1. **799 new hand-authored recipes across 20 new files** in `shared/fallback-library/`, one or two per cuisine (`<cuisine>-traditional.ts` for the classics, `<cuisine>-everyday.ts` for simpler home cooking). Every cuisine now has **exactly 100 recipes** (905 stove, 69 oven-only, 62 air-fryer-only, 50 microwave-only, 46 rice-cooker-only, 43 pressure-cooker-only, 15 electric-kettle-only, 52 genuinely no-cook `[]`, and 59 multi-appliance combos such as `['stove','oven']`), enforced by a new library test.
2. **Traditional dishes are the backbone of the expansion**: West African groundnut stew and jollof side-dishes, Ethiopian doro wat and misir wat, Egyptian koshari, Moroccan harira and tagines, South African bobotie, chakalaka and melktert; nasi lemak, ayam percik and laksa for Malay; Hainanese chicken rice, asam laksa and Nyonya pongteh for Malaysian; butter chicken, biryani and samosa for Indian; congee, jiaozi and claypot rice for Chinese; tom yum, khao soi and som tam-style salads for Thai; kabsa, maqluba and mujadara for Middle Eastern; oyakodon, nikujaga and kare for Japanese; bibimbap, bulgogi and kimchi jjigae for Korean; mujadara-adjacent lentils and manakish for the Middle East; birria-style, tamales and mole-style sauce for Mexican; cottage pie, rarebit and bubble and squeak for Western. Where a classic ingredient is not in the 75-item trusted catalogue, the recipe is named honestly as a simplified or "style" variant (the existing library convention, e.g. "Simplified Beef Rendang").
3. **All invariants held**: catalogue-only ingredients, correct units, diet-tag consistency (vegetarian/vegan/halal), 3+ steps, 5–120 minutes, unique ids (`fallback-<cuisine>2-<slug>`), no em-dashes, every recipe explicitly equipment-tagged with single-appliance counts for every non-stove appliance well above ten, and one-pot tags on 170+ recipes. The library-invariant test now asserts the 1300-recipe composition and exactly 100 recipes per cuisine; 559 tests / 52 suites pass.

Production verification: done (2026-12-05). The deployed site serves bundle `index-Cg9GDLUE.js`, byte-identical to the verified build of the committed tree (typecheck, lint, the full suite and the build were re-run in a throwaway git worktree of the commit; one first-run timing flake in `shared-meal-plan-generation.test.ts` passed on both re-runs and in the main tree). All 799 new recipe ids are present in the served production JavaScript (spot-counts: 70 `fallback-thai2-*`, 87 `fallback-african2-*`, 80 `fallback-mideast2-*`, 799 total across the 13 new id prefixes). The dashboard and Student Survival Mode (the library-consuming page) render with zero console errors, suggestions load and the "Regenerate suggestions" rotation works; the visible suggestion cards come from the user's saved recipes, which rank ahead of library recipes by design. The data-level bundle check above is the evidence that the expanded library is live; the serving paths (fallback selection and library ranking) are exercised by the test suite.

---

### Recipe generator: specific dish + multiple AI suggestions (2026-12-05)

User request: an optional input for "the name of the specific recipe the user intends to cook using the ingredients they entered" (for users who do not want a random AI recipe), and multiple suggested recipes per generate, each with a View button opening the full details with all the same buttons as before, plus a set-level regenerate.

1. **Optional specific dish (`dishName`).** The generator form gained a "Specific dish (optional)" text input (1–80 characters, conservative charset, blank means any dish). It travels through the client request, the server Zod schema (`shared/request-schema.ts`) and into both AI prompts, which steer every suggested recipe toward that exact dish. On the fallback path the library is filtered by title match (`filterFallbackPoolByDishName`, AND over the meaningful words with prefix tolerance); when nothing matches, the request relaxes to the full library with an honest per-recipe warning that no library recipe matched the dish.
2. **Multiple suggestions (`recipeCount`).** A new "Recipe suggestions" select offers 2, 3 or 4 choices (default 3; the API accepts 1–4 and defaults to 1 for pre-existing clients). One AI call asks for N distinct recipes: the Gemini prompt and response schema (and the Groq system prompt, now on a `{"recipes": [...]}` contract with a generous `max_tokens`) request a batch; each returned recipe passes the deterministic safety review individually; AI recipes that pass fill the front of the list, deduplicated by name, and the 1300-recipe library tops up any unfilled slots with per-suggestion `source` labels, so the user always receives the full count whenever safe recipes exist. A model answering with a bare single recipe object is normalised instead of rejected.
3. **New response shape.** `POST /api/recipes/generate` now returns `{ suggestions: [{ recipe, source }], generatedAt }`. The old top-level `recipe`/`source` pair is gone; the client and server deploy together, and the client re-validates the new shape with Zod before display.
4. **UI.** The generator page renders a suggestion grid (`recipe-suggestions.tsx`): compact cards with name, cuisine, total time, kcal, cost per serving, a View button (the viewed card is highlighted) and a Saved badge. The first suggestion is auto-viewed in the existing detail component, which keeps every button (Save recipe, Regenerate, Add to meal planner, Start Cook With Me) acting on the viewed suggestion. The grid header has "Regenerate suggestions" for the whole set (fresh seed); the detail "Regenerate" replaces only the viewed suggestion in place (a request with `recipeCount: 1` and a fresh seed, spliced into its slot). The custom-allergy warning is appended to every suggestion; the AI-timeout hint only to fallback-filled ones.

34 new Vitest cases cover the request schema (dish-name charset/trim/length, recipeCount bounds and the backward-compatible default), the Gemini batch parsing (wrapper, bare-object normalisation, over-count cap, per-recipe review and name dedupe), the mixed AI/library top-up with per-suggestion sources and no duplicates, the seed rotation of fallback top-ups, dish-name prompt steering and the honest no-library-match warning, the Groq batch contract and `max_tokens`, the client request/response mapping (dish name omitted when blank, seed and count sent, empty/malformed suggestion lists rejected), the new form controls and the suggestion grid (cards, View selection, set-level regenerate, Saved badge). 593 tests / 53 suites; typecheck, lint and build pass.

Production verification: done (2026-12-05) after the deployment of commit `c85cb11`. The deployed site serves bundle `index-DVc1LFHs.js`, byte-identical to the verified build of the committed tree (typecheck, lint, the full 593-test suite and the build were re-run in a throwaway git worktree before the push). Signed in with the Firebase test account on the live `/recipes` page: the form shows the "Specific dish (optional)" input and the "Recipe suggestions" select (2/3/4 choices, default 3). A live generation with ingredients egg + white rice, dish "nasi lemak" and 3 choices made one real Gemini call and returned the new response shape: three distinct suggestions, all `source: "gemini"` ("Traditional Nasi Lemak for Two", "Quick Rice Cooker Nasi Lemak", "Crispy Pan Fried Nasi Lemak Rice Cakes"), with app-computed nutrition (462/462/524 kcal) and costs. The suggestion grid rendered 3 cards with the "3 choices" badge; the first card was auto-viewed ("Viewing") and the detail view below showed the full recipe with all four action buttons. Clicking "View recipe" on the second card switched the detail view and moved the Viewing highlight. The detail "Regenerate" replaced exactly the viewed slot in place (the other two cards were unchanged); the header "Regenerate suggestions" replaced the whole set with three fresh variants (three API calls total across the session). "Save recipe" persisted the viewed suggestion (Saved badge on its grid card, entry in the saved list); the verification recipe was removed afterwards, restoring the saved list to its pre-verification 38 recipes. Zero console errors throughout. All three live generations returned all-Gemini suggestions because the AI chain was healthy; the mixed AI/library top-up, the fallback title match with its honest "no library recipe matched" warning, the 422 path and the request validation are exercised deterministically by the test suite rather than this live check. Operational note: pointer clicks on the Generate/View buttons intermittently missed on the narrow in-app browser viewport (the accessibility-tree clicks resolved to no node), so those buttons were pressed programmatically via DOM click during verification.

---

### Ingredient hierarchy steering, suggestion variety, custom count and the 6500-recipe library (2026-12-05)

1. **Ingredient hierarchy (`shared/ingredient-roles.ts`).** Every ingredient the user enters (catalogue name or free text) is classified into a fixed six-tier cooking hierarchy: 1. centerpiece proteins (meat, fish, egg, tofu, tempeh, legumes), 2. base and structural staples (rice, noodles, bread, flour, potatoes, bulk vegetables), 3. cooking fats and liquids (oils, butter, coconut milk, milk, water), 4. aromatics (onion, garlic, ginger, chilies, tomato, lemongrass), 5. seasonings and condiments (salt, sugar, sauces, pastes, vinegar, citrus), 6. herbs, spices and garnishes. The classification is deterministic — exact catalogue mapping (id or alias) with keyword heuristics for free text — and pure, so both the Functions layer and tests use it.
2. **Main-ingredient steering in the AI prompts.** The Gemini and Groq prompts now list the user's ingredients grouped into the hierarchy tiers and impose explicit rules: anchor each recipe on ONE tier-1 centerpiece protein; the other tiers exist to support it; the model does NOT need to use every entered ingredient (pick the combination that makes the best dish, ignore the rest); vary the dish format across the set (at most one fried-rice or rice-bowl format); and, when no cuisine was chosen, return a mix of different cuisines rather than several recipes of the same one.
3. **Deterministic library steering.** The fallback top-up applies the same intent without an AI: `selectFallbackRecipe` gained a softest `preferredIngredients` tier that prefers library recipes containing the user's tier-1 centerpiece (canonicalised catalogue names; silently skipped when nothing matches, always below the hard allergen/diet/equipment constraints and the soft cuisine/time constraints). The orchestrator's fill loop additionally rotates cuisines across the set when cuisine is "any" and allows at most one fried-rice/rice-bowl format per set (`isRiceDishFormat`); a named specific dish outranks all variety steering, so every suggestion stays the requested dish.
4. **Custom suggestion count.** `RECIPE_COUNT_MAX` rose from 4 to 10 (registries; the server Zod schema, the Gemini/Groq batch caps and the form validation all derive from it). The generator form's "Recipe suggestions" select gained a "Custom number" option that reveals a number input validated to a whole number from 1 to 10; the Groq completion budget rose to `max_tokens` 8000 so ten-recipe JSON replies are not truncated.
5. **Library expansion to 500 recipes per cuisine.** 5200 new hand-authored recipes across 52 new files in `shared/fallback-library/` (traditional and everyday sets for every offered cuisine) top every cuisine up from 100 to exactly 500 — 6500 total. Every new recipe is a proper named traditional or everyday dish of its cuisine (the point of the expansion: users meet the real foods of each cuisine, not dishes with a light cuisine touch), authored against the same invariants the suite enforces: catalogue-only ingredients, valid units, diet-tag consistency (vegetarian/vegan/halal), 4+ ingredients, 3+ steps, 5–120 minutes, unique ids and titles, ASCII-only copy with no em-dashes, and explicit honest equipment tags.

New Vitest coverage: the ingredient-role module (all six tiers, alias resolution, free-text heuristics, condiment-vs-protein disambiguation, grouping order, centerpiece canonicalisation), the hierarchy and variety text in the Gemini and Groq prompts, the orchestrator's cuisine rotation for "any", repeated cuisines when a cuisine is pinned, the at-most-one-rice-format rule, the dish-name override of variety steering, the centerpiece preference in the library fill, the custom-count fill of ten suggestions, the 1–10 request-schema bounds, and the form's custom-count input (valid submission, out-of-range rejection, show/hide on option change). The library-invariant suite now asserts the 6500-recipe composition and exactly 500 per cuisine.

Production verification: done (2026-12-05) after the deployment of commit `0f3272c` (main bundle `index-HonUTF9z.js`; the library now ships as the on-demand `student-mode-page-Dads_DwV.js` chunk, so the main bundle fell from 9.4 MB to 1.9 MB). On the live `/recipes` page with the signed-in test account: the suggestion-count select offers the new "Custom number" option, which reveals a "How many suggestions?" input. A real generation with six ingredients spanning the hierarchy tiers (chicken breast as the tier-1 centerpiece, plus white rice, butter, garlic, onion and soy sauce), cuisine "Any cuisine", a 60-minute cap and a custom count of 5 returned five distinct Gemini suggestions in 6.7 seconds, every one anchored on the chicken centerpiece and each using only a subset of the entered ingredients, with five different cuisines across the set (Japanese, Chinese, American, Vietnamese, French) and no fried-rice or rice-bowl format among them; nutrition, allergens and warnings were app-computed on every suggestion. The deployed library chunk contains the new expansion recipe ids (spot-checked `fallback-indonesian5-`, `fallback-mideast6-`, `fallback-western4-` and `fallback-african3-`). Zero console errors, no em-dashes in the served copy, and the saved-recipe list was unchanged at 38 recipes after the check (nothing was saved).

---

## Remaining configuration requirements

1. ~~Publish Firestore Security Rules~~ — done (2026-12-02), including the Phase 4 `users/{uid}/groceryPrices` rule; signed-in price-override persistence verified in production. ~~**New for Phase 6 A:** the `users/{uid}/studentProfile/profile` rule has been added to `firestore.rules` and must be published in the Firebase Console (same process as `groceryPrices`) before signed-in student profile persistence works; guest mode is unaffected.~~ **Resolved (bug hunt 2026-12-03):** the student profile now lives at `users/{uid}/profile/student` inside the Phase 1 profile subcollection, which the published rules already permit — no rules publish is needed, and the redundant `studentProfile` block was removed from `firestore.rules`.
2. ~~Verify the real Gemini generation on production~~ — done (2026-12-02).
3. ~~Deploy the Phase 4 build to Cloudflare Pages and verify meal-plan generation and price overrides in production~~ — done (2026-12-02).
4. Replace remaining placeholders with real feature logic only in approved later phases.

---

## Documentation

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

No credentials, real user data, fake charts or completed feature claims are included in this foundation.
