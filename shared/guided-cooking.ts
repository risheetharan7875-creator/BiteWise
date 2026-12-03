/**
 * Guided Cook With Me helpers (Phase 6 B).
 *
 * Pure, deterministic logic for the guided cooking flow:
 * - implied step timing parsed from recipe step text,
 * - curated static cooking tips keyed to step keywords,
 * - a measurement reference guide built from the trusted catalogue.
 *
 * Nothing here calls AI, and nothing invents data: unknown ingredients
 * and steps without a stated time are reported as such (null / empty).
 */

import { findIngredientMeta } from './ingredient-data'
import { convertToGrams } from './unit-conversion'
import type { MeasureUnit } from './types'

/** Ingredient quantity as written in a recipe. */
export interface GuidedIngredientInput {
  name: string
  quantity: number
  unit: string
}

/** One catalogue measure for an ingredient (e.g. 1 tbsp ≈ 14 g). */
export interface MeasureConversion {
  unit: MeasureUnit
  /** Grams for exactly one of the unit, from the trusted catalogue. */
  gramsPerUnit: number
}

/** Measurement-guide entry for a single recipe ingredient. */
export interface MeasureGuideEntry {
  /** Ingredient name as written in the recipe. */
  name: string
  /** True when the ingredient exists in the trusted catalogue. */
  inCatalogue: boolean
  /** Recipe quantity converted to grams; null when unknown. */
  recipeGrams: number | null
  /** True when the conversion fell back to a typical amount. */
  estimated: boolean
  /** Reference conversions for the measures the catalogue defines. */
  conversions: MeasureConversion[]
}

/**
 * Minutes implied by a step's own text, e.g. "Simmer for 20 minutes"
 * → 20. Returns null when the step states no time; the caller must
 * honestly omit the timer pre-fill in that case. Hours are converted.
 */
export function stepImpliedMinutes(step: string): number | null {
  const match = /(\d+(?:\.\d+)?)\s*(hours?|hrs?|minutes?|mins?)\b/i.exec(step)
  if (!match) {
    return null
  }
  const value = Number.parseFloat(match[1])
  if (!Number.isFinite(value) || value <= 0) {
    return null
  }
  const isHour = /^h/i.test(match[2])
  const minutes = isHour ? value * 60 : value
  // Round to whole minutes; timers count whole minutes only.
  return Math.max(1, Math.round(minutes))
}

/**
 * Some stored recipes (typically AI-authored ones) number their own step
 * text, e.g. "2. Heat the oil". The guided UI renders its own step counter,
 * so a stored prefix would double the numbering. Strip one leading
 * "2." / "2)" / "2:" / "Step 2:" prefix. Quantities such as
 * "2 cups of water" keep their number because no punctuation follows it.
 */
export function stripStepNumbering(step: string): string {
  return step.replace(/^\s*(?:step\s*)?\d+\s*[.):]\s+/i, '')
}

interface StepTip {
  /** Lower-case substrings that trigger the tip. */
  keywords: string[]
  tip: string
}

/**
 * Curated static cooking tips. Shown "where available". A step with
 * no keyword match gets an empty list and the UI omits the section.
 * Order is deliberate (safety and heat control first).
 */
const STEP_TIPS: StepTip[] = [
  {
    keywords: ['chili', 'chilli', 'chilies', 'bird'],
    tip: 'Chilies can sting eyes and skin. Wash your hands after handling them and avoid touching your face.',
  },
  {
    keywords: ['chop', 'slice', 'mince', 'dice', 'knife'],
    tip: 'Tuck your fingertips under and let your knuckles guide the knife. Even cuts matter more than fast ones.',
  },
  {
    keywords: ['heat the oil', 'hot oil', 'heat oil', 'smoking'],
    tip: 'Oil is hot enough when it shimmers and flows thinly. It should not smoke. If it smokes, lift the pan off the heat for a moment.',
  },
  {
    keywords: ['stir-fry', 'stir fry', 'wok', 'high heat'],
    tip: 'Stir-frying is fast cooking. Keep everything moving, and have all ingredients prepped before the pan gets hot.',
  },
  {
    keywords: ['garlic'],
    tip: 'Watch garlic closely: it goes from fragrant to burnt in seconds. Aim for golden, never dark brown.',
  },
  {
    keywords: ['simmer'],
    tip: 'A simmer means small, gentle bubbles. Not a rolling boil. Turn the heat down until the surface just trembles.',
  },
  {
    keywords: ['boil'],
    tip: 'A full boil means big, continuous bubbles. Keeping the lid on brings water to a boil faster.',
  },
  {
    keywords: ['steam'],
    tip: 'Keep the lid on while steaming. Every lift lets the heat escape and slows the cooking.',
  },
  {
    keywords: ['marinat'],
    tip: 'Even a short marinate adds flavour. Turn the pieces occasionally so every side touches the marinade.',
  },
  {
    keywords: ['egg'],
    tip: 'Eggs toughen over high heat. Cook them low and slow and take them off the heat just before they look done.',
  },
  {
    keywords: ['rice'],
    tip: 'Let cooked rice rest off the heat for a few minutes before fluffing. It finishes steaming and separates better.',
  },
  {
    keywords: ['season', 'taste'],
    tip: 'Taste before serving. A little salt or a squeeze of lime fixes most flat-tasting dishes.',
  },
]

/** Maximum tips shown for a single step, keeping the UI focused. */
const MAX_TIPS_PER_STEP = 2

/**
 * Curated cooking tips relevant to a step's wording. Deterministic:
 * the same step text always yields the same tips in list order.
 */
export function stepCookingTips(step: string): string[] {
  const lower = step.toLowerCase()
  const matched: string[] = []
  for (const entry of STEP_TIPS) {
    if (matched.length >= MAX_TIPS_PER_STEP) {
      break
    }
    if (entry.keywords.some((keyword) => lower.includes(keyword))) {
      matched.push(entry.tip)
    }
  }
  return matched
}

/** Display order for the reference conversions. */
const CONVERSION_ORDER: MeasureUnit[] = ['tsp', 'tbsp', 'cup', 'piece', 'clove', 'slice', 'ml', 'g', 'kg', 'l']

/**
 * Build the deterministic measurement reference guide for a recipe's
 * ingredients: catalogue measure conversions (tbsp/tsp/cup → g) plus
 * the recipe's own quantity converted to grams. Unknown ingredients
 * are flagged rather than guessed.
 */
export function buildMeasureGuide(ingredients: GuidedIngredientInput[]): MeasureGuideEntry[] {
  return ingredients.map((ingredient) => {
    const meta = findIngredientMeta(ingredient.name)
    if (!meta) {
      return {
        name: ingredient.name,
        inCatalogue: false,
        recipeGrams: null,
        estimated: false,
        conversions: [],
      }
    }

    const converted = convertToGrams(ingredient)
    const conversions = Object.entries(meta.measureGrams)
      .map(([unit, grams]) => ({
        unit: unit as MeasureUnit,
        gramsPerUnit: grams as number,
      }))
      .sort(
        (a, b) =>
          CONVERSION_ORDER.indexOf(a.unit) - CONVERSION_ORDER.indexOf(b.unit),
      )

    return {
      name: ingredient.name,
      inCatalogue: true,
      recipeGrams: converted.grams > 0 ? converted.grams : null,
      estimated: converted.estimated,
      conversions,
    }
  })
}
