/**
 * Ask BiteWise assistant: pure types, curated FAQ data and deterministic
 * validation of the proposed "log a food" action (Phase 7).
 *
 * This module is importable by BOTH the Cloudflare Functions layer and the
 * frontend: it contains no secrets, no prompt text and no AI code. The
 * knowledge base and prompts live in the server-only
 * `shared/assistant-generation.ts`.
 *
 * Design rules (PRD §26):
 * - The assistant never supplies nutrition, cost or allergen values.
 * - A proposed action is only usable after deterministic validation against
 *   the trusted catalogue; invalid proposals are dropped, never displayed.
 * - The FAQ fallback is deterministic keyword matching over curated entries.
 *
 * Pure TypeScript: no React, no Cloudflare, no Firebase, no DOM.
 */

import { INGREDIENTS, type IngredientMeta } from './ingredient-data'
import type { MealSlot } from './types'

// ---------------------------------------------------------------------------
// Types and shared constants
// ---------------------------------------------------------------------------

/** Where an assistant answer came from. Mirrors the recipe source labels. */
export type AssistantSource = 'gemini' | 'groq' | 'faq-fallback'

/** One prior conversation turn sent with a question (text only, never data). */
export interface AssistantHistoryEntry {
  role: 'user' | 'assistant'
  text: string
}

export const ASSISTANT_QUESTION_MIN_LENGTH = 3
export const ASSISTANT_QUESTION_MAX_LENGTH = 500
export const ASSISTANT_HISTORY_MAX = 6
export const ASSISTANT_ANSWER_MAX_LENGTH = 900
export const ASSISTANT_FOLLOW_UPS_MAX = 3
export const ASSISTANT_HISTORY_TEXT_MAX_LENGTH = 500

/** Portion units the proposed action may use (the portion calculator's set). */
export const ASSISTANT_UNITS = ['g', 'kg', 'ml', 'piece', 'cup', 'tbsp', 'tsp'] as const
export type AssistantUnit = (typeof ASSISTANT_UNITS)[number]

export const ASSISTANT_MEAL_SLOTS: readonly MealSlot[] = [
  'breakfast',
  'lunch',
  'dinner',
  'snack',
]

/** Quantity bounds for a proposed food log (sane, not restrictive). */
export const ASSISTANT_QUANTITY_MIN = 0.1
export const ASSISTANT_QUANTITY_MAX = 2000

/** The only Phase 7 action kind. More kinds need their own validator + tests. */
export const ASSISTANT_ACTION_KIND = 'log-food' as const

/**
 * A validated "log a food" proposal. The food is resolved to the canonical
 * catalogue item; the client shows a confirmation card and only a user press
 * of Confirm writes anything (through the existing nutrition service).
 */
export interface ProposedLogFoodAction {
  kind: typeof ASSISTANT_ACTION_KIND
  foodId: string
  displayName: string
  quantity: number
  unit: AssistantUnit
  mealSlot: MealSlot
}

/** Success body of POST /api/assistant/ask. */
export interface AssistantAskSuccess {
  answer: string
  source: AssistantSource
  followUps: string[]
  proposedAction: ProposedLogFoodAction | null
  answeredAt: string
}

/** Starter questions shown when the panel opens with no conversation. */
export const ASSISTANT_SUGGESTED_QUESTIONS: readonly string[] = [
  'How do I log a meal I actually ate?',
  'Why is a grocery item unpriced?',
  'How do I generate a student meal plan?',
]

/** Persistent honesty line shown at the bottom of the panel. */
export const ASSISTANT_DISCLAIMER =
  'Answers may be imperfect. Prices and nutrition values are always labelled estimates. When the AI service is unavailable, a built-in FAQ answers instead.'

// ---------------------------------------------------------------------------
// Curated FAQ (the deterministic final rung of the assistant chain)
// ---------------------------------------------------------------------------

export interface FaqEntry {
  id: string
  /** Keywords scored against the question (case-insensitive, word match). */
  keywords: string[]
  answer: string
}

export const FAQ_ENTRIES: readonly FaqEntry[] = [
  {
    id: 'log-meal',
    keywords: ['log', 'logged', 'ate', 'eaten', 'eating', 'meal', 'confirm', 'food', 'nutrition', 'tracker'],
    answer:
      'Planning a meal never logs what you ate. After you actually eat it, open the weekly meal planner and press "I ate this meal" on that meal, choose the portion and confirm. Only then is a food log created, and the nutrition tracker and dashboard update from it. You can delete any log on the Nutrition page.',
  },
  {
    id: 'unpriced-item',
    keywords: ['unpriced', 'priced', 'price', 'estimate', 'catalogue', 'catalog', 'unknown', 'item', 'warning'],
    answer:
      'Grocery prices are manually maintained catalogue estimates, not live supermarket prices. An item outside the catalogue shows as unpriced with a warning. You can set your own price for the line, or use "Replace in recipe" to swap the ingredient for a catalogue item the app can price and nutrition-track.',
  },
  {
    id: 'guest-mode',
    keywords: ['guest', 'account', 'sign', 'signup', 'register', 'local', 'storage', 'browser', 'migrate', 'migration'],
    answer:
      'Guest mode saves everything in this browser only, with no account. The data is temporary and stays on this device. When you sign in or create an account, your guest data transfers into your account automatically, and you see an honest report of what was transferred.',
  },
  {
    id: 'student-mode',
    keywords: ['student', 'equipment', 'cooker', 'microwave', 'preset', 'survival', 'cheap', 'beginner'],
    answer:
      'Student Survival Mode is a lens over the existing features. Set your weekly budget preset, the kitchen equipment you own, your cooking experience and a maximum cooking time. Suggestions then only include meals you can actually cook with what you own, ranked by estimated cost per serving, and you can generate a full student week.',
  },
  {
    id: 'meal-planner',
    keywords: ['plan', 'planner', 'week', 'weekly', 'slot', 'breakfast', 'lunch', 'dinner', 'snack', 'calendar'],
    answer:
      'The meal planner shows seven days with breakfast, lunch, dinner and snack slots. Add saved recipes or manual meals, adjust servings, or generate a whole week. The planner combines all ingredients into one grocery list, which feeds the budget estimate.',
  },
  {
    id: 'recipe-generator',
    keywords: ['recipe', 'generate', 'generator', 'ingredients', 'ai', 'allergies', 'allergic', 'cuisine', 'fallback'],
    answer:
      'The recipe generator builds a recipe from the ingredients you already have plus your filters (cuisine, diet, time, servings, allergies). Allergen checks are deterministic, never AI-guessed, and unknown ingredients are treated as unsafe. If the AI service is unavailable, a labelled built-in recipe library answers instead.',
  },
  {
    id: 'budget-planner',
    keywords: ['budget', 'spending', 'remaining', 'over', 'monthly', 'daily', 'warning', 'purchase', 'expenses'],
    answer:
      'The budget planner compares estimated grocery costs and your recorded purchases against your daily, weekly or monthly budget. Warnings appear when estimated or actual spending exceeds the budget, and cheaper alternatives are suggested from the catalogue.',
  },
  {
    id: 'nutrition-targets',
    keywords: ['calories', 'calorie', 'macro', 'macros', 'protein', 'target', 'goal', 'profile', 'mifflin'],
    answer:
      'Nutrition targets are estimated with the Mifflin-St Jeor formula from your profile (sex, age, height, weight, activity, goal), with safety floors and a ceiling. They are labelled estimates, never medical advice. Daily progress and a 14 day history come from your confirmed food logs.',
  },
  {
    id: 'cook-with-me',
    keywords: ['cook', 'cooking', 'timer', 'steps', 'guided', 'checklist', 'beginner', 'kitchen'],
    answer:
      'Cook With Me turns a saved recipe into a guided session: a checkable ingredient prep list, one step at a time with keyboard navigation, a timer suggested from the step itself, a measurement guide and cooking tips. Completing every step offers to log the meal through the confirmed food-log flow.',
  },
  {
    id: 'substitution',
    keywords: ['replace', 'substitution', 'substitute', 'editor', 'swap', 'ingredient'],
    answer:
      'If a recipe contains an ingredient BiteWise cannot price or nutrition-track, open the recipe editor. You pick the role the ingredient plays and the catalogue item to replace it with. Cost, nutrition and allergens are recomputed from the catalogue before saving, and the swap is labelled as your substitution, never as an equivalence claim.',
  },
  {
    id: 'price-honesty',
    keywords: ['accurate', 'real', 'live', 'supermarket', 'actual', 'source', 'updated'],
    answer:
      'BiteWise never claims live supermarket pricing. Catalogue prices carry a source and a last-updated label. Actual prices you enter for purchases are always shown separately from catalogue estimates, so you can tell them apart everywhere.',
  },
  {
    id: 'safety',
    keywords: ['safe', 'safety', 'allergen', 'allergens', 'halal', 'vegetarian', 'vegan', 'dietary'],
    answer:
      'Allergen checks are deterministic and conservative: known allergens are blocked, unknown ingredients are not marked safe, and free-text allergies are matched conservatively by ingredient name. Always check product packaging, because BiteWise cannot verify real cross-contamination.',
  },
]

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 0)
}

/**
 * Deterministically match a question against the curated FAQ.
 * Scoring: every keyword that appears as a whole word in the question adds
 * the keyword's length (longer keywords are stronger signals). The entry
 * with the highest score wins; ties resolve to the earliest entry so the
 * result is stable. No match returns null (the honest cannot-answer path).
 */
export function matchFaqEntry(question: string): FaqEntry | null {
  const tokens = new Set(tokenize(question))
  let best: FaqEntry | null = null
  let bestScore = 0

  for (const entry of FAQ_ENTRIES) {
    let score = 0
    for (const keyword of entry.keywords) {
      if (tokens.has(keyword.toLowerCase())) {
        score += keyword.length
      }
    }
    if (score > bestScore) {
      bestScore = score
      best = entry
    }
  }

  return bestScore > 0 ? best : null
}

// ---------------------------------------------------------------------------
// Deterministic catalogue resolution and action validation
// ---------------------------------------------------------------------------

interface CatalogueName {
  name: string
  meta: IngredientMeta
  tokenCount: number
}

const CATALOGUE_NAMES: CatalogueName[] = INGREDIENTS.flatMap((meta) => {
  const names = [meta.id, meta.displayName, ...meta.aliases]
  const seen = new Set<string>()
  return names
    .map((name) => name.toLowerCase())
    .filter((name) => {
      if (seen.has(name)) return false
      seen.add(name)
      return true
    })
    .map((name) => ({ name, meta, tokenCount: tokenize(name).length }))
})

// Longest names first so "chicken breast" beats "chicken" on subset matches.
CATALOGUE_NAMES.sort((a, b) =>
  b.tokenCount - a.tokenCount || a.name.localeCompare(b.name),
)

/**
 * Resolve a free-text food name to a trusted catalogue item.
 * Exact id/display name/alias match first, then a token-subset match so
 * "boiled eggs" resolves to Egg while nothing is invented for "dragon fruit".
 */
export function resolveCatalogueFood(name: string): IngredientMeta | null {
  const target = name.trim().toLowerCase()
  if (target.length === 0) {
    return null
  }

  const exact = CATALOGUE_NAMES.find((candidate) => candidate.name === target)
  if (exact) {
    return exact.meta
  }

  const tokens = new Set(tokenize(target))
  const subset = CATALOGUE_NAMES.find((candidate) =>
    tokenize(candidate.name).every((token) => tokens.has(token)),
  )
  return subset ? subset.meta : null
}

export type ActionValidationResult =
  | { ok: true; action: ProposedLogFoodAction }
  | { ok: false; reason: string }

/**
 * Deterministically validate an AI-proposed "log a food" action against the
 * trusted catalogue. The AI never computes values; it only names a food, a
 * quantity, a unit and a meal slot, and every one of those must survive this
 * check before the proposal may be returned to the client.
 */
export function validateLogFoodAction(candidate: unknown): ActionValidationResult {
  if (typeof candidate !== 'object' || candidate === null) {
    return { ok: false, reason: 'not-an-object' }
  }
  const record = candidate as {
    food?: unknown
    quantity?: unknown
    unit?: unknown
    mealSlot?: unknown
  }

  if (typeof record.food !== 'string' || record.food.trim().length === 0) {
    return { ok: false, reason: 'invalid-food' }
  }
  const meta = resolveCatalogueFood(record.food)
  if (!meta) {
    return { ok: false, reason: 'unknown-food' }
  }

  if (typeof record.quantity !== 'number' || !Number.isFinite(record.quantity)) {
    return { ok: false, reason: 'invalid-quantity' }
  }
  const quantity = Math.round(record.quantity * 10) / 10
  if (quantity < ASSISTANT_QUANTITY_MIN || quantity > ASSISTANT_QUANTITY_MAX) {
    return { ok: false, reason: 'quantity-out-of-range' }
  }

  if (typeof record.unit !== 'string') {
    return { ok: false, reason: 'invalid-unit' }
  }
  const unit = record.unit.trim().toLowerCase()
  if (!(ASSISTANT_UNITS as readonly string[]).includes(unit)) {
    return { ok: false, reason: 'unknown-unit' }
  }

  if (typeof record.mealSlot !== 'string') {
    return { ok: false, reason: 'invalid-meal-slot' }
  }
  const mealSlot = record.mealSlot.trim().toLowerCase()
  if (!(ASSISTANT_MEAL_SLOTS as readonly string[]).includes(mealSlot)) {
    return { ok: false, reason: 'unknown-meal-slot' }
  }

  return {
    ok: true,
    action: {
      kind: ASSISTANT_ACTION_KIND,
      foodId: meta.id,
      displayName: meta.displayName,
      quantity,
      unit: unit as AssistantUnit,
      mealSlot: mealSlot as MealSlot,
    },
  }
}
