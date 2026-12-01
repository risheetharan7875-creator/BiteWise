# BiteWise Product Requirements Document

Status: **Written**. Product capabilities are **Planned** unless explicitly marked otherwise.  
Last reviewed: 2026-12-01  
Source of truth: BiteWise Master Prompt.

## 1. Document control

| Field | Value |
|---|---|
| Product name | BiteWise |
| Tagline | Eat Smart. Spend Less. |
| Product category | AI-powered budget meal planner and nutrition management web application |
| Primary market | Malaysia first, with international usability in mind |
| Default currency | Malaysian Ringgit, MYR/RM |
| Delivery context | One-week university hackathon MVP |
| Budget constraint | Free-tier technologies only |
| Current implementation status | Not implemented in repository except documentation and initial Git setup |

## 2. Product overview

BiteWise helps users answer one practical question:

> What can I cook with the ingredients I already have, within my available budget, while meeting my nutritional goals?

It combines recipe generation, budget planning, grocery management, weekly meal planning, nutrition tracking, student-focused recommendations, guided cooking and a progress dashboard into one connected web application.

BiteWise is not intended to be a collection of unrelated recipe, budget and calorie tools. Each module shares relevant information with the others:

- Recipes can be added to the meal planner.
- Meal plans generate grocery lists.
- Grocery lists feed budget estimates.
- Budget constraints influence substitutions and affordable suggestions.
- Eaten meals can be logged into the nutrition tracker only after explicit user confirmation.
- Cook With Me uses stored recipe instructions.
- The dashboard aggregates real data from the other modules.

## 3. Problem statement

Students and young adults often struggle to:

- Decide what to cook using ingredients already at home.
- Prepare affordable and nutritious meals.
- Manage weekly and monthly grocery expenses.
- Plan meals according to a fixed budget.
- Understand the nutritional value of meals.
- Reduce unnecessary grocery purchases and food waste.
- Find recipes that match cooking skill, equipment and available time.

Existing recipe applications often emphasise discovery without properly integrating budget, ingredient availability and nutrition planning.

## 4. Product goals

1. Generate useful recipes based on available ingredients and user preferences.
2. Estimate recipe and grocery costs using deterministic application logic.
3. Help users create affordable weekly meal plans.
4. Monitor daily calorie and macronutrient intake.
5. Help users manage grocery spending.
6. Make cooking easier through guided instructions.
7. Provide a student-friendly experience for users with limited budgets, equipment and experience.
8. Support guest usage while offering registered users persistent cloud storage.

## 5. Target users

Primary audience:

- University and college students.
- Young working adults living independently.

Secondary audiences:

- Individuals managing limited food budgets.
- Beginners learning how to cook.
- People interested in balanced eating.
- Households planning meals and grocery expenses.
- People with dietary restrictions or allergies.

### Personas

| Persona | Need | BiteWise value |
|---|---|---|
| Student on a weekly RM budget | Stretch groceries across seven days | Budget planner, cheap recipes, grocery list, student mode |
| Busy young worker | Decide dinner quickly | Ingredient-based recipe generation and time filters |
| Beginner cook | Simple instructions and limited equipment | Cook With Me and equipment-based suggestions |
| Fitness-focused user | Track calories and macros | Nutrition tracker and explicit eaten-meal logging |
| Household planner | Coordinate meals and purchases | Weekly planner, combined grocery quantities, spending tracker |

## 6. Scope

### 6.1 Confirmed MVP features

| ID | Feature | Status |
|---|---|---|
| F1 | AI Recipe Generator | Planned |
| F2 | Smart Budget Planner | Planned |
| F3 | Nutrition Tracker | Planned |
| F4 | Weekly Meal Planner | Planned |
| F5 | Student Survival Mode | Planned |
| F6 | Cook With Me | Planned |
| F7 | Complete Progress Dashboard | Planned |
| A1 | Guest mode with localStorage | Planned |
| A2 | Firebase email/password and Google authentication | Planned |
| A3 | Guest-to-account migration | Planned |
| A4 | Firestore persistence for registered users | Planned |
| A5 | Gemini API with fallback recipe dataset | Planned |

### 6.2 In scope for the four core features

- Ingredient selection and generated recipe results.
- Allergy, diet, cuisine, fitness goal, time and serving filters.
- Recipe detail with ingredients, steps, nutrition and cost.
- Daily, weekly and monthly budgets.
- Grocery list generation and actual purchase tracking.
- Nutrition profile, targets, manual logs and trends.
- Seven-day meal planner with four meal slots per day.

### 6.3 In scope for supporting features

- Student budget presets, equipment and experience filters.
- Beginner-friendly, one-pot and batch-cooking suggestions.
- Step-by-step cooking assistant with checklist, timer and completion screen.
- Dashboard with budget, nutrition, meal plan and spending summaries.

### 6.4 Out of scope for MVP

- Live supermarket price integration.
- Medical or clinical nutrition advice.
- Barcode scanning.
- Fridge photo ingredient detection.
- Social sharing or community recipes.
- Paid subscriptions.
- Native mobile applications.
- Custom domain purchase.
- Advanced loyalty or promotion features.

### 6.5 Deferred to post-hackathon

- Additional countries and currencies beyond the initial data model support.
- International grocery catalogue expansion.
- More detailed MyFCD coverage.
- Durable distributed rate limiting.
- Offline-first sync.
- Push notifications.
- Multi-user household accounts.

## 7. Detailed feature requirements

### F1 — AI Recipe Generator

Purpose: generate structured recipes from ingredients and preferences.

User inputs:

- Available ingredients.
- Ingredients the user is willing to purchase.
- Allergies.
- Dietary preferences.
- Cuisine.
- Fitness or food goal.
- Maximum cooking time.
- Serving size.
- Optional budget constraint.

Outputs:

- Recipe name and short description.
- Cuisine and diet tags.
- Ingredient list with quantities and units.
- Step-by-step instructions.
- Preparation time and cooking time.
- Servings.
- Nutrition per serving derived from reference data.
- Estimated total cost and cost per serving derived by application code.
- Allergen tags.
- `source: "gemini"` or `source: "fallback"`.

Required behaviour:

- Structured output must be validated before display.
- Allergy checks must be deterministic and must not rely on AI statements alone.
- Unknown ingredients must never be marked safe.
- Fallback recipes must never be labelled AI-generated.
- Users can save, regenerate, add to meal planner and launch Cook With Me.

### F2 — Smart Budget Planner

Purpose: help users plan and track grocery spending.

Inputs:

- Daily, weekly or monthly budget amount.
- Currency and country.
- Household size.
- Budget dates.
- Actual purchase price, quantity and store where available.

Outputs:

- Estimated grocery spending.
- Actual spending.
- Remaining budget.
- Budget warnings.
- Cost per serving.
- Cheaper ingredient alternatives.
- Spending history and chart.

Required behaviour:

- All arithmetic is performed by application code.
- Estimated prices come from the seed grocery catalogue or user-entered prices.
- Prices must be labelled estimates unless entered as actual purchase prices.
- Each catalogue price must include source and last-updated metadata.
- Budget overrun must offer practical adjustment suggestions.

### F3 — Nutrition Tracker

Purpose: monitor daily intake against user goals.

Inputs:

- Nutrition profile and goal.
- Daily calorie, protein, carbohydrate and fat targets.
- Manual food entry or eaten recipe.
- Meal category.
- Quantity and portion.

Outputs:

- Daily calorie and macro totals.
- Progress indicators.
- Nutrition history and trends.
- Remaining calories and macros for the day.

Required behaviour:

- Adding a recipe to a meal plan must not create a food log.
- Food is logged only after the user explicitly confirms eating it.
- Nutrition values are estimates from reference food data, not medical advice.
- Portion changes must recalculate nutrition deterministically.

### F4 — Weekly Meal Planner

Purpose: organise meals for seven days.

Inputs:

- Seven-day calendar.
- Breakfast, lunch, dinner and snack slots.
- Recipes or manual meal entries.
- Serving counts.
- Optional AI plan generation preferences.

Outputs:

- Weekly meal calendar.
- Estimated weekly meal cost.
- Estimated meal nutrition.
- Combined grocery list.
- Meal completion status.

Required behaviour:

- Supports add, remove, replace and serving adjustments.
- Grocery list combines duplicate ingredients and quantities.
- Grocery list feeds the budget planner.
- Planned meals do not automatically become logged as eaten.
- AI-generated and fallback plans must be labelled by source.

### F5 — Student Survival Mode

Purpose: provide practical affordable meals for students.

Inputs:

- Student budget preset.
- Available equipment.
- Cooking experience.
- Maximum cooking time.
- Dietary restrictions.

Outputs:

- Beginner-friendly recipe suggestions.
- One-pot and batch-cooking recommendations.
- Student weekly meal plan.
- Student-focused budget overview.

Required behaviour:

- Prioritise affordability, simple methods and accessible ingredients.
- Respect allergies and dietary restrictions.
- Reuse recipe, budget and meal-plan components.

### F6 — Cook With Me

Purpose: guide the user while cooking.

Inputs:

- Selected recipe.
- Current step.
- Timer state.
- Ingredient checklist state.

Outputs:

- Recipe overview.
- Ingredient checklist.
- Step-by-step instructions.
- Previous/next controls.
- Timer, measurement guide and tips.
- Progress indicator.
- Completion screen.

Required behaviour:

- Use stored recipe instructions.
- Do not call Gemini for navigation, timers or checklist state.
- Support pause and resume for cooking sessions.
- Registered users can persist cooking sessions in Firestore.

### F7 — Complete Progress Dashboard

Purpose: provide a connected overview of progress.

Outputs:

- Welcome section.
- Current budget overview.
- Remaining grocery budget.
- Daily calorie summary.
- Macronutrient summary.
- Weekly meal completion.
- Grocery purchase overview.
- Weekly spending chart.
- Nutrition trend chart.
- Goal progress.
- Quick navigation shortcuts.

Required behaviour:

- Aggregate from existing module data.
- Do not maintain duplicate dashboard-only records.
- Use empty states when data is unavailable.
- Never display invented demo data as real user data.

## 8. User journeys

### Journey A — Generate a recipe from available ingredients

1. User opens `/recipes`.
2. Selects eggs, rice, tofu and broccoli as available ingredients.
3. Chooses Indian cuisine, balanced diet and a 20-minute limit.
4. Submits the request.
5. Backend validates input, requests Gemini and validates the result.
6. If Gemini fails, backend returns a suitable fallback recipe.
7. App displays recipe, cost, nutrition and source label.
8. User saves the recipe or adds it to the weekly planner.

### Journey B — Plan RM80 weekly groceries

1. User sets a weekly budget of RM80 in `/budget`.
2. User generates or opens a weekly meal plan.
3. App combines ingredient quantities into a grocery list.
4. App estimates total cost from the grocery catalogue.
5. If estimated cost exceeds RM80, app displays a warning and cheaper alternatives.
6. User marks items purchased and records actual prices.
7. Dashboard updates remaining budget and spending chart.

### Journey C — Log an eaten recipe

1. User plans a recipe for lunch.
2. No food log is created.
3. After eating, user opens the meal or recipe and confirms “I ate this”.
4. User adjusts portion size.
5. App calculates nutrition from reference data and creates a food log.
6. Nutrition summary and dashboard update.

### Journey D — Guest migrates to an account

1. Guest uses BiteWise and accumulates local data.
2. Guest signs up or logs in.
3. App asks whether to import guest data.
4. If accepted, app validates guest records and transfers them to Firestore with deterministic IDs.
5. App verifies the transfer.
6. Local guest data is cleared only after verified success.
7. If transfer fails, local data remains and retry is available.

## 9. Acceptance criteria

All criteria below are **Planned** and should be verified in the phase indicated.

| ID | Acceptance criterion | Feature/area | Phase |
|---|---|---|---|
| AC-GEN-01 | User can select available and purchasable ingredients, allergies, diet, cuisine, goal, time and servings. | F1 | Recipe phase |
| AC-GEN-02 | Generated recipe conforms to a validated schema before display. | F1 | Recipe phase |
| AC-GEN-03 | Known allergens are excluded deterministically; unknown ingredients are not marked safe. | F1 | Recipe phase |
| AC-GEN-04 | Recipe clearly displays `gemini` or `fallback` source. | F1 | Recipe phase |
| AC-GEN-05 | User can save, regenerate, add to planner and launch Cook With Me. | F1 | Recipe/integration phases |
| AC-BUD-01 | User can set daily, weekly and monthly budgets with currency, country and household size. | F2 | Budget phase |
| AC-BUD-02 | Grocery list combines duplicate ingredients and calculates estimated total cost. | F2/F4 | Budget/planner phases |
| AC-BUD-03 | Budget warnings appear when estimated or actual spending exceeds the budget. | F2 | Budget phase |
| AC-BUD-04 | User can mark items purchased and record actual prices and purchase dates. | F2 | Budget phase |
| AC-NUT-01 | User can set calorie and macronutrient targets. | F3 | Nutrition phase |
| AC-NUT-02 | Planned meals never create food logs automatically. | F3/F4 | Integration phase |
| AC-NUT-03 | Food logs are created only after explicit confirmation of eating. | F3 | Nutrition phase |
| AC-NUT-04 | Daily and historical nutrition summaries update from food logs. | F3/F7 | Nutrition/dashboard phases |
| AC-MEAL-01 | Seven-day calendar contains breakfast, lunch, dinner and snack slots. | F4 | Planner phase |
| AC-MEAL-02 | User can add, remove, replace and adjust servings for planned meals. | F4 | Planner phase |
| AC-MEAL-03 | Meal changes update the grocery list and budget estimates. | F4/F2 | Integration phase |
| AC-MEAL-04 | Weekly plan generation works with Gemini or documented fallback. | F4 | Planner phase |
| AC-STU-01 | Student presets, equipment, experience and time filters affect suggestions. | F5 | Supporting phase |
| AC-STU-02 | Student mode respects allergy and dietary restrictions. | F5 | Supporting phase |
| AC-COOK-01 | Cook With Me uses stored recipe ingredients and instructions. | F6 | Supporting phase |
| AC-COOK-02 | User can navigate steps, use a timer and pause/resume a session. | F6 | Supporting phase |
| AC-COOK-03 | Completion screen marks the cooking session appropriately. | F6 | Supporting phase |
| AC-DASH-01 | Dashboard shows real aggregated budget, nutrition, meal and spending data. | F7 | Dashboard phase |
| AC-DASH-02 | Dashboard contains no duplicate private records or fake charts. | F7 | Dashboard phase |
| AC-AUTH-01 | Guest can use main features with versioned localStorage persistence. | Guest mode | Data/auth phases |
| AC-AUTH-02 | Registered user can sign up, log in, reset password and use Google sign-in. | Auth | Auth phase |
| AC-AUTH-03 | Guest migration is validated, idempotent and clears local data only after verification. | Migration | Auth phase |
| AC-AUTH-04 | Logout clears private in-memory state. | Auth | Auth phase |
| AC-SEC-01 | Users can access only their own private Firestore records. | Security | Auth phase |
| AC-API-01 | API inputs are validated and protected endpoints verify Firebase ID tokens. | Backend | Recipe/auth phases |
| AC-DEP-01 | Direct refresh of all React Router routes works on Cloudflare Pages. | Deployment | Deployment phase |

## 10. Non-functional requirements

### 10.1 Performance

- Keep initial bundle reasonable for a student-facing web app.
- Avoid unnecessary Gemini calls.
- Use memoised selectors or derived calculations for dashboard summaries where appropriate.
- API calls must have explicit timeouts.

### 10.2 Reliability

- Gemini failures must degrade to fallback where possible.
- Guest storage access must handle unavailable/full/corrupt storage.
- Firestore writes should be idempotent where retries are possible.
- Loading, empty, error and success states must exist for major flows.

### 10.3 Usability

- Mobile responsive navigation.
- Consistent design system.
- Plain-language labels.
- Visible estimate and source labels for prices and nutrition.
- Clear warnings for allergies and cross-contamination.

### 10.4 Accessibility

- Sufficient contrast.
- Keyboard-accessible controls.
- Labelled form fields and error messages.
- Semantic headings and buttons.

### 10.5 Data integrity

- One source of truth per record.
- No duplicated dashboard-only records.
- Deterministic IDs for migration.
- Updated timestamps on mutable records.

## 11. Success criteria for the hackathon MVP

The MVP is successful if:

1. A guest can use the main flows without registration.
2. A registered user can authenticate and persist data to Firestore.
3. Recipe generation works with Gemini or clearly labelled fallback.
4. Budget and grocery calculations are deterministic and correct.
5. A weekly meal plan can generate a grocery list.
6. Nutrition is logged only after explicit confirmation.
7. All seven features are represented with real behaviour.
8. Production build succeeds.
9. Security rules and API validation are documented and reviewed.
10. A live Cloudflare Pages deployment is tested before submission.

## 12. Assumptions

- Firebase Spark, Cloudflare Pages free tier and Gemini free quota are sufficient for demonstration.
- Reference food data will be seeded from legally usable public/reference sources.
- Grocery prices are manual estimates, not live market data.
- The initial audience is Malaysian students, but data structures support future countries/currencies.
- No paid service will be introduced without explicit approval.

## 13. Risks

| Risk | Product impact | Mitigation |
|---|---|---|
| Gemini quota exhaustion | Recipe generation unavailable | Built-in fallback dataset and clear source label |
| Incorrect allergy handling | Safety issue | Deterministic checks, unknown ingredients not safe, packaging warning |
| Firestore rules mistake | Private data exposure | UID ownership rules, security test checklist |
| Guest migration duplication | Incorrect user history | Deterministic IDs, validation, verification, retry-safe writes |
| Price data staleness | Misleading budget | Source and last-updated metadata on every price |
| Scope pressure | Incomplete features | Four core features and integrations first; supporting features second |

## 14. Open questions for the product owner

None block documentation generation. Before implementation, confirm when practical:

1. Keep the GitHub repository name `SmartBite` or rename it to `BiteWise`.
2. Accept the proposed design tokens in `DESIGN_SYSTEM.md`.
3. Accept the proposed API rate-limit defaults in `API_SPEC.md`.
4. Accept the proposed testing libraries in `TEST_PLAN.md`.
5. Provide Firebase and Gemini configuration before credential-dependent phases.
