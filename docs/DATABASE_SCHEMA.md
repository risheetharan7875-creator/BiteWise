# BiteWise Database Schema

Status: **Written**. The recipe, meal-plan and cooking-session document shapes are **Implemented** in application code (`src/types/firestore.ts`, `src/types/guest.ts`) and exercised by Vitest. The Firestore database itself is created; Security Rules and indexes are written but not yet published from the Firebase Console.  
Last reviewed: 2026-12-02  
Database: Cloud Firestore on the Firebase Spark plan.  
Source of truth: BiteWise Master Prompt, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/API_SPEC.md` and `docs/SECURITY_CHECKLIST.md`.

## Implementation status

- Firebase project `bitewise-b88f5` exists with Firestore; the app reads and writes `users/{uid}/recipes`, `users/{uid}/mealPlans` and `users/{uid}/cookingSessions` through the client SDK.
- `firestore.rules` is written but **not yet published** — private data cannot be considered protected until it is deployed (see §25).
- The implemented recipe document shape differs from the original §15 plan (a flatter shape was chosen in Phase 2/3); §15 now documents the **implemented** shape, and the original richer plan is preserved as a forward-looking note.

This document defines the canonical schema. TypeScript types in `shared/types` or `src/types` must mirror these shapes exactly. If implementation differs, the code and this document must be updated together.

This document uses Firestore terminology only. A Firestore **collection** is not a SQL table, and a Firestore **document** is not a SQL row. Documents with the same ID are replaced on `set`, and nested subcollections are separate collections, not joined tables.

---

## 1. Database overview

BiteWise uses Cloud Firestore for registered-user persistence and two public reference catalogues.

Runtime data model:

```text
users/{uid}
  profile/details
  recipes/{recipeId}
  budgets/{budgetId}
  expenses/{expenseId}
  mealPlans/{planId}
    meals/{mealId}
  foodLogs/{logId}
  nutritionGoals/current
  cookingSessions/{sessionId}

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
| `users/{uid}/mealPlans/{planId}` | Many | Weekly meal-plan metadata |
| `users/{uid}/mealPlans/{planId}/meals/{mealId}` | Many per plan | Meals in weekly slots |
| `users/{uid}/foodLogs/{logId}` | Many | Foods the user explicitly confirmed eating |
| `users/{uid}/nutritionGoals/current` | One per user | Current nutrition targets |
| `users/{uid}/cookingSessions/{sessionId}` | Many | Cook With Me session state |

### 3.2 Public reference collections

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
  <- referenced by mealPlans/{planId}/meals/{mealId}.recipeId
  <- optionally referenced by foodLogs/{logId}.recipeId
  <- referenced by cookingSessions/{sessionId}.recipeId

mealPlans/{planId}
  <- owns nested meals/{mealId} subcollection
  -> ingredients from meals feed grocery estimates
  -> grocery estimates feed budgets/{budgetId} summary

budgets/{budgetId}
  <- referenced by expenses/{expenseId}.budgetId
  -> actual spending derived from expenses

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

Firestore does **not** automatically cascade-delete nested subcollections. Deleting `users/{uid}/mealPlans/{planId}` does not delete `users/{uid}/mealPlans/{planId}/meals/{mealId}` documents. Account deletion must enumerate and delete all nested collections before or alongside parent deletion.

---

## 6. Field definitions

| Field name | Meaning |
|---|---|
| `id` / `*Id` | Document identifier; must equal the document ID when stored inside a document |
| `createdAt` | Creation timestamp |
| `updatedAt` | Last modification timestamp |
| `source` | Origin of generated content: `gemini`, `fallback`, `manual`, `catalogue` or `user` |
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
| Nutrition goals | Fixed ID `current` |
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
- `loggedAt` and `purchasedAt` represent user-specified event times.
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
| `source` | string | Yes | `gemini`, `fallback` or `manual` |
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
  "createdAt": "2026-12-02T00:00:00.000Z",
  "updatedAt": "2026-12-02T00:00:00.000Z"
}
```

---

## 16. Budget schema

Path: `users/{uid}/budgets/{budgetId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `budgetId` | string | Yes | Must equal document ID |
| `amount` | number | Yes | Budget amount in major currency units |
| `currency` | string | Yes | Default `MYR` |
| `country` | string | Yes | Default `MY` |
| `duration` | string | Yes | `daily`, `weekly` or `monthly` |
| `startDate` | string | Yes | `YYYY-MM-DD` |
| `endDate` | string | Yes | `YYYY-MM-DD` |
| `householdSize` | number | Yes | Positive integer |
| `isActive` | boolean | No | Default `true` |
| `notes` | string | No | User note |
| `createdAt` | timestamp | Yes | Server timestamp |
| `updatedAt` | timestamp | Yes | Server timestamp |

Derived values such as `estimatedSpending`, `actualSpending` and `remainingBudget` should be computed for display from meal plans and expenses. They should not be stored as separate authoritative records unless implementation requires cached summaries, in which case they must be documented and recomputed on relevant writes.

Example document — illustrative:

```json
{
  "budgetId": "budget_week_2026_w49",
  "amount": 80,
  "currency": "MYR",
  "country": "MY",
  "duration": "weekly",
  "startDate": "2026-12-07",
  "endDate": "2026-12-13",
  "householdSize": 1,
  "isActive": true,
  "notes": "Weekly grocery budget",
  "createdAt": "<timestamp>",
  "updatedAt": "<timestamp>"
}
```

---

## 17. Expense schema

Path: `users/{uid}/expenses/{expenseId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `expenseId` | string | Yes | Must equal document ID |
| `budgetId` | string | No | Related budget |
| `itemName` | string | Yes | Purchased item |
| `quantity` | number | Yes | Positive |
| `unit` | string | Yes | Controlled unit |
| `actualPrice` | number | Yes | Actual amount paid |
| `currency` | string | Yes | Default `MYR` |
| `category` | string | No | Grocery category |
| `storeName` | string | No | Optional store name |
| `purchasedAt` | timestamp | Yes | Purchase time/date |
| `estimated` | boolean | Yes | Always `false` for actual purchases |
| `notes` | string | No | User note |
| `createdAt` | timestamp | Yes | Server timestamp |
| `updatedAt` | timestamp | Yes | Server timestamp |

Example document — illustrative:

```json
{
  "expenseId": "expense_9c21",
  "budgetId": "budget_week_2026_w49",
  "itemName": "egg",
  "quantity": 6,
  "unit": "piece",
  "actualPrice": 3.6,
  "currency": "MYR",
  "category": "protein",
  "storeName": "<store-name>",
  "purchasedAt": "<timestamp>",
  "estimated": false,
  "notes": "Actual purchase price",
  "createdAt": "<timestamp>",
  "updatedAt": "<timestamp>"
}
```

---

## 18. Meal plan schema

Path: `users/{uid}/mealPlans/{planId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `planId` | string | Yes | Must equal document ID |
| `planName` | string | No | User-defined name |
| `startDate` | string | Yes | `YYYY-MM-DD` |
| `endDate` | string | Yes | `YYYY-MM-DD` |
| `days` | number | Yes | Must be 7 for MVP |
| `currency` | string | Yes | Default `MYR` |
| `estimatedWeeklyCost` | number | No | Derived from meals |
| `source` | string | Yes | `gemini`, `fallback` or `manual` |
| `status` | string | No | `draft`, `active`, `archived` |
| `warnings` | string[] | No | Budget/allergy warnings |
| `createdAt` | timestamp | Yes | Server timestamp |
| `updatedAt` | timestamp | Yes | Server timestamp |

Meal records live in the nested `meals` subcollection. The parent document stores only metadata and derived summaries.

Example document — illustrative:

```json
{
  "planId": "plan_2026_w49",
  "planName": "Week 49 plan",
  "startDate": "2026-12-07",
  "endDate": "2026-12-13",
  "days": 7,
  "currency": "MYR",
  "estimatedWeeklyCost": 68.5,
  "source": "fallback",
  "status": "active",
  "warnings": ["Estimated prices only."],
  "createdAt": "<timestamp>",
  "updatedAt": "<timestamp>"
}
```

---

## 19. Meal schema

Path: `users/{uid}/mealPlans/{planId}/meals/{mealId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `mealId` | string | Yes | Must equal document ID |
| `date` | string | Yes | `YYYY-MM-DD` within plan range |
| `mealType` | string | Yes | `breakfast`, `lunch`, `dinner`, `snack` |
| `recipeId` | string | No | Reference to saved recipe |
| `recipeName` | string | Yes | Display name, including manual meals |
| `servings` | number | Yes | Positive integer |
| `estimatedNutrition` | map | No | Per meal total |
| `estimatedCost` | number | No | Derived from ingredients |
| `currency` | string | Yes | Default `MYR` |
| `completed` | boolean | Yes | Default `false` |
| `completedAt` | timestamp | No | Completion time |
| `source` | string | Yes | `gemini`, `fallback`, `manual` or `recipe` |
| `foodLogIds` | string[] | No | Added only after explicit eating confirmations |
| `createdAt` | timestamp | Yes | Server timestamp |
| `updatedAt` | timestamp | Yes | Server timestamp |

Critical rule: `completed` indicates plan/cooking completion, not food consumption. Planning or completing a meal must never create a food log.

Example document — illustrative:

```json
{
  "mealId": "meal_mon_lunch",
  "date": "2026-12-07",
  "mealType": "lunch",
  "recipeId": "recipe_7f3c",
  "recipeName": "Weeknight Egg Fried Rice",
  "servings": 1,
  "estimatedNutrition": {
    "calories": 285,
    "protein": 12,
    "carbohydrates": 42,
    "fat": 8,
    "basis": "reference-data"
  },
  "estimatedCost": 2.1,
  "currency": "MYR",
  "completed": false,
  "source": "recipe",
  "foodLogIds": [],
  "createdAt": "<timestamp>",
  "updatedAt": "<timestamp>"
}
```

---

## 20. Food log schema

Path: `users/{uid}/foodLogs/{logId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `logId` | string | Yes | Must equal document ID |
| `foodName` | string | Yes | Eaten food or recipe name |
| `sourceType` | string | Yes | `manual` or `recipe` |
| `recipeId` | string | No | Required when `sourceType` is `recipe` |
| `mealType` | string | No | Meal category |
| `quantity` | number | Yes | Consumed quantity |
| `unit` | string | Yes | Controlled unit |
| `portionMultiplier` | number | No | Default 1 |
| `nutrition` | map | Yes | Calculated values |
| `consumedAt` | timestamp | Yes | When eaten |
| `confirmation` | string | Yes | Must be `user_confirmed_eaten` |
| `createdAt` | timestamp | Yes | Server timestamp |
| `updatedAt` | timestamp | Yes | Server timestamp |

Example document — illustrative:

```json
{
  "logId": "log_a184",
  "foodName": "Weeknight Egg Fried Rice",
  "sourceType": "recipe",
  "recipeId": "recipe_7f3c",
  "mealType": "lunch",
  "quantity": 1,
  "unit": "serving",
  "portionMultiplier": 1,
  "nutrition": {
    "calories": 285,
    "protein": 12,
    "carbohydrates": 42,
    "fat": 8,
    "basis": "reference-data",
    "dataSources": ["<reference-source>"]
  },
  "consumedAt": "<timestamp>",
  "confirmation": "user_confirmed_eaten",
  "createdAt": "<timestamp>",
  "updatedAt": "<timestamp>"
}
```

---

## 21. Nutrition goal schema

Path: `users/{uid}/nutritionGoals/current`

| Field | Type | Required | Notes |
|---|---|---|---|
| `goalType` | string | Yes | `balanced_eating`, `muscle_gain`, `weight_management`, `custom` |
| `dailyCalorieTarget` | number | Yes | kcal |
| `dailyProteinTarget` | number | Yes | g |
| `dailyCarbohydrateTarget` | number | Yes | g |
| `dailyFatTarget` | number | Yes | g |
| `notes` | string | No | User note |
| `createdAt` | timestamp | Yes | Server timestamp |
| `updatedAt` | timestamp | Yes | Server timestamp |

Only one `current` document exists per user.

Example document — illustrative:

```json
{
  "goalType": "balanced_eating",
  "dailyCalorieTarget": 2000,
  "dailyProteinTarget": 90,
  "dailyCarbohydrateTarget": 250,
  "dailyFatTarget": 65,
  "notes": "Estimate for demonstration only",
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

## 25. Firestore Security Rules

The following is a proposed pattern, not a published or verified rule set.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;

      match /{document=**} {
        allow read, write: if request.auth != null && request.auth.uid == uid;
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

Planned queries, not implemented queries:

| UI need | Collection | Query shape |
|---|---|---|
| Load saved recipes | `users/{uid}/recipes` | Order by `updatedAt` descending |
| Load favourite recipes | `users/{uid}/recipes` | `isFavourite == true`, order by `updatedAt` descending |
| Load active budget | `users/{uid}/budgets` | `isActive == true`, limit 1 |
| Load expense history | `users/{uid}/expenses` | Order by `purchasedAt` descending |
| Load expenses for budget | `users/{uid}/expenses` | `budgetId == id`, order by `purchasedAt` descending |
| Load weekly plan | `users/{uid}/mealPlans` | `startDate == value` or range query |
| Load plan meals | `mealPlans/{planId}/meals` | Order by `date`, then filter `mealType` client-side or query by `date` |
| Load daily food logs | `users/{uid}/foodLogs` | Range on `consumedAt` for selected day |
| Load nutrition history | `users/{uid}/foodLogs` | Order by `consumedAt` descending |
| Load nutrition goal | `users/{uid}/nutritionGoals` | Document `current` |
| Load recent cooking sessions | `users/{uid}/cookingSessions` | Order by `updatedAt` descending |
| Search foods | `foodCatalog` | Prefix search on `nameLower`; no full-text search assumed |
| Search groceries | `groceryCatalog` | Filter by `country`, `currency` and category; prefix search on `nameLower` |

Firestore does not provide full-text search. The MVP should use small seed catalogues with prefix matching or client-side filtering, not claim general search capability.

---

## 27. Index requirements

No indexes exist yet. Firestore automatically creates single-field indexes, so only composite indexes need explicit declaration unless automatic indexing is disabled.

Recommendations are based on the planned query patterns above and must be verified once queries are implemented.

| Collection | Fields / mode | Purpose | Type |
|---|---|---|---|
| `users/{uid}/recipes` | `isFavourite ASC`, `updatedAt DESC` | Favourite recipes sorted recently | Composite |
| `users/{uid}/recipes` | `dietTags ARRAY_CONTAINS`, `updatedAt DESC` | Diet-filtered recipe list | Composite if both used |
| `users/{uid}/recipes` | `cuisine ASC`, `updatedAt DESC` | Cuisine-filtered recipe list | Composite if both used |
| `users/{uid}/budgets` | `isActive ASC`, `startDate DESC` | Active budget lookup | Composite |
| `users/{uid}/expenses` | `budgetId ASC`, `purchasedAt DESC` | Budget expense history | Composite |
| `users/{uid}/expenses` | `category ASC`, `purchasedAt DESC` | Category spending history | Composite if used |
| `users/{uid}/mealPlans` | `startDate ASC`, `status ASC` | Plan lookup by week/status | Composite if both used |
| `users/{uid}/mealPlans/{planId}/meals` | `date ASC`, `mealType ASC` | Calendar slot ordering | Composite if both used |
| `users/{uid}/foodLogs` | `mealType ASC`, `consumedAt DESC` | Meal-category history | Composite if used |
| `users/{uid}/cookingSessions` | `status ASC`, `updatedAt DESC` | Recent active sessions | Composite |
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
3. Recursively delete nested subcollections, especially `mealPlans/{planId}/meals/{mealId}`.
4. Delete the `nutritionGoals/current` and `profile/details` singleton documents.
5. Handle batch limits by chunking writes.
6. Verify all deletions.
7. Delete the Firebase Auth user only through an authorised, secure flow.
8. Avoid exposing Firebase service account credentials.
9. Document retention exceptions before deletion.

Firestore does not cascade-delete nested subcollections, so deleting parent documents alone is insufficient.

---

## 30. Guest localStorage schema

Key: `bitewise_guest_v1`

Guest data is unencrypted browser storage. It is device/browser-specific, temporary and not protected by Firestore Security Rules.

Illustrative shape:

```json
{
  "version": 1,
  "updatedAt": "<iso-8601-timestamp>",
  "profile": {
    "preferredCurrency": "MYR",
    "country": "MY",
    "preferredCuisine": "Malaysian",
    "dietaryPreferences": ["balanced"],
    "allergies": ["peanut"],
    "fitnessGoal": "balanced_eating"
  },
  "recipes": {
    "recipe_7f3c": { "recipeName": "<recipe-name>", "source": "fallback" }
  },
  "budgets": {
    "budget_week_2026_w49": { "amount": 80, "currency": "MYR" }
  },
  "expenses": {
    "expense_9c21": { "itemName": "egg", "actualPrice": 3.6 }
  },
  "mealPlans": {
    "plan_2026_w49": {
      "startDate": "2026-12-07",
      "endDate": "2026-12-13",
      "meals": {
        "meal_mon_lunch": { "date": "2026-12-07", "mealType": "lunch" }
      }
    }
  },
  "foodLogs": {
    "log_a184": { "foodName": "<food-name>", "confirmation": "user_confirmed_eaten" }
  },
  "nutritionGoals": {
    "current": { "goalType": "balanced_eating" }
  },
  "cookingSessions": {
    "cook_5510": { "recipeId": "recipe_7f3c", "status": "in_progress" }
  },
  "preferences": {
    "lastRoute": "/dashboard"
  }
}
```

Guest storage rules:

- Validate shape before use.
- Handle parse errors and quota errors safely.
- Never store passwords, API keys, Firebase tokens or service account credentials.
- Use stable IDs and `updatedAt`.
- Keep logical record shapes compatible with Firestore mapping.
- Do not describe guest data as secure or encrypted.

---

## 31. Guest-to-account migration mapping

Migration requires explicit user permission.

| Guest group | Firestore destination | ID strategy | Overwrite rule |
|---|---|---|---|
| `profile` | `users/{uid}/profile/details` | Fixed `details` | Do not overwrite existing profile; report conflict or merge only with explicit rule |
| `recipes` | `users/{uid}/recipes/{recipeId}` | `guest_<guestRecipeId>` or preserved valid ID | Skip if exists |
| `budgets` | `users/{uid}/budgets/{budgetId}` | `guest_<guestBudgetId>` | Skip if exists |
| `expenses` | `users/{uid}/expenses/{expenseId}` | `guest_<guestExpenseId>` | Skip if exists |
| `mealPlans` | `users/{uid}/mealPlans/{planId}` | `guest_<guestPlanId>` | Skip if exists |
| Plan meals | `users/{uid}/mealPlans/{planId}/meals/{mealId}` | `guest_<guestMealId>` | Skip if exists |
| `foodLogs` | `users/{uid}/foodLogs/{logId}` | `guest_<guestLogId>` | Skip if exists |
| `nutritionGoals` | `users/{uid}/nutritionGoals/current` | Fixed `current` | Do not overwrite existing goals |
| `cookingSessions` | `users/{uid}/cookingSessions/{sessionId}` | `guest_<guestSessionId>` | Skip if exists |

Migration process:

1. Ask explicit permission.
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
