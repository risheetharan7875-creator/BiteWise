# BiteWise Documentation Index

Last reviewed: 2026-12-03  
Repository snapshot reviewed: `main` at the 2026-12-03 natural-copy and mobile-drawer pass (Phases 1–6 plus the guest-to-account migration, the 2026-12-03 UX expansion and the equipment-completeness / UI-cleanup pass, pushed and production-verified)  
Product: **BiteWise — Eat Smart. Spend Less.**

This directory is the authoritative documentation space for BiteWise. It translates the BiteWise Master Prompt into actionable product, architecture, API, database, security, testing and deployment documentation.

## Status legend

Use these labels consistently in every document.

| Label | Meaning |
|---|---|
| **Confirmed** | Locked by the Master Prompt or explicit user decision. Not necessarily implemented. |
| **Adopted proposal** | A practical implementation choice made in documentation but not explicitly locked by the user. |
| **Implemented** | Verified to exist in the repository and, where relevant, successfully tested. |
| **Partially implemented** | Some files, configuration or behaviour exists, but the capability is incomplete. |
| **Planned** | Intended for a later development phase. Not present in the repository yet. |
| **Deferred** | Deliberately postponed beyond the hackathon MVP. |
| **Not implemented** | Absent from the repository at the time of review. |

## Current repository state

At the time of the 2026-12-03 natural-copy and mobile-drawer pass:

- **Implemented**: React + Vite + TypeScript application, editorial landing page, Firebase Authentication (email/password + Google), guest mode with versioned localStorage, guest-to-account migration, Firestore service layer, Firestore Security Rules, protected routes, AI recipe generation (Gemini → Groq → labelled 1300-recipe fallback library (exactly 100 recipes per cuisine) with explicit equipment tags on every recipe and at least ten single-appliance recipes per non-stove appliance), free-text custom allergies, seven-day meal planner, Smart Budget Planner, grocery lists with price estimates, purchase tracking and a grocery-list search box, Nutrition Tracker, progress dashboard, Cook With Me guided flow, recipe editor ingredient substitution (inline flow), Student Survival Mode (cuisine preference, custom equipment, custom allergies, suggestions regenerate, seven-appliance registry incl. oven), saved-recipes search with alphabetical ordering, sticky desktop sidebar, em-dash-free user-visible copy (AI prompts forbid em-dashes too), mobile workspace drawer fixed under the header and Vitest tests.
- **Deployed**: Cloudflare Pages at `https://bitewise-7v0.pages.dev`; the Phase 6 + 2026-12-03 builds verified live (all routes, API happy/error paths, Firestore rules published).
- **Verified locally**: `npm run typecheck`, `npm run lint` (0 errors), `npm run test` (585 tests across 53 suites) and `npm run build`.
- **Not implemented**: Playwright browser tests.
- **Firebase configured**: project `bitewise-b88f5`, Firestore in `asia-southeast1`, Email/Password and Google auth enabled.
- **Firestore rules**: `firestore.rules` is published with all Phase 4 rules; signed-in price-override persistence verified (2026-12-02).
- **No credentials are committed**: `.env.local` contains Firebase public web config only and is in `.gitignore`.

### Repository naming discrepancy

The repository and local folder are named **SmartBite**, while the product name is **BiteWise**. The Master Prompt defines the product as BiteWise.

**Decision adopted in this documentation set:** keep the existing repository path and Git remote to avoid unnecessary renaming, but update product branding, documentation and code identifiers to BiteWise. This should be confirmed again before any GitHub repository rename.

## Source of truth hierarchy

1. **BiteWise Master Prompt** — primary source for product scope, confirmed stack, security rules and feature definitions.
2. **Explicit user follow-up instructions** — additional decisions such as this documentation request.
3. **Actual repository contents** — source of truth for what is implemented.
4. **These documents** — derived implementation guidance and status tracking.

If a document conflicts with the Master Prompt, the Master Prompt wins. If a document claims functionality that the repository does not contain, the document must be corrected.

## Document index

| Document | Purpose | Status |
|---|---|---|
| [PRD.md](./PRD.md) | Product problem, goals, users, scope, features, user journeys and acceptance criteria. | Written; Phases 1–5 plus all of Phase 6 (A/B/C: Student Survival Mode, guided Cook With Me, ingredient substitution) and the 2026-12-03 UX expansion implemented. |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System architecture, technology stack, data flows, service responsibilities and key decisions. | Written; Phases 1–6 implemented. |
| [AI_AGENT_RULES.md](./AI_AGENT_RULES.md) | Rules for AI agents implementing BiteWise phase by phase. | Written. |
| [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) | Brand identity, design tokens, reusable components and UI states. | Written; tokens are Adopted proposals. |
| [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md) | Authentication, secrets, Firestore, API, privacy and launch security controls. | Written; Phases 1–6 controls implemented and largely verified. |
| [API_SPEC.md](./API_SPEC.md) | REST endpoint contracts, request/response examples, validation and errors. | Written; health, recipe and meal-plan endpoints implemented. |
| [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) | Firestore collections, fields, relationships, indexes, rules and migration design. | Written; Phase 4 budget, expense, plan and grocery-price shapes plus Phase 5 food-log and nutrition-goal shapes and the Phase 6 student profile (with 2026-12 expansion fields) implemented. |
| [TEST_PLAN.md](./TEST_PLAN.md) | Test strategy, coverage goals, test cases, edge cases and completion criteria. | Written; 489 automated tests implemented; browser E2E planned. |
| [DEPLOY_GUIDE.md](./DEPLOY_GUIDE.md) | Local, preview and production environments; Cloudflare/Firebase setup; rollback. | Written; Phases 1–5 deployment implemented. |
| [Root README](../README.md) | Project introduction, current state, documentation links and setup overview. | Updated. |

## Cross-document consistency map

| Concern | Primary document | Must align with |
|---|---|---|
| Feature scope and acceptance criteria | `PRD.md` | `TEST_PLAN.md`, `ARCHITECTURE.md` |
| Technology stack | `ARCHITECTURE.md` | root `README.md`, `DEPLOY_GUIDE.md` |
| API contracts | `API_SPEC.md` | `ARCHITECTURE.md`, `SECURITY_CHECKLIST.md`, `TEST_PLAN.md` |
| Firestore schema | `DATABASE_SCHEMA.md` | `ARCHITECTURE.md`, `SECURITY_CHECKLIST.md`, `PRD.md` |
| UI behaviour and states | `DESIGN_SYSTEM.md` | `PRD.md` |
| Security controls | `SECURITY_CHECKLIST.md` | `API_SPEC.md`, `DATABASE_SCHEMA.md`, `DEPLOY_GUIDE.md` |
| Build and release process | `DEPLOY_GUIDE.md` | root `README.md`, `ARCHITECTURE.md` |
| AI implementation behaviour | `ARCHITECTURE.md`, `API_SPEC.md` | `PRD.md`, `SECURITY_CHECKLIST.md` |

## Review notes from documentation generation

The following checks were performed while creating this documentation set:

- PRD features match the seven features in the Master Prompt.
- Architecture uses the confirmed frontend, Firebase, Cloudflare, Gemini and hosting stack.
- API documentation marks implemented endpoints **Implemented** and the rest Planned.
- Database documentation describes the implemented Firestore shapes for Phases 1–5 and identifies forward-looking fields.
- Security documentation separates implemented controls from pending manual checks.
- Test plan maps test cases to PRD acceptance criteria and records the automated suite.
- Deployment guide reflects the live Cloudflare Pages project and configured services.
- README describes the actual repository state and the live deployment.
- Product features for Phases 1–5 are marked Implemented; later-phase features remain Planned.

## Documentation maintenance rules

After every development phase:

1. Update the status labels in affected documents.
2. Add newly implemented files or endpoints only after they exist and are verified.
3. Record any schema or API change in the relevant document before changing code where practical.
4. Update the repository snapshot in this index.
5. Never replace an implemented-status item with planned status unless functionality was intentionally removed.
6. Never claim a test, deployment or external integration succeeded without evidence.
