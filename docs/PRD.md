# BiteWise Product Requirements Document

Status: **Written**. Phases 1–5 capabilities (frontend foundation, authentication/guest mode, AI recipe generation, Smart Budget Planner, Weekly Meal Planner, Cook With Me, Nutrition Tracker and Progress Dashboard) are **Implemented**; Phase 6 A (Student Survival Mode), Phase 6 B (guided Cook With Me flow) and Phase 6 C (recipe editor with user-picked ingredient substitution) are **Implemented**; Phase 7 (Ask BiteWise in-app assistant with confirmation-gated food logging, §26) is **Implemented**.  
Last reviewed: 2026-12-05  
Source of truth: BiteWise Master Prompt.  
Implementation evidence: React + Vite + TypeScript application with **628 passing Vitest tests across 54 suites**, Firebase Authentication, guest/Firestore persistence, Cloudflare Pages Functions for recipe, meal-plan and assistant generation, a 6500-recipe labelled fallback library (exactly 500 recipes per cuisine, every one a proper named traditional or everyday dish) with explicit equipment tags on every recipe and at least ten single-appliance recipes per non-stove appliance, a nutrition tracker with confirmed food logs, and a deployed production build at `https://bitewise-7v0.pages.dev`.

| Document control | Value |
|---|---|
| Product name | BiteWise |
| Tagline | Eat Smart. Spend Less. |
| Product category | AI-powered budget meal planner and nutrition management web application |
| Delivery context | One-week university hackathon MVP |
| Cost constraint | Free-tier technologies only |
| Primary market | Malaysia first, with international usability in mind |
| Default currency | Malaysian Ringgit, MYR/RM |
| Current status | Phases 1–6 implemented and deployed: Phase 6 A (Student Survival Mode), B (guided Cook With Me) and C (user-driven ingredient substitution) all shipped (§25); Phase 7 (Ask BiteWise assistant, §26) implemented |

---

## 1. Product overview

BiteWise is a connected web application that helps users answer:

> What can I cook with the ingredients I already have, within my available budget, while meeting my nutritional goals?

It combines recipe generation, budget planning, grocery management, weekly meal planning and nutrition tracking with three supporting experiences: Student Survival Mode, Cook With Me and a progress dashboard.

BiteWise must not feel like several unrelated tools placed on one website. Information flows between modules:

- A generated or saved recipe can be added to the weekly meal planner.
- The meal planner combines ingredient quantities into a grocery list.
- The grocery list feeds estimated costs into the budget planner.
- Budget constraints influence affordable suggestions and substitutions.
- A planned meal does not become consumed food unless the user explicitly confirms eating it.
- Cook With Me uses stored recipe instructions rather than repeated AI calls.
- The dashboard aggregates real data from the other modules.

The application supports two user modes:

1. **Guest mode** — local browser persistence with no account.
2. **Registered-user mode** — Firebase Authentication and Firestore persistence with cross-device access.

## 2. Background and problem statement

University students and young adults often manage food decisions with limited money, time, kitchen equipment and cooking experience. They may know what ingredients they have at home but still struggle to turn those ingredients into affordable, nutritious meals.

Existing recipe applications usually optimise for recipe discovery. They rarely connect recipe suggestions to a real grocery budget, current pantry ingredients, a seven-day meal plan and nutrition tracking in one workflow. As a result, users still manually calculate costs, combine grocery quantities, estimate nutrition and decide whether a meal fits their goals.

BiteWise was conceived as a practical hackathon product for a real user need: help someone eat better, spend less and waste less food. The first release targets Malaysian students, while the data model is designed so other countries, currencies and catalogues can be added later.

## 3. Problems being solved

BiteWise addresses these specific problems:

- Users do not know what to cook from ingredients they already have.
- Users struggle to plan meals within a fixed weekly or monthly grocery budget.
- Estimated grocery costs are difficult to calculate manually.
- Duplicate ingredients across meals are difficult to combine.
- Users often buy unnecessary groceries, causing food waste.
- Nutrition tracking is tedious when started from scratch.
- Beginner cooks need simple, step-by-step guidance.
- Students may have limited equipment, time and budget.
- Users cannot easily see budget, nutrition and meal progress in one place.
- Guest users should be able to try the product before registering.
- Registered users need persistent, private history across devices.

## 4. Product vision

BiteWise will become a trusted food-planning assistant that makes affordable, nutritious eating practical for everyday users.

The long-term vision is a system that recommends meals based on a person's ingredients, money, dietary needs, culture, skills and goals, while keeping users in control of their data. The product should reduce the mental effort of deciding what to eat and make the cost and nutrition consequences of food choices visible before purchase and consumption.

For the hackathon MVP, the vision is narrowed to a reliable, presentable implementation of the four core features, with all seven features represented and usefully connected.

## 5. Product goals

1. Generate structured recipes from available ingredients and user preferences.
2. Estimate recipe and grocery costs using deterministic application logic.
3. Help users build affordable weekly meal plans.
4. Help users monitor daily calorie and macronutrient intake.
5. Help users manage grocery spending and record actual purchases.
6. Make cooking easier through guided step-by-step instructions.
7. Provide student-focused recommendations for limited budgets and equipment.
8. Provide a dashboard that aggregates real information from connected modules.
9. Support guest access and registered-user persistence.
10. Keep all identified prices and nutrition values clearly labelled as estimates where appropriate.
11. Fail safely when Gemini is unavailable by using a clearly labelled fallback dataset.

## 6. Target users and user personas

### 6.1 Primary users

- University and college students.
- Young working adults living independently.

### 6.2 Secondary users

- Individuals managing limited food budgets.
- Beginners learning how to cook.
- People interested in balanced eating.
- Households planning meals and grocery expenses.
- Users with dietary preferences or allergies.

### 6.3 User personas

| Persona | Context | Main need | BiteWise value |
|---|---|---|---|
| Student with RM50–RM80 weekly budget | Lives in a hostel or shared house, limited equipment | Make groceries last | Budget planner, cheap recipes, grocery list, student presets |
| Busy young worker | Limited time after work | Decide dinner quickly | Ingredient filters, time limits, quick recipes |
| Beginner cook | Few cooking skills | Follow clear steps | Cook With Me and simple instructions |
| Fitness-focused user | Tracks calories and macros | Understand intake | Nutrition goals, food logging, progress indicators |
| Allergy-aware user | Must avoid specific ingredients | Safe recipe filtering | Deterministic allergen checks and warnings |
| Household planner | Cooks for several people | Plan and shop efficiently | Serving sizes, combined grocery quantities, spending history |

## 7. Target market and geographical scope

### 7.1 Initial market

Malaysia is the initial priority. The MVP should support:

- Malaysian Ringgit as the default currency.
- Malaysian ingredients and familiar meals.
- Malaysian and international cuisines.
- Local grocery price estimates where available in the manual seed catalogue.
- Reference nutrition data using MyFCD where available and USDA FoodData Central where useful.

### 7.2 International usability

The data model must not hardcode Malaysia as the only possible market. Country, currency, cuisine and catalogue entries should be configurable so future releases can support additional markets.

### 7.3 Pricing truthfulness

The application must not claim live supermarket pricing. Grocery catalogue prices are manually maintained estimates. Each estimate should carry source and last-updated metadata where available. Actual user-entered purchase prices must be visually distinguished from estimates.

## 8. Value proposition

BiteWise gives users one place to:

- Turn existing ingredients into meal ideas.
- See estimated cost before shopping.
- Plan all meals for a week.
- Generate a consolidated grocery list.
- Track actual spending against a budget.
- Understand estimated nutrition.
- Log eaten meals only when they choose to.
- Cook with guided instructions.
- View real progress in a dashboard.

The value is not just recipe discovery. BiteWise connects food decisions to money, nutrition and behaviour.

## 9. Main unique selling proposition

**BiteWise decides what you can realistically cook by combining the ingredients you already have, your budget, your dietary restrictions and your nutrition goals in one connected workflow.**

The main differentiator is the closed loop:

`available ingredients → recipe → meal plan → grocery list → budget → eaten-food log → nutrition summary → dashboard`

Fallback reliability is part of the USP: if Gemini is unavailable, BiteWise continues working with clearly labelled built-in recipes instead of failing.

## 10. User needs and pain points

| User need | Pain point | BiteWise response |
|---|---|---|
| Decide meals quickly | Too many choices and no clear starting point | ingredient-based recipe generation |
| Spend within budget | Costs are unknown until checkout | estimated costs and remaining budget |
| Avoid waste | Existing ingredients are forgotten | available-ingredient filters and grocery list reuse |
| Eat balanced meals | Nutrition is hard to estimate | reference-data nutrition breakdown |
| Track intake | Manual calorie logging is tedious | log from recipes after explicit confirmation |
| Cook confidently | Instructions can be unclear | Cook With Me step flow |
| Manage student life | Low budget, limited equipment and time | Student Survival Mode |
| Preserve history | Guest data is temporary | optional account registration and migration |
| Trust outputs | AI and estimates can be wrong | validation, source labels and disclaimers |

## 11. User journeys

### 11.1 Journey A — Generate a recipe from available ingredients

1. User opens `/recipes`.
2. Selects eggs, rice, tofu and broccoli as available ingredients.
3. Selects optional purchasable ingredients.
4. Chooses Indian cuisine, balanced diet and a 20-minute maximum cooking time.
5. Sets servings to 2.
6. Submits the request.
7. Backend validates the request and calls Gemini.
8. If Gemini is unavailable or invalid, backend returns a suitable fallback recipe.
9. App displays recipe name, ingredients, instructions, cost, nutrition and source label.
10. User saves the recipe, regenerates it, adds it to the meal planner or launches Cook With Me.

### 11.2 Journey B — Plan RM80 weekly groceries

1. User sets a weekly budget of RM80 in `/budget`.
2. User opens `/meal-planner`.
3. User generates or manually builds a seven-day plan.
4. App combines ingredient quantities into a grocery list.
5. App estimates total cost from the grocery catalogue.
6. If estimated spending exceeds RM80, app shows a warning and cheaper alternatives.
7. User marks items purchased and enters actual prices.
8. Dashboard updates remaining budget and spending chart.

### 11.3 Journey C — Log an eaten recipe

1. User plans a recipe for lunch.
2. No food log is created at planning time.
3. After eating, user selects “I ate this”.
4. User adjusts portion size if needed.
5. App calculates nutrition from reference data.
6. App creates a food log.
7. Nutrition tracker and dashboard update.

### 11.4 Journey D — Guest migrates to an account

1. Guest uses BiteWise and accumulates local data.
2. Guest signs up or logs in (guest sessions show a Sign in button in the app sidebar and public header instead of a Sign out button, so this is one click away from inside the app).
3. App automatically validates guest data and transfers supported records to Firestore using deterministic IDs (product decision 2026-12-03: no import permission prompt — the sign-in itself is the transfer trigger).
4. App verifies the transfer.
5. Local guest data is cleared only after verified success.
6. App shows an honest result notice (written / skipped / replaced counts, or the failure reason).
7. If migration fails, local data remains and retry is available.

### 11.5 Journey E — Cook With Me

1. User opens a saved recipe.
2. User launches Cook With Me.
3. App shows ingredient checklist and recipe overview.
4. User ticks prepared ingredients and moves through steps.
5. User starts a timer for a timed step.
6. User pauses/resumes if needed.
7. Final step shows completion screen and updates cooking session state.

## 12. Functional requirements

These global functional requirements apply across the product.

| ID | Functional requirement | Status |
|---|---|---|
| FR-01 | The app must provide routes for welcome, login, signup, dashboard, recipes, budget, nutrition, meal planner, student mode and Cook With Me. | Implemented |
| FR-02 | Guest data must persist locally using `bitewise_guest_v1`. | Implemented |
| FR-03 | Registered-user data must persist in Firestore under `users/{uid}`. | Implemented |
| FR-04 | All external inputs must be validated. | Implemented |
| FR-05 | All money, nutrition and grocery aggregation must be calculated by application code. | Implemented |
| FR-06 | AI responses must be schema-validated before display or persistence. | Implemented |
| FR-07 | Known allergens must be filtered deterministically. | Implemented |
| FR-08 | Planned meals must not create food logs automatically. | Implemented |
| FR-09 | Major flows must have loading, error, empty and success states. | Implemented (core flows; remaining placeholder pages are honest empty states) |
| FR-10 | User actions must update connected modules without duplicate records. | Implemented for recipe → planner, planner → grocery/budget and meal confirmation → food log (with duplicate rejection) |
| FR-11 | The dashboard must aggregate from existing module data. | Implemented |
| FR-12 | The app must label fallback recipes, estimated prices and nutrition estimates clearly. | Implemented |
| FR-13 | The Ask BiteWise assistant must answer only from the curated app knowledge base, never send private user data to an AI provider, and never write data without an explicit user confirmation (§26). | Implemented |

## 13. All seven confirmed features

### 13.1 Core features

These four features are the highest MVP priority.

| ID | Feature | Priority | Status |
|---|---|---|---|
| F1 | AI Recipe Generator | Core | Implemented |
| F2 | Smart Budget Planner | Core | Implemented |
| F3 | Nutrition Tracker | Core | Implemented |
| F4 | Weekly Meal Planner | Core | Implemented |

### 13.2 Supporting features

These features complete the experience and must be represented in the final product, but they follow the core features in implementation priority.

| ID | Feature | Priority | Status |
|---|---|---|---|
| F5 | Student Survival Mode | Supporting | Implemented — Phase 6 A (§25.1) |
| F6 | Cook With Me | Supporting | Implemented — guided flow delivered in Phase 6 B (§25.2) |
| F7 | Complete Progress Dashboard | Supporting | Implemented |
| F8 | Recipe editor (user-picked ingredient substitution) | Supporting | Implemented — Phase 6 C (§25.3) |
| F9 | Ask BiteWise assistant | Supporting | Implemented — Phase 7 (§26) |

### 13.3 Cross-cutting capabilities

| ID | Capability | Status |
|---|---|---|
| A1 | Guest mode with versioned localStorage | Implemented (schema v2 with v1 migration) |
| A2 | Firebase email/password and Google authentication | Implemented |
| A3 | Guest-to-account migration | Implemented and production-verified (2026-12-03): automatic transfer on sign-in/sign-up (no permission prompt, per the 2026-12-03 product decision), deterministic IDs, skip-if-exists, idempotent retry, batch limit, post-write verification, local data cleared only after verified success |
| A4 | Firestore persistence for registered users | Implemented |
| A5 | Gemini API with fallback recipe dataset | Implemented |

## 14. Feature descriptions and components

### F1 — AI Recipe Generator

**Category:** Core feature  
**Status:** Implemented

#### Feature objective

Generate a structured, safe and affordable recipe using ingredients the user already has, optional purchasable ingredients and personal preferences.

#### User story

As a user with a few ingredients at home, I want a recipe that fits my allergies, diet, cuisine, time and serving size so that I can cook something suitable without guessing.

#### Functional requirements

- Accept available ingredients and optional purchasable ingredients.
- Accept allergies, dietary preferences, cuisine, fitness goal, time limit and servings.
- Accept free-text custom allergies beyond the allergen registry (2026-12): strict AI prompt requirement plus deterministic conservative ingredient-name matching, with an honest limits warning on every response that uses them.
- Call Gemini through the backend with a limited structured prompt.
- Validate response structure before display.
- Apply deterministic allergen checks.
- Treat unknown ingredients as unsafe for allergy filtering.
- Use fallback recipes when Gemini fails or returns invalid output.
- Calculate nutrition and costs locally.
- Allow save, regenerate, add to meal planner and Cook With Me launch.

#### Inputs

- `availableIngredients`
- `purchasableIngredients`
- `allergies`
- `customAllergies` (free text, 2026-12)
- `dietaryPreferences`
- `cuisine`
- `fitnessGoal`
- `maxCookingMinutes`
- `servings`
- `country`
- `currency`
- optional budget constraint

#### Outputs

- Recipe name and description.
- Cuisine and diet tags.
- Structured ingredient list with quantity and unit.
- Step-by-step instructions.
- Preparation and cooking time.
- Servings.
- Nutrition per serving from reference data.
- Estimated total cost and cost per serving.
- Structured allergen tags.
- Safety warnings.
- Per-suggestion `source: "gemini"`, `"groq"` or `"fallback"` (2026-12-05: one request returns several suggestions; a mixed AI/library set is normal).

#### User interactions

- Add/remove ingredient chips.
- Select filters.
- Optionally name the specific dish to cook (2026-12-05; empty means any dish).
- Choose how many suggestions to receive (2, 3, 4 or any custom number from 1 to 10; 2026-12-05).
- Submit generation request.
- View loading state.
- Browse the suggestion cards and View any of them.
- View recipe detail.
- Save or unsave favourite.
- Regenerate the viewed suggestion only, or regenerate the whole set.
- Add to meal planner.
- Launch Cook With Me.

#### Components

- Ingredient selector.
- Preference filter panel.
- Specific-dish input (optional).
- Suggestion-count select.
- Suggestion card grid.
- Recipe result card.
- Recipe detail page.
- Ingredient list.
- Nutrition breakdown.
- Cost summary.
- Regenerate and save controls (per-suggestion and set-level).

#### Dependencies

- Cloudflare `POST /api/recipes/generate`.
- Gemini API configured on backend.
- Fallback recipe dataset.
- Food and grocery catalogues.
- Guest storage or Firestore save service.
- Meal planner and Cook With Me routes.

#### Acceptance criteria

- AC-GEN-01, AC-GEN-02, AC-GEN-03, AC-GEN-04, AC-GEN-05.
- Given a known allergen is selected, when a recipe containing that allergen is produced, the app must reject or replace it before display.
- Given Gemini returns invalid JSON, when generation is requested, the app must return a fallback recipe or a safe error.
- Given a fallback recipe is displayed, the UI must not describe it as AI-generated.
- Given a specific dish is named and no library recipe matches it, when the fallback path is used, the app must show an honest "not found" warning rather than mislabelling an unrelated recipe (2026-12-05).
- Given a suggestion count is requested, when the AI returns fewer safe recipes, the app must top up the set from the library with per-suggestion source labels, never duplicates (2026-12-05).
- Given the user enters many ingredients, the app identifies the main ingredient through a fixed cooking hierarchy (centerpiece proteins first) and steers every suggestion source toward dishes built around it, without requiring the recipe to use every entered ingredient (2026-12-05).
- Given no cuisine is chosen, a multi-suggestion set mixes cuisines and dish formats rather than repeating one cuisine or fried-rice/rice-bowl formats; a named specific dish outranks variety (2026-12-05).

---

### F2 — Smart Budget Planner

**Category:** Core feature  
**Status:** Implemented

#### Feature objective

Help users set and manage a grocery budget, estimate grocery spending from meal plans and track actual purchases.

#### User story

As a student with RM80 for groceries this week, I want to know what my meal plan will cost and whether I am still within budget so that I can adjust before shopping.

#### Functional requirements

- Support daily, weekly and monthly budgets.
- Capture currency, country, household size and date range.
- Generate grocery estimates from meal plan ingredients.
- Combine duplicate ingredients and quantities.
- Calculate estimated total spending and cost per serving.
- Calculate actual spending from recorded expenses.
- Calculate remaining budget.
- Show warnings when estimated or actual spending exceeds budget.
- Suggest cheaper alternatives from the grocery catalogue.
- Record purchased items, actual prices, quantity, unit, store and date.
- Display spending history.

#### Inputs

- Budget amount.
- Duration.
- Start and end dates.
- Household size.
- Country and currency.
- Grocery list derived from meal plan.
- Actual purchase records.

#### Outputs

- Estimated spending.
- Actual spending.
- Remaining budget.
- Budget warning state.
- Cost per serving.
- Cheaper alternative suggestions.
- Spending history and chart.
- Purchase overview.

#### User interactions

- Create/edit budget.
- View grocery list.
- Mark item purchased.
- Enter actual price.
- View warnings and alternatives.
- View spending history chart.

#### Components

- Budget form.
- Budget summary cards.
- Grocery list.
- Purchase row.
- Budget warning alert.
- Alternative suggestion list.
- Spending chart.

#### Dependencies

- Meal planner grocery aggregation.
- Grocery catalogue.
- Substitution API.
- Guest storage or Firestore.
- Dashboard aggregation.

#### Acceptance criteria

- AC-BUD-01, AC-BUD-02, AC-BUD-03, AC-BUD-04.
- Given a weekly budget of RM80 and actual spending of RM30, the app must display RM50 remaining.
- Given estimated grocery cost exceeds the budget, the app must display a warning.
- Given a price comes from the catalogue, the app must label it as estimated and show source metadata where available.

---

### F3 — Nutrition Tracker

**Category:** Core feature  
**Status:** Implemented — delivered in Phase 5; verified live in Phase 7 (confirmed meal log, daily totals, 14-day history and macros)

#### Feature objective

Allow users to monitor estimated calorie and macronutrient intake against personal goals.

#### User story

As a user working toward a fitness or balanced-eating goal, I want to log foods I actually ate and see my daily calorie and macro progress so that I can understand my habits.

#### Functional requirements

- Capture nutrition profile and goal type.
- Set daily calorie, protein, carbohydrate and fat targets.
- Support manual food logging.
- Support logging from BiteWise recipes after explicit confirmation.
- Support meal category selection.
- Support portion calculator.
- Compute totals from reference food data.
- Display daily and historical summaries.
- Display progress indicators and trends.
- Show nutrition disclaimer.

#### Inputs

- Nutrition profile.
- Daily targets.
- Food name or recipe ID.
- Meal category.
- Quantity and unit.
- Portion size.
- Confirmation that food was eaten.

#### Outputs

- Daily calorie total.
- Protein, carbohydrate and fat totals.
- Remaining calories and macros.
- Progress indicators.
- Food log history.
- Nutrition trend chart.
- Estimate labels and disclaimer.

#### User interactions

- Create/edit nutrition goals.
- Add manual food log.
- Confirm eaten recipe.
- Adjust portion.
- View daily summary.
- View history and trends.

#### Components

- Nutrition goal form.
- Food log form.
- Meal category selector.
- Portion control.
- Daily summary card.
- Macro progress bars.
- Nutrition trend chart.

#### Dependencies

- Food catalogue.
- Recipe nutrition data.
- Meal planner confirmation flow.
- Guest storage or Firestore.
- Dashboard aggregation.

#### Acceptance criteria

- AC-NUT-01, AC-NUT-02, AC-NUT-03, AC-NUT-04.
- Given a meal is added to the planner, when no eating confirmation occurs, the app must not create a food log.
- Given a user confirms eating one serving of a 300 kcal recipe, the app must add approximately 300 kcal using reference-data calculation.
- Given nutrition values are displayed, the app must identify them as estimates.

---

### F4 — Weekly Meal Planner

**Category:** Core feature  
**Status:** Implemented

#### Feature objective

Allow users to organise meals for seven days and connect those meals to grocery and budget planning.

#### User story

As a user planning my week, I want to place recipes into breakfast, lunch, dinner and snack slots so that I can generate a grocery list and know the expected cost.

#### Functional requirements

- Display a seven-day calendar.
- Provide breakfast, lunch, dinner and snack slots.
- Add meals manually.
- Add meals from generated or saved recipes.
- Generate a weekly plan using Gemini or fallback.
- Accept free-text custom allergies beyond the registry in the plan generator form (2026-12): strict AI prompt requirement plus deterministic ingredient-name matching, with the honest limits warning on the saved plan.
- Remove and replace meals.
- Adjust serving sizes.
- Mark meals completed.
- Combine ingredients into grocery list.
- Calculate estimated weekly cost and meal nutrition.
- Feed budget planner.
- Keep meal completion separate from food logs.

#### Inputs

- Week start date.
- Meal slots.
- Recipe or manual meal details.
- Serving size.
- Generation preferences.
- Budget constraints.

#### Outputs

- Seven-day meal calendar.
- Meal cards with cost and nutrition.
- Combined grocery list.
- Estimated weekly cost.
- Estimated meal nutrition.
- Meal completion status.
- Plan source indicator.

#### User interactions

- Navigate week.
- Add/replace/remove meal.
- Adjust servings.
- Generate weekly plan.
- Open recipe.
- Mark complete.
- View grocery list.

#### Components

- Week grid.
- Meal slot.
- Meal card.
- Serving control.
- Plan generation form.
- Grocery list preview.
- Source badge.

#### Dependencies

- Recipe generator.
- Saved recipes.
- Grocery catalogue.
- Budget planner.
- Nutrition tracker boundary rules.
- Gemini/fallback weekly plan API.

#### Acceptance criteria

- AC-MEAL-01, AC-MEAL-02, AC-MEAL-03, AC-MEAL-04.
- Given two planned meals use the same ingredient, when the grocery list is generated, duplicate quantities must be combined.
- Given a meal is marked completed, when no explicit eaten confirmation is given, the app must not create a food log.
- Given a generated plan uses fallback recipes, the plan must display a fallback source label.

---

### F5 — Student Survival Mode

**Category:** Supporting feature  
**Status:** Implemented — delivered in Phase 6 A (§25.1); deterministic verification in TEST_PLAN

#### Feature objective

Provide affordable, simple and practical meals for students with limited money, equipment and cooking experience.

#### User story

As a beginner student with one pot and RM50, I want cheap meal suggestions I can actually cook so that I can eat properly without buying lots of equipment or ingredients.

#### Functional requirements

- Provide student budget presets.
- Capture available equipment.
- Capture other equipment as free text (shared with the AI prompt, never claimed as a deterministic filter; 2026-12).
- Capture the preferred cuisine (filters suggestions and seeds the student week; 2026-12).
- Capture cooking experience level.
- Capture maximum cooking time.
- Respect allergies and dietary restrictions, including free-text custom allergies filtered by conservative ingredient-name matching (2026-12).
- Prioritise affordable ingredients.
- Prioritise one-pot and batch-cooking meals.
- Generate student-focused weekly plan.
- Show student budget overview.
- Offer deterministic "Regenerate suggestions" rotation (2026-12).

#### Inputs

- Budget preset.
- Equipment list.
- Other equipment (free text).
- Preferred cuisine.
- Experience level.
- Maximum cooking time.
- Allergies, other allergies (free text) and dietary preferences.

#### Outputs

- Ranked affordable recipe suggestions.
- One-pot and batch-cooking recommendations.
- Student weekly meal plan.
- Student budget overview.

#### User interactions

- Select preset.
- Select equipment.
- Select experience.
- Generate suggestions.
- Add suggestion to meal planner.
- View recipe.

#### Components

- Student preset cards.
- Equipment selector.
- Experience selector.
- Budget slider or input.
- Suggestion cards.
- Student budget summary.

#### Dependencies

- Recipe dataset.
- Recipe generator logic.
- Meal planner.
- Budget planner.
- Allergy filters.

#### Acceptance criteria

- AC-STU-01, AC-STU-02.
- Given a user selects only one pot, suggested recipes must not require unavailable equipment.
- Given a user selects an allergy, suggestions must not contain known aliases of that allergen.
- Given a budget preset is selected, suggestions must be ranked primarily by estimated affordability.

---

### F6 — Cook With Me

**Category:** Supporting feature  
**Status:** Implemented — the guided flow (checkable ingredients, prev/next step navigation with keyboard support, timer pre-fill, measurement guide, cooking tips, step-progress bar, completion "log this meal") was delivered in Phase 6 B (§25.2)

#### Feature objective

Guide users through cooking using stored recipe instructions without unnecessary AI calls.

#### User story

As a beginner cook, I want a simple step-by-step cooking screen so that I can follow a recipe while preparing food.

#### Functional requirements

- Show recipe overview.
- Show ingredient checklist.
- Show numbered steps.
- Provide previous and next controls.
- Provide cooking timer.
- Provide measurement guide.
- Provide cooking tips where available.
- Show progress indicator.
- Support pause and resume.
- Show completion screen.
- Persist cooking session for registered users.

#### Inputs

- Selected recipe.
- Checklist state.
- Current step.
- Timer state.
- Session status.

#### Outputs

- Cooking session view.
- Updated checklist.
- Current step display.
- Timer state.
- Progress indicator.
- Completion state.

#### User interactions

- Tick ingredients.
- Move previous/next.
- Start/pause/resume timer.
- Pause/resume session.
- Complete session.

#### Components

- Recipe overview card.
- Ingredient checklist.
- Step card.
- Step navigation.
- Cooking timer.
- Measurement guide.
- Progress indicator.
- Completion screen.

#### Dependencies

- Stored recipe instructions.
- Cooking session storage.
- Guest storage or Firestore.
- No Gemini call for basic navigation or timer functions.

#### Acceptance criteria

- AC-COOK-01, AC-COOK-02, AC-COOK-03.
- Given a recipe has five stored steps, when Cook With Me opens, the app must show those five steps without calling Gemini.
- Given a user pauses a session, when the user resumes, the same step and checklist state must be restored.
- Given the final step is completed, the app must show a completion screen and record session status as completed.

---

### F7 — Complete Progress Dashboard

**Category:** Supporting feature  
**Status:** Implemented — delivered in Phase 5; verified live in Phase 7 (real budget, spending, calorie and meal-completion aggregation with no sample data)

#### Feature objective

Give users a central, truthful overview of budget, nutrition, meal plan and spending progress.

#### User story

As a user of BiteWise, I want one dashboard showing my budget, nutrition and meal progress so that I do not need to check every module separately.

#### Functional requirements

- Show welcome section.
- Show current budget overview.
- Show remaining grocery budget.
- Show daily calorie summary.
- Show macronutrient summary.
- Show weekly meal completion.
- Show grocery purchase overview.
- Show weekly spending chart.
- Show nutrition trend chart.
- Show goal progress.
- Provide quick navigation shortcuts.
- Aggregate from existing records only.

#### Inputs

- Budgets.
- Expenses.
- Meal plans.
- Food logs.
- Nutrition goals.
- Cooking sessions.

#### Outputs

- Dashboard cards.
- Spending chart.
- Nutrition trend chart.
- Goal progress indicators.
- Quick links.
- Empty states where data is unavailable.

#### User interactions

- View dashboard.
- Navigate to module via shortcut.
- Refresh data.
- View empty state.

#### Components

- Dashboard overview card.
- Budget summary card.
- Nutrition summary card.
- Meal completion card.
- Grocery purchase card.
- Spending chart.
- Nutrition trend chart.
- Quick-links panel.

#### Dependencies

- Budget planner data.
- Meal planner data.
- Nutrition tracker data.
- Expense records.
- No dashboard-only duplicate collections.

#### Acceptance criteria

- AC-DASH-01, AC-DASH-02.
- Given no data exists, the dashboard must show empty states rather than invented numbers.
- Given an expense is recorded, when the dashboard is opened, spending summary and chart must reflect that record.
- Given a nutrition food log exists, when the dashboard is opened, daily calorie summary must reflect that log.

## 15. Feature integration requirements

These integrations are mandatory for BiteWise to behave as one system.

| ID | Integration | Required behaviour | Status |
|---|---|---|---|
| INT-01 | Recipe Generator → Meal Planner | User can add generated/saved recipe to a meal slot. | Implemented (live 2026-12-05) |
| INT-02 | Meal Planner → Grocery List | Ingredients from planned meals are combined into one list. | Implemented (live 2026-12-05) |
| INT-03 | Grocery List → Budget Planner | Estimated grocery cost updates budget overview. | Implemented (live 2026-12-05) |
| INT-04 | Budget Planner → Recipe Generator | Budget constraints influence suggestions/affordable alternatives. | Partially implemented — the generator does not accept a budget; the Budget Planner offers cheaper catalogue ingredient alternatives and budget warnings |
| INT-05 | Recipe Generator → Nutrition Tracker | Recipe nutrition can be logged only after explicit eaten confirmation. | Implemented (live 2026-12-05) |
| INT-06 | Meal Planner → Nutrition Tracker | Planned meals never auto-log as eaten food. | Implemented (live 2026-12-05) |
| INT-07 | Recipe Generator → Cook With Me | User can launch guided cooking from a recipe. | Implemented (live 2026-12-05) |
| INT-08 | All Modules → Dashboard | Dashboard aggregates existing records without duplicate storage. | Implemented |

Rules:

- Derived values may be recomputed for display but must not create duplicate authoritative records.
- meal completion and food consumption are different states.
- Estimated and actual values must remain distinguishable.
- Source labels must survive save/migration where applicable.

## 16. Guest and registered-user experiences

### 16.1 Guest experience

Guests can access main application features without registration.

Guest capabilities:

- Generate and view recipes.
- Save recipes locally.
- Set budgets.
- Build grocery lists.
- Plan meals.
- Log food.
- Use Student Survival Mode.
- Use Cook With Me.
- View dashboard.

Guest storage rules:

- Use `bitewise_guest_v1`.
- Store preferences and feature records with unique IDs and `updatedAt`.
- Handle storage errors safely.
- Never store passwords, API keys or tokens.
- Clearly state that guest data is temporary, unencrypted and device/browser-specific.
- Guests cannot access private Firestore user records.

### 16.2 Registered-user experience

Registered users can:

- Register with email and password.
- Log in with email and password.
- Sign in with Google.
- Reset password.
- Optionally verify email.
- Save data to Firestore.
- Access data across devices.
- Log out.

Private data must be stored under `users/{uid}` and protected by UID ownership rules.

### 16.3 Guest-to-account migration

**Status: Implemented (2026-12-03).** When a guest signs up or logs in, the app transfers their guest data into the account automatically (product decision 2026-12-03 — the sign-in itself is the transfer trigger; no import permission prompt). Guest sessions show a Sign in button in the app sidebar and public header instead of a Sign out button, so the transfer is one click away from inside the app. The honest result (written / skipped / replaced counts, or the failure reason with a retry) is shown as a notice card.

Migration requirements:

- Transfer automatically on the signed-out → signed-in transition.
- Validate guest records.
- Use deterministic document IDs based on guest record IDs.
- Avoid duplicate records on retry.
- Respect Firestore batch limits.
- Verify successful transfer.
- Clear local guest data only after verification.
- Preserve local data on failure.
- Never silently overwrite existing user records.

### 16.4 Logout behaviour

Logout must clear private in-memory state so one account’s data cannot appear in another account’s session.

## 17. Non-functional requirements

### 17.1 Performance

- Keep the initial client bundle reasonable for a student-facing app.
- Avoid unnecessary Gemini calls.
- Use explicit API timeouts.
- Recompute derived summaries efficiently.

### 17.2 Reliability

- Use fallback when Gemini is unavailable or invalid.
- Handle localStorage unavailable, quota and corruption cases.
- Handle network errors with retry actions.
- Provide loading, empty, error and success states.
- Make retries safe where writes are involved.

### 17.3 Security

- Protect private records with Firestore UID rules.
- Verify Firebase ID tokens for protected backend endpoints.
- Keep Gemini key as Cloudflare secret only.
- Validate API inputs and output.
- Do not expose secrets in errors, logs or frontend code.
- Do not send private tokens, emails or UIDs to Gemini.

### 17.4 Accuracy and trust

- Nutrition values are estimates from reference data.
- Grocery catalogue prices are estimates, not live prices.
- Show source and last-updated metadata where available.
- Label fallback recipes clearly.
- Show packaging/cross-contamination reminders.
- Do not present medical claims.

### 17.5 Usability and accessibility

- Mobile-responsive layouts.
- Consistent design system.
- Plain-language labels.
- Keyboard-accessible controls.
- Visible focus states.
- Labelled forms and error messages.
- Status not conveyed by colour alone.

### 17.6 Maintainability

- Modular services and components.
- Shared types and calculation utilities.
- No duplicated business logic.
- Documentation updated after each phase.

## 18. MVP scope

### 18.1 Must be implemented in MVP

- Guest mode.
- Firebase email/password and Google sign-in.
- Firestore persistence for registered users.
- Guest-to-account migration.
- AI Recipe Generator with Gemini and fallback.
- Smart Budget Planner with grocery list and actual spending.
- Nutrition Tracker with explicit eaten logging.
- Weekly Meal Planner with seven-day slots.
- Student Survival Mode.
- Cook With Me.
- Progress Dashboard.
- Core integrations INT-01 through INT-08.
- Responsive UI.
- Loading, error, empty and success states.
- API validation and safe error handling.
- Production build and Cloudflare Pages deployment.

### 18.2 MVP priority order

1. Repository bootstrap and documentation.
2. Design system, layout and routing.
3. Guest storage and shared data types.
4. Firebase auth, Firestore and migration.
5. F1 Recipe Generator and backend AI/fallback.
6. F2 Budget Planner and grocery engine.
7. F3 Nutrition Tracker.
8. F4 Weekly Meal Planner and integrations.
9. F5 Student Mode, F6 Cook With Me and F7 Dashboard.
10. Hardening, tests, build and deployment.

### 18.3 MVP quality bar

- No placeholder buttons that do nothing.
- No fake charts or invented sample data presented as real.
- No unlabelled fallback recipes.
- No automatic nutrition logging from meal plans.
- No claimed tests or integrations without evidence.

## 19. Out-of-scope features

The following are excluded from the hackathon MVP:

- Live supermarket price integration.
- Barcode scanning.
- Fridge photo ingredient recognition.
- Medical or clinical dietary advice.
- Paid subscriptions.
- Native mobile applications.
- Social sharing or community recipe feed.
- Multi-user household accounts.
- Advanced loyalty or gamification.
- Custom domain purchase.
- Automated backups.
- Push notifications.
- Offline-first sync.
- Full international grocery catalogue expansion.

Deferred but not rejected:

- Additional countries and currencies.
- Durable distributed rate limiting.
- More extensive MyFCD coverage.
- Detailed export/import tools.
- Account deletion workflow.

## 20. Assumptions and dependencies

### 20.1 Assumptions

- Firebase Spark, Cloudflare Pages free tier and Gemini free quota are sufficient for a hackathon demonstration.
- The first audience is Malaysian students and young adults.
- Grocery prices are manually maintained estimates.
- MyFCD/USDA reference values can be seeded with source metadata where legally and practically available.
- The four core features deliver primary product value.
- Supporting features must be present but can use simpler implementations.
- No paid service will be introduced without approval.

### 20.2 External dependencies

| Dependency | Needed for | Status |
|---|---|---|
| GitHub repository | Source control | Remote exists |
| Firebase project | Auth and Firestore | Not configured |
| Google sign-in provider | Google authentication | Not configured |
| Gemini API key | AI generation | Not configured |
| Cloudflare Pages | Hosting and Functions | Not configured |
| Food reference data | Nutrition estimates | Not seeded |
| Grocery catalogue | Cost estimates | Not seeded |
| Fallback recipe dataset | AI fallback | Not seeded |

### 20.3 Configuration placeholders

Use placeholders until real values exist:

- `<FIREBASE_PROJECT_ID>`
- `<FIREBASE_WEB_API_KEY_PUBLIC_CONFIG>`
- `<GEMINI_MODEL_NAME>`
- `<PAGES_PROJECT_NAME>`
- `<PRODUCTION_URL>`

`GEMINI_API_KEY` must be stored only as a Cloudflare secret.

## 21. Risks and constraints

| Risk/constraint | Impact | Mitigation |
|---|---|---|
| One-week timeline | Incomplete implementation | Build four core features first; keep supporting features real but focused |
| Gemini quota exhaustion | Generation failure | fallback recipe dataset and clear source label |
| Gemini model changes | API failures | configurable model name |
| Allergy mistakes | Safety issue | deterministic checks, aliases, unknown ingredients not safe, packaging warning |
| Firestore rules error | Data exposure | UID rules, emulator tests, cross-user denial tests |
| Guest migration duplication | Data integrity issue | deterministic IDs, validation, verification, no silent overwrite |
| Price staleness | Misleading budgets | source and last-updated metadata |
| Nutrition estimate misuse | User may treat estimates as exact | disclaimers and reference-data labels |
| localStorage failure | Guest data loss | safe storage handling and UI warning |
| Cloudflare Worker limitations | Rate-limit/CPU constraints | document best-effort limits and keep functions lightweight |
| Missing credentials | Blocked integration work | use labelled placeholders and implement credential-independent logic first |

## 22. Acceptance criteria

Acceptance criteria are testable. Status is recorded in `TEST_PLAN.md` and the Phase 7/8 evidence; not every criterion has a dedicated automated test. These IDs are shared with the Test Plan.

| ID | Acceptance criterion | Feature/area | Phase |
|---|---|---|---|
| AC-GEN-01 | User can select available and purchasable ingredients, allergies, diet, cuisine, goal, time and servings. | F1 | Recipe phase |
| AC-GEN-02 | Generated recipe conforms to a validated schema before display. | F1 | Recipe phase |
| AC-GEN-03 | Known allergens are excluded deterministically; unknown ingredients are not marked safe. | F1 | Recipe phase |
| AC-GEN-04 | Recipe source is recorded in API responses and persistence; provider labels are intentionally hidden in the UI since 2026-12-03. | F1 | Recipe phase |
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
| AC-ASK-01 | The assistant panel opens from every app page on desktop (floating panel) and mobile (bottom sheet) and closes via button or Escape. | F9 | Phase 7 |
| AC-ASK-02 | Assistant answers are served by Gemini, Groq or the deterministic FAQ fallback, and the response always carries the matching source label. | F9 | Phase 7 |
| AC-ASK-03 | When every AI rung fails, the assistant still answers from the built-in FAQ or states honestly that it cannot answer; it never invents app behaviour. | F9 | Phase 7 |
| AC-ASK-04 | A proposed "log a food" action is validated against the trusted catalogue server-side, shown as a confirmation card, and executed only after the user confirms; nutrition values are computed by the catalogue, never by the AI. | F9 | Phase 7 |
| AC-ASK-05 | Assistant requests contain only the question and prior conversation text: no UIDs, emails, tokens or private Firestore documents. | F9 | Phase 7 |
| AC-SEC-01 | Users can access only their own private Firestore records. | Security | Auth phase |
| AC-API-01 | API inputs are validated and protected endpoints verify Firebase ID tokens. | Backend | Recipe/auth phases |
| AC-DEP-01 | Direct refresh of all React Router routes works on Cloudflare Pages. | Deployment | Deployment phase |

## 23. Success metrics

Metrics are proposed demonstration and product-quality targets, not measured results.

### 23.1 Hackathon demo metrics

| Metric | Target | Status |
|---|---|---|
| Core features implemented | F1–F4 present with working flows | Verified live 2026-12-05 |
| All features represented | F1–F7 present | Verified live 2026-12-05 |
| Recipe fallback demonstrated | Gemini failure produces a labelled fallback | Automated tests only; production Gemini-failure path not forced |
| Guest flow | Guest can complete recipe-to-plan-to-budget journey | Verified live 2026-12-05 |
| Registered flow | User can sign up and persist data | Verified live 2026-12-05 |
| Explicit eating rule | No auto food log from meal plan | Verified live 2026-12-05 |
| Production build | `npm run build` succeeds | Pass 2026-12-05 |
| Deployment | Production route refresh works | Verified 2026-12-05 (`https://bitewise-7v0.pages.dev`) |

### 23.2 Product-quality metrics

| Metric | Definition | Target |
|---|---|---|
| Calculation accuracy | Budget/nutrition numerical test pass rate | 100% of defined unit cases |
| Validation coverage | API endpoints with request validation | 100% |
| Source transparency | AI/fallback/estimate labels present where required | 100% |
| Safety coverage | Known allergens blocked before display | 100% of defined test cases |
| Data isolation | Cross-user Firestore access denied | 100% of rule test cases |
| State coverage | Major flows have empty/error/loading/success states | 100% |
| Route availability | Direct refresh works for all planned routes | 100% |

### 23.3 User experience signals

After deployment and real user testing, future evaluation can include:

- Time to generate first recipe.
- Completion of weekly plan.
- Grocery estimate accuracy feedback.
- Nutrition log frequency.
- Guest-to-account conversion.
- Fallback usage rate.
- Reported confusion around estimates or labels.

No user metrics exist yet.

## 24. Future improvements

Post-hackathon improvements may include:

- Additional country and currency catalogues.
- Verified local grocery price sources where legitimately available.
- Expanded MyFCD-derived food catalogue.
- Barcode or receipt import.
- Ingredient expiry tracking and “use first” suggestions.
- Household or shared meal plans.
- Offline-first guest storage with background sync.
- Push reminders for meal prep and grocery shopping.
- More advanced substitution engine (the Phase 6 §25.3 feature is user-driven and role-based; automatic or AI-suggested substitutions stay deferred).
- Durable distributed API rate limiting.
- Automated backups and account export.
- Accessibility audit with assistive technology.
- User feedback loop for generated recipe quality.
- Optional nutritionist-reviewed recipe dataset.
- Custom domain after the free deployment phase.
- Ask BiteWise extensions: additional confirmation-gated actions (add recipe to planner, set weekly budget), persisted conversation history, retrieval over a growing documentation corpus (only warranted once the corpus outgrows a single prompt; see §26.6).
- Per-user assistant memory or personalisation (requires a documented privacy decision first; §26.4 forbids private data in prompts today).

All items in this section are **Deferred** unless explicitly added to a future MVP scope by the product owner.

---

## 25. Phase 6 — Student Survival Mode, guided cooking and ingredient substitution

Status: **Implemented**. Scoped on 2026-12-02 after Phases 1–5 shipped to production. A (Student Survival Mode), B (guided Cook With Me flow) and C (recipe editor with user-picked roles) are implemented and verified. This section is the committed Phase 6 scope; §24 remains deferred post-hackathon work.

Phase 6 delivers three connected pieces:

- **A — Student Survival Mode** (the last unimplemented confirmed feature, F5).
- **B — Cook With Me guided flow** (F6 base shipped with Phase 4; Phase 6 completes the guided experience).
- **C — Recipe editor with user-picked roles** (ingredient substitution, closing the last non-catalogue dead end).

### 25.0 Non-negotiable principles (inherited from Phases 1–5)

- Nutrition, cost, allergen and equipment data are computed from trusted app data only. Gemini may *suggest* recipe content; it never supplies reference values.
- Currency MYR, country MY. All prices remain labelled estimates.
- No API keys in frontend code; no new secrets.
- Student Survival Mode reuses the Recipe Generator, Meal Planner, Budget Planner, nutrition and grocery modules — it adds a student lens on top of them, never a parallel system.
- Guest (`bitewise_guest_v1`) and registered-user (Firestore) storage stay in sync shape-for-shape.
- All Phase 6 logic that is testable without a browser lives in pure `shared/` modules with Vitest coverage; the four gates (typecheck, lint, test, build) must pass before completion.

---

### 25.1 A — Student Survival Mode

Status: **Implemented** (2026-12-02). Delivered as scoped below, with one deviation resolved on 2026-12-03: the student profile is stored at `users/{uid}/profile/student` inside the Phase 1 profile subcollection permitted by the already-published Firestore rules (the original `users/{uid}/studentProfile` path was never permitted by the published rules and failed with permission-denied in production; the redundant rule block was removed from `firestore.rules`). The library grew to 121 recipes (11 equipment-specific additions, 21 one-pot tags) and the `MealPlanGenerateRequest` gained the `equipment` field with prompt and honest-warning handling. The 2026-12-03 UX expansion added the cuisine preference, free-text custom allergies and free-text custom equipment to the student profile, a deterministic "Regenerate suggestions" rotation, and grew the library to 130 recipes (9 African-cuisine additions). A second 2026-12-03 hardening pass made equipment tags complete: every library recipe is now explicitly tagged (`[]` = genuinely no-cook), the `oven` joined the equipment registry with two oven-only student recipes (library now 132), and AI recipes carry the model's self-declared equipment — validated against the registry, stove default when unstated — so stove-less students see real options from every source.

#### Feature objective

Give students with limited money, equipment, time and experience a dedicated view that filters and ranks what the existing modules can already do — cheap, fast, beginner-proof meals they can actually cook with what they own.

#### User story

As a first-year student with a rice cooker and RM 50 for the week, I want BiteWise to only suggest meals I can cook with my equipment, within my budget, in under 30 minutes, so that I stop wasting money and ingredients.

#### Student profile inputs

| Input | Values | Notes |
|---|---|---|
| Budget preset | `tight` (RM 30/week) · `standard` (RM 50/week) · `comfortable` (RM 75/week) · custom amount | Presets are suggestions, editable; the value seeds the Budget Planner |
| Equipment | rice cooker, microwave, stove, electric kettle, air fryer, pressure cooker, oven / toaster oven | Multi-select (oven added 2026-12); the app must never recommend a cooking method that needs unselected equipment |
| Other equipment (free text) | any clean text entry (2026-12) | Informational: shared with the AI prompt for student weeks; the deterministic ranking cannot verify free-text appliances and never claims to |
| Preferred cuisine | the shared cuisine registry incl. `any` (2026-12) | Hard-filters suggestions by label match and seeds the student week's cuisine field |
| Cooking experience | `beginner` · `some experience` · `confident` | Influences instruction simplicity and step count preference |
| Maximum cooking time | 10 / 20 / 30 / 45 / 60+ minutes | Total of prep + cook time |
| Allergies and dietary preferences | Existing registries | Reused from the planner; never a separate list |
| Other allergies (free text) | any clean text entry (2026-12) | Hard filter by conservative ingredient-name matching, exactly like the generator; carries the honest limits warning |

#### Functional requirements

1. Student budget presets (seeding the existing budget document — no duplicate budget state).
2. Kitchen equipment selection (persisted; drives recipe filtering).
3. Free-text custom equipment entries (persisted; shared with the AI prompt, never claimed as a deterministic filter).
4. Preferred cuisine selection (persisted; filters suggestions by label match and seeds the student week).
5. Free-text custom allergies (persisted; hard-filtered by conservative ingredient-name matching).
6. Cooking experience selection (drives ranking, never filters safety).
7. Maximum cooking time filter (prep + cook).
8. Beginner-friendly recipe suggestions (few steps, common ingredients, simple techniques).
9. One-pot meal recommendations (recipes tagged one-pot rank higher for students).
10. Batch-cooking recommendations (recipes with ≥ 4 servings or that reheat well).
11. Affordable recipe suggestions (ranked by estimated cost per serving from the trusted catalogue).
12. Student weekly meal plan generation (reuses the existing meal-plan generation pipeline with the student profile as constraints).
13. Student budget overview (a read-only summary combining the existing budget, grocery estimate and spending data for the student lens).
14. "Regenerate suggestions" on the ranked suggestion list (2026-12): a deterministic rotation of the ranked list, no randomness.

#### Equipment-restriction rule (deterministic)

A recipe is only suggestible if every piece of equipment it requires is in the student's selection. Requirements come from trusted data, not AI guesses:

- Recipes carry an `equipment?: EquipmentId[]` field (validated enum: the seven items above; `[]` means genuinely no-cook).
- The 6500-recipe fallback library is hand-tagged on every recipe (same curation process as cuisine/diet labels, enforced by Vitest; 2026-12 completeness rule) with at least ten single-appliance recipes for every non-stove appliance (2026-12-03 library expansion) and exactly 500 recipes per cuisine, every one a proper named traditional or everyday dish of that cuisine (2026-12-05 expansions).
- The Gemini and Groq recipe schemas gain the optional `equipment` field; the deterministic validation accepts only registry ids.
- AI recipes use the model's own equipment declaration, validated against the registry; recipes with no (or junk) declaration default to requiring a **stove** (the baseline assumption) and the UI says so — no invented data.

#### Integration requirements

- The student page composes existing services (budget, recipes, meal-plan generation, grocery, nutrition) — it creates no new generation endpoint, no new budget arithmetic and no second grocery list.
- "Generate student plan" calls the existing meal-plan pipeline with the student profile mapped onto existing request fields (budget, max time, servings, allergies, diet), plus the equipment filter applied to the candidate pool.
- Suggestions deep-link into the existing recipe, planner and Cook With Me flows.
- Turn Student Survival Mode on/off without deleting anything: the profile is a lens, not a mode that hides features.

#### Data model and rules

| Item | Location | New Firestore rule? |
|---|---|---|
| Student profile | `users/{uid}/profile/student` · guest `GuestData.studentProfile` | Inside the Phase 1 owner-only `profile` rule — already published, no action needed |
| Recipe equipment tags | `recipes` documents (optional field) | No |
| Student plan | existing `mealPlans` documents | No |
| Student budget | existing `budgets` documents | No |

---

### 25.2 B — Cook With Me guided flow

Status: **Implemented** (2026-12-02). Delivered as scoped below, with two notes: the step timer remains unprefilled-and-ephemeral by design — Phase 6 B adds a suggested-minutes chip derived from the focused step's own stated time rather than auto-starting a timer; and the "All steps" view (Phase 4's tappable list) remains available via a Guided / All steps toggle, satisfying "full list still expandable".

#### Current state (delivered with Phase 4)

Recipe overview, ingredient list, numbered tappable steps, timer, progress badge, pause/resume via session persistence, completion banner, guest + Firestore session storage, zero AI calls. What Phase 6 adds is the *guided* experience from the original spec:

| Spec item | Phase 4 status | Phase 6 scope |
|---|---|---|
| Recipe overview | Delivered | — |
| Ingredient checklist | Displayed, not checkable | Make each ingredient checkable (prep state), persisted in the session |
| Step-by-step instructions | All steps visible at once | Guided mode: one step focused at a time, full list still expandable |
| Previous step / Next step | Not present | Guided-mode navigation buttons with keyboard support |
| Cooking timer | Delivered (frontend only) | Pre-fill from the focused step's implied time where a recipe states one |
| Measurement guide | Not present | Deterministic reference panel (tbsp/tsp/cup → g per ingredient from the trusted catalogue; never AI) |
| Cooking tips | Not present | Curated static tips keyed to step keywords (e.g. "heat oil", "simmer"); shown "where available", honestly omitted otherwise |
| Progress indicator | Delivered (badge) | Add a step-progress bar in guided mode |
| Pause/resume | Delivered (session persists) | — |
| Completion screen | Delivered (banner) | Add "log this meal" call-to-action linking to the existing confirmed food-log flow |
| Session persistence | Delivered (guest + Firestore) | Ingredient-check state joins the existing session shape |

#### Non-functional requirements (unchanged)

- Timers and navigation are frontend logic and must not require AI calls.
- The cooking screen stays responsive and usable with messy hands: large tap targets, no hover-only affordances, works one-handed on a phone.

---

### 25.3 C — Recipe editor with user-picked roles (ingredient substitution)

Status: **Implemented** (2026-12-02). Delivered as scoped: the recipe editor at `/recipes/:recipeId/edit` offers "Replace with a catalogue ingredient" on every non-catalogue ingredient; the user picks the role and the replacement (BiteWise never guesses either); candidates are filtered by the allergies and dietary preferences of the plans that cook the recipe and ranked by per-100 g price; the live preview recomputes cost, per-serving cost, calories/macros and allergen labels from the trusted catalogue before anything is saved; the applied substitution is recorded on the recipe (`substitutions`) and displayed in the saved-recipes detail, the meal-planner meal cards and the Cook With Me completion ("cooked with your substitution"); the budget page's unknown grocery rows gained "Replace in recipe" deep-links alongside the existing "Set your price". One deliberate note: plan references and allergy filters are taken from *all* saved plans that schedule the recipe (not only the current week), so an older plan's restrictions still protect the swap.

#### Problem

AI-generated recipes occasionally contain ingredients outside the trusted catalogue. Phase 4/5 follow-ups already let the user *price* such items, but the user still cannot say "replace it with something I can track". The grocery list is derived data — a substitution must edit the recipe itself or the change silently desyncs (list, nutrition, allergens, food logs).

#### User story

As a user whose generated recipe contains an ingredient BiteWise cannot price or nutrition-track, I want to replace it with a catalogue ingredient of my choosing, so that the recipe's cost, nutrition and allergens become trustworthy again.

#### Substitution flow

1. A flag on a recipe ingredient (and a deep-link from the budget page's "Not in catalogue" row) offers "Replace with a catalogue ingredient".
2. The user picks the **role** the ingredient plays — Protein / Vegetable / Grain / Dairy / Legume / Pantry / Condiment / Herb / Fruit (the existing `IngredientCategory` values). The app never guesses the role: the user knows whether "quail eggs" is the protein or a garnish.
3. The app lists catalogue items in that role, filtered by the plan's allergies and dietary preferences (safe: catalogue items carry real allergen tags), ranked by price with per-100 g cost shown.
4. The user picks a replacement and a quantity (the original quantity/unit is shown as reference).
5. The recipe is updated: ingredient replaced; `estimatedCost`, calories/macros, `costPerServing` and the allergen list **recomputed from the catalogue**; a substitution record appended.

#### Safety and honesty rules

- The role and the replacement are the user's choices. The app labels the result "your substitution" and never claims equivalence.
- All recomputed values come from the trusted catalogue — the substitution path is fully deterministic, with zero AI involvement.
- The substituted recipe is re-checked against plan allergies and dietary preferences; a violation blocks the substitution with an explanation.
- The record `substitutions: Array<{ from, to, role, quantity, unit, at }>` is stored on the recipe so the meal planner and food-log confirmation can display "cooked with (Egg substitution)".

#### Integration requirements

- Substitution edits the **saved recipe directly** (not a plan-local override): the grocery list, budget estimate, nutrition estimates, dashboard and food logs all recompute automatically from the edited recipe. The UI shows which saved plans reference the recipe before confirming.
- The budget page's unknown grocery rows keep "Set your price" (pricing) and gain "Replace in recipe" (substitution) — two different tools for two different problems; neither button appears on the other's problem.

#### Data model and rules

| Item | Location | New Firestore rule? |
|---|---|---|
| Substitution logic (role filtering, recompute, records) | new pure `shared/recipe-substitution.ts` (frontend + Functions importable) | — |
| Substitution records | `recipes` documents, optional `substitutions` field | No |
| Guest recipes | `GuestRecipe` gains the same optional field | No |

---

### 25.4 D — Verification

#### Deterministic Vitest coverage (required before completion)

| Area | Coverage |
|---|---|
| Student preferences | Preset mapping, experience/time filters, profile round-trip (guest + Firestore shapes) |
| Equipment restrictions | Untagged recipes default to stove; unselected-equipment recipes are never suggested; fallback-library tags complete and valid |
| Budget-based suggestions | Ranking by catalogue cost per serving; zero-cost pantry basics not double counted |
| Student meal plan | Student profile maps onto the existing meal-plan request; generated plan respects budget/time/allergies |
| Substitution | Role filtering respects allergies and diet; cost/nutrition/allergen recompute from the catalogue; substitution records persist; grocery list reflects the swap |
| Guided cooking | Step navigation state, ingredient check state, session persistence, completion state |
| Session persistence | Guest reload and sign-out isolation; migration of older guest payloads gains the new fields |

#### Production verification (browser, after deploy)

- Student Survival Mode end-to-end: profile save, equipment-restricted suggestions, student plan generation, budget overview.
- Cook With Me guided mode: prev/next navigation, checkable ingredients, timer, completion → "log this meal".
- Substitution: replace a non-catalogue ingredient, confirm the grocery list, budget total and nutrition update.
- Zero console errors; the four gates pass; all relevant documentation updated (README, PRD statuses, ARCHITECTURE, DATABASE_SCHEMA, TEST_PLAN, SECURITY_CHECKLIST).

### 25.5 Out of scope for Phase 6

- AI-chosen substitutes or AI-guessed ingredient roles (never).
- Plan-local substitution overrides (one source of truth: the recipe).
- Additional currencies, countries or catalogues (§24).
- Playwright browser tests remain a separate follow-up.
- Live supermarket prices (estimates only, forever labelled as such).

### 25.6 E — 2026-12-03 UX expansion

Status: **Implemented** (2026-12-03). Five user-facing changes shipped as one pass:

1. **Free-text custom allergies** in the recipe generator, the weekly planner and Student Survival Mode: `customAllergies` (max 10, 1–40 chars, `A–Z a–z space - '`) travels with every generation request, is stated to the AI as a strict requirement, and is deterministically enforced app-side by conservative ingredient-name matching (`checkCustomAllergens` — "corn" disqualifies "corn flour"). Safety review rejects AI recipes with a name conflict; the fallback library hard-filters. Every response using custom allergies carries the honest `CUSTOM_ALLERGY_WARNING` (name matching has limits; the AI is instructed but cannot be guaranteed). Saved plans record custom allergies alongside the registry ids.
2. **Goal options changed:** `weight_gain` replaces `heart_health` in the fitness-goal registry (types, registries, forms and docs); no other references existed.
3. **Student Survival Mode profile expansion:** preferred cuisine (hard-filters suggestions by label match — "West African" matches `african`; untagged recipes excluded when a specific cuisine is chosen), custom equipment (max 8, prompt-only, never claimed to filter), custom allergies (as above) — all persisted for guests and registered users and carried by guest-to-account migration.
4. **Suggestions regenerate:** a "Regenerate suggestions" button deterministically rotates the combined ranked list (no randomness) to surface the next batch.
5. **African cuisine** added to the cuisine registry across the recipe generator, student mode and fallback library (9 hand-authored recipes, catalogue-only ingredients, halal rules respected; library now 130 recipes).

### 25.7 F — 2026-12-03 equipment completeness and UI cleanups

Status: **Implemented** (2026-12-03). Five user-reported issues shipped as one pass:

1. **Complete equipment tags.** Every one of the 132 library recipes now declares its equipment explicitly (previously only 11 dedicated recipes were tagged and missing meant stove). Honest per-step reading drove the tags: 115 stove recipes, 2 genuinely no-cook recipes (`[]` — Banana Overnight Oats, Thai Cucumber Salad), 2 stove+oven recipes (eggplant parmesan stacks, loaded sweet potato — their steps really say "bake"), and the 13 dedicated appliance recipes. `oven` joined the equipment registry (labelled "Oven / toaster oven") with two new oven-only student recipes (roasted chickpea & sweet-potato tray; baked chicken & potato tray), so every non-stove appliance has at least two single-appliance recipes.
2. **AI recipes declare their equipment.** The Gemini and Groq prompts (recipe and meal-plan) instruct the model to return an `equipment` array restricted to registry ids; the response schemas validate it (junk values collapse to undefined) and the orchestrators default to `["stove"]` when unstated. Saved recipes persist the tags (guest storage and Firestore, sanitised on read), so Student Survival Mode filters saved AI recipes by the user's real equipment too.
3. **Suggestion cards keep their layout:** long descriptions wrap inside their own column and the price-per-serving / time badges stay right-aligned, instead of being pushed to a left-aligned row below the text.
4. **No source labels in the UI.** The recipe result, saved-recipes list, meal-planner "last generated" badge and student suggestions no longer show Gemini/Groq/BiteWise-library badges, and the nutrition page no longer shows Manual/Recipe badges on food-log entries. The `source` field stays in the API responses and persistence (labelled responses remain a project requirement) — only the visible provider labels are gone.
5. **Editor substitution panel inline.** The "What role does X play" flow now renders directly below the ingredient row being replaced instead of at the bottom of the page.

Test coverage: 481 tests / 44 suites (library-wide equipment completeness, oven registry id, AI equipment declaration/default/junk-collapse, inline editor placement, no-source-label regression; typecheck, lint and build pass).

### 25.8 G — 2026-12-03 natural copy (no em-dashes) and mobile navigation drawer

Status: **Implemented** (2026-12-03). Two user-reported issues shipped as one pass:

1. **Em-dashes removed from all user-visible copy.** Heavy em-dash use reads as machine-written, so every user-visible sentence now uses plain full stops and commas. This covers all page copy in `src/features` and `src/components`, the shared copy strings (guided-cooking tips, budget preset labels, registry helper texts, nutrition-target notes, migration result strings), the whole 132-recipe fallback library (titles, descriptions and steps), `index.html` (title and description), and the AI prompts — which now explicitly instruct Gemini and Groq to never use em-dashes in generated names, descriptions and instructions, so future AI output stays clean too. Structural separators that were em-dashes became the app's existing middle-dot style ("Egg · 2 piece", "Tight · RM 30 / week", "1 · breakfast") or parentheses where that reads better; empty-value placeholders that rendered a bare "—" became honest words ("None", "No plan yet", "unpriced"). Code comments and en-dash numeric ranges ("8–10 minutes") are untouched.
2. **Mobile workspace drawer.** On screens narrower than a laptop the workspace navigation lived in the page flow at the very top, so a user who had scrolled down and pressed the menu button saw nothing until scrolling back up. The drawer is now `fixed` directly under the sticky header (visible from any scroll position), with a dimmed scrim that closes it on tap, Escape-to-close, a scrollable max-height for short viewports, and the header's menu icon flipping to an X while open. Navigating from the drawer still closes it.

Test coverage: 481 tests / 44 suites (fallback-library em-dash sweep, preset labels and cooking tips, copy-source file scan; drawer fixed placement, link/scrim/Escape close; typecheck, lint and build pass).

---

## 26. Phase 7 — Ask BiteWise in-app assistant

Status: **Implemented**. Scoped on 2026-12-03 after Phases 1–6 shipped to production, from the user's proposal inspired by the "Ask AI" assistant in the Cloudflare dashboard (Agent Lee). Phase 7 is the first feature not present in the original master prompt: this section is its complete product specification. The design decision record is ARCHITECTURE ADR-013; the API contract is API_SPEC §21; no database schema change was needed (DATABASE_SCHEMA §3 note).

Phase 7 delivers two connected capabilities:

- **A — Ask BiteWise Q&A** (the core): a floating assistant panel available on every app page that answers questions about how BiteWise works, grounded in a curated app knowledge base.
- **B — One confirmation-gated action**: the assistant can propose "log a food for me", which the user must confirm before anything is written; the write goes through the existing trusted nutrition service.

Deliberately excluded (§26.6): a free-form "do anything" agent, additional action types, conversation persistence and RAG (retrieval-augmented generation).

### 26.0 Non-negotiable principles (inherited, unchanged)

- The assistant never supplies nutrition, cost or allergen values; those are computed by the trusted catalogue exactly as in every other feature.
- The assistant never writes data. It proposes; the user confirms; the existing service layer executes.
- Prompts to Gemini/Groq contain only the user's question text, prior assistant conversation text and the curated knowledge base: no UIDs, emails, tokens or private Firestore documents (ARCHITECTURE §10.3).
- All AI rungs keep the labelled fallback chain: Gemini → Groq → deterministic FAQ (`source: "faq-fallback"`), mirroring the recipe pipeline.
- No new secrets, no new Firestore collections, no paid services, no new routes (the panel is a floating widget inside the existing app shell).
- All Phase 7 logic that is testable without a browser lives in pure `shared/` modules with Vitest coverage; the four gates (typecheck, lint, test, build) must pass before completion.

### 26.1 A — Ask BiteWise Q&A

#### Feature objective

Let a user ask, in plain language, how BiteWise works from any page, and get a short, honest, app-grounded answer without leaving what they were doing.

#### User stories

- As a new user, I want to ask "what does 'I ate this meal' do?" without hunting through pages, so that I understand the app quickly.
- As a student on a phone, I want help inside the app at the moment I am confused, so that I do not abandon my planning halfway.
- As any user, I want to know when an answer came from the built-in FAQ because the AI service was down, so that I can trust what I read.

#### Functional requirements

1. A floating "Ask BiteWise" button renders on every page inside the app shell, for guests and signed-in users alike.
2. Opening it shows a chat panel: suggested starter questions, the conversation, a text input and a persistent honesty disclaimer.
3. Questions are sent to `POST /api/assistant/ask` (API_SPEC §21) with the question and up to six prior conversation turns.
4. The endpoint validates the request (Zod), applies guest/authenticated rate limits, and answers via Gemini → Groq → deterministic FAQ matching.
5. Answers are grounded in the curated knowledge base (`shared/assistant-generation.ts`): facts about features, estimate labels, the explicit-confirmation rule, guest mode, Student Survival Mode, Cook With Me, the editor and pricing honesty.
6. Answers that the knowledge base cannot support must be refused honestly ("I can only help with how BiteWise works") rather than invented.
7. The FAQ fallback answers from a curated entry list by deterministic keyword scoring and is shown as a normal answer with no service-status prefix (user preference 2026-12-03); the `source: "faq-fallback"` field keeps the label for API honesty. When no entry matches, the assistant states honestly that it has no answer for the question and will not guess, and suggests rephrasing.
8. The conversation lives in React state only: it is not written to localStorage or Firestore and disappears on reload (documented decision, §26.4).
9. Closing and reopening the panel keeps the in-memory conversation; a "Clear conversation" control resets it.
10. The panel is fully responsive (§26.3) and keyboard accessible (Escape closes; the input is a labelled form field; focus is trapped inside the panel while open).

#### Inputs

- `question` (3–500 characters, trimmed).
- `history` (optional, at most 6 entries of `{role: 'user' | 'assistant', text}`).

#### Outputs

- `answer` (plain sentence text, bounded length).
- `source`: `gemini` | `groq` | `faq-fallback`.
- `followUps` (optional, at most 3 suggested next questions).
- `proposedAction` (optional; §26.2).
- `answeredAt` (ISO timestamp).

#### User interactions

- Open/close the panel (button, Escape key).
- Tap a suggested starter question.
- Type and submit a question (Enter or send button).
- Read the answer; tap a suggested follow-up.
- Clear the conversation.
- Confirm or cancel a proposed action (§26.2).

#### Components

- `AssistantWidget` (floating button + open state, `src/features/assistant/assistant-widget.tsx`).
- `AssistantPanel` (chat surface: header, chips, messages, action card, input, disclaimer).
- `useAssistant` hook (conversation state machine, API calls, action execution).
- `src/services/assistant-api.ts` (client with Zod response validation).

#### Dependencies

- `POST /api/assistant/ask` (Cloudflare Pages Function).
- `shared/assistant.ts` (pure types, FAQ data, catalogue action validation).
- `shared/assistant-generation.ts` (server-only orchestrator and knowledge base).
- Existing `GEMINI_API_KEY` / `GROQ_API_KEY` Cloudflare secrets; existing rate-limit and token-verification helpers.
- `logManualFood` in `src/services/nutrition-service.ts` for the confirmed action.

#### Acceptance criteria

- AC-ASK-01, AC-ASK-02, AC-ASK-03, AC-ASK-05 (§22).

### 26.2 B — Confirmation-gated "log a food" action

#### Feature objective

Let a user say "log 2 boiled eggs for my breakfast" in the assistant and have it done correctly: proposed by the AI, validated against the trusted catalogue, confirmed by the user, and written by the existing nutrition service with catalogue-computed nutrition.

#### Flow

1. The user asks the assistant to log a food in natural language.
2. The AI may return a `proposedAction` object: food name, quantity, unit and meal slot.
3. The server validates the proposal deterministically (`validateLogFoodAction` in `shared/assistant.ts`): the food must resolve to a catalogue item (by id, display name or alias), the quantity must be positive and sane (0.1–2000), the unit must be one of g/kg/ml/piece/cup/tbsp/tsp, and the slot must be breakfast/lunch/dinner/snack. An invalid proposal is dropped; the answer text still displays.
4. The client renders a confirmation card showing exactly what will be written: food, quantity, meal slot, today's date and the catalogue-computed nutrition estimate.
5. Nothing is written until the user presses Confirm. Cancel dismisses the card.
6. On Confirm, the client calls the existing `logManualFood` service (guest localStorage or Firestore `foodLogs`, whichever the session uses). Nutrition values come from the per-100 g catalogue, scaled by the portion calculator. Duplicate behaviour, deletion and dashboard aggregation are inherited unchanged.
7. The result is reported honestly in the conversation (logged, or unknown food rejected).

#### Safety and honesty rules

- The AI never computes nutrition: the confirmation card's calories and macros are computed client-side from the trusted catalogue via `computeManualPortion`, exactly like the manual logging form.
- The action executes on the client through the existing service; the assistant endpoint never writes to Firestore (the backend stays a stateless JSON API).
- Only one action type exists in Phase 7. Deletions, budget changes and planner edits are out of scope (§26.6) because each needs its own confirmation UX and test surface.
- The confirmation card always states that nothing is saved until the user confirms, and that the values are catalogue estimates.

#### Acceptance criteria

- AC-ASK-04 (§22).

### 26.3 Responsive requirements (explicit)

The assistant must work on both laptop and mobile views; this is a Phase 7 requirement, not an afterthought:

| View | Behaviour |
|---|---|
| Desktop / laptop (lg and up) | Floating button pinned bottom-right; the open panel is a fixed 380 px-wide, 560 px-tall (viewport-clamped) card with the app's dialog shadow and xl radius |
| Mobile (below lg) | The button stays bottom-right; the open panel becomes a bottom sheet: full width, pinned to the bottom, rounded top corners, at most 85dvh tall, scrollable message area |
| Both | Large tap targets, no hover-only affordances, visible focus states, Escape closes the panel, the input keeps keyboard focus after sending, and the panel never covers the mobile navigation header |

### 26.4 Data model and rules

| Item | Location | New Firestore rule? |
|---|---|---|
| Conversation state | React memory only (never localStorage, never Firestore) | No |
| Confirmed food logs | existing `foodLogs` documents via `logManualFood` | No (published Phase 5 rule) |
| Knowledge base / FAQ data | `shared/assistant-generation.ts` (server) and `shared/assistant.ts` (pure) | No |
| Assistant rate limits | `shared/http.ts` `RATE_LIMITS` | No |

Documented decision (2026-12-03): the conversation is deliberately ephemeral. Persisting it would require a new Firestore collection, migration and privacy review (what a user typed to a chatbot is more sensitive than a meal plan), none of which the MVP needs. Guests keep their behaviour identical to signed-in users apart from where the confirmed log is written.

### 26.5 Privacy rules (binding)

- The request body contains only `question` and `history` text.
- The server-side prompt contains only that text plus the curated knowledge base.
- No bearer token is required (guest-friendly); when present it is only used for rate limiting and verified exactly like the recipe endpoint.
- The endpoint never reads or writes Firestore.

### 26.6 Out of scope for Phase 7

- A free-form "do anything" agent (the explicit-confirmation culture of BiteWise requires a per-action confirmation UX; only "log a food" ships).
- Additional action types (add to planner, set budget, delete logs) — deferred with the same reasoning.
- Persisted conversation history or per-user memory.
- RAG / vector retrieval: the curated knowledge base fits in a single prompt with room to spare; retrieval would add infrastructure (vector store) for no benefit at this corpus size and is deferred until the documentation corpus genuinely outgrows a prompt.
- Attachments, screenshots, generative UI charts (Agent Lee features beyond BiteWise's needs).
- Workers AI inference (the existing Gemini + Groq free quotas are already configured; Workers AI's free neuron allocation is smaller).

### 26.7 Verification

#### Deterministic Vitest coverage (required before completion)

| Area | Coverage |
|---|---|
| FAQ matching | Keyword scoring, best-entry selection, case-insensitivity, no-match honesty, deterministic ordering |
| FAQ integrity | Non-empty curated answers, bounded lengths, em-dash-free copy |
| Action validation | Catalogue resolution by id/display name/alias, quantity and unit bounds, slot enum, invalid proposals dropped |
| Orchestrator | Gemini success, Groq retry on retryable failures only, FAQ fallback on timeout/not-configured/bad output, action validation on the AI path, response shape and source labels |
| Privacy | The prompt contains only the question, history and knowledge base; no private field ever enters the request or prompt |
| API client | Response validation, source enum, error mapping (network, 400, 401, 429, 503) |
| Widget | Open/close (button and Escape), responsive desktop/mobile class split, starter chips, ask flow, loading and error states, action confirmation calling `logManualFood`, cancel path, disclaimer, dialog semantics |
| App shell | The widget renders on every app page without breaking existing layout tests |

#### Production verification (browser, after deploy)

- Open the panel as guest and signed-in on desktop and mobile widths; ask a knowledge question; verify the answer, disclaimer and zero console errors.
- Ask a log-a-food question; verify the confirmation card, Confirm writes a real food log (guest localStorage / Firestore), Cancel writes nothing.
- Force the offline path (or observe quota exhaustion) and verify the honest FAQ fallback answer.

