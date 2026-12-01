# BiteWise

**Eat Smart. Spend Less.**

BiteWise is a budget-aware meal planning and nutrition web application designed to turn ingredients people already have into affordable meals, plan a seven-day week, build grocery lists, record actual spending and monitor nutrition estimates in one connected place.

> **Current status:** Phase 2 is implemented. Firebase Authentication (email/password + Google), guest mode with localStorage, Firestore service layer, Firestore Security Rules, protected routes and Vitest tests are all working. The app is deployed to Cloudflare Pages at `https://bitewise-7v0.pages.dev`. Phase 1 editorial landing page and app shell are also complete. Gemini API, Cloudflare Functions and feature business logic remain for Phase 3+.

---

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
| Firestore Security Rules | Written, not yet deployed |
| Firestore indexes configuration | Written, not yet deployed |
| Vitest test setup | Implemented |
| Guest storage tests | 17 tests passing |
| Firebase auth smoke tests (real account) | Not yet verified in production |
| Guest-to-account migration (real data) | Not yet verified in production |

### Phase 3+ — Remaining

| Area | Status |
|---|---|
| Gemini API recipe generation | Planned |
| Cloudflare Pages Functions | Planned |
| Feature business logic (recipes, budget, nutrition, meal planner) | Planned |
| Recharts dashboard | Planned |
| Playwright browser tests | Planned |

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
| Authentication and database | Firebase Authentication and Cloud Firestore — planned |
| Backend | Root-level Cloudflare Pages Functions — planned |
| Hosting | Cloudflare Pages, free `pages.dev` domain — planned |

No paid services are configured.

---

## Application routes

All routes render from a single SPA. The built `dist/_redirects` file provides the Cloudflare Pages SPA fallback.

| Route | Page | Status |
|---|---|---|
| `/` | Welcome page | Foundation implemented |
| `/login` | Login placeholder | Foundation implemented |
| `/signup` | Signup placeholder | Foundation implemented |
| `/dashboard` | Progress dashboard placeholder | Foundation implemented |
| `/recipes` | AI Recipe Generator placeholder | Foundation implemented |
| `/budget` | Smart Budget Planner placeholder | Foundation implemented |
| `/nutrition` | Nutrition Tracker placeholder | Foundation implemented |
| `/meal-planner` | Weekly Meal Planner placeholder | Foundation implemented |
| `/student-mode` | Student Survival Mode placeholder | Foundation implemented |
| `/cook` | Cook With Me placeholder index | Foundation implemented |
| `/cook/:recipeId` | Cook With Me session placeholder | Foundation implemented |
| `*` | Not found page | Foundation implemented |

The `/cook` index is an additional foundation-only route that lets the sidebar reach Cook With Me without inventing a recipe ID. The confirmed `/cook/:recipeId` route remains available.

---

## Project structure

```text
SmartBite/
├── public/
│   ├── _redirects                 # Cloudflare Pages SPA fallback
│   └── favicon.svg
├── src/
│   ├── app/
│   │   ├── navigation.ts          # Central navigation and page metadata
│   │   ├── not-found-page.tsx
│   │   └── routes.ts              # Single source of truth for routes
│   ├── components/
│   │   ├── common/                # PageHeader, FeaturePlaceholder, AuthPlaceholder
│   │   ├── layout/                # AppShell, AppSidebar, AppHeader, PublicLayout
│   │   └── ui/                    # shadcn/ui primitives
│   ├── features/                  # Route-level placeholder pages
│   ├── hooks/
│   ├── lib/                       # cn helper and brand constants
│   └── types/
├── shared/
│   ├── catalogues/
│   ├── lib/
│   └── types/
├── functions/
│   └── api/                       # Reserved for Cloudflare Pages Functions
├── tests/
├── .env.example
├── .dev.vars.example
├── .gitignore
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

---

## Getting started

Requirements: Node.js 20.19+ or a compatible supported version and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Environment files are optional for this phase because no external services are initialised. Copy `.dev.vars.example` to `.dev.vars` only when developing Cloudflare Functions locally.

### npm scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Run TypeScript checks with no emit |
| `npm run lint` | Run ESLint |
| `npm run build` | Type-check then create a production build in `dist` |
| `npm run preview` | Preview the production build locally |

### Design tokens

Brand colours, typography, radii and shadows are centralised in `tailwind.config.ts`. shadcn/ui semantic CSS variables live in `src/index.css`. Both follow `docs/DESIGN_SYSTEM.md`. Do not create feature-specific colours.

---

## Cloudflare Pages compatibility

```text
Build command:    npm run build
Output directory: dist
Functions path:   /functions at repository root
SPA fallback:     public/_redirects → /* /index.html 200
```

`wrangler.toml` declares `pages_build_output_dir = "dist"` for local Pages tooling. No deployment has been performed and no live URL exists.

Rollup is declared as the WASM build (`@rollup/wasm-node`) because this development machine's Application Control policy blocks native Node addons. This keeps `npm run build` working without changing application behaviour.

---

## Environment variables

Frontend variables in `.env.example` are public by design because Vite injects them into browser builds:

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
```

Rules:

- Never put `GEMINI_API_KEY` in a `VITE_` variable or a frontend file.
- Never commit `.env.local`, `.dev.vars`, tokens or service account keys.
- Configure production secrets in Cloudflare, not in the repository.
- Firebase web config is public; Firestore Security Rules will enforce access control.

---

## Verification results

Executed on 2026-12-01 in this repository.

| Check | Result | Evidence |
|---|---|---|
| `npm install` | Verified | Dependencies installed; final audit reported 0 vulnerabilities |
| `npm run typecheck` | Verified | No TypeScript errors |
| `npm run lint` | Verified | No ESLint errors or warnings |
| `npm run build` | Verified | Vite build completed; `dist/index.html` created |
| `dist/_redirects` | Verified | Contains `/* /index.html 200` |
| Direct route loads | Verified | Preview server returned HTTP 200 for every confirmed route, `/cook/:recipeId` and the not-found route |

No automated tests were added or run in this phase. Firebase, Gemini, Cloudflare Functions and deployment were not exercised because they are not configured.

---

## Remaining configuration requirements

Before later phases can implement features:

1. Create a Firebase Spark project and add real public web config to `.env.local`.
2. Enable Email/Password and Google authentication providers in Firebase.
3. Publish Firestore Security Rules under `users/{uid}` with UID ownership checks.
4. Create the root-level Cloudflare Pages Functions and configure `GEMINI_API_KEY` as an encrypted Cloudflare secret.
5. Set `GEMINI_MODEL_NAME` in Cloudflare environment settings.
6. Connect the GitHub repository to Cloudflare Pages with build command `npm run build` and output directory `dist`.
7. Add automated tests before reporting feature-level verification.
8. Replace placeholders with real feature logic only in approved later phases.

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
