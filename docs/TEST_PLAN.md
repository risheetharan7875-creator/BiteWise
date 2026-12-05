# BiteWise Test Plan

Status: **Written and executed**. As of 2026-12-05, `npm run test` executes **628 Vitest tests across 54 suites** and all pass; `npm run typecheck`, `npm run lint` (0 errors, 4 known warnings) and `npm run build` also pass. The six end-to-end journeys were exercised on the production deployment, and the Firestore/API security matrix was tested live (see §27 and `SECURITY_CHECKLIST.md` §31). Playwright browser tests and Firebase-emulator rules tests remain planned; the production Gemini-failure path was not forced without Cloudflare secret access.  
Last reviewed: 2026-12-05  
Source of truth: [PRD.md](./PRD.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [API_SPEC.md](./API_SPEC.md), [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md), [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md) and [AI_AGENT_RULES.md](./AI_AGENT_RULES.md).

## Evidence notice

The repository now contains a React/Vite/TypeScript application, Cloudflare Pages Functions, shared pure logic, Firebase configuration and a Vitest suite. The automated results above are recorded evidence for implemented behaviour.

Every case below remains a requirement or test specification. Words such as “expected” and “should” describe intended behaviour. A case may be reported as **Pass** only after it has actually been executed successfully and evidence has been recorded.

### Automated Phase 4 coverage

| Area | Coverage |
|---|---|
| Budget arithmetic | Daily/weekly/monthly normalisation, 80% warning threshold, remaining budget, cost per serving |
| Grocery list | Catalogue lookup, gram-based consolidation, incompatible-unit separation, price overrides, cheaper alternatives, user line prices for non-catalogue items (inclusion, scaling, unpriced-only warnings) |
| Meal-plan endpoint | Request validation, Gemini success, fallback triggers, safety review, budget-aware fallback, response shape |
| Planner persistence | Empty week creation, add/replace/remove meals, serving changes, guest reload, sign-out isolation |
| Guest migration | v1 → v2 normalisation retains existing records and adds `groceryPriceOverrides`; pre-line-price v2 payloads gain an empty `groceryLinePriceOverrides` array; line prices round-trip through localStorage |

### Automated Phase 5 coverage

| Area | Coverage |
|---|---|
| Nutrition targets | Mifflin-St Jeor BMR, TDEE activity factors, maintain/lose/gain multipliers, macro splits, sex-specific floors and ceiling, profile clamping, split-sum invariant |
| Portion calculator | Gram portions, piece conversion via catalogue piece weight, kg/ml conversion, cup fallback flagging, unknown-food rejection |
| Recipe portions | Per-serving scaling including fractional portions, invalid portions defaulting to one serving |
| Food log computation | Daily summaries, zero-filled 7/14-day history, same-day combining, ISO date arithmetic across month/year boundaries |
| Duplicate prevention | Same date + slot + recipe matched, different slot/date/recipe allowed, manual logs never counted as meal confirmations |
| Nutrition progress | Calorie percent, ±10% within/under/over band, zero-target safety |
| Dashboard aggregation | Weekly spending sums with window bounds and invalid amounts, meal completion excluding future days, calorie trend with target line |
| Nutrition service persistence | Goal save/replace with computed targets, manual log creation, unknown-food rejection, meal confirmation, duplicate rejection, range loading newest-first, log deletion, guest localStorage round-trips |
| Nutrition page behaviour | Empty states, portion preview, manual log submit, goal save, today summary with progress bars, duplicate recipe message |
| Dashboard page behaviour | Empty states without charts, budget/spending/calorie/completion tiles from real records, over-budget warning, chart rendering, quick shortcuts |
| Planner meal confirmation | "I ate this" only logs on click with correct payload, logged badge hides the button, manual logs do not count as confirmations |

### Automated Phase 6 coverage (A — Student Survival Mode)

| Area | Coverage |
|---|---|
| Student profile | Preset resolution (RM 30/50/75 + custom with rounding and floor), defaults, defensive copies into the generation request |
| Equipment rules | Untagged (AI) recipes default to stove, empty tag list means no-cook, `isRecipeCookableWith` requires every item owned, `isEquipmentId` storage guard (incl. `oven`, rejecting `blender`), human labels for all seven appliances |
| Time and friendliness | Prep+cook totals, max-time filter, beginner-friendly (≤7 steps and ≤30 min), batch-friendly (≥4 servings) |
| Ranking | Hard filters (equipment, time, allergens, cuisine label, free-text custom allergies), cost-dominant ordering, one-pot and batch boosts, experience-scaled step weight, title tie-break, reason strings |
| Catalogue pricing | `studentCostPerServing` prices catalogue-only recipes, returns null for unknown ingredients (never artificially cheap) and non-positive servings, prices all 6500 fallback recipes |
| Fallback library | Explicit equipment tag on every recipe (2026-12 completeness), equipment tags validated against the registry, at least ten single-appliance recipes for every non-stove appliance (incl. oven; 2026-12-03 library expansion), 15+ one-pot tags, 6500-recipe composition (12 originals + 107 cuisine + 13 equipment student + 369 thematic + 799 + 5200 traditional-and-everyday expansion), exactly 500 recipes per cuisine, African cuisine served for the `african` request |
| Equipment-aware selection | `selectFallbackRecipe` never proposes recipes needing unselected equipment across 40 seeds, rice-cooker-only students get rice-cooker recipes (no-cook `[]` recipes legitimately pass any filter), untagged (stove-default) recipes excluded for stove-less users, allergen + vegetarian + equipment + custom-allergy name filters compose |
| Meal-plan generation | Fallback plans only contain equipment-compatible recipes, AI plans carry the honest "cannot verify AI cooking methods" warning, stove-only and no-equipment requests carry no equipment warning |
| AI equipment tags (2026-12) | Model-declared registry equipment travels onto the generated recipe, unstated declarations default to `["stove"]`, invented appliances collapse to the stove default |

### Automated Phase 6 coverage (B — guided Cook With Me)

| Area | Coverage |
|---|---|
| Step timing pre-fill | `stepImpliedMinutes` parses minute/hour statements (hours converted, decimals rounded, first mention wins), returns null for unstated or seconds-only steps |
| Cooking tips | Keyword-matched curated tips (case-insensitive, capped at two, deterministic), empty list when nothing matches |
| Measurement guide | Catalogue conversions per ingredient (tsp/tbsp/cup/piece ordering, grams per unit), recipe quantity → grams with estimated flags, unknown ingredients flagged instead of guessed, alias names resolve |
| Guided navigation | Focused-step rendering, prev/next buttons and ← → keyboard navigation, Skip ahead, focus persisted as `currentStepIndex`, resumed sessions restore focus and checklist |
| Ingredient checklist | Tap-to-check persists in the session (guest localStorage round-trip), "N of M gathered" counter, legacy sessions default to an empty checklist, non-string entries dropped on read |
| Session persistence | Most-recent-uncompleted session wins, completed sessions are not resumed, checklist round-trips through localStorage |
| Completion → logging | All-steps-done shows the completion banner; "Log this meal" calls the existing confirmed food-log flow (slot + portions, today's date, duplicate-safe), notice messages for created/duplicate |

### Automated Phase 6 coverage (C — recipe editor / ingredient substitution)

Deterministic coverage in `src/test/shared-recipe-substitution.test.ts`, `src/test/recipe-editor.test.tsx` and the substitution cases in `src/test/recipe-store.test.ts`.

| Area | Coverage |
|---|---|
| Role registry | The nine catalogue categories are the only pickable roles; `isSubstitutionRole` rejects anything else; display labels resolve |
| Candidate listing | Only items of the user-picked role, ranked by price per 100 g (display-name tie-break, deterministic), counts match the catalogue exactly, allergen-carrying items excluded per declared allergies, vegetarian/vegan exclusions applied |
| Substitution recompute | Ingredient replaced with the catalogue item; estimated cost, cost per serving, calories and macros recomputed from the catalogue (hand-computed fixtures); allergen labels re-derived; substitution record `{from, to, role, quantity, unit, at}` produced |
| Honesty rules | Warnings label the swap and state non-equivalence; remaining unknown ingredients are flagged (never priced or checked); the original quantity/unit is shown only as reference |
| Blocking | Allergen conflicts, dietary conflicts, non-catalogue replacements, invalid indexes, non-positive/NaN quantities and empty units all block with an explanation instead of silently applying |
| Plan references | `findPlansUsingRecipe` lists every plan that schedules the recipe with its dates; the editor shows them before confirming |
| Editor flow | Replace button offered only for non-catalogue ingredients; role → candidate → quantity flow with live preview; plan allergies filter the candidate list; invalid quantity disables apply; apply persists the recomputed recipe plus substitution record through `saveRecipe`; unknown recipe reported honestly; the substitution flow renders inline directly below the ingredient row (2026-12) |
| Persistence | Substitution records round-trip through guest localStorage; legacy recipes default to an empty list; corrupt entries (non-objects, bad roles, invalid shapes) are dropped on read |

### Automated Phase 7 coverage (Ask BiteWise assistant)

Deterministic coverage in `src/test/shared-assistant.test.ts`, `src/test/shared-assistant-generation.test.ts`, `src/test/assistant-api.test.ts` and `src/test/assistant-widget.test.tsx`.

| Area | Coverage |
|---|---|
| FAQ matching | Deterministic keyword scoring, best-entry selection with stable tie-breaks, case-insensitive matching, no-match returns null (honest cannot-answer path) |
| FAQ and copy integrity | Curated answers non-empty and length-bounded, no em-dashes in any user-visible assistant copy |
| Action validation | Catalogue resolution by id, display name and alias (case-insensitive), unknown food rejected, quantity bounds (0.1–2000) enforced, unit whitelist (g/kg/ml/piece/cup/tbsp/tsp) enforced, meal-slot enum enforced, invalid proposals dropped while the answer text survives |
| Orchestrator | Gemini success path, Groq rung only on retryable failures (never after timeout), FAQ fallback on timeout / not-configured / invalid JSON / schema rejection, server-side action validation on the AI path, response shape and source labels (`gemini` / `groq` / `faq-fallback`) |
| Privacy | The AI prompt contains only the question, history and knowledge base; no private fields enter the request or prompt |
| API client | Zod response validation, source enum enforcement, proposed-action shape validation, error mapping (network, 400, 401, 429, 503) |
| Widget (desktop) | Floating button on every app page, panel open/close via button and Escape, starter chips, ask flow with loading and error states, disclaimer visible, dialog semantics |
| Widget (mobile) | Below the `lg` breakpoint the panel renders as a full-width bottom sheet with rounded top corners and viewport-clamped height; the desktop floating-card classes apply only at `lg` and up |
| Action confirmation | The confirmation card shows catalogue-computed nutrition; Confirm calls `logManualFood` with the exact proposed payload and reports the honest result; Cancel writes nothing; the card never renders an unvalidated action |

### Automated 2026-12-03 UX expansion coverage

| Area | Coverage |
|---|---|
| `checkCustomAllergens` | Case-insensitive matching, conservative substring behaviour ("corn" disqualifies "corn flour"), independent per-term checks, empty-list no-op |
| Request schema | `customAllergies` (max 10, 1–40 chars, letters/space/hyphen/apostrophe) and `customEquipment` (max 8, plus digits and parentheses) validated on both generation requests; junk, over-length and over-count rejected; defaults to `[]`; `weight_gain` accepted and the removed `heart_health` rejected; `african` cuisine accepted |
| Recipe generation | AI recipes whose ingredient names match a free-text allergy are rejected to the fallback; the fallback path hard-filters matching ingredient names; the honest custom-allergy warning appears on both `gemini` and `fallback` sources and never appears when no custom allergies are declared |
| Meal-plan generation | AI plans with a name-matching ingredient fall back to the library (all served recipes clean); the custom-allergy limits warning appears on the AI success path |
| Student ranking | Free-text custom allergies hard-filter suggestions; the cuisine preference hard-filters by label match ("West African" matches `african`; untagged recipes excluded for a specific cuisine, kept for `any`); `matchesStudentCuisine` unit coverage |
| Student profile expansion | Defaults (`any` cuisine, empty custom lists), `isCuisineId` and `isCleanCustomEntry` storage guards, `buildStudentMealPlanRequest` carries cuisine/customAllergies/customEquipment and defaults them for old profiles |
| Fallback library | 6500-recipe composition; exactly 500 recipes per cuisine; African recipes served for `african` requests; custom-allergy name filtering composes with the existing hard filters |

### Automated 2026-12-03 UI cleanup coverage

| Area | Coverage |
|---|---|
| Recipe result | The component never labels recipes by generation source (Gemini/Groq/BiteWise library) — regression-guarded after the badges were removed |
| Editor placement | The substitution role/candidate flow lives inside the same list item as the ingredient being replaced |
| Library equipment completeness | Every library recipe declares an explicit equipment array; oven-only recipes exist for the `oven` registry id |
| Class merging (`cn`) | The custom font-size utilities (`text-body-sm`, `text-caption`, …) are registered as font sizes so they never strip a variant text colour (`text-white` survives on small primary buttons); explicit colour overrides still win; real colour conflicts still dedupe |
| Natural copy (2026-12-03) | No em-dash anywhere in the fallback library titles/descriptions/steps, the student preset labels, the cooking tips or the copy source files of `src/features`, `src/components` and the shared copy modules |
| Mobile navigation drawer (2026-12-03) | The workspace drawer renders fixed under the sticky header (visible from any scroll position), closes on link navigation, scrim tap and Escape |

### Automated 2026-12-03 library-expansion and UX coverage

| Area | Coverage |
|---|---|
| Saved-recipes list | Recipes render alphabetically by name regardless of save order; the search box filters by title and by ingredient name (case-insensitive); the live match-count ("1 of 3 saved recipes match") is announced; an honest empty state shows when nothing matches |
| Desktop sidebar stickiness | The desktop sidebar is sticky (not fixed, not stretched): pinned under the sticky header, viewport height minus the header, internal scroll, hidden on mobile where the drawer serves navigation |
| Budget grocery search | The grocery-list search box filters rows by item name (case-insensitive) with a match count; the estimated total still reflects the unfiltered list (searching never changes totals); the no-match row and full-list restore are covered |
| Library invariants (2026-12-05 expansions) | 6500-recipe composition; exactly 500 recipes per cuisine; at least ten single-appliance recipes for every non-stove appliance; catalogue-only ingredients, diet-tag consistency, step counts, titles, descriptions, times and units still enforced library-wide; fried-rice/rice-bowl format detection and the centerpiece preference in `selectFallbackRecipe` |

### Automated 2026-12-03 cook-flow and card-layout coverage

| Area | Coverage |
|---|---|
| Step numbering | `stripStepNumbering` removes one leading "2." / "2)" / "2:" / "Step 2:" prefix from stored step text (AI recipes sometimes number their own steps) while leaving quantities such as "2 cups of water" untouched; the guided view and the all-steps list render their own counter without doubling it |
| Guided navigation (2026-12-03 pass) | The primary button is "Next" (plus "Mark step done" on the final step); "Skip ahead" no longer exists; the → arrow key triggers the same completion-and-advance as Next, and ← goes back; the guided progress bar is position-based, advancing with Next/→ and receding with Previous/← while the header badge keeps tracking completed steps; both keys are ignored while typing in inputs |
| Step timer (2026-12-03 pass) | The timer accepts a custom length in minutes via the "Custom minutes" field and "Set timer" button alongside the presets, disabled while running or empty |
| Cook index cards (2026-12-03 pass) | The "Start cooking" button stays pinned to the right and never wraps to a new row (no `flex-wrap`, `shrink-0`); a long recipe name wraps inside its own block (`min-w-0`, `break-words`); the allergen-count badge renders directly below the recipe name on every card, uniform whatever the name's length |
| Dashboard refresh | The dashboard "Refresh" button uses the same RefreshCw icon style as the weekly meal planner's refresh button |

---

## 1. Testing objectives

Testing must prove that BiteWise:

1. Implements all seven confirmed features with real behaviour.
2. Prioritises the four core features in the MVP.
3. Keeps guest and registered-user data separate.
4. Performs budget, nutrition and grocery calculations deterministically.
5. Never logs planned meals as eaten food automatically.
6. Handles Gemini failure with a clearly labelled fallback.
7. Filters known allergens deterministically and treats unknown ingredients conservatively.
8. Protects private Firestore records with UID ownership rules.
9. Validates API inputs and AI outputs.
10. Handles error, empty, loading and success states.
11. Works responsively and accessibly.
12. Builds for production and works on direct route refresh.
13. Does not expose secrets, private records or fake data.

---

## 2. Testing scope

### In scope

- Shared pure calculations.
- Form and schema validation.
- UI components and state handling.
- Guest localStorage behaviour.
- Firebase Authentication flows.
- Firestore Security Rules.
- Guest-to-account migration.
- Cloudflare Pages Function endpoints.
- Gemini request/response handling.
- Fallback recipe and plan behaviour.
- All seven feature journeys.
- Cross-feature integrations.
- Responsive and accessibility checks.
- Production build and deployment smoke checks.

### Out of scope for MVP testing

- Live supermarket price integrations.
- Real user analytics.
- Native mobile applications.
- Paid third-party services.
- Long-term load testing.
- Automated accessibility certification.
- Full international catalogue coverage.
- Account deletion workflow, because it is deferred.

---

## 3. Testing tools

The following tools are proposed free/open-source options. They are not installed yet.

| Test type | Proposed tool | Purpose |
|---|---|---|
| Unit tests | Vitest | Pure calculations, validation, formatting and schemas |
| Component tests | React Testing Library with Vitest | Form behaviour, states and accessible interactions |
| API tests | Vitest plus direct handler invocation or HTTP client | Endpoint validation, auth and fallback behaviour |
| API mocking | MSW or local stubs | Simulating Gemini success, timeout, quota and invalid JSON |
| Firestore rules | Firebase Emulator Suite and `@firebase/rules-unit-testing` | UID ownership and catalogue rule tests |
| E2E | Playwright | Critical browser journeys |
| Type checking | `tsc --noEmit` via npm script | Static type consistency |
| Build | `npm run build` | Production bundle validation |
| Local hosting | Vite dev server and Cloudflare local functions where supported | Manual integration testing |
| Accessibility | Keyboard testing and optional axe DevTools/CLI | Labels, focus, contrast and semantic checks |
| Performance | Browser DevTools and optional Lighthouse | Bundle, responsiveness and runtime checks |
| Dependency audit | `npm audit` | Dependency vulnerability review |
| Secret scan | Repository search or approved secret scanner | Ensuring keys are not committed |

If a proposed tool creates disproportionate setup cost in the one-week timeline, use documented manual testing and state the limitation in evidence.

---

## 4. Unit testing

Target: deterministic logic with no UI or network dependency.

### Areas

- Currency formatting and rounding.
- Budget arithmetic.
- Cost per serving.
- Grocery quantity combination.
- Unit conversion registry.
- Nutrition scaling by portion and servings.
- Daily and historical nutrition totals.
- Ingredient name normalisation.
- Allergy alias matching.
- Unknown ingredient handling.
- Fallback recipe matching.
- Guest record validation.
- Migration record validation.
- Deterministic ID generation.
- Zod request/response schemas.
- Date and week-range calculations.

### Planned unit test cases

| ID | Test | Expected result |
|---|---|---|
| U-CAL-01 | Budget RM80, actual spending RM30 | Remaining RM50 |
| U-CAL-02 | Recipe total RM12, 4 servings | Cost per serving RM3 |
| U-CAL-03 | 2 × 500 g plus 1 × 1 kg rice with conversion | Combined quantity 2 kg |
| U-CAL-04 | Missing price in grocery list | Item marked price unavailable; total excludes or flags it deterministically |
| U-CAL-05 | Currency mismatch between budget and expense | Error or warning; values are not added together |
| U-NUT-01 | Recipe 300 kcal per serving, 1 serving logged | 300 kcal logged |
| U-NUT-02 | Recipe 300 kcal per serving, 0.5 portion logged | 150 kcal logged |
| U-NUT-03 | Negative calories in manual log | Rejected by validation |
| U-NUT-04 | Missing nutrition source metadata | Estimate still labelled; warning recorded |
| U-ALL-01 | Allergy `peanut`, ingredient `groundnut` | Conflict detected through alias registry |
| U-ALL-02 | Unknown ingredient with allergy filter | Not marked safe; warning returned |
| U-FB-01 | Invalid Gemini JSON schema | Fallback selection path is triggered |
| U-FB-02 | No fallback match | Safe failure returned, not fabricated recipe |
| U-GUEST-01 | Corrupt guest JSON | Safe default returned without crash |
| U-GUEST-02 | Zero or negative quantity in guest record | Record rejected during validation |
| U-MIG-01 | Duplicate migration ID | Same deterministic destination ID produced |
| U-MIG-02 | Invalid guest record | Skipped or reported, not silently coerced |

---

## 5. Component testing

Target: reusable UI behaviour and explicit states.

### Components

- `AppShell`, sidebar and mobile navigation.
- `PageHeader`.
- Ingredient selector and chips.
- Recipe card and recipe detail.
- Budget form and summary.
- Grocery list and purchase row.
- Nutrition goal form and food log form.
- Macro progress and calorie progress.
- Week grid and meal slot.
- Student preset and equipment selectors.
- Cook With Me step card, checklist and timer.
- Dashboard cards and charts.
- `EmptyState`, `LoadingState`, `ErrorState` and `SuccessToast`.

### Required component cases

| ID | Test | Expected result |
|---|---|---|
| C-01 | Submit form with invalid fields | Field-level errors shown; input values preserved |
| C-02 | Async action in progress | Loading label/spinner shown; duplicate submit disabled |
| C-03 | Empty list | Empty state with next action |
| C-04 | Failed API request | Error state with retry where applicable |
| C-05 | Successful save | Clear success feedback |
| C-06 | Fallback recipe badge | Label reads as fallback, not AI-generated |
| C-07 | Estimated price badge | Clearly labelled estimate |
| C-08 | Allergy conflict | Danger alert with text and icon, not colour alone |
| C-09 | Ingredient chip remove | Chip removed from selection |
| C-10 | Meal slot change | Meal card updates without duplicate records |
| C-11 | Progress over budget | Danger state plus “Over budget” text |
| C-12 | Icon-only button | Accessible name present |

---

## 6. Integration testing

Target: connected module behaviour.

| ID | Flow | Expected result |
|---|---|---|
| INT-01 | Recipe generated → saved → added to meal planner | Meal references recipe; recipe not duplicated |
| INT-02 | Meal plan changed → grocery list regenerated | Ingredients combined by name and compatible unit |
| INT-03 | Grocery estimate → budget summary | Estimated spending and warning update |
| INT-04 | Grocery item marked purchased → expense created | Actual spending updates dashboard |
| INT-05 | Meal planned | No food log created |
| INT-06 | Meal marked completed | Still no food log created |
| INT-07 | User confirms eaten recipe | Food log created once with calculated nutrition |
| INT-08 | Recipe → Cook With Me → completion | Session state updates; no Gemini call for navigation/timer |
| INT-09 | All modules → dashboard | Dashboard aggregates real records only |
| INT-10 | Any module write failure | User sees safe error; no false success |
| INT-11 | Account switch | Previous user's private data not rendered |

---

## 7. API testing

Target: all planned Cloudflare Pages Function endpoints in [API_SPEC.md](./API_SPEC.md).

### Generic API cases

For every endpoint where applicable:

- Valid request returns documented shape.
- Missing required fields returns 400.
- Wrong field types return 400.
- Invalid ranges return 400.
- Wrong method returns 405.
- Non-JSON POST body returns 415 where implemented.
- Oversized request returns 413.
- Disallowed CORS origin is rejected.
- Rate-limit behaviour returns 429.
- Protected endpoints reject missing/invalid tokens with 401.
- Public endpoints do not require a token.
- Responses contain no secrets, tokens, stack traces or private records.
- Generated responses use correct `source` values.
- Cost and nutrition values are not trusted from Gemini.

### Endpoint-specific cases

| ID | Endpoint | Scenario | Expected |
|---|---|---|---|
| API-H-01 | `GET /api/health` | Valid GET | 200 status object |
| API-G-01 | `POST /api/recipes/generate` | Valid request, Gemini available | 200 suggestions with per-suggestion `source: "gemini"` (2026-12-05 shape) |
| API-G-02 | `POST /api/recipes/generate` | Gemini 429 | 200 labelled fallback or safe quota/fallback error |
| API-G-03 | `POST /api/recipes/generate` | Allergy conflict | Deterministic conflict handling |
| API-G-04 | `POST /api/recipes/generate` | Invalid servings | 400 INVALID_REQUEST |
| API-G-05 | `POST /api/recipes/generate` | Invalid Gemini JSON | 200 fallback if safe, otherwise 502 |
| API-G-06 | `POST /api/recipes/generate` | `recipeCount: 3`, AI returns one recipe | 200 with one `gemini` suggestion plus two `fallback` top-ups, never duplicates |
| API-G-07 | `POST /api/recipes/generate` | `recipeCount: 0` or `11` | 400 INVALID_REQUEST (1 to 10 accepted since the custom-count expansion) |
| API-G-08 | `POST /api/recipes/generate` | `dishName` with unsupported characters | 400 INVALID_REQUEST |
| API-G-09 | `POST /api/recipes/generate` | `dishName` with no library match, AI down | 200 fallback recipes with the honest "no library recipe matched" warning |
| API-G-10 | `POST /api/recipes/generate` | Many ingredients incl. a tier-1 protein, AI down | Prompt groups ingredients into the cooking hierarchy; library fill prefers recipes built around the user's centerpiece (2026-12-05) |
| API-G-11 | `POST /api/recipes/generate` | `cuisine: "any"`, `recipeCount: 4`, AI down | Fallback suggestions rotate cuisines across the set and include at most one fried-rice or rice-bowl format (2026-12-05) |
| API-G-12 | `POST /api/recipes/generate` | `recipeCount: 10`, AI down | 200 with ten distinct library suggestions (custom count, 2026-12-05) |
| API-M-01 | `POST /api/meal-plans/generate` | Valid 7-day request | 7-day structured plan (live 2026-12-05: 200, `source: gemini`) |
| API-M-02 | `POST /api/meal-plans/generate` | `days: 0` or `days: 8` | 400 INVALID_REQUEST (the schema accepts 1–7 days; `days: 6` is valid, so the earlier `days: 6 → 400` expectation was stale and has been corrected) |
| API-S-01 | `POST /api/substitutions/suggest` | Budget reason | Alternatives with deterministic saving |
| API-S-02 | `POST /api/substitutions/suggest` | Unsafe allergen match | Unsafe alternative excluded |
| API-C-01 | `POST /api/cooking/generate-steps` | No token | 401 UNAUTHORIZED |
| API-C-02 | `POST /api/cooking/generate-steps` | Valid token | Validated step guidance |
| API-F-01 | `GET /api/foods/search` | `q=egg` | Reference results with source/date |
| API-F-02 | `GET /api/foods/search` | Missing `q` | 400 INVALID_REQUEST |
| API-GR-01 | `GET /api/groceries/search` | `country=MY` | Estimated prices with disclaimer |
| API-GR-02 | `GET /api/groceries/search` | Unsupported country | 400 INVALID_REQUEST |

---

## 8. Authentication testing

| ID | Test | Expected result |
|---|---|---|
| AUTH-T-01 | Register with valid email/password | Account created; user state resolved |
| AUTH-T-02 | Register with weak/invalid password | Firebase error shown safely |
| AUTH-T-03 | Login with correct credentials | User signed in |
| AUTH-T-04 | Login with wrong password | Safe error; no private data shown |
| AUTH-T-05 | Password reset request | Firebase flow started; safe message |
| AUTH-T-06 | Google sign-in success | User signed in with Google provider |
| AUTH-T-07 | Google popup cancelled/error | Safe error; app remains usable |
| AUTH-T-08 | Protected route before auth resolves | No private data rendered |
| AUTH-T-09 | Protected API call with valid token | Accepted |
| AUTH-T-10 | Protected API call with invalid/expired token | 401 |
| AUTH-T-11 | Logout | Firebase sign-out and in-memory state cleared |
| AUTH-T-12 | Account A logout, Account B login | No Account A data visible |

---

## 9. Firestore security testing

Tests must use the Firebase emulator or a dedicated test project. Never use production user data.

| ID | Test | Expected result |
|---|---|---|
| DB-R-01 | UID A reads own recipe | Allowed |
| DB-R-02 | UID A writes own meal plan | Allowed |
| DB-R-03 | UID A reads UID B recipe | Denied |
| DB-R-04 | UID A writes UID B budget | Denied |
| DB-R-05 | UID A lists UID B meal subcollection | Denied |
| DB-R-06 | Unauthenticated user reads private logs | Denied |
| DB-R-07 | Unauthenticated user writes private data | Denied |
| DB-R-08 | Any user reads food catalogue | Allowed |
| DB-R-09 | Authenticated user writes food catalogue | Denied |
| DB-R-10 | Any user reads grocery catalogue | Allowed |
| DB-R-11 | Authenticated user writes grocery catalogue | Denied |
| DB-R-12 | Batch contains own write and other-UID write | Entire batch denied |

Security tests also include:

- Invalid Firebase ID token rejection.
- Secret scan of repository.
- Gemini key absence from frontend bundle.
- CORS allow-list check.
- Error response inspection for stack traces.

---

## 10. Guest-mode testing

| ID | Test | Expected result |
|---|---|---|
| G-T-01 | Generate and save recipe as guest | Stored in `bitewise_guest_v1` |
| G-T-02 | Reload browser | Guest data restored |
| G-T-03 | Corrupt JSON | App starts with safe defaults |
| G-T-04 | localStorage quota error | Visible warning; app does not crash |
| G-T-05 | localStorage unavailable | App remains usable with warning |
| G-T-06 | Guest attempts protected API | Rejected or not invoked |
| G-T-07 | Guest attempts Firestore private read | Denied |
| G-T-08 | Guest storage contains secrets | Automated scan finds none |
| G-T-09 | Invalid guest record shape | Record rejected or ignored safely |
| G-T-10 | Guest UI notice | Data described as temporary and device-specific |

---

## 11. Migration testing

**Status: Implemented (2026-12-03).** `src/test/guest-migration-service.test.ts` (19 cases, in-memory Firestore), `src/test/guest-migration-result.test.tsx` (6 cases) and `src/test/auth-context-migration.test.tsx` (5 cases) cover the rows below; the full journey was also exercised in production. The migration is automatic on sign-in (no permission prompt — 2026-12-03 product decision), so MIG-T-01's "decline" case is superseded by the failure/dismiss path that equally keeps the guest data local.

| ID | Test | Expected result |
|---|---|---|
| MIG-T-01 | Migration declined/dismissed or failed | Guest data remains local — Verified (result-notice suite + auth-context failure case; the notice can be dismissed and the data stays) |
| MIG-T-02 | Sign in with guest data | Supported records written automatically to the authenticated UID — Verified (auth-context wiring suite + production) |
| MIG-T-03 | Destination record conflict | Existing record not overwritten — Verified |
| MIG-T-04 | Write failure | Guest data preserved; retry available — Verified |
| MIG-T-05 | Duplicate migration retry | No duplicate authoritative records — Verified |
| MIG-T-06 | Successful verification | Local guest data cleared only after verification — Verified (service + production) |
| MIG-T-07 | Invalid guest record | Skipped or reported; not coerced — Verified (extra nutrition goals reported; guest payload itself schema-validated on read) |
| MIG-T-08 | Meal plan migration | Plan document with inline days is written once — Verified |
| MIG-T-09 | Batch limit boundary | Writes refused above 450 documents with an honest error — Verified (splitting is not needed at guest scale; the limit is enforced) |
| MIG-T-10 | Source labels | `source`, `basis` and `estimated` values preserved — Verified (recipe/price `source` fields copied through) |

---

## 12. AI integration testing

| ID | Test | Expected result |
|---|---|---|
| AI-T-01 | Valid prompt request | Gemini called with minimal structured fields |
| AI-T-02 | Prompt includes token/email/UID | Test fails; no private data may be sent |
| AI-T-03 | Valid structured response | Schema validation passes |
| AI-T-04 | Invalid JSON | Fallback path or safe error |
| AI-T-05 | Nutrition value from Gemini | Ignored; values recalculated locally |
| AI-T-06 | Cost value from Gemini | Ignored; values recalculated locally |
| AI-T-07 | Gemini timeout | Timeout handled; fallback attempted where applicable |
| AI-T-08 | Gemini quota exhaustion | Fallback or `AI_QUOTA_EXCEEDED` |
| AI-T-09 | Gemini 5xx | Fallback or `AI_UNAVAILABLE` |
| AI-T-10 | Model name unavailable | Safe configuration error; no hardcoded secret |

---

## 13. Fallback testing

| ID | Test | Expected result |
|---|---|---|
| FB-T-01 | Gemini HTTP 429 | Labelled fallback returned if available |
| FB-T-02 | Gemini HTTP 5xx | Labelled fallback returned if available |
| FB-T-03 | Network timeout | Labelled fallback returned if available |
| FB-T-04 | Invalid JSON | Labelled fallback returned if available |
| FB-T-05 | Schema validation failure | Labelled fallback returned if available |
| FB-T-06 | Generated recipe contains known allergen | Rejected and replaced or safe conflict |
| FB-T-07 | No suitable fallback | Safe error; no fabricated recipe |
| FB-T-08 | Fallback source label | `source: "fallback"` shown to user |
| FB-T-09 | Fallback nutrition/cost | Recalculated from reference data |
| FB-T-10 | Fallback not described as AI-generated | UI wording and API label verified |

---

## 14. Nutrition calculation testing

| ID | Test | Expected result |
|---|---|---|
| NUT-T-01 | Reference food per 100 g scaled to 150 g | Correct calorie and macro values |
| NUT-T-02 | Recipe per-serving value with 2 servings logged | Totals doubled |
| NUT-T-03 | Partial portion 0.5 | Totals halved |
| NUT-T-04 | Manual invalid calories | Rejected |
| NUT-T-05 | Missing macro value | Handled deterministically and labelled estimate |
| NUT-T-06 | Daily total across multiple logs | Correct sum |
| NUT-T-07 | Planned meal only | No food log and no calorie total change |
| NUT-T-08 | Explicit eaten confirmation | Food log created and total updates |
| NUT-T-09 | Nutrition goal target zero/negative | Rejected |
| NUT-T-10 | Charts with no logs | Empty chart state, not fake data |

---

## 15. Budget calculation testing

| ID | Test | Expected result |
|---|---|---|
| BUD-T-01 | Weekly budget RM80, actual RM30 | Remaining RM50 |
| BUD-T-02 | Estimated cost above budget | Warning shown |
| BUD-T-03 | Actual spending above budget | Danger state and “Over budget” text |
| BUD-T-04 | Duplicate grocery items | Quantities combined before costing |
| BUD-T-05 | Missing price | Item flagged; deterministic total behaviour |
| BUD-T-06 | Currency mismatch | No cross-currency total; warning or error |
| BUD-T-07 | Zero/negative budget | Rejected |
| BUD-T-08 | Cost per serving | Total divided by servings correctly |
| BUD-T-09 | Expense marked purchased | Actual spending chart updates |
| BUD-T-10 | No expenses | Empty state, not zero fake history |

---

## 16. End-to-end testing

### Detailed E2E scenarios

#### E2E-01 — Guest generates and saves a recipe

1. Open `/recipes` as guest.
2. Select egg, rice and tofu as available ingredients.
3. Set allergy `peanut`, cuisine `Malaysian`, time 20 minutes and servings 2.
4. Submit generation request.
5. Confirm a recipe is displayed with valid structure.
6. Confirm nutrition and cost are labelled estimates.
7. Confirm source is `gemini` or `fallback`.
8. Save the recipe.
9. Reload the page.
10. Confirm the saved recipe is restored from `bitewise_guest_v1`.

Expected: no account required; no fake success; data persists locally.  
Covers: AC-GEN-01, AC-GEN-02, AC-GEN-03, AC-GEN-04, AC-GEN-05, AC-AUTH-01.

#### E2E-02 — Guest adds a recipe to a meal plan

1. Start from a saved recipe.
2. Choose “Add to meal planner”.
3. Select Monday lunch.
4. Set servings to 2.
5. Save the plan.
6. Open `/meal-planner`.
7. Confirm the meal appears in Monday lunch with the correct recipe and servings.
8. Reload and confirm persistence.

Expected: no duplicate recipe record is created.  
Covers: AC-GEN-05, AC-MEAL-01, AC-MEAL-02, AC-AUTH-01.

#### E2E-03 — Grocery list is generated from a meal plan

1. Create a plan with two meals sharing rice.
2. Set different quantities for each meal.
3. Open the grocery list.
4. Confirm duplicate rice ingredients are combined.
5. Confirm compatible units are converted consistently.
6. Confirm estimated total uses catalogue estimates.
7. Confirm estimates are labelled.

Expected: combined quantities and deterministic cost.  
Covers: AC-BUD-02, AC-MEAL-03.

#### E2E-04 — Budget is recalculated

1. Set a weekly budget of RM80.
2. Generate a grocery estimate above RM80.
3. Confirm warning appears.
4. Mark one grocery item purchased.
5. Enter an actual price of RM30.
6. Confirm actual spending becomes RM30.
7. Confirm remaining budget becomes RM50.
8. Confirm chart reflects the actual expense.

Expected: estimated and actual values remain distinguishable.  
Covers: AC-BUD-01, AC-BUD-02, AC-BUD-03, AC-BUD-04, AC-DASH-01.

#### E2E-05 — User logs an actually consumed meal

1. Plan a recipe for lunch.
2. Confirm no food log exists after planning.
3. Mark the meal completed.
4. Confirm no food log exists after completion.
5. Select “I ate this”.
6. Confirm portion of 1 serving.
7. Submit.
8. Confirm one food log is created.
9. Confirm daily calorie and macro totals update.
10. Confirm dashboard nutrition summary updates.

Expected: only explicit eating confirmation logs food.  
Covers: AC-NUT-01, AC-NUT-02, AC-NUT-03, AC-NUT-04, AC-MEAL-03, AC-DASH-01.

#### E2E-06 — Guest data is imported into an account

1. Accumulate guest recipes, budget, meal plan and food log.
2. Sign up or log in from the guest session (the sidebar's Sign in button).
3. Confirm the migration runs automatically and the result notice appears.
4. Confirm supported records appear under the authenticated UID.
5. Confirm conflict handling for a pre-existing record.
6. Confirm migration retry does not duplicate records.
7. Confirm local guest data clears only after verification.

Expected: automatic sign-in-triggered transfer, deterministic IDs, no silent overwrite.  
Covers: AC-AUTH-02, AC-AUTH-03, AC-SEC-01.

#### E2E-07 — Gemini fails and fallback activates

1. Stub or configure Gemini to return HTTP 429.
2. Submit a valid recipe request.
3. Confirm response succeeds with `source: "fallback"`.
4. Confirm UI does not say AI-generated.
5. Confirm nutrition and cost are recalculated locally.
6. Repeat with invalid JSON and timeout.

Expected: app remains usable and source is honest.  
Covers: AC-GEN-02, AC-GEN-04, AC-MEAL-04.

#### E2E-08 — User cannot access another user's data

1. Sign in as User A and create a recipe.
2. Sign out.
3. Sign in as User B.
4. Attempt to navigate to User A's recipe URL or document ID.
5. Attempt direct Firestore read using test UID A path.
6. Confirm permission-denied or safe not-found state.
7. Confirm User B dashboard contains only User B data.

Expected: no cross-user read, write, list or count.  
Covers: AC-SEC-01, AC-AUTH-04.

#### E2E-09 — User logs out and private data is cleared

1. Sign in as User A.
2. Load private dashboard and recipe data.
3. Log out.
4. Confirm protected routes redirect or show public state.
5. Sign in as User B.
6. Confirm no User A data appears in UI, cache or dashboard.
7. Confirm token state belongs only to User B.

Expected: in-memory private state cleared.  
Covers: AC-AUTH-04, AC-SEC-01.

### Additional E2E coverage

| ID | Journey | Acceptance criteria |
|---|---|---|
| E2E-10 | Student mode generates affordable suggestion | AC-STU-01, AC-STU-02 |
| E2E-11 | Cook With Me completes a recipe | AC-COOK-01, AC-COOK-02, AC-COOK-03 |
| E2E-12 | Dashboard shows real aggregated data | AC-DASH-01, AC-DASH-02 |
| E2E-13 | Direct refresh of every route | AC-DEP-01 |
| E2E-14 | Invalid token on protected endpoint | AC-API-01 |

---

## 17. Responsive testing

Test every major page at:

- 375 px mobile width.
- 768 px tablet width.
- 1280 px desktop width.

Checks:

| ID | Check | Expected result |
|---|---|---|
| RESP-01 | Sidebar/mobile navigation | Correct layout at breakpoint |
| RESP-02 | Forms | Inputs and errors usable without zoom/overflow |
| RESP-03 | Meal planner grid | Readable on mobile; no horizontal scroll unless justified |
| RESP-04 | Charts | Simplify or stack on small screens |
| RESP-05 | Tables | Convert to cards or remain readable |
| RESP-06 | Primary actions | Visible and reachable |
| RESP-07 | Budget/calorie summaries | Prominent on mobile |
| RESP-08 | Touch targets | At least 44 px for key controls |

---

## 18. Accessibility testing

Checks:

| ID | Check | Expected result |
|---|---|---|
| A11Y-01 | Keyboard navigation | All critical controls reachable |
| A11Y-02 | Visible focus | Focus ring present |
| A11Y-03 | Form labels | Every input has a label |
| A11Y-04 | Error association | Errors linked to fields |
| A11Y-05 | Icon-only buttons | `aria-label` present |
| A11Y-06 | Status meaning | Not conveyed by colour alone |
| A11Y-07 | Contrast | WCAG AA where practical |
| A11Y-08 | Dialogs | Focus trapped and Escape closes |
| A11Y-09 | `aria-live` | Async status announced politely |
| A11Y-10 | Reduced motion | Non-essential animation disabled where applicable |

Automated checks may be used, but manual keyboard testing is required for critical journeys.

---

## 19. Performance testing

Targets are proposed for the MVP and are not measured results.

| ID | Area | Target | Evidence |
|---|---|---|---|
| PERF-01 | Initial JS bundle | Proposed <500 KB gzipped where practical | Build output or Lighthouse |
| PERF-02 | Local page navigation | Under 1 second for cached routes | Browser timing |
| PERF-03 | Non-AI API response | p95 under 2 seconds in preview | Manual/API logs |
| PERF-04 | Gemini generation | Explicit timeout; fallback within documented flow | Timeout/fallback test |
| PERF-05 | Dashboard render | No unbounded list rendering | Code review and browser check |
| PERF-06 | Guest storage writes | No blocking of main UI for large data | Manual check |
| PERF-07 | Image/icon payload | No unnecessary large assets | Build review |
| PERF-08 | Dependency audit | No known critical vulnerabilities at launch | `npm audit` evidence |

---

## 20. Deployment testing

| ID | Test | Expected result |
|---|---|---|
| DEP-T-01 | `npm run build` | Build succeeds |
| DEP-T-02 | `npm run typecheck` | Type check succeeds |
| DEP-T-03 | Cloudflare Functions deployed | `/api/health` responds on preview |
| DEP-T-04 | Direct refresh `/dashboard` | SPA fallback serves app |
| DEP-T-05 | Direct refresh all routes | All planned routes work |
| DEP-T-06 | Firebase authorised domains | Auth works on preview/production origin |
| DEP-T-07 | Firestore rules published | Correct rules in correct project |
| DEP-T-08 | Gemini secret configured | AI endpoint works or falls back safely |
| DEP-T-09 | Secret scan | Gemini key absent from bundle and Git |
| DEP-T-10 | Error pages | No stack traces or internal paths |
| DEP-T-11 | CORS | Only allowed origins accepted |
| DEP-T-12 | Deployment URL | Recorded only after verification |

---

## 21. Test cases for all seven features

### F1 — AI Recipe Generator

| ID | Test case | Expected result |
|---|---|---|
| F1-T01 | Generate with valid ingredients and preferences | Structured recipe returned |
| F1-T02 | Generate with unknown ingredient | No unsafe allergen claim |
| F1-T03 | Generate with known allergy | Conflict excluded or replaced |
| F1-T04 | Invalid Gemini JSON | Fallback or safe error |
| F1-T05 | Check nutrition and cost | Recalculated locally and labelled estimates |
| F1-T06 | Save recipe | Persisted via guest storage or Firestore |
| F1-T07 | Regenerate | New valid result or fallback |
| F1-T08 | Add to planner | Meal created without duplicate recipe |
| F1-T09 | Launch Cook With Me | Stored instructions used |

### F2 — Smart Budget Planner

| ID | Test case | Expected result |
|---|---|---|
| F2-T01 | Create daily/weekly/monthly budget | Validated and stored |
| F2-T02 | Grocery estimate | Uses catalogue and labels estimate |
| F2-T03 | Duplicate ingredients | Combined |
| F2-T04 | Missing price | Flagged deterministically |
| F2-T05 | Actual purchase | Expense created with actual price |
| F2-T06 | Remaining budget | Correct arithmetic |
| F2-T07 | Over-budget warning | Warning/danger state shown |
| F2-T08 | Currency mismatch | No invalid cross-currency sum |

### F3 — Nutrition Tracker

| ID | Test case | Expected result |
|---|---|---|
| F3-T01 | Set goals | Targets validated and stored |
| F3-T02 | Manual food log | Created with valid nutrition |
| F3-T03 | Recipe log after confirmation | Created with calculated nutrition |
| F3-T04 | Planned meal only | No food log |
| F3-T05 | Portion change | Nutrition scales correctly |
| F3-T06 | Daily summary | Updates from logs |
| F3-T07 | History chart | Uses real logs only |
| F3-T08 | Invalid nutrition values | Rejected |

### F4 — Weekly Meal Planner

| ID | Test case | Expected result |
|---|---|---|
| F4-T01 | Seven-day grid | Correct slots present |
| F4-T02 | Add/replace/remove meal | State updates correctly |
| F4-T03 | Change servings | Cost and nutrition recalculate |
| F4-T04 | Generate weekly plan | Seven-day structure |
| F4-T05 | Fallback plan | Source labelled fallback |
| F4-T06 | Grocery integration | Combined list updates |
| F4-T07 | Complete meal | No food log created |

### F5 — Student Survival Mode

Implemented (Phase 6 A). Deterministic coverage in `src/test/shared-student-mode.test.ts`, `src/test/shared-fallback-recipes.test.ts` and `src/test/shared-meal-plan-generation.test.ts`.

| ID | Test case | Expected result |
|---|---|---|
| F5-T01 | Budget preset | Filters/ranks suggestions |
| F5-T02 | Equipment filter | Unavailable equipment excluded |
| F5-T03 | Experience filter | Simpler recipes prioritised |
| F5-T04 | Time filter | Recipes within time limit |
| F5-T05 | Allergy filter | Known allergens excluded |
| F5-T06 | Add suggestion to planner | Meal slot populated |

### F6 — Cook With Me

Implemented (Phase 4; guided flow delivered in Phase 6 B). Deterministic coverage in `src/test/cook-session-guided.test.tsx`, `src/test/cooking-session-service.test.ts` and `src/test/shared-guided-cooking.test.ts`.

| ID | Test case | Expected result |
|---|---|---|
| F6-T01 | Open recipe | Stored steps shown; no Gemini call |
| F6-T02 | Next/previous step | State updates |
| F6-T03 | Ingredient checklist | Checked state persists |
| F6-T04 | Timer start/pause/resume | Timer state correct |
| F6-T05 | Pause/resume session | Same step and checklist restored |
| F6-T06 | Completion | Completion screen and status stored |
| F6-T07 | Guided-mode keyboard navigation | ← → arrow keys move the focused step; typing in the log form is unaffected |
| F6-T08 | Timer pre-fill | A step stating "for N minutes" offers an N-minute timer; unstated time offers none |
| F6-T09 | Measurement guide | Catalogue conversions (tbsp/tsp/cup/piece → g) per ingredient; unknowns flagged, never guessed |
| F6-T10 | Cooking tips | Keyword-matched curated tips shown where available, honestly omitted otherwise |
| F6-T11 | Log this meal | Completion CTA logs through the existing confirmed food-log flow (duplicate-safe) |

### F7 — Complete Progress Dashboard

| ID | Test case | Expected result |
|---|---|---|
| F7-T01 | Empty dashboard | Empty states, no fake numbers |
| F7-T02 | Budget card | Reflects real budget/expenses |
| F7-T03 | Nutrition card | Reflects real food logs |
| F7-T04 | Meal completion card | Reflects real plan state |
| F7-T05 | Spending chart | Uses expense records |
| F7-T06 | Nutrition trend | Uses food logs |
| F7-T07 | Quick links | Navigate correctly |
| F7-T08 | Duplicate records check | No dashboard-only authoritative data |

---

## 22. Edge cases

| ID | Edge case | Expected behaviour |
|---|---|---|
| EDGE-01 | Empty ingredient input | Validation error; no request sent |
| EDGE-02 | Invalid ingredient characters/type | Rejected by schema |
| EDGE-03 | Unknown allergen name | Not treated as safe; warning or registry error |
| EDGE-04 | Zero quantity | Rejected |
| EDGE-05 | Negative quantity or budget | Rejected |
| EDGE-06 | Missing grocery price | Flagged; deterministic total behaviour |
| EDGE-07 | Currency mismatch | Blocked or warned; no mixed sum |
| EDGE-08 | Duplicate grocery items | Combined by normalised name and compatible unit |
| EDGE-09 | Invalid nutrition value | Rejected or recalculated; never trusted blindly |
| EDGE-10 | API timeout | Retry/fallback/error state |
| EDGE-11 | Gemini quota exhaustion | Fallback or `AI_QUOTA_EXCEEDED` |
| EDGE-12 | Firestore permission denial | Safe access message; no crash |
| EDGE-13 | localStorage unavailable | Warning; app remains usable |
| EDGE-14 | Migration failure | Guest data preserved; retry available |
| EDGE-15 | Duplicate migration retry | No duplicate records; no overwrite |
| EDGE-16 | Corrupt guest JSON | Safe defaults |
| EDGE-17 | Oversized API request | 413 |
| EDGE-18 | Invalid JSON body | 400 or 415 |
| EDGE-19 | Empty dashboard data | Empty state |
| EDGE-20 | No fallback match | Safe error; no fabricated recipe |

---

## 23. Measurable coverage goals

These are targets for a one-week MVP, not results.

| Area | Goal |
|---|---|
| Pure calculation modules | 100% of defined numeric cases pass; 100% branch coverage for critical arithmetic where measurable |
| Validation schemas | 100% of valid and invalid fixture cases pass |
| Unit coverage | ≥80% lines/statements for `shared/lib` once it exists |
| Component coverage | 100% state coverage for loading, error, empty and success on major flows |
| API coverage | 100% of endpoints have valid, invalid, wrong-method and auth cases |
| Firestore rules | 100% of DB-R-01 to DB-R-12 pass |
| Auth flows | 100% of AUTH-T-01 to AUTH-T-12 pass where credentials are available |
| Fallback triggers | 100% of FB-T-01 to FB-T-10 pass |
| Feature test cases | 100% of F1–F7 critical cases pass |
| E2E scenarios | 100% of E2E-01 to E2E-09 pass |
| Route refresh | 100% of planned routes pass |
| Responsive | 100% of major pages checked at 375/768/1280 px |
| Accessibility | No known critical keyboard/label/contrast issues on critical flows |
| Build | `npm run build` succeeds |
| Type check | `npm run typecheck` succeeds |
| Security | No secrets in Git or frontend bundle; cross-user tests pass |
| Dependency audit | No unresolved critical vulnerabilities at launch |

If any target cannot be met, record it as unmet or blocked rather than lowering the target silently.

---

## 24. Test execution commands and expected evidence

Commands become available only after repository bootstrap and package scripts exist.

| Check | Planned command | Expected evidence |
|---|---|---|
| Install dependencies | `npm install` | Command output and `package-lock.json` |
| Type check | `npm run typecheck` or `npx tsc --noEmit` | Successful command log |
| Unit tests | `npm run test:unit` or `npx vitest run` | Test summary and failure details if any |
| Unit coverage | `npm run test:unit:coverage` | Coverage report |
| Component tests | `npm run test:component` | Test summary |
| API tests | `npm run test:api` | Test summary and API fixtures |
| Firestore rules tests | `npm run test:rules` after `npx firebase emulators:start --only auth,firestore` | Rules test output |
| E2E tests | `npm run test:e2e` or `npx playwright test` | Test report, screenshots/traces on failure |
| Dependency audit | `npm audit` | Audit result |
| Production build | `npm run build` | Build log and `dist/` output |
| Preview server | `npm run preview` | Local URL smoke-test notes |
| Cloudflare local functions | `<CLOUDFLARE_LOCAL_COMMAND>` | API smoke-test notes |
| Deployment smoke test | Browser checks on `<PREVIEW_URL>` or `<PRODUCTION_URL>` | Screenshots and route-refresh results |
| Secret scan | Approved repository scan | Scan result |
| Accessibility scan | Optional `npx @axe-core/cli <url>` | Report plus manual keyboard notes |
| Performance check | Browser DevTools or Lighthouse on real URL | Report file or screenshots |

Evidence labels:

- **Pass** — command executed successfully.
- **Fail** — command executed and failed; failure retained.
- **Not run** — command was not executed.
- **Blocked** — missing credentials/configuration prevented execution.
- **Configured, untested** — configuration exists but no successful verification evidence exists.

---

## 25. Acceptance criteria traceability

Acceptance criterion IDs match `docs/PRD.md`.

| Acceptance criterion | Test IDs |
|---|---|
| AC-GEN-01 | F1-T01, E2E-01, component tests |
| AC-GEN-02 | API-G-01, API-G-05, U schema tests, E2E-01 |
| AC-GEN-03 | U-ALL-01, U-ALL-02, API-G-03, F1-T02, F1-T03 |
| AC-GEN-04 | API-G-01, API-G-02, FB-T-08, E2E-01, E2E-07 |
| AC-GEN-05 | F1-T06–F1-T09, E2E-01, E2E-02 |
| AC-BUD-01 | F2-T01, E2E-04 |
| AC-BUD-02 | U-CAL-01–U-CAL-04, F2-T02, F2-T03, E2E-03 |
| AC-BUD-03 | F2-T07, E2E-04 |
| AC-BUD-04 | F2-T05, E2E-04 |
| AC-NUT-01 | F3-T01, E2E-05 |
| AC-NUT-02 | F3-T04, F4-T07, E2E-05 |
| AC-NUT-03 | F3-T02, F3-T03, E2E-05 |
| AC-NUT-04 | U-NUT-01, F3-T06, F3-T07, E2E-05 |
| AC-MEAL-01 | F4-T01, E2E-02 |
| AC-MEAL-02 | F4-T02, F4-T03, E2E-02 |
| AC-MEAL-03 | INT-02, INT-03, F4-T06, E2E-03, E2E-04 |
| AC-MEAL-04 | API-M-01, API-M-02, F4-T04, F4-T05 |
| AC-STU-01 | F5-T01–F5-T04, E2E-10 |
| AC-STU-02 | F5-T05, E2E-10, allergy unit tests |
| AC-COOK-01 | F6-T01, E2E-11 |
| AC-COOK-02 | F6-T02–F6-T05, E2E-11 |
| AC-COOK-03 | F6-T06, E2E-11 |
| AC-DASH-01 | F7-T02–F7-T06, E2E-04, E2E-05, E2E-12 |
| AC-DASH-02 | F7-T01, F7-T08, E2E-12 |
| AC-AUTH-01 | G-T-01–G-T-10, E2E-01, E2E-02 |
| AC-AUTH-02 | AUTH-T-01–AUTH-T-07, E2E-06 |
| AC-AUTH-03 | MIG-T-01–MIG-T-10, E2E-06 |
| AC-AUTH-04 | AUTH-T-11, AUTH-T-12, E2E-09 |
| AC-SEC-01 | DB-R-01–DB-R-12, E2E-08, E2E-09 |
| AC-API-01 | API tests, AUTH-T-09, AUTH-T-10, E2E-14 |
| AC-DEP-01 | DEP-T-04, DEP-T-05, E2E-13 |

---

## 26. Defect severity

| Severity | Example | Action |
|---|---|---|
| Critical | Cross-user exposure, secret leak, allergy safety failure, auto-logging eaten food | Stop release until fixed |
| High | Wrong budget/nutrition calculation, migration data loss, broken core feature | Fix before demo |
| Medium | Broken empty state, route error, auth UI issue | Fix if time permits |
| Low | Visual inconsistency or minor copy issue | Backlog |

---

## 27. Evidence log

Executed on 2026-12-05 against the working tree and the production deployment. Each row records a command or browser flow that actually ran.

| Date | Phase | Command/test | Result | Evidence |
|---|---|---|---|---|
| 2026-12-05 | Gates | `npm run typecheck` | Pass | `tsc --noEmit`, no diagnostics |
| 2026-12-05 | Gates | `npm run lint` | Pass | 0 errors, 4 known warnings (`auth-context` react-refresh; RHF `watch()` in three forms) |
| 2026-12-05 | Gates | `npm run test` | Pass | 628 tests / 54 suites, 12.27 s |
| 2026-12-05 | Gates | `npm run build` | Pass | `index-7c3fqf1x.js` (1,949.99 kB / 535.84 kB gzip); `student-mode-page-eCmBO4e-.js` (7,635.94 kB / 1,527.97 kB gzip) |
| 2026-12-05 | Security | Firestore live matrix | Pass | Owner read 200; every cross-tenant read/write 403; batch 403 with own path absent; catalogue write 403; unauth private read 403 (see `SECURITY_CHECKLIST.md` §31) |
| 2026-12-05 | Security | API live matrix | Pass | 405/415/400/401/403/413 on the documented probes; valid generation 200 `source: gemini` (see §31) |
| 2026-12-05 | Accessibility | Lighthouse (dashboard) | Pass | Pre-fix audit 0.96 / 1.0 / 0.83 exposed the contrast and `robots.txt` defects; after the fixes and redeploy the live audit is **1.0 / 1.0 / 1.0 with zero failures and zero console errors** |
| 2026-12-05 | Deployment | Direct route loads | Pass | `/dashboard`, `/recipes`, `/budget`, `/nutrition`, `/meal-planner`, `/student-mode`, `/cook` all loaded with real content and zero console errors |
| 2026-12-05 | Dependencies | `npm audit --omit=dev` | Fail (disclosed) | 5 high advisories in transitive `@grpc/grpc-js` / `websocket-driver`; fix requires a breaking Firebase downgrade |

### End-to-end journeys (production)

| Journey | Steps executed | Result | Evidence |
|---|---|---|---|
| 1. Guest generate → save → planner | Guest mode → `/recipes` → generate with egg/rice/tofu → save → add to Monday dinner | Pass | Guest storage grew to 3,596 bytes; recipe `gemini-e12e60a5…` and plan `plan-2026-11-30` with Monday dinner persisted; zero console errors |
| 2. Plan → grocery → costs → budget | `/budget` save RM 80/week → `/meal-planner` generate week → `/budget` re-read | Pass | 21 meals planned, estimate RM 75.58; grocery estimate RM 75.50 (94.4% of RM 80, "Near limit"), 27 grocery rows, estimates labelled |
| 3. Cook → complete → log eaten → nutrition | `/cook` guided session → finish steps → log 2 portions → `/nutrition` → `/dashboard` | Pass | "All steps completed"; Malaysian Tofu Soup logged 780 kcal (390 × 2); nutrition history shows 780 kcal / 12.6 g protein / 144 g carbs / 15.2 g fat; dashboard aggregates 780 kcal |
| 4. Guest → signup → import → Firestore | Guest session → signup Account A | Pass | "Imported 3 records"; guest storage cleared; recipe and plan present in Firestore under Account A; cross-read of the original account 403 |
| 5. Logout → second account isolation | Sign out Account A → signup Account B | Pass | Account B dashboard showed no budget, 0 kcal, no plans, no spending; B own read 200, B → original 403 |
| 6. Gemini unavailable → fallback | Production force not permitted (no Cloudflare secret access) | Not run on production | Fallback chain covered by Vitest; live Gemini was available throughout |

### Feature checks (production)

| Feature | Result | Evidence |
|---|---|---|
| AI Recipe Generator | Pass | 10 distinct Gemini suggestions, honest partial-estimate and allergen warnings, save and planner actions |
| Smart Budget Planner | Pass | Budget save, estimate vs actual separation, "Mark purchased" recorded Bok choy RM 2.50, actual RM 5.74 |
| Nutrition Tracker | Pass | Confirmed meal log, daily total, 14-day history, macros |
| Weekly Meal Planner | Pass | 7-day generation, 21 meals, per-slot costs, "I ate this" confirmation |
| Student Survival Mode | Pass | Profile saved to `users/{uid}/profile/student` (tight / stove / malaysian / 30 min), ranked suggestions |
| Cook With Me | Pass | Guided steps, timer, ingredient checklist, completion, log-to-nutrition |
| Progress Dashboard | Pass | Aggregates real budget, spending, calories and meal completion; no sample data |

### Defects found and fixed during Phase 7

| Defect | Severity | Fix | Verification |
|---|---|---|---|
| `text-subtle` labels failed WCAG AA (2.91–3.07:1 on cream/white) | Medium (accessibility) | Token changed to `#66736B` (≥4.59:1 on cream, white and canvas) in `tailwind.config.ts` and `DESIGN_SYSTEM.md` | Token contrast recomputed; gates re-run; live Lighthouse Accessibility 1.0 |
| Success badge failed AA by rounding (4.48:1) | Low | Success token changed to `#2C7749` (4.87:1 on `success-bg`) | Contrast recomputed; gates re-run; live Lighthouse 1.0 |
| `/robots.txt` served the SPA HTML (18 Lighthouse errors) | Low (SEO) | Added valid `public/robots.txt` | Live `/robots.txt` returns 200 `text/plain`; live SEO 1.0 |
| Student-mode chunk is 7.64 MB (1.53 MB gzip) | Medium (performance) | Not fixed (requires splitting the bundled fallback library) | Build output; disclosed as a limitation |

---

## 28. Rules for reporting results

- Write **Pass** only after successful execution.
- Write **Fail** with failure details.
- Write **Not run** when no execution occurred.
- Write **Blocked** when credentials or configuration are missing.
- Never infer success from code presence.
- Never label an endpoint, integration or deployment tested without evidence.
- Never hardcode fake test success.
- Update this document with real evidence only after execution.

---

## 29. Final definition-of-done checklist

A task or release is done only when every applicable item is true:

- [x] Functionality is implemented.
- [x] TypeScript checks passed.
- [x] Relevant tests executed.
- [x] Unit, component, API and E2E evidence recorded where applicable (E2E = live browser journeys, not Playwright).
- [x] Firestore rules tests executed for private data and catalogue access (live REST matrix, 2026-12-05).
- [ ] Fallback behaviour executed with forced Gemini failure (automated only; production force blocked by secret access).
- [x] Migration tests executed, including duplicate retry and failure preservation (Vitest + live Journey 4).
- [x] No planned meal automatically created a food log in tested flows.
- [x] Build successful.
- [x] Errors found during checks are fixed or explicitly accepted (contrast, `robots.txt`; dependency advisories and chunk size disclosed).
- [x] Documentation updated to match implementation.
- [x] No secrets, private records or fake data found in reviewed outputs (bundle scan: only the public Firebase web key).
- [x] Responsive and accessibility checks completed for critical flows (Lighthouse + CSS review; live narrow-width sweep limited by the harness).
- [x] Deployment smoke tests executed if deployment was performed.
- [x] No known critical regressions.
- [x] Evidence labels are honest: Pass, Fail, Not run, Blocked or Configured/untested.
- [x] Status labels in documentation updated only after verification.
