# BiteWise Documentation Index

Last reviewed: 2026-12-01  
Repository snapshot reviewed: `main` at `306cd96 Initial commit`  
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

At the time of the Phase 2 implementation:

- **Implemented**: Git repository, documentation set, React + Vite + TypeScript application, editorial landing page, Firebase Authentication (email/password + Google), guest mode with localStorage, Firestore service layer, Firestore Security Rules, protected routes and Vitest tests.
- **Deployed**: Cloudflare Pages at `https://bitewise-7v0.pages.dev`.
- **Verified locally**: `npm install`, `npm run typecheck`, `npm run lint`, `npm run test` (17 tests passing), `npm run build`, and direct route loads.
- **Not implemented**: feature business logic, Gemini API, Cloudflare Functions, Recharts dashboards, Playwright browser tests.
- **Firebase configured**: project `bitewise-b88f5`, Firestore in `asia-southeast1`, Email/Password and Google auth enabled.
- **Firestore rules**: written in `firestore.rules`, not yet deployed to Firebase Console.
- **No credentials are committed**: `.env.local` contains Firebase public web config only and is in `.gitignore`.
- **No automated browser tests exist yet**: Playwright is planned for Phase 3+.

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
| [PRD.md](./PRD.md) | Product problem, goals, users, scope, features, user journeys and acceptance criteria. | Written; product features are Planned. |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System architecture, technology stack, data flows, service responsibilities and key decisions. | Written; architecture is Confirmed/Planned. |
| [AI_AGENT_RULES.md](./AI_AGENT_RULES.md) | Rules for AI agents implementing BiteWise phase by phase. | Written. |
| [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) | Brand identity, design tokens, reusable components and UI states. | Written; tokens are Adopted proposals. |
| [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md) | Authentication, secrets, Firestore, API, privacy and launch security controls. | Written; controls are Planned or Checklist items. |
| [API_SPEC.md](./API_SPEC.md) | REST endpoint contracts, request/response examples, validation and errors. | Written; endpoints are Planned. |
| [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) | Firestore collections, fields, relationships, indexes, rules and migration design. | Written; schema is Planned. |
| [TEST_PLAN.md](./TEST_PLAN.md) | Test strategy, coverage goals, test cases, edge cases and completion criteria. | Written; tests are Planned. |
| [DEPLOY_GUIDE.md](./DEPLOY_GUIDE.md) | Local, preview and production environments; Cloudflare/Firebase setup; rollback. | Written; deployment is Planned. |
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
- API documentation does not claim that endpoints exist; all are marked Planned.
- Database documentation describes the proposed Firestore structure and explicitly states that no collections exist yet.
- Security documentation does not claim that rules, tokens or secrets are operational.
- Test plan maps test cases to PRD acceptance criteria.
- Deployment guide uses placeholders for project IDs and domains.
- README describes the actual repository state and avoids claiming a live deployment.
- Local development ports are shown as placeholders rather than invented fixed values.
- Product features remain Planned; only documentation and repository setup are marked Implemented.

## Documentation maintenance rules

After every development phase:

1. Update the status labels in affected documents.
2. Add newly implemented files or endpoints only after they exist and are verified.
3. Record any schema or API change in the relevant document before changing code where practical.
4. Update the repository snapshot in this index.
5. Never replace an implemented-status item with planned status unless functionality was intentionally removed.
6. Never claim a test, deployment or external integration succeeded without evidence.
