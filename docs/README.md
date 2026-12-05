# BiteWise Documentation Index

Last reviewed: 2026-12-05  
Repository snapshot reviewed: `main` at the Phase 8 launch review (Phases 1–7 implemented, deployed and production-verified; documentation finalised)  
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

Reviewed 2026-12-05 (Phase 8 launch review):

- **Implemented and production-verified**: React + Vite + TypeScript SPA; editorial landing page; Firebase email/password authentication; guest mode with versioned localStorage; automatic guest-to-account migration; Firestore service layer; owner-only Firestore Security Rules; protected routes; AI recipe generation (Gemini → Groq → labelled 6500-recipe library); seven-day meal planner; Smart Budget Planner with grocery lists, estimates vs actuals and purchase tracking; Nutrition Tracker with confirmed food logs and Mifflin-St Jeor estimates; Progress Dashboard; Student Survival Mode; guided Cook With Me; recipe editor ingredient substitution; Ask BiteWise assistant.
- **Deployed**: Cloudflare Pages at `https://bitewise-7v0.pages.dev`; live bundle `index-7c3fqf1x.js`; `GET /api/health` returns `ok`.
- **Automated evidence**: `npm run typecheck` pass; `npm run lint` 0 errors (4 known warnings); `npm run test` **628 tests / 54 suites**; `npm run build` pass.
- **Live security evidence**: owner read 200; every cross-tenant read/write 403; cross-tenant batch 403; catalogue writes 403; unauthenticated private read 403; API 400/401/403/405/413/415 as documented (`SECURITY_CHECKLIST.md` §31).
- **Partially verified**: Google sign-in and password reset are implemented in code but were not exercised end-to-end in this review; the Gemini fallback is covered by Vitest but was not forced on production; mobile layout was exercised at the live 912px viewport (below the `lg` breakpoint), not on a physical phone.
- **Planned — not implemented**: `POST /api/substitutions/suggest`, `POST /api/cooking/generate-steps`, `GET /api/foods/search`, `GET /api/groceries/search`; Playwright E2E; Firebase-emulator rules tests; a separate preview/staging environment.
- **Deferred**: account deletion; post-launch monitoring/alerting; multi-environment secret rotation.
- **Firebase configured**: project `bitewise-b88f5`, Firestore, Email/Password and Google providers configured; rules published.
- **No credentials are committed**: `.env.production` and `.env.local` contain public Firebase web config only; AI keys live in Cloudflare encrypted secrets.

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
| [PRD.md](./PRD.md) | Product problem, goals, users, scope, features, user journeys and acceptance criteria. | Written; Phases 1–7 implemented (all seven features plus the Ask BiteWise assistant), production-verified 2026-12-05. |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System architecture, technology stack, data flows, service responsibilities and key decisions. | Written; Phases 1–7 implemented and live on Cloudflare Pages. |
| [AI_AGENT_RULES.md](./AI_AGENT_RULES.md) | Rules for AI agents implementing BiteWise phase by phase. | Written; reviewed for the Phase 8 launch. |
| [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) | Brand identity, design tokens, reusable components and UI states. | Written; tokens implemented; contrast tokens corrected 2026-12-05 to meet WCAG AA. |
| [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md) | Authentication, secrets, Firestore, API, privacy and launch security controls. | Written; Phases 1–7 controls implemented; live security matrix verified 2026-12-05 (§31). |
| [API_SPEC.md](./API_SPEC.md) | REST endpoint contracts, request/response examples, validation and errors. | Written; health, recipe, meal-plan and assistant endpoints implemented; four catalogue endpoints remain Planned. |
| [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) | Firestore collections, fields, relationships, indexes, rules and migration design. | Written; all implemented shapes documented, including the Phase 6 student profile. |
| [TEST_PLAN.md](./TEST_PLAN.md) | Test strategy, coverage goals, test cases, edge cases and completion criteria. | Written and executed; 628 automated tests across 54 suites plus live journeys and security probes; Playwright E2E planned. |
| [DEPLOY_GUIDE.md](./DEPLOY_GUIDE.md) | Local, preview and production environments; Cloudflare/Firebase setup; rollback. | Written; Phases 1–7 deployment implemented and verified. |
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

- PRD features match the seven features in the Master Prompt; all seven are marked Implemented after Phase 7 verification.
- Architecture uses the confirmed frontend, Firebase, Cloudflare, Gemini and hosting stack.
- API documentation marks implemented endpoints **Implemented** and the rest Planned.
- Database documentation describes the implemented Firestore shapes for Phases 1–7.
- Security documentation separates implemented controls from pending manual checks; the 2026-12-05 live matrix is recorded in §31.
- Test plan maps test cases to PRD acceptance criteria and records the automated suite (628 tests / 54 suites) plus the live journeys.
- Deployment guide reflects the live Cloudflare Pages project and configured services, including rollback steps.
- README describes the actual repository state and the live deployment.

## Documentation maintenance rules

After every development phase:

1. Update the status labels in affected documents.
2. Add newly implemented files or endpoints only after they exist and are verified.
3. Record any schema or API change in the relevant document before changing code where practical.
4. Update the repository snapshot in this index.
5. Never replace an implemented-status item with planned status unless functionality was intentionally removed.
6. Never claim a test, deployment or external integration succeeded without evidence.
