# BiteWise

**Eat Smart. Spend Less.**

BiteWise is an AI-powered budget meal planner and nutrition management web application. It helps users decide what to cook using ingredients they already have, plan meals within a budget, manage grocery spending and track nutrition in one connected application.

This repository is currently in the documentation-first stage. The application itself has not been implemented yet.

## Current status

| Area | Status |
|---|---|
| Repository and Git history | Implemented |
| Product documentation | Implemented |
| Frontend application | Planned |
| Firebase Authentication | Planned, not configured |
| Cloud Firestore schema and rules | Planned, not published |
| Cloudflare API endpoints | Planned, not implemented |
| Gemini integration | Planned, not configured |
| Deployment | Planned, not deployed |
| Tests | Planned, not run |

No live demo URL exists yet. No credentials are included in this repository.

See [docs/README.md](./docs/README.md) for the documentation index and status legend.

## The problem BiteWise solves

Many students and young adults struggle to:

- Decide what to cook with ingredients already available.
- Eat affordably while meeting nutrition goals.
- Manage weekly and monthly grocery expenses.
- Plan meals for a seven-day week.
- Understand calorie and macronutrient intake.
- Reduce unnecessary purchases and food waste.
- Cook simple meals with limited time and equipment.

BiteWise combines the answers into one connected workflow: recipes inform meal plans, meal plans generate grocery lists, grocery lists feed budgets, eaten meals feed nutrition tracking and all modules inform the dashboard.

## Confirmed features

All product features below are **Planned**.

1. **AI Recipe Generator** — ingredient-based recipe generation with allergies, diet, cuisine, goal, time and serving filters.
2. **Smart Budget Planner** — daily/weekly/monthly budgets, grocery estimates, remaining budget and actual spending.
3. **Nutrition Tracker** — calorie and macro targets, manual food logs and food logging from confirmed eaten meals.
4. **Weekly Meal Planner** — seven-day calendar with breakfast, lunch, dinner and snack slots.
5. **Student Survival Mode** — affordable beginner-friendly meals, equipment filters and batch/one-pot suggestions.
6. **Cook With Me** — step-by-step cooking checklist, timer, progress and completion.
7. **Complete Progress Dashboard** — aggregated budget, meal, nutrition and spending overview.

Guest mode and registered-user accounts are also planned:

- Guests use versioned browser localStorage.
- Registered users use Firebase Authentication and Cloud Firestore.
- Guest data can be imported into an account only with explicit permission and verified migration.

## Confirmed technology stack

| Layer | Technology |
|---|---|
| Frontend | TypeScript, React, Vite |
| Styling and UI | Tailwind CSS, shadcn/ui |
| Routing and forms | React Router, React Hook Form, Zod |
| Charts and icons | Recharts, Lucide React |
| Authentication | Firebase Authentication, email/password and Google |
| Database | Cloud Firestore with UID ownership rules |
| Backend | Cloudflare Pages Functions with TypeScript |
| AI | Gemini API with built-in fallback recipe dataset |
| Nutrition references | MyFCD and USDA FoodData Central where useful |
| Grocery prices | Manually maintained seed catalogue and user-entered prices |
| Hosting | Cloudflare Pages, free `pages.dev` domain |
| Source control | GitHub |

## Architecture overview

The browser application uses one of two data paths:

- Guest path: React app → localStorage.
- Registered path: React app → Firebase Authentication → Cloud Firestore.

AI requests go to Cloudflare Pages Functions, which protect the Gemini key, validate input, call Gemini, apply deterministic allergy checks, use fallback recipes when needed and return structured JSON. Budget, nutrition, cost, timers and dashboard calculations are performed by application code.

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the full architecture.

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

## Planned setup

Setup instructions are documented but not yet runnable because source files and dependencies do not exist.

Once implementation begins:

1. Install dependencies with `npm install`.
2. Copy `.env.example` to a local environment file.
3. Add public Firebase web configuration only.
4. Start the development server using the project script.
5. Configure Firebase Authentication and Firestore.
6. Configure Gemini model name and Cloudflare secret `GEMINI_API_KEY`.
7. Run tests, type checks and `npm run build`.

No private key, Gemini key, service account or token should ever be added to this repository.

## Planned commands

These commands are planned for the future `package.json` and have not been executed yet:

| Command | Purpose |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start Vite development server |
| `npm run build` | Create production build in `dist` |
| `npm run typecheck` | Run TypeScript checks |
| `npm test` | Run unit/component tests |

## Deployment

Deployment is planned through Cloudflare Pages:

- Build command: `npm run build`
- Output directory: `dist`
- Functions directory: root-level `/functions`
- Domain: free `pages.dev` subdomain

No deployment has been performed and no URL should be assumed. See [docs/DEPLOY_GUIDE.md](./docs/DEPLOY_GUIDE.md).

## Repository naming note

The repository and local folder are currently named **SmartBite**, while the product is **BiteWise**. The documentation keeps the existing Git repository to avoid unnecessary renaming and uses BiteWise as the application brand. Confirm before renaming the GitHub repository.

## Development rules

Future implementation must follow:

- Phase-by-phase delivery.
- No invented credentials or test results.
- No paid services without approval.
- No changes to confirmed stack, features or architecture without approval.
- Documentation updates after each phase.
- Security and data integrity checks before demo/deployment.

See [docs/AI_AGENT_RULES.md](./docs/AI_AGENT_RULES.md).
