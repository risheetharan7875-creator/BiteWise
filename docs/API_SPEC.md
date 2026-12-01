# BiteWise API Specification

Status: **Written**. All endpoints are **Planned** and not implemented.  
Last reviewed: 2026-12-01  
Backend: Cloudflare Pages Functions with TypeScript.

## 1. API basics

### 1.1 Base URLs

| Environment | Base URL | Status |
|---|---|---|
| Local | `http://localhost:<VITE_PORT>` and `http://localhost:<WRANGLER_PORT>` as configured | Planned |
| Cloudflare preview | `<PREVIEW_URL>` | Placeholder, not created |
| Production | `<PRODUCTION_URL>` | Placeholder, not created |

Routes are file-based under the root-level `functions/api` directory. For example, `functions/api/recipes/generate.ts` maps to `/api/recipes/generate`.

### 1.2 Content type

All request and response bodies use:

`Content-Type: application/json`

### 1.3 Authentication

Some endpoints allow guest calls with stricter rate limits. Protected endpoints require:

`Authorization: Bearer <firebase_id_token>`

The backend must verify the token before performing protected work. Invalid tokens must not be accepted.

### 1.4 Response conventions

Success responses include the requested data directly or under a clear object. Failures use a consistent shape:

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The request body is invalid.",
    "details": [
      {
        "field": "servings",
        "message": "Must be between 1 and 12."
      }
    ]
  }
}
```

Internal stack traces, secrets and private user records must never be returned.

## 2. Status codes

| Code | Meaning | Use |
|---|---|---|
| 200 | OK | Successful GET or POST |
| 400 | Bad Request | Validation failure |
| 401 | Unauthorized | Missing/invalid Firebase ID token |
| 403 | Forbidden | Authenticated but not allowed |
| 405 | Method Not Allowed | Wrong HTTP method |
| 413 | Payload Too Large | Request body exceeds limit |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server failure |
| 502 | Bad Gateway | Upstream Gemini failure unsuitable for fallback |
| 504 | Gateway Timeout | Gemini timeout |

Error codes:

| Error code | Description |
|---|---|
| `INVALID_REQUEST` | Request body or query parameters failed validation |
| `UNAUTHORIZED` | Auth token missing, invalid or expired |
| `FORBIDDEN` | Caller lacks permission |
| `RATE_LIMITED` | Request limit exceeded |
| `PAYLOAD_TOO_LARGE` | Body exceeds configured limit |
| `AI_UNAVAILABLE` | Gemini failed and no safe fallback was found |
| `FALLBACK_UNAVAILABLE` | No suitable fallback recipe/plan found |
| `ALLERGEN_CONFLICT` | Request cannot be satisfied safely due to allergens |
| `INTERNAL_ERROR` | Unexpected failure |

## 3. Proposed rate limits

These are proposed defaults, not implemented guarantees.

| Endpoint group | Guest | Authenticated | Notes |
|---|---:|---:|---|
| Health | Minimal limit | Minimal limit | Used for diagnostics only |
| Recipe/meal-plan generation | 30/hour/IP | 120/hour/UID | In-memory limits are best effort |
| Substitution suggestions | 30/hour/IP | 120/hour/UID | Same as generation |
| Cooking steps | Not allowed | 60/hour/UID | Optional endpoint |
| Food/grocery search | 120/hour/IP | 120/hour/UID | Public reference data |

Rate-limit responses must include a safe message. A `Retry-After` header may be added during implementation.

## 4. Endpoint summary

All endpoints below are **Planned**.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/recipes/generate` | Optional; guest rate limit | Generate recipe with Gemini or fallback |
| POST | `/api/meal-plans/generate` | Optional; guest rate limit | Generate weekly meal plan ideas |
| POST | `/api/substitutions/suggest` | Optional; guest rate limit | Suggest cheaper ingredient alternatives |
| POST | `/api/cooking/generate-steps` | Required | Optional extra cooking-step assistance |
| GET | `/api/foods/search` | Public | Search nutrition reference foods |
| GET | `/api/groceries/search` | Public | Search estimated grocery prices |

## 5. GET `/api/health`

Purpose: simple service availability check. No Gemini call, no Firebase data and no secrets.

Request: no body.

Example success response:

```json
{
  "status": "ok",
  "service": "bitewise-api",
  "checkedAt": "2026-12-01T00:00:00.000Z"
}
```

Implementation requirements:

- Return 200 when the function is reachable.
- Do not expose model names, keys, environment values or internal paths.
- Do not claim database or Gemini availability unless explicitly checked; this is a lightweight endpoint.

## 6. POST `/api/recipes/generate`

Purpose: generate a validated recipe using available ingredients and preferences.

### 6.1 Request body

```json
{
  "availableIngredients": ["egg", "rice", "tofu", "broccoli"],
  "purchasableIngredients": ["soy sauce"],
  "allergies": ["peanut"],
  "dietaryPreferences": ["balanced"],
  "cuisine": "Indian",
  "fitnessGoal": "balanced_eating",
  "maxCookingMinutes": 20,
  "servings": 2,
  "country": "MY",
  "currency": "MYR",
  "budget": {
    "amount": 15,
    "duration": "weekly"
  }
}
```

### 6.2 Validation rules

| Field | Type | Required | Rules |
|---|---|---|---|
| `availableIngredients` | string[] | Yes | 1–30 items, each 1–60 chars |
| `purchasableIngredients` | string[] | No | Max 30 items |
| `allergies` | string[] | No | Values from allergy registry where possible |
| `dietaryPreferences` | string[] | No | Values from diet registry where possible |
| `cuisine` | string | No | Controlled list where possible |
| `fitnessGoal` | string | No | Controlled list where possible |
| `maxCookingMinutes` | number | Yes | Integer 5–240 |
| `servings` | number | Yes | Integer 1–12 |
| `country` | string | No | Supported country code; default `MY` |
| `currency` | string | No | Supported currency; default `MYR` |
| `budget.amount` | number | No | Non-negative, max bounded |
| `budget.duration` | string | No | `daily`, `weekly` or `monthly` |

### 6.3 Response shape

Illustrative shape only. Values shown are placeholders and must be replaced by validated generated/fallback data and locally calculated nutrition/cost.

```json
{
  "recipe": {
    "recipeId": "<generated-or-deterministic-id>",
    "recipeName": "<recipe-name>",
    "description": "<short-description>",
    "cuisine": "Indian",
    "dietTags": ["balanced"],
    "ingredients": [
      {
        "name": "egg",
        "quantity": 2,
        "unit": "piece",
        "isAvailable": true,
        "estimatedPrice": 0,
        "currency": "MYR",
        "priceSource": "<source-or-user-entered>",
        "priceLastUpdated": "<date-or-null>"
      }
    ],
    "instructions": ["<step-1>", "<step-2>"],
    "preparationTime": 5,
    "cookingTime": 15,
    "servings": 2,
    "nutritionPerServing": {
      "calories": 0,
      "protein": 0,
      "carbohydrates": 0,
      "fat": 0,
      "basis": "reference-data"
    },
    "estimatedCost": {
      "total": 0,
      "perServing": 0,
      "currency": "MYR",
      "basis": "estimated"
    },
    "allergens": ["egg"],
    "warnings": ["Check packaging and cross-contamination information."]
  },
  "source": "gemini",
  "generatedAt": "2026-12-01T00:00:00.000Z"
}
```

### 6.4 Response rules

- `source` must be exactly `gemini` or `fallback`.
- `nutritionPerServing` must be calculated from reference food data, not accepted from Gemini.
- `estimatedCost` must be calculated by backend application logic from grocery catalogue/user-entered estimates.
- Allergens must come from structured metadata and ingredient aliases.
- Unknown ingredients must not be marked safe.
- Every recipe must include a packaging/cross-contamination reminder where allergens are relevant.

### 6.5 Fallback triggers

Use fallback when:

- Gemini returns HTTP 429 or quota exhaustion.
- Gemini returns HTTP 5xx.
- Network timeout occurs.
- JSON is invalid.
- Response does not match schema.
- Deterministic allergy validation fails for the generated result.

If no suitable fallback exists, return `FALLBACK_UNAVAILABLE` or `ALLERGEN_CONFLICT` with a safe message.

## 7. POST `/api/meal-plans/generate`

Purpose: generate a seven-day meal plan using recipes from Gemini or fallback.

### 7.1 Request body

```json
{
  "startDate": "2026-12-07",
  "days": 7,
  "mealTypes": ["breakfast", "lunch", "dinner", "snack"],
  "availableIngredients": ["egg", "rice", "tofu"],
  "allergies": ["peanut"],
  "dietaryPreferences": ["balanced"],
  "cuisine": "Malaysian",
  "fitnessGoal": "balanced_eating",
  "maxCookingMinutes": 30,
  "servings": 1,
  "weeklyBudget": 80,
  "currency": "MYR",
  "country": "MY"
}
```

### 7.2 Validation rules

- `days` must currently be 7 for the confirmed weekly planner.
- `mealTypes` must contain allowed values only.
- `weeklyBudget` must be non-negative.
- `startDate` must be an ISO date string.

### 7.3 Response shape

```json
{
  "plan": {
    "planId": "<generated-or-deterministic-id>",
    "startDate": "2026-12-07",
    "endDate": "2026-12-13",
    "days": [
      {
        "date": "2026-12-07",
        "meals": [
          {
            "mealType": "breakfast",
            "recipeId": "<recipe-id>",
            "recipeName": "<recipe-name>",
            "servings": 1,
            "source": "fallback",
            "estimatedCalories": 0,
            "estimatedProtein": 0,
            "estimatedCarbs": 0,
            "estimatedFat": 0,
            "estimatedCost": 0
          }
        ]
      }
    ],
    "estimatedWeeklyCost": 0,
    "currency": "MYR",
    "warnings": []
  },
  "source": "fallback",
  "generatedAt": "2026-12-01T00:00:00.000Z"
}
```

### 7.4 Rules

- Cost and nutrition totals are calculated by application code.
- Fallback plans assemble suitable recipes from the built-in dataset.
- Plan source must be explicit.
- The endpoint returns a plan suggestion; the client writes it to guest storage or Firestore only after user confirmation.

## 8. POST `/api/substitutions/suggest`

Purpose: suggest cheaper alternatives while respecting restrictions.

### 8.1 Request body

```json
{
  "ingredient": "chicken breast",
  "country": "MY",
  "currency": "MYR",
  "reason": "budget",
  "allergies": ["peanut"],
  "dietaryPreferences": ["halal"],
  "maxPrice": 12
}
```

### 8.2 Response shape

```json
{
  "original": {
    "name": "chicken breast",
    "estimatedPrice": 0,
    "currency": "MYR"
  },
  "alternatives": [
    {
      "name": "<alternative-ingredient>",
      "estimatedPrice": 0,
      "currency": "MYR",
      "saving": 0,
      "reason": "lower estimated cost",
      "source": "catalogue"
    }
  ],
  "warnings": ["Estimates only; actual prices vary by store and date."]
}
```

### 8.3 Rules

- Alternatives must be filtered by allergens and dietary preferences.
- Unknown alternatives must not be claimed safe.
- Price difference is deterministic.
- Gemini may suggest culinary alternatives, but catalogue values determine estimated prices.

## 9. POST `/api/cooking/generate-steps`

Status: **Optional planned endpoint**.

Purpose: generate extra step guidance only if stored recipe instructions are insufficient.

### 9.1 Request body

```json
{
  "recipeId": "<recipe-id>",
  "recipeName": "<recipe-name>",
  "ingredients": ["egg", "rice"],
  "existingSteps": ["<existing-step>"],
  "skillLevel": "beginner",
  "equipment": ["pot", "stove"]
}
```

### 9.2 Auth

Protected. Requires a valid Firebase ID token.

### 9.3 Rules

- Must not be called for basic next/previous navigation.
- Must not be called for timers, checklist state or progress state.
- Output must be validated.
- Stored recipe instructions remain the primary source.

## 10. GET `/api/foods/search`

Purpose: search the nutrition reference catalogue.

Query parameters:

| Name | Type | Required | Rules |
|---|---|---|---|
| `q` | string | Yes | 1–60 characters |
| `limit` | number | No | Integer 1–50, default 20 |

Example:

`GET /api/foods/search?q=egg&limit=10`

Response:

```json
{
  "results": [
    {
      "foodId": "<food-id>",
      "foodName": "<food-name>",
      "servingUnit": "100 g",
      "caloriesPer100g": 0,
      "proteinPer100g": 0,
      "carbohydratesPer100g": 0,
      "fatPer100g": 0,
      "dataSource": "<reference-source>",
      "lastUpdated": "<date>"
    }
  ],
  "query": "egg"
}
```

Rules:

- Values are reference estimates.
- `dataSource` and `lastUpdated` must be returned when available.
- Do not claim medical accuracy.

## 11. GET `/api/groceries/search`

Purpose: search the manually maintained grocery estimate catalogue.

Query parameters:

| Name | Type | Required | Rules |
|---|---|---|---|
| `q` | string | Yes | 1–60 characters |
| `country` | string | No | Default `MY` |
| `currency` | string | No | Default based on country |
| `limit` | number | No | Integer 1–50, default 20 |

Example:

`GET /api/groceries/search?q=rice&country=MY`

Response:

```json
{
  "results": [
    {
      "itemId": "<item-id>",
      "itemName": "<item-name>",
      "category": "grain",
      "unit": "kg",
      "estimatedPrice": 0,
      "currency": "MYR",
      "country": "MY",
      "priceSource": "<manual-source>",
      "lastUpdated": "<date>"
    }
  ],
  "query": "rice",
  "country": "MY",
  "disclaimer": "Estimated prices only; not live supermarket pricing."
}
```

Rules:

- Never present these as live market prices.
- Always include source and last-updated metadata where available.
- User-entered actual prices must be clearly distinguishable from catalogue estimates.

## 12. CORS and request-size controls

Planned controls:

- Allow only known origins: localhost, Cloudflare preview pattern where possible, and production pages.dev domain.
- Allow methods appropriate to each route.
- Reject oversized bodies with 413.
- Apply JSON parsing safely.
- Return safe errors for preflight failures.

## 13. Gemini prompt boundaries

Requests to Gemini should include only:

- Allowed ingredient names.
- Restrictions and preferences as structured fields.
- Time, servings and cuisine.
- A strict output schema.

Requests must not include:

- Firebase tokens.
- User email or UID.
- Full private Firestore documents.
- Secret values.
- Unnecessary personal information.

## 14. Versioning

The MVP uses unversioned paths under `/api`. If breaking changes are needed before launch, update this document and client code together. Post-hackathon versioning may use `/api/v1/...`.

## 15. API completion checklist

Before marking any endpoint implemented:

- [ ] Function file exists at correct route path.
- [ ] Request validation implemented and tested.
- [ ] Authentication implemented if required.
- [ ] CORS implemented.
- [ ] Rate-limit behaviour documented and tested.
- [ ] Gemini failures handled with fallback where applicable.
- [ ] Source indicator returned.
- [ ] Allergen and safety checks applied.
- [ ] Cost/nutrition calculated outside AI.
- [ ] Safe error responses implemented.
- [ ] Example request and response verified.
- [ ] API_SPEC status updated.
