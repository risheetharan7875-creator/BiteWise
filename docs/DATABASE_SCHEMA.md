# BiteWise Database Schema

Status: **Written**. Schema is **Planned** and not implemented.  
Last reviewed: 2026-12-01  
Database: Cloud Firestore on Firebase Spark plan.

## 1. Schema principles

1. Private user data lives under `users/{uid}`.
2. Firestore Security Rules enforce UID ownership.
3. Reference catalogues are read-only to normal clients.
4. Guest data uses the same logical record shapes but stays in localStorage.
5. One source of truth per record; dashboard does not duplicate data.
6. IDs are stable and deterministic where retries/migration are possible.
7. All mutable records include `updatedAt`.
8. Money fields use the confirmed field names from the Master Prompt as numeric major currency units. Calculation utilities may convert to minor units internally to avoid floating-point drift.
9. Nutrition values are estimates with reference metadata.
10. Prices are estimates unless explicitly recorded as actual purchases.

## 2. Current database state

No Firebase project, Firestore database, collection, document, index or rule has been created or published at the time of review. Everything in this document is a planned schema.

## 3. Firestore path tree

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

## 4. Common field conventions

| Field | Type | Rule |
|---|---|---|
| `id` fields | string | Use document ID; also store inside document when useful |
| `uid` | string | Must equal owner UID for private records |
| `createdAt` | timestamp | Set once on creation |
| `updatedAt` | timestamp | Update on every modification |
| `currency` | string | ISO-like code such as `MYR`; default `MYR` |
| `country` | string | Country code such as `MY`; default `MY` |
| `sourceType` | string | `gemini`, `fallback`, `manual`, `catalogue`, `user` |
| `dataSource` | string | Human-readable reference/source name |
| `lastUpdated` | timestamp/date | Required for reference price/nutrition data where possible |
| `estimated` | boolean | True when value is an estimate |
| `quantity` | number | Non-negative |
| `unit` | string | Controlled unit vocabulary |
| `completed` | boolean | False by default for meal/session records |

Timestamps should be Firestore Timestamp values in Firestore and ISO strings in JSON/localStorage.

## 5. User profile

Path: `users/{uid}/profile/details`

| Field | Type | Required | Notes |
|---|---|---|---|
| `uid` | string | Yes | Must match parent UID |
| `name` | string | No | Display name |
| `email` | string | Yes | From auth provider |
| `authProvider` | string | Yes | `password`, `google.com`, etc. |
| `preferredCurrency` | string | Yes | Default `MYR` |
| `country` | string | Yes | Default `MY` |
| `preferredCuisine` | string | No | User preference |
| `dietaryPreferences` | string[] | No | Controlled values |
| `allergies` | string[] | No | Allergy registry values where possible |
| `fitnessGoal` | string | No | Goal preference |
| `createdAt` | timestamp | Yes | Profile creation |
| `updatedAt` | timestamp | Yes | Last profile update |

Example:

```json
{
  "uid": "<uid>",
  "name": "<display-name>",
  "email": "<email>",
  "authProvider": "password",
  "preferredCurrency": "MYR",
  "country": "MY",
  "preferredCuisine": "Malaysian",
  "dietaryPreferences": ["balanced"],
  "allergies": ["peanut"],
  "fitnessGoal": "balanced_eating",
  "createdAt": "<timestamp>",
  "updatedAt": "<timestamp>"
}
```

## 6. Recipes

Path: `users/{uid}/recipes/{recipeId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `recipeId` | string | Yes | Document ID |
| `recipeName` | string | Yes | Searchable title |
| `description` | string | No | Short summary |
| `cuisine` | string | No | Cuisine tag |
| `ingredients` | object[] | Yes | Structured ingredient list |
| `instructions` | string[] | Yes | Step-by-step instructions |
| `preparationTime` | number | Yes | Minutes |
| `cookingTime` | number | Yes | Minutes |
| `servings` | number | Yes | Integer |
| `nutrition` | object | Yes | Per serving estimates |
| `estimatedCost` | object | Yes | Deterministic estimate |
| `allergens` | string[] | Yes | Structured allergen tags |
| `sourceType` | string | Yes | `gemini` or `fallback` or `manual` |
| `createdAt` | timestamp | Yes | Creation time |
| `updatedAt` | timestamp | Yes | Last update |
| `isFavourite` | boolean | Yes | Default false |

Ingredient object:

| Field | Type | Notes |
|---|---|---|
| `name` | string | Normalised ingredient name |
| `quantity` | number | Amount required |
| `unit` | string | Controlled unit |
| `isAvailable` | boolean | Based on user input at generation time |
| `estimatedPrice` | number | Major currency unit |
| `currency` | string | Currency of estimate |
| `priceSource` | string | Catalogue/manual source |
| `lastUpdated` | timestamp/date | Price source date where available |

Nutrition object:

| Field | Type | Notes |
|---|---|---|
| `caloriesPerServing` | number | Estimate |
| `proteinPerServing` | number | Grams |
| `carbohydratesPerServing` | number | Grams |
| `fatPerServing` | number | Grams |
| `basis` | string | `reference-data` |
| `dataSources` | string[] | MyFCD/USDA/other documented references |

Cost object:

| Field | Type | Notes |
|---|---|---|
| `total` | number | Estimated total recipe cost |
| `perServing` | number | Deterministic division |
| `currency` | string | Usually `MYR` |
| `basis` | string | `estimated` or `user-entered` |

## 7. Budgets

Path: `users/{uid}/budgets/{budgetId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `budgetId` | string | Yes | Document ID |
| `budgetAmount` | number | Yes | Major currency unit |
| `currency` | string | Yes | Default `MYR` |
| `duration` | string | Yes | `daily`, `weekly`, `monthly` |
| `startDate` | timestamp/date | Yes | Budget period start |
| `endDate` | timestamp/date | Yes | Budget period end |
| `householdSize` | number | Yes | Positive integer |
| `country` | string | Yes | Default `MY` |
| `estimatedSpending` | number | Yes | Derived from grocery list |
| `actualSpending` | number | Yes | Derived from expenses |
| `remainingBudget` | number | Yes | `budgetAmount - actualSpending` or projected variant |
| `createdAt` | timestamp | Yes | Creation time |
| `updatedAt` | timestamp | Yes | Last update |

Rules:

- `estimatedSpending`, `actualSpending` and `remainingBudget` are calculated by application code.
- The client should recompute derived fields when related expenses or meal plans change.
- Budget warnings are UI state derived from these fields, not separate authoritative records.

## 8. Expenses

Path: `users/{uid}/expenses/{expenseId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `expenseId` | string | Yes | Document ID |
| `budgetId` | string | No | Related budget |
| `itemName` | string | Yes | Purchased item |
| `quantity` | number | Yes | Positive |
| `unit` | string | Yes | Controlled unit |
| `price` | number | Yes | Actual paid price |
| `currency` | string | Yes | Default `MYR` |
| `storeName` | string | No | Optional |
| `purchaseDate` | timestamp/date | Yes | Date of purchase |
| `estimated` | boolean | Yes | False for actual purchase |
| `createdAt` | timestamp | Yes | Creation time |
| `updatedAt` | timestamp | Yes | Last update |

## 9. Meal plans

Path: `users/{uid}/mealPlans/{planId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `planId` | string | Yes | Document ID |
| `planName` | string | No | User-defined name |
| `startDate` | timestamp/date | Yes | Week start |
| `endDate` | timestamp/date | Yes | Week end |
| `currency` | string | Yes | Default `MYR` |
| `estimatedWeeklyCost` | number | Yes | Derived from meals/grocery estimates |
| `goal` | string | No | Nutrition/budget goal |
| `sourceType` | string | Yes | `gemini`, `fallback`, `manual` |
| `createdAt` | timestamp | Yes | Creation time |
| `updatedAt` | timestamp | Yes | Last update |

### 9.1 Meals subcollection

Path: `users/{uid}/mealPlans/{planId}/meals/{mealId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `mealId` | string | Yes | Document ID |
| `date` | timestamp/date | Yes | Meal date |
| `mealType` | string | Yes | `breakfast`, `lunch`, `dinner`, `snack` |
| `recipeId` | string | No | Related recipe if applicable |
| `recipeName` | string | Yes | Display name, including manual meals |
| `servings` | number | Yes | Positive |
| `estimatedCalories` | number | No | Per planned serving or total; must be documented in code |
| `estimatedProtein` | number | No | Grams |
| `estimatedCarbs` | number | No | Grams |
| `estimatedFat` | number | No | Grams |
| `estimatedCost` | number | Yes | Derived |
| `completed` | boolean | Yes | Default false |
| `createdAt` | timestamp | Yes | Creation time |
| `updatedAt` | timestamp | Yes | Last update |

Critical rule: `completed` does not create a food log. Nutrition logging requires a separate explicit user confirmation.

## 10. Food logs

Path: `users/{uid}/foodLogs/{logId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `logId` | string | Yes | Document ID |
| `foodName` | string | Yes | Eaten food/recipe name |
| `recipeId` | string | No | If logged from recipe |
| `mealType` | string | No | `breakfast`, `lunch`, `dinner`, `snack` |
| `quantity` | number | Yes | Portion quantity |
| `unit` | string | Yes | Portion unit |
| `calories` | number | Yes | Deterministic estimate |
| `protein` | number | Yes | Grams |
| `carbohydrates` | number | Yes | Grams |
| `fat` | number | Yes | Grams |
| `basis` | string | Yes | `reference-data` or `manual` |
| `loggedAt` | timestamp | Yes | Consumption time |
| `createdAt` | timestamp | Yes | Creation time |
| `updatedAt` | timestamp | Yes | Last update |

## 11. Nutrition goals

Path: `users/{uid}/nutritionGoals/current`

| Field | Type | Required | Notes |
|---|---|---|---|
| `dailyCalorieTarget` | number | Yes | kcal |
| `dailyProteinTarget` | number | Yes | Grams |
| `dailyCarbsTarget` | number | Yes | Grams |
| `dailyFatTarget` | number | Yes | Grams |
| `goalType` | string | Yes | Weight management, muscle building, balanced, etc. |
| `updatedAt` | timestamp | Yes | Last update |

Only one current goals document exists per user.

## 12. Cooking sessions

Path: `users/{uid}/cookingSessions/{sessionId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `sessionId` | string | Yes | Document ID |
| `recipeId` | string | Yes | Related recipe |
| `currentStep` | number | Yes | Zero- or one-based index; document choice in code |
| `totalSteps` | number | Yes | Instruction count |
| `completedSteps` | number[] | Yes | Indices of completed steps |
| `status` | string | Yes | `in_progress`, `paused`, `completed` |
| `startedAt` | timestamp | Yes | Start time |
| `completedAt` | timestamp | No | Completion time |
| `updatedAt` | timestamp | Yes | Last update |

Cooking sessions must not call Gemini for basic navigation or timers.

## 13. Food catalogue

Path: `foodCatalog/{foodId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `foodId` | string | Yes | Document ID |
| `foodName` | string | Yes | Normalised name |
| `aliases` | string[] | No | Alternate names |
| `servingUnit` | string | Yes | Usually `100 g` |
| `caloriesPer100g` | number | Yes | Estimate |
| `proteinPer100g` | number | Yes | Grams |
| `carbohydratesPer100g` | number | Yes | Grams |
| `fatPer100g` | number | Yes | Grams |
| `allergenTags` | string[] | No | Structured allergens |
| `dataSource` | string | Yes | MyFCD/USDA/other documented reference |
| `lastUpdated` | timestamp/date | Yes | Reference date |
| `notes` | string | No | Caveats |

Rules:

- Read-only to normal users.
- Nutrition calculations must use this catalogue or equivalent seeded data.
- Data source and last-updated metadata must be retained.

## 14. Grocery catalogue

Path: `groceryCatalog/{itemId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `itemId` | string | Yes | Document ID |
| `itemName` | string | Yes | Normalised name |
| `aliases` | string[] | No | Alternate names |
| `category` | string | Yes | Protein, grain, vegetable, etc. |
| `unit` | string | Yes | kg, piece, packet, etc. |
| `estimatedPrice` | number | Yes | Major currency unit |
| `currency` | string | Yes | Default `MYR` |
| `country` | string | Yes | Default `MY` |
| `priceSource` | string | Yes | Manual seed/source description |
| `lastUpdated` | timestamp/date | Yes | Source date |
| `estimated` | boolean | Yes | Always true for catalogue estimates |

Rules:

- Read-only to normal users.
- Must never be labelled live market pricing.
- User-entered actual prices belong in expenses, not this catalogue.

## 15. Relationships

```text
users/{uid}
  ├── profile/details
  ├── recipes/{recipeId}
  │     └── referenced by mealPlans/{planId}/meals/{mealId}.recipeId
  ├── budgets/{budgetId}
  │     └── referenced by expenses/{expenseId}.budgetId
  ├── expenses/{expenseId}
  ├── mealPlans/{planId}
  │     └── meals/{mealId}
  ├── foodLogs/{logId}
  │     └── optionally references recipes/{recipeId}
  ├── nutritionGoals/current
  └── cookingSessions/{sessionId}
        └── references recipes/{recipeId}

foodCatalog/{foodId}
  └── used to calculate recipe/log nutrition

groceryCatalog/{itemId}
  └── used to estimate recipe, meal plan and grocery costs
```

## 16. Proposed indexes

No indexes exist yet. Planned indexes, to be confirmed with Firestore query patterns:

| Collection | Fields | Purpose |
|---|---|---|
| `users/{uid}/recipes` | `isFavourite ASC`, `createdAt DESC` | Favourite recipe list |
| `users/{uid}/expenses` | `purchaseDate DESC` | Spending history |
| `users/{uid}/expenses` | `budgetId ASC`, `purchaseDate DESC` | Budget-specific expenses |
| `users/{uid}/foodLogs` | `loggedAt DESC` | Daily/history nutrition |
| `users/{uid}/mealPlans` | `startDate DESC` | Weekly plan list |
| `users/{uid}/mealPlans/{planId}/meals` | `date ASC`, `mealType ASC` | Weekly calendar |
| `users/{uid}/cookingSessions` | `updatedAt DESC` | Recent sessions |
| `foodCatalog` | `foodName ASC` | Search fallback |
| `groceryCatalog` | `country ASC`, `itemName ASC` | Grocery search |

Firestore may create single-field indexes automatically. Composite indexes must be added to `firestore.indexes.json` when queries are implemented.

## 17. Guest data mapping

Guest data uses `bitewise_guest_v1` in localStorage. Logical mapping:

| Guest group | Firestore target |
|---|---|
| `profile` | `users/{uid}/profile/details` |
| `recipes` | `users/{uid}/recipes/{recipeId}` |
| `budgets` | `users/{uid}/budgets/{budgetId}` |
| `expenses` | `users/{uid}/expenses/{expenseId}` |
| `mealPlans` | `users/{uid}/mealPlans/{planId}` and nested `meals` |
| `foodLogs` | `users/{uid}/foodLogs/{logId}` |
| `nutritionGoals` | `users/{uid}/nutritionGoals/current` |
| `cookingSessions` | `users/{uid}/cookingSessions/{sessionId}` |

Unsupported or invalid guest records must be skipped or reported; they must not be silently coerced.

## 18. Migration rules

1. Ask explicit permission before migration.
2. Use deterministic IDs derived from guest record IDs, for example `guest_<guestRecordId>`.
3. Check for existing Firestore documents before writing.
4. Never silently overwrite existing records.
5. Split writes into batches within Firestore limits.
6. Verify all expected documents after writes.
7. Clear local guest data only after verification.
8. Preserve local data and allow retry if any step fails.
9. Store migration summary in memory/UI; persistent migration audit log is deferred.

## 19. Security rules alignment

Rules must enforce:

- Private paths require `request.auth != null` and matching UID.
- Public catalogues allow read and deny client writes.
- No client can write another UID’s records.
- IDs inside documents must match document IDs where validated by client/service code.

See [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md).

## 20. Backups and recovery

No automated backups are assumed on the Spark plan.

Planned for MVP:

- Manual Firestore export before risky migration/testing sessions.
- Document export date and destination in deployment notes.
- Avoid destructive deletes in production.

Deferred:

- Scheduled automated exports.
- Versioned document history beyond Firestore defaults.
- Full account deletion workflow.

## 21. Schema change log

| Date | Change | Status |
|---|---|---|
| 2026-12-01 | Initial documented schema derived from Master Prompt. | Planned |
| TBD | Add any new fields introduced during implementation. | Pending |
