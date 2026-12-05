/**
 * Ingredient role hierarchy (2026-12-05 expansion).
 *
 * The recipe suggestions follow a fixed cooking hierarchy when deciding what
 * a dish is "about", no matter how many ingredients the user entered:
 *
 * 1. Centerpiece / Protein — the main anchor of the dish (meat, fish, tofu,
 *    legumes).
 * 2. Base & Structural Staples — carbohydrates and bulk builders (rice,
 *    noodles, pasta, flour, potatoes, vegetables that form the body).
 * 3. Cooking Fats & Liquids — mediums that transfer heat and create body
 *    (cooking oils, butter, coconut milk, milk, stocks, water).
 * 4. Aromatics — ingredients that build the base aroma (garlic, onions,
 *    shallots, ginger, lemongrass, chiles, tomato).
 * 5. Seasonings & Condiments — taste balancers for salt, sweet, sour and
 *    umami (salt, sugar, soy sauce, oyster sauce, vinegar, citrus, sauces
 *    and pastes).
 * 6. Herbs, Spices & Garnishes — finishing accents for aroma, color and
 *    texture (coriander, curry powder, turmeric, pepper, nuts, seeds).
 *
 * The classification is deterministic: catalogue names map through an exact
 * table and free-text names fall through keyword heuristics. It powers the
 * AI prompt hierarchy block and the fallback library's centerpiece-first
 * suggestion preference. Pure module: safe for frontend and Functions.
 */

import { INGREDIENTS } from './ingredient-data'

export type IngredientRole =
  | 'centerpiece'
  | 'staple'
  | 'fat-liquid'
  | 'aromatic'
  | 'seasoning'
  | 'garnish'

/** Anything the heuristics cannot place honestly. */
export type IngredientRoleOrOther = IngredientRole | 'other'

export const INGREDIENT_ROLE_ORDER: IngredientRole[] = [
  'centerpiece',
  'staple',
  'fat-liquid',
  'aromatic',
  'seasoning',
  'garnish',
]

/** Human-readable tier names used in the AI prompts. */
export const INGREDIENT_ROLE_LABELS: Record<IngredientRoleOrOther, string> = {
  centerpiece: 'Centerpiece proteins (the main anchor of the dish)',
  staple: 'Base and structural staples (carbohydrate and bulk builders)',
  'fat-liquid': 'Cooking fats and liquids (heat transfer and body)',
  aromatic: 'Aromatics (flavor foundation)',
  seasoning: 'Seasonings and condiments (salt, sweet, sour and umami balancers)',
  garnish: 'Herbs, spices and garnishes (finishing accents)',
  other: 'Other ingredients',
}

/** Exact role of every trusted catalogue item. */
const CATALOGUE_ROLES: Record<string, IngredientRole> = {
  // Tier 1: centerpieces.
  egg: 'centerpiece',
  'chicken breast': 'centerpiece',
  'chicken thigh': 'centerpiece',
  'minced chicken': 'centerpiece',
  beef: 'centerpiece',
  mackerel: 'centerpiece',
  'canned sardines': 'centerpiece',
  'canned tuna': 'centerpiece',
  prawns: 'centerpiece',
  squid: 'centerpiece',
  tofu: 'centerpiece',
  tempeh: 'centerpiece',
  'dried anchovies': 'centerpiece',
  'red lentils': 'centerpiece',
  chickpeas: 'centerpiece',
  'mung beans': 'centerpiece',

  // Tier 2: base and structural staples (vegetables are bulk builders here).
  'white rice': 'staple',
  'rice noodles': 'staple',
  'egg noodles': 'staple',
  'instant noodles': 'staple',
  bread: 'staple',
  'rolled oats': 'staple',
  'wheat flour': 'staple',
  'corn flour': 'staple',
  potato: 'staple',
  'sweet potato': 'staple',
  'frozen roti canai': 'staple',
  'green peas': 'staple',
  beansprouts: 'staple',
  'water spinach': 'staple',
  'bok choy': 'staple',
  broccoli: 'staple',
  carrot: 'staple',
  cabbage: 'staple',
  'long beans': 'staple',
  eggplant: 'staple',
  spinach: 'staple',
  cucumber: 'staple',
  okra: 'staple',
  banana: 'staple',

  // Tier 3: cooking fats and liquids.
  'cooking oil': 'fat-liquid',
  butter: 'fat-liquid',
  'coconut milk': 'fat-liquid',
  milk: 'fat-liquid',
  water: 'fat-liquid',
  'cheddar cheese': 'fat-liquid',
  yogurt: 'fat-liquid',

  // Tier 4: aromatics.
  onion: 'aromatic',
  garlic: 'aromatic',
  ginger: 'aromatic',
  'red chili': 'aromatic',
  tomato: 'aromatic',
  lemongrass: 'aromatic',
  'spring onion': 'aromatic',

  // Tier 5: seasonings and condiments.
  salt: 'seasoning',
  sugar: 'seasoning',
  'palm sugar': 'seasoning',
  vinegar: 'seasoning',
  'soy sauce': 'seasoning',
  'oyster sauce': 'seasoning',
  'fish sauce': 'seasoning',
  'chili sauce': 'seasoning',
  'tomato sauce': 'seasoning',
  'sesame oil': 'seasoning',
  'prepared mustard': 'seasoning',
  'sambal paste': 'seasoning',
  'shrimp paste': 'seasoning',
  lime: 'seasoning',
  orange: 'seasoning',

  // Tier 6: herbs, spices and garnishes.
  coriander: 'garnish',
  'curry powder': 'garnish',
  'turmeric powder': 'garnish',
  'white pepper': 'garnish',
  peanuts: 'garnish',
  'cashew nuts': 'garnish',
}

/**
 * Keyword heuristics for free-text names outside the catalogue. The order
 * matters: condiment words are checked first so "fish sauce" or "chili
 * paste" never classify as proteins, then fats and liquids, aromatics,
 * finishing accents, staples, and finally proteins.
 */
const HEURISTICS: Array<{ role: IngredientRole; pattern: RegExp }> = [
  {
    role: 'seasoning',
    pattern:
      /\b(sauce|paste|ketchup|mustard|mayo|mayonnaise|vinegar|salt|sugar|syrup|honey|tamarind|sambal|relish|dressing|marinade|stock cube|bouillon)\b/i,
  },
  {
    role: 'fat-liquid',
    pattern:
      /\b(oil|butter|ghee|margarine|milk|cream|cheese|yogurt|yoghurt|stock|broth|water|juice|lard|shortening)\b/i,
  },
  {
    role: 'aromatic',
    pattern:
      /\b(onion|garlic|shallot|scallion|ginger|galangal|lemongrass|lemon grass|chili|chilli|chile|tomato|celery|leek|spring onion|bay leaf)\b/i,
  },
  {
    role: 'garnish',
    pattern:
      /\b(coriander|cilantro|parsley|basil|mint|dill|thyme|rosemary|oregano|pandan|curry|turmeric|cinnamon|cumin|masala|pepper|paprika|spice|herb|nut|seed|sesame|flake|sprinkle|garnish)\b/i,
  },
  {
    role: 'staple',
    pattern:
      /\b(rice|noodle|spaghetti|pasta|macaroni|vermicelli|bread|bun|bap|roti|naan|tortilla|wrap|flour|oats|oat|couscous|quinoa|barley|potato|yam|taro|corn|pumpkin|squash|cabbage|spinach|broccoli|carrot|lettuce|kale|eggplant|aubergine|zucchini|cucumber|okra|sprout|peas|banana|plantain)\b/i,
  },
  {
    role: 'centerpiece',
    pattern:
      /\b(chicken|beef|pork|lamb|mutton|duck|turkey|fish|prawn|shrimp|squid|octopus|crab|lobster|sardine|tuna|mackerel|anchovy|salmon|tilapia|catfish|egg|eggs|tofu|tempeh|lentil|chickpea|mince|minced|liver|sausage|ham|bacon|meat|salted fish|salted egg)\b/i,
  },
]

/**
 * Classify one ingredient name deterministically. Catalogue names match
 * exactly (including aliases); other names fall through the keyword
 * heuristics; anything unplaceable returns "other".
 */
export function classifyIngredientRole(name: string): IngredientRoleOrOther {
  const trimmed = name.trim().toLowerCase()
  if (trimmed === '') {
    return 'other'
  }

  const meta = INGREDIENTS.find(
    (item) =>
      item.id === trimmed ||
      item.aliases.some((alias) => alias.toLowerCase() === trimmed),
  )
  if (meta && CATALOGUE_ROLES[meta.id]) {
    return CATALOGUE_ROLES[meta.id]
  }

  for (const heuristic of HEURISTICS) {
    if (heuristic.pattern.test(trimmed)) {
      return heuristic.role
    }
  }
  return 'other'
}

/**
 * Group ingredient names by hierarchy tier, tiers in cooking priority order
 * (centerpiece first) and names in their given order inside each tier.
 */
export function groupIngredientsByRole(
  names: string[],
): Array<{ role: IngredientRoleOrOther; label: string; names: string[] }> {
  const buckets = new Map<IngredientRoleOrOther, string[]>()
  for (const name of names) {
    const role = classifyIngredientRole(name)
    const bucket = buckets.get(role)
    if (bucket) {
      bucket.push(name)
    } else {
      buckets.set(role, [name])
    }
  }

  const groups: Array<{ role: IngredientRoleOrOther; label: string; names: string[] }> = []
  const push = (role: IngredientRoleOrOther): void => {
    const bucket = buckets.get(role)
    if (bucket && bucket.length > 0) {
      groups.push({ role, label: INGREDIENT_ROLE_LABELS[role], names: bucket })
    }
  }

  for (const role of INGREDIENT_ROLE_ORDER) {
    push(role)
  }
  push('other')
  return groups
}

/**
 * The user's centerpiece-eligible ingredients (tier 1 only), canonicalised:
 * names that resolve to the trusted catalogue return their canonical id
 * (matching the library's ingredient names), anything else returns the
 * trimmed lowercase raw name. Used by the fallback fill to prefer library
 * recipes whose centerpiece matches what the user actually has.
 */
export function findCenterpieceIngredients(names: string[]): string[] {
  const centerpieces: string[] = []
  for (const name of names) {
    if (classifyIngredientRole(name) !== 'centerpiece') {
      continue
    }
    const trimmed = name.trim().toLowerCase()
    const meta = INGREDIENTS.find(
      (item) => item.id === trimmed || item.aliases.some((alias) => alias.toLowerCase() === trimmed),
    )
    const canonical = meta ? meta.id : trimmed
    if (!centerpieces.includes(canonical)) {
      centerpieces.push(canonical)
    }
  }
  return centerpieces
}
