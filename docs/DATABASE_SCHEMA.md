# BiteWise Database Schema

Status: **Written**. The recipe, budget, expense, meal-plan, grocery-price, cooking-session, food-log and nutrition-goal document shapes are **Implemented** in application code (`src/types/firestore.ts`, `src/types/guest.ts`) and exercised by Vitest. The Firestore database itself is created; Security Rules are published, including the Phase 4 `groceryPrices` rule, and signed-in price-override persistence was verified in production on 2026-12-02. Phase 5 added no new collections or rules: food logs and nutrition goals use the already-published `foodLogs` and `nutritionGoals` subcollection rules. Phase 7 (Ask BiteWise assistant, 2026-12-03) also added no collections, rules or fields: the assistant conversation is ephemeral React state (never persisted, §3.1 note) and the confirmed "log a food" action writes through the existing `foodLogs` path exactly like the manual logging form.  
Last reviewed: 2026-12-03  
Database: Cloud Firestore on the Firebase Spark plan.  
Source of truth: BiteWise Master Prompt, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/API_SPEC.md` and `docs/SECURITY_CHECKLIST.md`.

## Implementation status

- Firebase project `bitewise-b88f5` exists with Firestore; the app reads and writes `users/{uid}/recipes`, `users/{uid}/budgets`, `users/{uid}/expenses`, `users/{uid}/mealPlans`, `users/{uid}/groceryPrices` and `users/{uid}/cookingSessions` through the client SDK. The Phase 6 `users/{uid}/profile/student` document follows the same owner-only pattern (inside the Phase 1 profile subcollection, which the published rules already permit — no rules publish needed; see the 2026-12-03 bug-hunt note in §25).
- `firestore.rules` is published with all Phase 4 rules, including `users/{uid}/groceryPrices`; signed-in price-override persistence was verified in production on 2026-12-02 (see §25).
- The implemented recipe document shape differs from the original §15 plan (a flatter shape was chosen in Phase 2/3); §15 now documents the **implemented** shape, and the original richer plan is preserved as a forward-looking note.
- Guest storage is versioned as `bitewise_guest_v1` with schema version `2`. Version 1 payloads are migrated on read by adding `groceryPriceOverrides`; v2 payloads written before grocery line price overrides existed gain an empty `groceryLinePriceOverrides` array. No data is discarded.
- The implemented meal plan stores day/slot assignments inline in the plan document rather than in a nested `meals` subcollection. This keeps a week read to one document and matches the Phase 4 planner.

This document defines the canonical schema. TypeScript types in `shared/types` or `src/types` must mirror these shapes exactly. If implementation differs, the code and this document must be updated together.

This document uses Firestore terminology only. A Firestore **collection** is not a SQL table, and a Firestore **document** is not a SQL row. Documents with the same ID are replaced on `set`, and nested subcollections are separate collections, not joined tables.

---

## 1. Database overview

BiteWise uses Cloud Firestore for registered-user persistence. The two public reference catalogues (`foodCatalog`, `groceryCatalog`) are **not yet Firestore collections**: nutrition and price reference data is bundled in `shared/ingredient-data.ts` and `shared/grocery.ts`. The catalogue documents below describe the forward-looking migration shape.

Runtime data model:

```text
users/{uid}
  profile/details
  recipes/{recipeId}
  budgets/{budgetId}
  expenses/{expenseId}
  mealPlans/{planId}
  foodLogs/{logId}
  nutritionGoals/primary-goal
  cookingSessions/{sessionId}
  groceryPrices/{ingredientId}

foodCatalog/{foodId}
groceryCatalog/{itemId}
```

Firebase client SDK accesses Firestore under Security Rules. Cloudflare Pages Functions handle backend API and AI operations and do not proxy normal private-data CRUD.

The dashboard reads from these same records. It must not create duplicate authoritative dashboard-only documents.

---

## 2. Data modelling principles

1. Private records live under `users/{uid}`.
2. Ownership is determined by the document path, not by a client-supplied `ownerUid`.
3. Reference catalogues are public read-only data.
4. One authoritative record exists per logical object.
5. Derived values may be recomputed for display instead of stored.
6. Guest data uses the same logical shapes but lives in `localStorage`.
7. IDs are stable; migration IDs are deterministic.
8. Every mutable record has `createdAt` and `updatedAt`.
9. Nutrition and price values are estimates with source metadata.
10. Actual purchase prices live in `expenses`, not in the public grocery catalogue.
11. Planned meals never create food logs.
12. Firestore rules enforce UID ownership; application validation enforces field shape.

---

## 3. Collection structure

### 3.1 Private user tree

| Path | Cardinality | Purpose |
|---|---|---|
| `users/{uid}/profile/details` | One per user | Preferences and minimal profile data |
| `users/{uid}/recipes/{recipeId}` | Many | Saved generated or manual recipes |
| `users/{uid}/budgets/{budgetId}` | Many | Budget periods |
| `users/{uid}/expenses/{expenseId}` | Many | Actual grocery purchases |
| `users/{uid}/mealPlans/{planId}` | Many | Weekly meal plan with inline day/slot meals |
| `users/{uid}/foodLogs/{logId}` | Many | Foods the user explicitly confirmed eating |
| `users/{uid}/nutritionGoals/primary-goal` | One per user | Current nutrition targets and profile |
| `users/{uid}/cookingSessions/{sessionId}` | Many | Cook With Me session state |
| `users/{uid}/groceryPrices/{ingredientId}` | Many | User-edited price estimates per catalogue ingredient |
| `users/{uid}/profile/student` | One per user | Student Survival Mode profile (Phase 6) |

Phase 7 note (2026-12-03): the Ask BiteWise assistant intentionally adds **no** conversation collection. Assistant conversations live in React memory only and disappear on reload (documented decision, PRD §26.4); a confirmed "log a food" action writes a standard `foodLogs` document through the existing service, byte-identical in shape to a manual log.

### 3.2 Public reference collections (forward-looking)

These Firestore collections are not implemented. The app currently ships the same reference data as bundled TypeScript modules.

| Path | Cardinality | Purpose |
|---|---|---|
| `foodCatalog/{foodId}` | Many | Nutrition reference values |
| `groceryCatalog/{itemId}` | Many | Manual grocery price estimates |

---

## 4. User ownership model

- `uid` is the Firebase Authentication user ID.
- All private reads and writes must occur under `users/{uid}` where `request.auth.uid == uid`.
- A user must never read, write, query or count another UID's documents.
- Security Rules must not trust a `uid` field inside a document body.
- Catalogues are readable by normal users but writable only through trusted administrative processes.
- Guest users have no UID and cannot access private Firestore paths.
- Logout must clear user-specific in-memory state so one account's records do not appear for another account.

---

## 5. Document relationships

```text
recipes/{recipeId}
  <- referenced by mealPlans/{planId}.days[].meals[].recipeId
  <- optionally referenced by foodLogs/{logId}.recipeId
  <- referenced by cookingSessions/{sessionId}.recipeId

mealPlans/{planId}
  -> inline day/slot assignments feed grocery estimates
  -> grocery estimates feed budgets/{budgetId} summary

budgets/{budgetId}
  -> actual spending derived from expenses
  -> grocery line estimates derived from the current plan

foodCatalog/{foodId}
  -> used to calculate recipe and food-log nutrition

groceryCatalog/{itemId}
  -> used to calculate recipe, meal-plan and grocery cost estimates
```

Relationship rules:

- A meal plan may reference a recipe, but the recipe is not copied into the meal plan as authoritative data.
- Marking a planned meal complete does not create a food log.
- A food log may reference a recipe only after the user explicitly confirms eating it.
- An expense may reference a budget, but budget totals are derived from expense records.
- Dashboard charts aggregate expenses, food logs and meal completion; they do not store separate chart documents.

### Nested-deletion warning

Firestore does **not** automatically cascade-delete subcollections. Deleting `users/{uid}/mealPlans/{planId}` removes that plan and its inline days, but account deletion must still enumerate and delete every other subcollection under `users/{uid}`.

---

## 6. Field definitions

| Field name | Meaning |
|---|---|
| `id` / `*Id` | Document identifier; must equal the document ID when stored inside a document |
| `createdAt` | Creation timestamp |
| `updatedAt` | Last modification timestamp |
| `source` | Origin of generated content: `gemini`, `groq`, `fallback`, `manual`, `catalogue` or `user` |
| `basis` | Calculation basis such as `reference-data`, `estimated` or `actual` |
| `currency` | ISO 4217 currency code |
| `country` | ISO 3166-1 alpha-2 country code |
| `estimated` | True when value is an estimate rather than an actual recorded value |
| `quantity` | Numeric amount in `unit` |
| `unit` | Controlled unit vocabulary value |
| `completed` | Boolean state for completion; `false` by default |
| `warnings` | User-facing safety or estimate warnings |
| `dataSource` / `priceSource` | Source description for reference data |
| `lastUpdated` | Source-data freshness date or timestamp |

---

## 7. Field data types

| Firestore type | Used for | Notes |
|---|---|---|
| string | IDs, names, codes, dates, source values | Calendar dates use `YYYY-MM-DD` strings |
| number | Money, quantities, nutrition, step indices | Application rounds monetary values to 2 decimals |
| boolean | Flags such as `completed`, `estimated`, `isAvailable` | Always explicit, not implied |
| timestamp | Exact instants such as `createdAt`, `loggedAt` | Use Firestore `Timestamp` / `serverTimestamp()` |
| array | Tags, ingredients, instructions, allergens | Keep arrays bounded |
| map | Nested structured values | Validate shape before writes |
| null | Explicitly absent optional value | Prefer omitting optional fields where practical |

No geolocation, blob or vector fields are planned for the MVP.

---

## 8. Required and optional fields

Required fields:

- Document ID fields when stored inside documents.
- Ownership-critical path identifiers are implicit in the path.
- Core domain values needed to render the record.
- `createdAt` and `updatedAt` on mutable records.
- `currency` wherever money is stored.
- `source` on generated or imported content.
- `basis` or `estimated` wherever a value may be mistaken for exact data.

Optional fields:

- Display names and descriptions.
- Notes.
- Links to other records.
- Source metadata where genuinely unavailable.
- Completion timestamps.
- User-specific preferences.

Validation must reject a write that omits a required field or uses the wrong type.

---

## 9. Validation rules

Firestore Security Rules enforce access control. Application services must validate document shapes with Zod or equivalent before writes.

Global validation requirements:

- String fields are trimmed where user-facing and bounded in length.
- Arrays are bounded to prevent oversized documents.
- Numbers are finite and within documented ranges.
- Currency and country codes must be supported.
- Units must come from the unit registry.
- Enum-like fields must use allowed values.
- Dates must be valid `YYYY-MM-DD` strings.
- Timestamps must be valid Firestore timestamps or server timestamps.
- ID fields stored inside documents must match the document ID.
- Unknown ingredients must not receive safe allergen claims.
- Nutrition and cost values are estimates unless explicitly marked `actual`.

---

## 10. Unique identifiers

| Record | ID strategy |
|---|---|
| Recipes | UUID v4 or deterministic migration ID |
| Budgets | UUID v4 or deterministic migration ID |
| Expenses | UUID v4 or deterministic migration ID |
| Meal plans | UUID v4 or deterministic migration ID |
| Meals | UUID v4 or deterministic migration ID |
| Food logs | UUID v4 or deterministic migration ID |
| Cooking sessions | UUID v4 or deterministic migration ID |
| Nutrition goals | Fixed ID `primary-goal` |
| Profile | Fixed ID `details` |
| Catalogues | Stable catalogue key |

Migration IDs should use the form `guest_<guestRecordId>` so retries target the same destination document.

Avoid using array indexes as IDs because they change when items are reordered.

---

## 11. Timestamp conventions

| Need | Representation |
|---|---|
| Exact event time | Firestore `Timestamp` |
| Server-generated creation/update time | `FieldValue.serverTimestamp()` |
| Calendar date only | String `YYYY-MM-DD` |
| Source freshness date | `YYYY-MM-DD` string where exact time is unnecessary |
| JSON/localStorage serialization | ISO 8601 string |
| API response serialization | ISO 8601 string |

Rules:

- `createdAt` is set once and never changed.
- `updatedAt` changes on every meaningful modification.
- `loggedAt` and `date` represent user-specified event times.
- `generatedAt` in API responses is a serialized instant, not necessarily stored in Firestore.

---

## 12. Currency handling

- `currency` uses ISO 4217 codes, for example `MYR`.
- `country` uses ISO 3166-1 alpha-2 codes, for example `MY`.
- Monetary values are stored as numbers in major currency units.
- Calculations round to two decimal places for presentation and storage consistency.
- An expense's currency must match the related budget where one exists.
- A meal plan's estimated cost must use a single currency.
- Mixed-currency totals are not supported in the MVP.
- Catalogue estimates must never be presented as live prices.
- Actual prices are stored only in expense documents with `estimated: false`.

---

## 13. Ingredient quantity representation

Each ingredient is a map with this shape:

| Field | Type | Required | Notes |
|---|---|---|---|
| `catalogueItemId` | string | No | Grocery catalogue reference |
| `name` | string | Yes | Normalised ingredient name |
| `quantity` | number | Yes | Positive numeric amount |
| `unit` | string | Yes | Controlled unit from registry |
| `isAvailable` | boolean | No | Whether user already has it |
| `estimatedPrice` | number | No | Major currency unit |
| `currency` | string | No | Required if price present |
| `priceSource` | string | No | `catalogue`, `user` or documented source |
| `priceLastUpdated` | string | No | Source freshness date |
| `allergens` | string[] | No | Structured allergen tags where known |

Rules:

- Combine duplicate ingredients by normalised name and compatible unit.
- Do not combine incompatible units without conversion.
- Unknown units must not be silently accepted.
- `estimatedPrice` is always an estimate unless the field is used in a user-entered context with explicit labelling.
- Allergy filtering must use structured allergen metadata, not AI claims.

---

## 14. Nutrition data representation

### Per-100 g reference values

Used in `foodCatalog`:

| Field | Unit |
|---|---|
| `caloriesPer100g` | kcal |
| `proteinPer100g` | g |
| `carbohydratesPer100g` | g |
| `fatPer100g` | g |

### Per-serving values

Used in recipes, meals and food logs:

| Field | Unit |
|---|---|
| `calories` | kcal |
| `protein` | g |
| `carbohydrates` | g |
| `fat` | g |

Rules:

- Nutrition is derived from reference data, not Gemini.
- Values are estimates and must be labelled in the UI.
- `dataSource` and `lastUpdated` must be retained where available.
- Portion scaling must be deterministic.
- No medical or clinical claims are supported.

---

## 15. Recipe schema

Path: `users/{uid}/recipes/{recipeId}`

**Status: Implemented** (`src/types/firestore.ts` `RecipeDocument`, mirrored by `GuestRecipe` in `src/types/guest.ts` for localStorage). The implemented shape is deliberately flatter than the original plan: ingredient price/allergen detail stays in the generation response and the trusted `shared/` catalogue rather than being duplicated per saved document.

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | Yes | Document ID; equals the API `recipeId` |
| `ownerId` | string | Yes | Owning UID (set on save by the client service) |
| `title` | string | Yes | 1–120 chars (API `recipeName`) |
| `description` | string | Yes | Short summary |
| `ingredients` | map[] | Yes | `{ name, quantity, unit }` per Section 13 |
| `steps` | string[] | Yes | Ordered instructions (API `instructions`) |
| `servings` | number | Yes | Integer 1–12 |
| `prepTimeMinutes` | number | Yes | API `preparationTime` |
| `cookTimeMinutes` | number | Yes | API `cookingTime` |
| `source` | string | Yes | `gemini`, `groq`, `fallback` or `manual` |
| `estimatedCost` | number | Yes | Total MYR (API `estimatedCost.total`) |
| `calories` | number | Yes | Per serving (API `nutritionPerServing.calories`) |
| `protein` | number | Yes | Per serving, grams |
| `carbs` | number | Yes | Per serving, grams (API `carbohydrates`) |
| `fat` | number | Yes | Per serving, grams |
| `cuisine` | string | No | Phase 3 addition (backward compatible) |
| `dietTags` | string[] | No | Phase 3 addition |
| `allergens` | string[] | No | Phase 3 addition — human-readable labels |
| `warnings` | string[] | No | Phase 3 addition — packaging/estimate warnings |
| `costPerServing` | number | No | Phase 3 addition (API `estimatedCost.perServing`) |
| `generatedAt` | string | No | Phase 3 addition — ISO timestamp from the API |
| `equipment` | string[] | No | 2026-12 addition — registry equipment ids the recipe needs (`[]` = genuinely no-cook). Trusted hand-authored tags for library recipes; self-declared registry-validated tags for AI recipes. Recipes saved earlier have no field and reads default to the stove baseline (`requiredEquipment` in `shared/student-mode.ts`); non-registry values are dropped on read |
| `substitutions` | map[] | No | Phase 6 C addition — user-picked ingredient replacements `{ from, to, role, quantity, unit, at }`; `role` is one of the nine catalogue categories. Recipes saved before Phase 6 C have no field and reads default to an empty list |
| `createdAt` | string | Yes | ISO-8601 timestamp |
| `updatedAt` | string | Yes | ISO-8601 timestamp |

Fields from the original richer plan that remain forward-looking only: per-ingredient `catalogueItemId`/`estimatedPrice`/`priceSource`, `isFavourite`, `lastCookedAt`, and the nested `nutritionPerServing`/`estimatedCost` maps. They may be introduced in later phases; until then the flattened fields above are canonical.

Example document — implemented shape:

```json
{
  "id": "fallback-tomato-egg-s0",
  "ownerId": "user_abc123",
  "title": "Tomato Egg Stir Fry",
  "description": "A fast Chinese-Malaysian home classic.",
  "ingredients": [
    { "name": "Egg", "quantity": 3, "unit": "piece" },
    { "name": "Tomato", "quantity": 2, "unit": "piece" }
  ],
  "steps": ["Beat the eggs.", "Scramble and set aside.", "Cook tomatoes, fold in eggs."],
  "servings": 2,
  "prepTimeMinutes": 5,
  "cookTimeMinutes": 10,
  "source": "fallback",
  "estimatedCost": 1.8,
  "calories": 156,
  "protein": 8.9,
  "carbs": 9.2,
  "fat": 9.1,
  "cuisine": "chinese",
  "dietTags": ["vegetarian"],
  "allergens": ["Egg"],
  "warnings": ["This recipe was generated from the offline BiteWise library."],
  "costPerServing": 0.9,
  "generatedAt": "2026-12-02T00:00:00.000Z",
  "equipment": ["stove"],
  "substitutions": [
    {
      "from": "quail eggs",
      "to": "Egg",
      "role": "protein",
      "quantity": 2,
      "unit": "piece",
      "at": "2026-12-02T10:00:00.000Z"
    }
  ],
  "createdAt": "2026-12-02T00:00:00.000Z",
  "updatedAt": "2026-12-02T00:00:00.000Z"
}
```

---

## 16. Budget schema

Path: `users/{uid}/budgets/{budgetId}`

**Status: Implemented** (`BudgetDocument` / `GuestBudget`). Budget amounts are normalised to a daily rate for cross-period comparison; derived spending and remaining values are computed for display and are not stored as authoritative records.

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | Yes | Document ID |
| `ownerId` | string | Yes | Owning UID (Firestore only) |
| `name` | string | Yes | User-defined budget name |
| `period` | string | Yes | `daily`, `weekly` or `monthly` |
| `amount` | number | Yes | Budget amount in major currency units for the whole period |
| `startDate` | string | Yes | `YYYY-MM-DD` |
| `endDate` | string | Yes | `YYYY-MM-DD` |
| `householdSize` | number | No | Phase 4 addition; positive integer, defaults to 1 |
| `currency` | string | No | Phase 4 addition; `MYR` only |
| `country` | string | No | Phase 4 addition; `MY` only |
| `createdAt` | string | Yes | ISO-8601 timestamp |
| `updatedAt` | string | Yes | ISO-8601 timestamp |

Derived values such as `estimatedSpending`, `actualSpending` and `remainingBudget` are computed from meal plans and expenses. The budget UI uses a trailing seven-day window.

Example document — implemented shape:

```json
{
  "id": "budget_week_2026_w49",
  "ownerId": "user_abc123",
  "name": "Weekly grocery budget",
  "period": "weekly",
  "amount": 150,
  "startDate": "2026-12-07",
  "endDate": "2026-12-13",
  "householdSize": 2,
  "currency": "MYR",
  "country": "MY",
  "createdAt": "2026-12-02T00:00:00.000Z",
  "updatedAt": "2026-12-02T00:00:00.000Z"
}
```

---

## 17. Expense schema

Path: `users/{uid}/expenses/{expenseId}`

**Status: Implemented** (`ExpenseDocument` / `GuestExpense`). Expenses record actual purchases; estimates remain separate in the grocery list.

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | Yes | Document ID |
| `ownerId` | string | Yes | Owning UID (Firestore only) |
| `description` | string | Yes | Purchased item or note |
| `amount` | number | Yes | Actual amount paid in MYR |
| `date` | string | Yes | Purchase date `YYYY-MM-DD` |
| `category` | string | Yes | Grocery category |
| `groceryLineKey` | string | No | Links the purchase to a consolidated grocery line |
| `quantity` | number | No | Purchased quantity |
| `unit` | string | No | Unit for `quantity` |
| `recipeIds` | string[] | No | Recipes that contributed the line |
| `source` | string | No | `manual` or `grocery` |
| `createdAt` | string | Yes | ISO-8601 timestamp |
| `updatedAt` | string | Yes | ISO-8601 timestamp |

Example document — implemented shape:

```json
{
  "id": "expense_9c21",
  "ownerId": "user_abc123",
  "description": "Egg",
  "amount": 3.6,
  "date": "2026-12-07",
  "category": "protein",
  "groceryLineKey": "egg|piece",
  "quantity": 6,
  "unit": "piece",
  "recipeIds": ["fallback-tomato-egg-s0"],
  "source": "grocery",
  "createdAt": "2026-12-02T00:00:00.000Z",
  "updatedAt": "2026-12-02T00:00:00.000Z"
}
```

---

## 18. Meal plan schema

Path: `users/{uid}/mealPlans/{planId}`

**Status: Implemented** (`MealPlanDocument` / `GuestMealPlan`). A plan contains seven date objects; each date contains up to four slot assignments. Meals are embedded rather than stored in a nested subcollection. The planner keeps one plan per `startDate`: generating or saving a different plan ID for the same week replaces the previous plan document.

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | Yes | Document ID |
| `ownerId` | string | Yes | Owning UID (Firestore only) |
| `name` | string | Yes | Plan name, for example `Week of 7 Dec 2026` |
| `startDate` | string | Yes | `YYYY-MM-DD` |
| `days` | array | Yes | One object per planned day |
| `days[].date` | string | Yes | `YYYY-MM-DD` |
| `days[].meals` | array | Yes | Slot assignments for that day |
| `days[].meals[].slot` | string | Yes | `breakfast`, `lunch`, `dinner` or `snack` |
| `days[].meals[].recipeId` | string \| null | Yes | `null` means the slot is empty |
| `days[].meals[].servings` | number | Yes | Positive integer |
| `allergies` | string[] | No | Phase 4 restrictions used when generating; custom (free-text) allergies are appended here so the plan records every active restriction (2026-12) |
| `dietaryPreferences` | string[] | No | Phase 4 restrictions used when generating |
| `createdAt` | string | Yes | ISO-8601 timestamp |
| `updatedAt` | string | Yes | ISO-8601 timestamp |

Example document — implemented shape:

```json
{
  "id": "plan-2026-12-07-abc123",
  "ownerId": "user_abc123",
  "name": "Week of 7 Dec 2026",
  "startDate": "2026-12-07",
  "days": [
    {
      "date": "2026-12-07",
      "meals": [
        { "slot": "breakfast", "recipeId": "fallback-roti-telur-s0", "servings": 2 },
        { "slot": "lunch", "recipeId": "fallback-tomato-egg-s0", "servings": 2 },
        { "slot": "dinner", "recipeId": "fallback-chicken-rice-s0", "servings": 2 },
        { "slot": "snack", "recipeId": null, "servings": 2 }
      ]
    }
  ],
  "allergies": ["peanut"],
  "dietaryPreferences": [],
  "createdAt": "2026-12-02T00:00:00.000Z",
  "updatedAt": "2026-12-02T00:00:00.000Z"
}
```

Planned meals never create food logs. Marking a meal as cooked is a planner action only.

---

## 19. Meal slot (embedded)

Meals are not a separate Firestore collection in the implemented design. Each meal is an inline entry in `mealPlans/{planId}.days[].meals[]`:

| Field | Type | Required | Notes |
|---|---|---|---|
| `slot` | string | Yes | `breakfast`, `lunch`, `dinner` or `snack` |
| `recipeId` | string \| null | Yes | `null` means the slot is empty |
| `servings` | number | Yes | Positive integer |

A slot references a saved recipe by ID; recipe contents remain authoritative in `users/{uid}/recipes/{recipeId}` and are not copied into the plan. Older design notes that describe a nested `meals` subcollection are forward-looking only.

---

## 20. Food log schema

Path: `users/{uid}/foodLogs/{foodLogId}`

Every food log is created only by an explicit user confirmation — a planned meal is never logged automatically, and the same `date` + `mealSlot` + `recipeId` combination cannot be logged twice (the duplicate write is rejected). Guests keep the same shape in the `foodLogs` array of the localStorage record.

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | Yes | Must equal document ID |
| `ownerId` | string | Yes | Must equal `{uid}` |
| `date` | string | Yes | ISO date (UTC) the food was eaten |
| `mealSlot` | string | Yes | `breakfast`, `lunch`, `dinner` or `snack` |
| `description` | string | Yes | Food/portion or recipe title with portions |
| `calories` | number | Yes | kcal for the logged portion |
| `protein` | number | Yes | g for the logged portion |
| `carbs` | number | Yes | g for the logged portion |
| `fat` | number | Yes | g for the logged portion |
| `source` | string | Yes | `manual` (catalogue food) or `recipe` (saved recipe) |
| `recipeId` | string | No | Required when `source` is `recipe`; `null` for manual logs |
| `createdAt` | timestamp | Yes | Server timestamp |
| `updatedAt` | timestamp | Yes | Server timestamp |

Nutrition values are computed in application code from the trusted per-100 g reference catalogue (manual logs, via the portion calculator) or from stored per-serving recipe values scaled by the portions eaten (recipe logs). The AI service is never asked for nutritional values.

Example document — illustrative:

```json
{
  "id": "log_a184",
  "ownerId": "user-123",
  "date": "2026-12-02",
  "mealSlot": "dinner",
  "description": "Weeknight Egg Fried Rice (2 servings)",
  "calories": 570,
  "protein": 24,
  "carbs": 84,
  "fat": 16,
  "source": "recipe",
  "recipeId": "recipe_7f3c",
  "createdAt": "<timestamp>",
  "updatedAt": "<timestamp>"
}
```

---

## 21. Nutrition goal schema

Path: `users/{uid}/nutritionGoals/{goalId}`

A single document with the fixed ID `primary-goal` is kept per user (guests keep one object with the same ID in the `nutritionGoals` array of the localStorage record). Saving a new profile replaces this document instead of adding another one.

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | Yes | Fixed `primary-goal`; must equal document ID |
| `ownerId` | string | Yes | Must equal `{uid}` |
| `dailyCalories` | number | Yes | kcal per day (estimated target) |
| `dailyProtein` | number | Yes | g per day |
| `dailyCarbs` | number | Yes | g per day |
| `dailyFat` | number | Yes | g per day |
| `startDate` | string | Yes | ISO date the goal takes effect |
| `endDate` | string | No | ISO date or `null` while the goal is open |
| `profile` | object | No | Phase 5 profile the targets were derived from: `sex`, `age`, `heightCm`, `weightKg`, `activityLevel`, `goal` |
| `method` | string | No | Phase 5 calculation method; only `mifflin-st-jeor` |
| `createdAt` | timestamp | Yes | Server timestamp |
| `updatedAt` | timestamp | Yes | Server timestamp |

Targets are always computed in application code (Mifflin-St Jeor plus activity factor and goal multiplier, clamped to safety floors/ceiling) — never by the AI service.

Example document — illustrative:

```json
{
  "id": "primary-goal",
  "ownerId": "user-123",
  "dailyCalories": 1942,
  "dailyProtein": 97,
  "dailyCarbs": 243,
  "dailyFat": 65,
  "startDate": "2026-12-02",
  "endDate": null,
  "profile": {
    "sex": "male",
    "age": 30,
    "heightCm": 170,
    "weightKg": 70,
    "activityLevel": "sedentary",
    "goal": "maintain"
  },
  "method": "mifflin-st-jeor",
  "createdAt": "<timestamp>",
  "updatedAt": "<timestamp>"
}
```

---

## 22. Cooking session schema

Path: `users/{uid}/cookingSessions/{sessionId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `sessionId` | string | Yes | Must equal document ID |
| `recipeId` | string | Yes | Related recipe |
| `currentStep` | number | Yes | One-based step index |
| `totalSteps` | number | Yes | Instruction count |
| `checkedIngredients` | string[] | Yes | Ingredient names or stable keys |
| `status` | string | Yes | `in_progress`, `paused`, `completed` |
| `timer` | map | No | Timer state |
| `startedAt` | timestamp | Yes | Start time |
| `completedAt` | timestamp | No | Completion time |
| `createdAt` | timestamp | Yes | Server timestamp |
| `updatedAt` | timestamp | Yes | Server timestamp |

Timer map:

| Field | Type | Notes |
|---|---|---|
| `durationSeconds` | number | Positive integer |
| `remainingSeconds` | number | Non-negative |
| `state` | string | `idle`, `running`, `paused`, `finished` |

Basic step navigation and timers must not call Gemini.

**Implemented shape (Phase 4 + Phase 6 B).** The shipped documents use the concrete field names below; the design table above remains the forward-looking reference. `checkedIngredients` (the Phase 6 B prep checklist, stored as ingredient names) is written on every save; sessions saved before Phase 6 B simply have no field and reads default it to an empty list. Timers are deliberately not persisted.

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | Yes | Must equal document ID |
| `ownerId` | string | Yes | Owning user's UID |
| `recipeId` | string | Yes | Related saved recipe |
| `startedAt` | ISO-8601 string | Yes | Session start |
| `completedAt` | ISO-8601 string | No | Set when every step is done |
| `currentStepIndex` | number | Yes | Zero-based focused step (guided mode) |
| `completedSteps` | number[] | Yes | Zero-based completed step indices |
| `checkedIngredients` | string[] | Yes on write | Ingredient prep checklist; missing on legacy documents reads as `[]` |

Example document — illustrative:

```json
{
  "sessionId": "cook_5510",
  "recipeId": "recipe_7f3c",
  "currentStep": 2,
  "totalSteps": 3,
  "checkedIngredients": ["egg", "rice"],
  "status": "in_progress",
  "timer": {
    "durationSeconds": 300,
    "remainingSeconds": 180,
    "state": "paused"
  },
  "startedAt": "<timestamp>",
  "createdAt": "<timestamp>",
  "updatedAt": "<timestamp>"
}
```

---

## 23. Food catalogue schema

Path: `foodCatalog/{foodId}`

**Status: Forward-looking.** The implemented nutrition reference data lives in `shared/ingredient-data.ts` (`INGREDIENTS`). These documents describe a future Firestore-backed catalogue.

| Field | Type | Required | Notes |
|---|---|---|---|
| `foodId` | string | Yes | Must equal document ID |
| `foodName` | string | Yes | Normalised name |
| `nameLower` | string | Yes | Lowercase search value |
| `aliases` | string[] | No | Alternate names |
| `category` | string | No | Food category |
| `servingUnit` | string | Yes | Usually `100 g` |
| `caloriesPer100g` | number | Yes | Estimate |
| `proteinPer100g` | number | Yes | g |
| `carbohydratesPer100g` | number | Yes | g |
| `fatPer100g` | number | Yes | g |
| `allergenTags` | string[] | No | Structured allergens |
| `dataSource` | string | Yes | MyFCD, USDA or documented source |
| `lastUpdated` | string | Yes | `YYYY-MM-DD` |
| `notes` | string | No | Caveats |

Example document — illustrative:

```json
{
  "foodId": "food_egg",
  "foodName": "egg",
  "nameLower": "egg",
  "aliases": ["eggs"],
  "category": "protein",
  "servingUnit": "100 g",
  "caloriesPer100g": 143,
  "proteinPer100g": 12.6,
  "carbohydratesPer100g": 0.7,
  "fatPer100g": 9.5,
  "allergenTags": ["egg"],
  "dataSource": "<reference-source>",
  "lastUpdated": "2026-12-01",
  "notes": "Reference estimate; not medical advice."
}
```

---

## 24. Grocery catalogue schema

Path: `groceryCatalog/{itemId}`

**Status: Forward-looking.** The implemented grocery catalogue lives in `shared/grocery.ts` (`GROCERY_CATALOGUE`, built from `shared/ingredient-data.ts`). These documents describe a future Firestore-backed catalogue.

| Field | Type | Required | Notes |
|---|---|---|---|
| `itemId` | string | Yes | Must equal document ID |
| `itemName` | string | Yes | Normalised name |
| `nameLower` | string | Yes | Lowercase search value |
| `aliases` | string[] | No | Alternate names |
| `category` | string | Yes | Grocery category |
| `unit` | string | Yes | Controlled unit |
| `estimatedPrice` | number | Yes | Major currency unit |
| `currency` | string | Yes | Default `MYR` |
| `country` | string | Yes | Default `MY` |
| `priceSource` | string | Yes | Manual/source description |
| `lastUpdated` | string | Yes | `YYYY-MM-DD` |
| `estimated` | boolean | Yes | Always `true` |
| `allergenTags` | string[] | No | Structured allergens where known |
| `dietFlags` | string[] | No | `halal`, `vegetarian`, etc. where known |

Example document — illustrative:

```json
{
  "itemId": "grocery_egg",
  "itemName": "egg",
  "nameLower": "egg",
  "aliases": ["eggs"],
  "category": "protein",
  "unit": "piece",
  "estimatedPrice": 0.3,
  "currency": "MYR",
  "country": "MY",
  "priceSource": "manual-seed",
  "lastUpdated": "2026-12-01",
  "estimated": true,
  "allergenTags": ["egg"],
  "dietFlags": []
}
```

---

### 24.1 Grocery price override schema

Path: `users/{uid}/groceryPrices/{ingredientId}`

**Status: Implemented** (`GroceryPriceDocument` / `GuestGroceryPriceOverride`). Each document overrides the shared catalogue estimate for one ingredient and is owned by a single user.

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | Yes | Document ID; equals `ingredientId` |
| `ownerId` | string | Yes | Owning UID (Firestore only) |
| `ingredientId` | string | Yes | Trusted catalogue ingredient id |
| `pricePer100g` | number | Yes | User-edited estimate in MYR per 100 g |
| `currency` | string | Yes | `MYR` only |
| `source` | string | Yes | `user` or a documented source label |
| `createdAt` | string | Yes | ISO-8601 timestamp |
| `updatedAt` | string | Yes | ISO-8601 timestamp |

Guest users store the same shape in `GuestData.groceryPriceOverrides`. Resetting an override deletes the document; the shared catalogue estimate then applies again. Overrides are estimates only and must never be presented as live supermarket prices.

#### 24.1.1 Grocery line price documents (non-catalogue items)

The same collection also stores user-entered prices for grocery lines whose item is **not** in the trusted catalogue, so real users are never stuck with an "Unpriced" row. These documents reuse the existing rule path — no new Firestore rules are required.

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | Yes | Document ID; equals `lineKey` (`unknown:<name>:<unit>`) |
| `lineKey` | string | Yes | Present only on line-priced documents; distinguishes them from per-100 g overrides |
| `totalPrice` | number | Yes | Total MYR the user expects to pay for `quantity` |
| `quantity` | number | Yes | Quantity (in `unit`) the price covers |
| `unit` | string | Yes | Unit of `quantity` |
| `pricePer100g` | number | Yes | Always `0` on line-priced documents (no trusted per-100 g value exists) |
| `source` | string | Yes | `user` or a documented source label |
| `createdAt` / `updatedAt` | string | Yes | ISO-8601 timestamps |

If the plan later changes the line's quantity, the saved total is scaled linearly (the user's per-unit estimate still applies to the same item and unit) and the price stays labelled as the user's own estimate. Guests store the same shape in `GuestData.groceryLinePriceOverrides`; v2 payloads written before this field existed gain an empty array on read.

---

## 25. Firestore Security Rules

The following is the implemented and published rule pattern (Phase 3 + Phase 4, verified in production on 2026-12-02).

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;

      match /{document=**} {
        allow read, write: if request.auth != null && request.auth.uid == uid;
      }

      // Phase 4: user-edited grocery price estimates
      match /groceryPrices/{ingredientId} {
        allow read, create, update, delete: if request.auth != null && request.auth.uid == uid;
      }
    }

    match /foodCatalog/{foodId} {
      allow read: if true;
      allow write: if false;
    }

    match /groceryCatalog/{itemId} {
      allow read: if true;
      allow write: if false;
    }
  }
}
```

Rules requirements:

- Private documents require matching authenticated UID.
- Catalogue documents are read-only to normal clients.
- Do not rely on document-body UID fields.
- Do not allow cross-user list, count or get operations.
- Publish rules to the correct Firebase project only.
- Test owner access and cross-user denial before launch.
- Update rules if new top-level collections are introduced.

See [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md) for required test cases.

---

## 26. Query patterns

Implemented and forward-looking queries:

| UI need | Collection | Query shape | Status |
|---|---|---|---|
| Load saved recipes | `users/{uid}/recipes` | Order by `updatedAt` descending | Implemented |
| Load expense history | `users/{uid}/expenses` | Order by `date` descending | Implemented |
| Load current plan | `users/{uid}/mealPlans` | Order by `updatedAt` descending, first plan | Implemented |
| Load price overrides (per-100 g and grocery line prices) | `users/{uid}/groceryPrices` | Full collection read | Implemented |
| Load recent cooking sessions | `users/{uid}/cookingSessions` | Order by `updatedAt` descending | Implemented |
| Load favourite recipes | `users/{uid}/recipes` | `isFavourite == true`, order by `updatedAt` descending | Planned |
| Load active budget | `users/{uid}/budgets` | `isActive == true`, limit 1 | Planned |
| Load daily food logs | `users/{uid}/foodLogs` | Range on `date` (ISO day, newest first) | Implemented |
| Load nutrition history | `users/{uid}/foodLogs` | Range on `date`, newest first | Implemented |
| Load nutrition goal | `users/{uid}/nutritionGoals` | Document `primary-goal`, newest first, limit 1 | Implemented |
| Load student profile | `users/{uid}/profile/student` | Single document get | Implemented (Phase 6) |
| Save student profile | `users/{uid}/profile/student` | Merge write (replaces the single profile) | Implemented (Phase 6) |
| Delete food log | `users/{uid}/foodLogs/{foodLogId}` | Document delete | Implemented |
| Save nutrition goal | `users/{uid}/nutritionGoals/primary-goal` | Merge write (replaces the single goal) | Implemented |
| Search foods | `foodCatalog` | Prefix search on `nameLower`; no full-text search assumed | Planned |
| Search groceries | `groceryCatalog` | Filter by `country`, `currency` and category; prefix search on `nameLower` | Planned |

Firestore does not provide full-text search. The MVP should use small seed catalogues with prefix matching or client-side filtering, not claim general search capability.

---

## 27. Index requirements

No composite indexes exist yet. Firestore automatically creates single-field indexes, so the current order-by queries need no explicit declaration unless automatic indexing is disabled.

Implemented queries use simple single-field ordering (`recipes.updatedAt`, `expenses.date`, `mealPlans.updatedAt`, `cookingSessions.updatedAt`). Composite indexes become necessary only for the planned filtered queries:

Recommendations are based on the planned query patterns above and must be verified once queries are implemented.

| Collection | Fields / mode | Purpose | Type |
|---|---|---|---|
| `users/{uid}/recipes` | `isFavourite ASC`, `updatedAt DESC` | Favourite recipes sorted recently | Composite |
| `users/{uid}/recipes` | `dietTags ARRAY_CONTAINS`, `updatedAt DESC` | Diet-filtered recipe list | Composite if both used |
| `users/{uid}/recipes` | `cuisine ASC`, `updatedAt DESC` | Cuisine-filtered recipe list | Composite if both used |
| `users/{uid}/budgets` | `period ASC`, `updatedAt DESC` | Current budget lookup | Composite if used |
| `users/{uid}/expenses` | `category ASC`, `date DESC` | Category spending history | Composite if used |
| `users/{uid}/mealPlans` | `startDate ASC`, `updatedAt DESC` | Plan lookup by week | Composite if used |
| `users/{uid}/foodLogs` | `date ASC`, `mealSlot ASC` | Daily log ordering | Composite if used |
| `users/{uid}/cookingSessions` | `recipeId ASC`, `updatedAt DESC` | Recent sessions per recipe | Composite if used |
| `foodCatalog` | `category ASC`, `nameLower ASC` | Category + prefix search | Composite if used |
| `groceryCatalog` | `country ASC`, `currency ASC`, `nameLower ASC` | Localised grocery search | Composite |
| `groceryCatalog` | `country ASC`, `category ASC`, `nameLower ASC` | Category grocery search | Composite if used |

Index definitions must be added to `firestore.indexes.json` when the corresponding query is implemented. Do not create unused indexes speculatively in production.

---

## 28. Data retention

| Data | Retention rule |
|---|---|
| Guest localStorage | Stays until explicit clear, verified migration, browser clearance or storage error handling |
| Recipes | Retained until user deletes them |
| Budgets and expenses | Retained for user history in MVP |
| Meal plans | Retained for user history in MVP |
| Food logs | Retained for nutrition history in MVP |
| Cooking sessions | Retained or pruned by UI/service; no automated retention rule exists |
| Catalogues | Maintained manually with `lastUpdated` metadata |
| Dashboard data | Derived only; no duplicate retention |

Planned improvements:

- Define a clear policy for old cooking sessions.
- Define archive rules for old meal plans.
- Consider export before destructive operations.

No automated retention or purge job is implemented.

---

## 29. Backup and recovery considerations

- Do not assume automated backups are included in the Spark plan.
- Perform a manual Firestore export before risky production operations where practical.
- Record export date and destination in deployment notes without credentials.
- Never use production user data for tests.
- After restore, verify Security Rules and indexes.
- After environment recreation, verify Cloudflare secrets and Firebase authorised domains.

### Account deletion

Account deletion is not implemented and requires explicit approval before work begins.

If implemented later, it must:

1. Require explicit user confirmation and identity reauthentication.
2. Delete all documents under `users/{uid}`.
3. Delete every subcollection (recipes, budgets, expenses, mealPlans, groceryPrices, foodLogs, nutritionGoals, cookingSessions).
4. Delete the `nutritionGoals/primary-goal` and `profile/details` singleton documents.
5. Handle batch limits by chunking writes.
6. Verify all deletions.
7. Delete the Firebase Auth user only through an authorised, secure flow.
8. Avoid exposing Firebase service account credentials.
9. Document retention exceptions before deletion.

Firestore does not cascade-delete subcollections, so deleting the parent `users/{uid}` document alone is insufficient. Meal-plan days are embedded inline, so a plan document is removed as a single unit.

---

## 30. Guest localStorage schema

Key: `bitewise_guest_v1`  
Schema version: `2` (v1 payloads migrate on read by adding `groceryPriceOverrides`)

Guest data is unencrypted browser storage. It is device/browser-specific, temporary and not protected by Firestore Security Rules.

Implemented shape (abridged):

```json
{
  "version": 2,
  "profile": {
    "id": "guest-<id>",
    "currency": "MYR",
    "createdAt": "<iso-8601-timestamp>",
    "updatedAt": "<iso-8601-timestamp>"
  },
  "recipes": [],
  "budgets": [
    {
      "id": "budget_week_2026_w49",
      "name": "Weekly grocery budget",
      "period": "weekly",
      "amount": 150,
      "startDate": "2026-12-07",
      "endDate": "2026-12-13",
      "householdSize": 2,
      "currency": "MYR",
      "country": "MY"
    }
  ],
  "expenses": [
    {
      "id": "expense_9c21",
      "description": "Egg",
      "amount": 3.6,
      "date": "2026-12-07",
      "category": "protein",
      "groceryLineKey": "egg|piece",
      "quantity": 6,
      "unit": "piece",
      "recipeIds": ["fallback-roti-telur-s0"],
      "source": "grocery"
    }
  ],
  "mealPlans": [
    {
      "id": "plan-2026-12-07-abc123",
      "name": "Week of 7 Dec 2026",
      "startDate": "2026-12-07",
      "days": [
        {
          "date": "2026-12-07",
          "meals": [
            { "slot": "breakfast", "recipeId": "fallback-roti-telur-s0", "servings": 2 },
            { "slot": "lunch", "recipeId": null, "servings": 2 }
          ]
        }
      ],
      "allergies": ["peanut"],
      "dietaryPreferences": []
    }
  ],
  "foodLogs": [],
  "nutritionGoals": [],
  "cookingSessions": [],
  "studentProfile": {
    "preset": "standard",
    "customWeeklyBudget": 50,
    "equipment": ["stove", "rice-cooker"],
    "experience": "beginner",
    "maxCookTimeMinutes": 30,
    "allergies": [],
    "createdAt": "<iso-8601-timestamp>",
    "updatedAt": "<iso-8601-timestamp>"
  },
  "groceryPriceOverrides": [
    {
      "ingredientId": "chicken breast",
      "pricePer100g": 1.5,
      "currency": "MYR",
      "source": "user",
      "updatedAt": "<iso-8601-timestamp>"
    }
  ],
  "groceryLinePriceOverrides": [
    {
      "lineKey": "unknown:truffle oil:ml",
      "estimatedPrice": 40,
      "quantity": 10,
      "unit": "ml",
      "currency": "MYR",
      "source": "user",
      "updatedAt": "<iso-8601-timestamp>"
    }
  ]
}
```

Guest storage rules:

- Validate shape before use; v1 data is upgraded in memory without discarding records.
- Handle parse errors and quota errors safely.
- Never store passwords, API keys, Firebase tokens or service account credentials.
- Use stable IDs and `updatedAt`.
- Keep logical record shapes compatible with Firestore mapping.
- Do not describe guest data as secure or encrypted.

---

## 31. Guest-to-account migration mapping

**Status: Implemented (2026-12-03)** by `src/services/guest-migration-service.ts` (`planGuestMigration`/`executeGuestMigration`) with the `GuestMigrationResult` notice card in the app shell. The migration runs automatically when a guest signs in or signs up (product decision 2026-12-03: no permission prompt — the sign-in itself is the transfer trigger).

| Guest group | Firestore destination | ID strategy | Overwrite rule |
|---|---|---|---|
| `profile` | `users/{uid}/profile/details` | Fixed `details` | Do not overwrite existing profile; report conflict or merge only with explicit rule |
| `recipes` | `users/{uid}/recipes/{recipeId}` | `guest_<guestRecipeId>` or preserved valid ID | Skip if exists |
| `budgets` | `users/{uid}/budgets/{budgetId}` | `guest_<guestBudgetId>` | Skip if exists |
| `expenses` | `users/{uid}/expenses/{expenseId}` | `guest_<guestExpenseId>` | Skip if exists |
| `mealPlans` | `users/{uid}/mealPlans/{planId}` | `guest_<guestPlanId>` | Skip if exists |
| `groceryPriceOverrides` | `users/{uid}/groceryPrices/{ingredientId}` | Preserve `ingredientId` | Skip if exists |
| `groceryLinePriceOverrides` | `users/{uid}/groceryPrices/{lineKey}` | Preserve `lineKey` | Skip if exists |
| `foodLogs` | `users/{uid}/foodLogs/{logId}` | `guest_<guestLogId>` | Skip if exists |
| `nutritionGoals` | `users/{uid}/nutritionGoals/primary-goal` | Fixed `primary-goal` | Replaces the single goal document |
| `cookingSessions` | `users/{uid}/cookingSessions/{sessionId}` | `guest_<guestSessionId>` | Skip if exists |
| `studentProfile` | `users/{uid}/profile/student` | Fixed `student` | Replaces the single profile document |

Migration process:

1. Trigger automatically on the signed-out → signed-in auth-state transition (guest data present with at least one migratable record).
2. Validate every guest record before writing.
3. Map to the authenticated UID only.
4. Check destination documents for conflicts.
5. Convert guest ISO date strings to Firestore Timestamps where required.
6. Preserve `source`, `basis`, `estimated` and `warnings` values.
7. Write in batches within Firestore limits.
8. Verify all expected destination documents.
9. Clear localStorage only after verified success.
10. Preserve guest data and allow retry on any failure.
11. Never silently overwrite existing user records.
12. Show an honest result summary to the user.

Unsupported or invalid guest records must be skipped or reported, not silently coerced.

---

## 32. Student survival profile schema (Phase 6)

Path: `users/{uid}/profile/student` (single document inside the Phase 1 profile subcollection, id fixed to `student`)

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | Yes | Always `student` |
| `ownerId` | string | Yes | Owning user's UID |
| `preset` | string | Yes | `tight` (RM 30/week), `standard` (RM 50/week), `comfortable` (RM 75/week) or `custom` |
| `customWeeklyBudget` | number | Yes | Weekly MYR amount used when `preset` is `custom` |
| `equipment` | string[] | Yes | Valid `EquipmentId` values: `rice-cooker`, `microwave`, `stove`, `electric-kettle`, `air-fryer`, `pressure-cooker`. At least one entry |
| `experience` | string | Yes | `beginner`, `some-experience` or `confident` |
| `maxCookTimeMinutes` | number | Yes | One of 10, 20, 30, 45, 60 (prep + cook) |
| `allergies` | string[] | Yes | Valid `AllergenId` values; reused by the meal-plan request |
| `cuisine` | string | No | Valid `CuisineId` (2026-12). Missing on pre-expansion documents means `any` — the previous behaviour |
| `customAllergies` | string[] | No | Free-text allergies beyond the registry (2026-12), max 10 clean entries; filtered by conservative ingredient-name matching |
| `customEquipment` | string[] | No | Free-text kitchen equipment beyond the registry (2026-12), max 8 clean entries; informational for the AI prompt, never claims to filter |
| `createdAt` | ISO-8601 string | Yes | First-save timestamp (preserved on replace) |
| `updatedAt` | ISO-8601 string | Yes | Last-save timestamp |

Guest storage: the optional `studentProfile` field of `bitewise_guest_v1` (schema version 2) — the shape matches this document field-for-field; older payloads simply have no field until the first save.

Notes:

- The profile is a LENS over existing data, never a second budget document: the weekly amount seeds the existing meal-plan generation request, and the budget overview reads the existing plan/expense documents.
- `equipment` restricts suggestions deterministically. Every library recipe carries an explicit trusted equipment tag (2026-12; 60 dedicated single-appliance recipes — at least ten per non-stove appliance including the oven — plus tags across the whole 1300-recipe library, `[]` meaning no-cook); saved AI recipes carry self-declared registry-validated tags and a missing tag resolves to the stove baseline.
- Reads sanitise every field (`isEquipmentId`, allergen allowlist, numeric guards) so a corrupted or older payload can never produce invalid filters.

