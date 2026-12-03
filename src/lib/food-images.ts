/**
 * Registry of real food photography for BiteWise app pages.
 *
 * All files live in `public/images/food/` and are genuine photographs
 * (Pexels, plus two Wikimedia Commons files; see the CREDITS.md file next to
 * them). They are representative of the dish type named by a recipe - never
 * AI-generated and never presented as a photograph of the user's own cooking.
 */
const FOOD_IMAGES = {
  nasiLemak: '/images/food/nasi-lemak.jpg',
  nasiAyam: '/images/food/nasi-ayam.jpg',
  nasiGoreng: '/images/food/nasi-goreng.jpg',
  meeGoreng: '/images/food/mee-goreng.jpg',
  maggiGoreng: '/images/food/maggi-goreng.jpg',
  sardine: '/images/food/sambal-sardin.jpg',
  ayamMasakMerah: '/images/food/ayam-masak-merah.jpg',
  ayamKicap: '/images/food/ayam-kicap.jpg',
  ayamGoreng: '/images/food/nasi-ayam-goreng.jpg',
  rotiCanai: '/images/food/roti-canai.jpg',
  kariAyam: '/images/food/kari-ayam.jpg',
  sayurGoreng: '/images/food/sayur-goreng.jpg',
  sayurLodeh: '/images/food/sayur-lodeh.jpg',
  telurDadar: '/images/food/telur-dadar.jpg',
  meeSoup: '/images/food/mee-soup.jpg',
  tahu: '/images/food/tahu.jpg',
  meehoon: '/images/food/meehoon.jpg',
  table: '/images/food/food-table.jpg',
} as const

type FoodImageKey = keyof typeof FOOD_IMAGES

/**
 * Keyword matchers, checked in order. The first matching rule wins, so the
 * most specific dishes are listed first and generic terms last.
 */
const MATCHERS: ReadonlyArray<readonly [RegExp, FoodImageKey]> = [
  [/nasi\s*lemak/i, 'nasiLemak'],
  [/(nasi\s*ayam|chicken\s+rice|hainanese)/i, 'nasiAyam'],
  [/(nasi\s*goreng|fried\s+rice|kampung)/i, 'nasiGoreng'],
  [/(maggi|instant\s*nood)/i, 'maggiGoreng'],
  [/(sardin|sardine)/i, 'sardine'],
  [/masak\s*merah/i, 'ayamMasakMerah'],
  [/(kicap|soy[-\s]?sauce\s*(chicken|glaz)?)/i, 'ayamKicap'],
  [/(ayam\s*(goreng|kunyit|berempah)|fried\s+chicken)/i, 'ayamGoreng'],
  [/(roti|canai|paratha|naan)/i, 'rotiCanai'],
  [/lodeh/i, 'sayurLodeh'],
  [/(curry|kari|rendang|gulai|masak\s*lemak|asam\s*pedas)/i, 'kariAyam'],
  [/(mee\s*goreng|mi\s*goreng|mamak|fried\s*nood|kway\s*teow|char\s*kway|fried\s*kuey)/i, 'meeGoreng'],
  [/(soup|sup\b|broth|mee\s*sup|mee\s*soup)/i, 'meeSoup'],
  [/(bee\s*hoon|mee\s*hoon|meehoon|bihun|vermicelli)/i, 'meehoon'],
  [/(tahu|tofu|tempeh?)/i, 'tahu'],
  [/(\btelur|\begg|omelette|omelet)/i, 'telurDadar'],
  [/(sayur|vegetable|veggie|kangkung|spinach|broccoli|salad|stir[-\s]?fry|sambal\s+sayur)/i, 'sayurGoreng'],
]

/** The generic dish photograph used when nothing matches. */
export const GENERIC_FOOD_IMAGE = FOOD_IMAGES.table

/**
 * Deterministic dish photography for a recipe (or meal/plan) name.
 * Falls back to a real Malaysian dish photograph when the name does not
 * match any known dish family.
 */
export function foodImageForRecipe(name: string | null | undefined): string {
  const value = name ?? ''
  for (const [pattern, key] of MATCHERS) {
    if (pattern.test(value)) return FOOD_IMAGES[key]
  }
  return GENERIC_FOOD_IMAGE
}
