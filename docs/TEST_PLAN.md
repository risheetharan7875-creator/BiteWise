# BiteWise Test Plan

Status: **Written**. Testing is **Planned**; no tests have been run.  
Last reviewed: 2026-12-01  
Source of truth: [PRD.md](./PRD.md), [API_SPEC.md](./API_SPEC.md), [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md), [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md).

## 1. Objectives

The test plan must prove that BiteWise:

1. Implements the seven confirmed features with real behaviour.
2. Keeps guest and registered-user data separate and safe.
3. Performs budget, nutrition and grocery calculations deterministically.
4. Never logs planned meals as eaten food automatically.
5. Handles Gemini failure with a clearly labelled fallback.
6. Protects private Firestore records with UID ownership rules.
7. Validates API input and handles errors safely.
8. Works responsively and accessibly.
9. Builds for production and works on direct route refresh.

## 2. Current testing state

| Item | Status |
|---|---|
| Test framework installed | No |
| Test files present | No |
| Tests executed | No |
| TypeScript check executed | No |
| Production build executed | No |
| Firebase emulator configured | No |
| Cloudflare Functions tested | No |
| Deployment smoke tests executed | No |

All checks below are requirements, not evidence of success.

## 3. Proposed testing tools

These tools are proposed free/open-source development dependencies. They are not yet installed.

| Test type | Proposed tool | Purpose |
|---|---|---|
| Unit tests | Vitest | Pure calculations, validation, formatting |
| Component tests | React Testing Library | Form behaviour, states, accessibility basics |
| API tests | Vitest + direct handler invocation or HTTP client | Endpoint validation and fallback behaviour |
| Firestore rules tests | Firebase Emulator Suite | UID ownership and catalogue rules |
| E2E tests | Playwright, if time permits | Critical browser journeys |
| Type checking | `tsc --noEmit` via npm script | Static type consistency |
| Build check | `npm run build` | Production bundle success |
| Manual browser testing | Browser | Responsive, visual and route refresh checks |
| Accessibility checks | Manual keyboard + axe DevTools if available | Contrast, labels and focus |

If adding a tool materially complicates the setup, use manual tests and document the limitation.

## 4. Test environments

| Environment | Purpose | Status |
|---|---|---|
| Local unit/component | Fast automated checks | Planned |
| Local Firebase emulator | Firestore rules and services without production data | Planned |
| Local Vite dev server | Manual UI testing | Planned |
| Cloudflare local functions | API handler testing where supported | Planned |
| Cloudflare preview deployment | Integration testing with real hosting behaviour | Planned after configuration |
| Production pages.dev | Final smoke test | Planned after deployment |

Use test identifiers such as `<TEST_UID_A>` and `<TEST_UID_B>`. Never use real personal data.

## 5. Test data principles

- Use clearly labelled synthetic data.
- Do not invent real grocery prices; use placeholder estimates.
- Do not use real user emails outside configured test accounts.
- Do not store Gemini keys in test files.
- Reset emulator data between rule/security tests.
- Use fixed dates for deterministic budget/nutrition tests.

Example test grocery item shape:

```json
{
  "itemName": "Test Rice",
  "category": "grain",
  "unit": "kg",
  "estimatedPrice": 5,
  "currency": "MYR",
  "country": "MY",
  "priceSource": "synthetic test fixture",
  "lastUpdated": "2026-12-01",
  "estimated": true
}
```

## 6. Test types and coverage goals

### 6.1 Unit tests

Target: core deterministic logic.

Areas:

- Currency formatting.
- Budget arithmetic.
- Cost per serving.
- Grocery quantity combination and unit conversion.
- Nutrition scaling by portion/servings.
- Daily nutrition totals.
- Remaining budget calculation.
- Ingredient name normalisation.
- Allergy alias matching.
- Unknown ingredient handling.
- Fallback recipe matching score.
- Guest data schema validation.
- Migration record validation.
- Deterministic ID generation.
- Zod request/response schemas.

Example test cases:

| ID | Test | Expected result |
|---|---|---|
| U-CAL-01 | Budget RM80, actual spending RM30 | Remaining RM50 |
| U-CAL-02 | Recipe total RM12, 4 servings | Cost per serving RM3 |
| U-CAL-03 | Grocery list has 2 × 500 g + 1 × 1 kg rice | Combined quantity is 2 kg if unit registry supports conversion |
| U-NUT-01 | 2 servings of 300 kcal recipe logged at 1 serving | 300 kcal logged |
| U-ALL-01 | Allergy `peanut` and ingredient `groundnut` | Conflict detected through alias registry |
| U-ALL-02 | Unknown ingredient with allergy filter | Not marked safe; warning returned |
| U-FB-01 | Gemini invalid JSON | Fallback path selected |
| U-GUEST-01 | Corrupt guest JSON | Safe default returned, no crash |

### 6.2 Component tests

Target: reusable UI behaviour and states.

Components:

- AppShell navigation.
- PageHeader.
- IngredientSelector.
- RecipeCard.
- BudgetSummary.
- GroceryList.
- FoodLogForm.
- MacroProgress.
- WeekGrid and MealSlot.
- Student preset controls.
- StepCard and IngredientChecklist.
- EmptyState, LoadingState and ErrorState.

Example expectations:

- Form errors are displayed next to fields.
- Buttons reflect loading/disabled state.
- Ingredient chips can be added/removed.
- Status badges show correct source labels.
- Empty lists show helpful next actions.
- Error states provide retry action where applicable.

### 6.3 API tests

Target: planned Cloudflare endpoints.

For each endpoint:

- Valid request returns expected shape.
- Missing required fields returns 400.
- Invalid types/ranges return 400.
- Wrong method returns 405.
- Oversized body returns 413.
- Rate-limit behaviour returns 429.
- Protected endpoints reject missing/invalid token with 401.
- Public endpoints do not require token.
- Responses contain no secrets or stack traces.
- Recipe source is `gemini` or `fallback`.
- Cost/nutrition values are deterministic.

Key API tests:

| ID | Endpoint | Scenario | Expected |
|---|---|---|---|
| API-H-01 | `/api/health` | GET | 200 status object |
| API-G-01 | `/api/recipes/generate` | Valid request, Gemini available | 200 with `source: "gemini"` |
| API-G-02 | `/api/recipes/generate` | Gemini 429 | 200 fallback or safe fallback error |
| API-G-03 | `/api/recipes/generate` | Allergy conflict | Conflict handled deterministically |
| API-G-04 | `/api/recipes/generate` | Invalid servings | 400 |
| API-M-01 | `/api/meal-plans/generate` | Valid 7-day request | 7-day plan structure |
| API-M-02 | `/api/meal-plans/generate` | `days: 6` | 400 |
| API-S-01 | `/api/substitutions/suggest` | Budget reason | Alternatives with deterministic saving |
| API-C-01 | `/api/cooking/generate-steps` | No token | 401 |
| API-F-01 | `/api/foods/search` | `q=egg` | Reference results with source/date |
| API-GR-01 | `/api/groceries/search` | `country=MY` | Estimated prices with disclaimer |

### 6.4 Firestore rules tests

Target: UID ownership and catalogue protection.

Required scenarios:

| ID | Scenario | Expected |
|---|---|---|
| DB-R-01 | UID A reads own recipe | Allowed |
| DB-R-02 | UID A writes own meal plan | Allowed |
| DB-R-03 | UID A reads UID B recipe | Denied |
| DB-R-04 | UID A writes UID B budget | Denied |
| DB-R-05 | Unauthenticated user reads private logs | Denied |
| DB-R-06 | Any user reads grocery catalogue | Allowed |
| DB-R-07 | Authenticated user writes grocery catalogue | Denied |
| DB-R-08 | Any user reads food catalogue | Allowed |
| DB-R-09 | Authenticated user writes food catalogue | Denied |

### 6.5 Integration tests

Target: module-to-module behaviour.

Required flows:

1. Recipe Generator → save recipe → Meal Planner.
2. Meal Planner → combined grocery list → Budget Planner.
3. Budget Planner → estimated total → remaining budget → warning.
4. Grocery item → mark purchased → actual spending → dashboard.
5. Meal planned → no food log created.
6. Meal confirmed eaten → food log created → nutrition tracker updates.
7. Recipe → Cook With Me → session progress → completion.
8. All modules → dashboard aggregates without duplicate records.

### 6.6 End-to-end browser tests

Critical E2E journeys:

| ID | Journey | Acceptance criteria |
|---|---|---|
| E2E-01 | Guest generates recipe, saves it, adds to meal planner | AC-GEN-01/02/04/05, AC-AUTH-01 |
| E2E-02 | Guest sets RM80 weekly budget and sees warning | AC-BUD-01/02/03 |
| E2E-03 | User marks grocery purchased and sees spending update | AC-BUD-04, AC-DASH-01 |
| E2E-04 | User plans meal but does not log nutrition until confirming | AC-MEAL-01, AC-NUT-02/03 |
| E2E-05 | Registered user signs up and saves data to Firestore | AC-AUTH-02, AC-SEC-01 |
| E2E-06 | Guest migrates data after signup | AC-AUTH-03 |
| E2E-07 | User logs out and another user logs in | AC-AUTH-04 |
| E2E-08 | Student mode generates affordable suggestion | AC-STU-01/02 |
| E2E-09 | Cook With Me completes a recipe | AC-COOK-01/02/03 |
| E2E-10 | Dashboard shows real aggregated data | AC-DASH-01/02 |
| E2E-11 | Direct refresh of all routes works | AC-DEP-01 |

### 6.7 Responsive and accessibility tests

Manual checks:

- Desktop sidebar and mobile navigation.
- Forms usable on small screens.
- No horizontal overflow on major pages.
- Keyboard navigation through forms and dialogs.
- Visible focus states.
- Error messages associated with fields.
- Status not conveyed by colour alone.
- Contrast of primary text and warning badges.
- Screen-reader labels for icon-only controls.

### 6.8 Security tests

See [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md). Minimum security tests:

- Cross-user Firestore access denial.
- Invalid Firebase token rejection.
- Secret scan of repository.
- Gemini key absence from frontend bundle.
- Input validation fuzz basics for API fields.
- CORS origin check.
- Migration overwrite protection.
- Logout state clearing.

### 6.9 Reliability tests

- Guest storage unavailable/full/corrupt.
- Gemini timeout.
- Gemini invalid JSON.
- Fallback dataset missing a match.
- Firestore write failure and retry.
- Empty dashboard state.
- Empty meal plan/grocery list state.
- Network error with retry action.

## 7. Acceptance criteria traceability

| Acceptance criterion | Test IDs |
|---|---|
| AC-GEN-01 | E2E-01, component tests |
| AC-GEN-02 | API-G-01, U schema tests |
| AC-GEN-03 | U-ALL-01, U-ALL-02, API-G-03 |
| AC-GEN-04 | API-G-01, API-G-02, E2E-01 |
| AC-GEN-05 | E2E-01, integration flow 1 |
| AC-BUD-01 | E2E-02, component tests |
| AC-BUD-02 | U-CAL-01/02/03, E2E-02 |
| AC-BUD-03 | E2E-02, E2E-03 |
| AC-BUD-04 | E2E-03 |
| AC-NUT-01 | Component tests, E2E-04 |
| AC-NUT-02 | E2E-04, integration flow 5 |
| AC-NUT-03 | E2E-04 |
| AC-NUT-04 | U-NUT-01, E2E-04 |
| AC-MEAL-01 | E2E-04, component tests |
| AC-MEAL-02 | Component tests, E2E-04 |
| AC-MEAL-03 | Integration flow 2/3 |
| AC-MEAL-04 | API-M-01/02 |
| AC-STU-01 | E2E-08 |
| AC-STU-02 | E2E-08, allergy unit tests |
| AC-COOK-01 | E2E-09 |
| AC-COOK-02 | E2E-09 |
| AC-COOK-03 | E2E-09 |
| AC-DASH-01 | E2E-03, E2E-10 |
| AC-DASH-02 | E2E-10, code review |
| AC-AUTH-01 | E2E-01, guest storage tests |
| AC-AUTH-02 | E2E-05 |
| AC-AUTH-03 | E2E-06 |
| AC-AUTH-04 | E2E-07 |
| AC-SEC-01 | DB-R-01 to DB-R-09 |
| AC-API-01 | API tests |
| AC-DEP-01 | E2E-11 |

## 8. Defect severity

| Severity | Example | Action |
|---|---|---|
| Critical | Cross-user data exposure, secret leakage, allergy safety failure | Stop release until fixed |
| High | Budget/nutrition calculation wrong, migration data loss | Fix before release |
| Medium | Broken empty state, route error, auth UI issue | Fix if time permits before demo |
| Low | Visual inconsistency, minor copy issue | Backlog |

## 9. Test completion criteria

A phase or release is test-complete when:

1. Planned tests for affected areas are executed.
2. Results are recorded, including failures.
3. Critical and high defects are fixed or explicitly accepted by the product owner.
4. `tsc --noEmit` passes.
5. `npm run build` passes.
6. Previous core journeys still pass.
7. Security-critical checks pass before deployment.
8. Documentation status labels are updated.

## 10. Evidence log template

No results exist yet. Use this template during development.

| Date | Phase | Command/test | Result | Notes |
|---|---|---|---|---|
| `<date>` | Bootstrap | `npm install` | `<pass/fail/not run>` | `<note>` |
| `<date>` | Bootstrap | `npm run typecheck` | `<pass/fail/not run>` | `<note>` |
| `<date>` | Bootstrap | `npm run build` | `<pass/fail/not run>` | `<note>` |
| `<date>` | Auth | Firestore rules tests | `<pass/fail/not run>` | `<note>` |
| `<date>` | Recipe | Gemini fallback test | `<pass/fail/not run>` | `<note>` |
| `<date>` | Deployment | Production route refresh | `<pass/fail/not run>` | `<note>` |

## 11. Rules for reporting results

- Write **Pass** only after successful execution.
- Write **Fail** with failure details.
- Write **Not run** when no execution occurred.
- Write **Blocked** when credentials/configuration are missing.
- Never infer success from code presence.
- Never label an endpoint, integration or deployment tested without evidence.
