/**
 * Malaysian-cuisine additions to the BiteWise fallback library.
 *
 * Hand-authored deterministic content — NEVER AI-generated. Every ingredient
 * references the trusted catalogue by canonical name, so allergens, nutrition
 * and cost are derived from reference data.
 *
 * Labelling rules applied here (enforced by shared-fallback-recipes.test.ts):
 * - `vegetarian`/`vegan` tags never appear on recipes containing catalogue
 *   meat, fish or seafood ingredients.
 * - `halal` tagged recipes never use oyster sauce, shrimp paste or sambal
 *   paste (the catalogue marks all three as shellfish).
 */

import type { FallbackRecipe } from '../fallback-recipes'

export const MALAYSIAN_FALLBACK_RECIPES: FallbackRecipe[] = [
  {
    id: 'fallback-char-kway-teow-egg-chicken',
    title: 'Char Kway Teow with Egg and Chicken',
    description:
      'Smoky wok-fried flat rice noodles with egg, chicken and beansprouts — hawker-style without the queue.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'rice noodles', quantity: 250, unit: 'g' },
      { name: 'chicken breast', quantity: 200, unit: 'g' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'soy sauce', quantity: 2, unit: 'tbsp' },
      { name: 'chili sauce', quantity: 1, unit: 'tbsp' },
      { name: 'beansprouts', quantity: 100, unit: 'g' },
      { name: 'spring onion', quantity: 2, unit: 'piece' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Soak the rice noodles in warm water until pliable, then drain well.',
      'Slice the chicken thinly.',
      'Get the pan screaming hot — the smoky flavour of char kway teow comes from heat.',
      'Fry the garlic and chicken in oil for 2 minutes, pushing everything constantly.',
      'Add the noodles with the soy and chili sauces and toss for 2 minutes.',
      'Push the noodles aside, crack the eggs into the space and scramble briefly before folding through.',
      'Finish with beansprouts and spring onion — they should stay crunchy — and plate immediately.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 8,
    baseServings: 2,
  },
  {
    id: 'fallback-chicken-beehoon-soup',
    title: 'Chicken Beehoon Soup',
    description:
      'A restorative bowl of silky rice noodles in clear gingery chicken broth with bok choy — gentle food for any hour.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'rice noodles', quantity: 150, unit: 'g' },
      { name: 'chicken breast', quantity: 200, unit: 'g' },
      { name: 'bok choy', quantity: 150, unit: 'g' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'ginger', quantity: 10, unit: 'g' },
      { name: 'spring onion', quantity: 2, unit: 'piece' },
      { name: 'white pepper', quantity: 0.5, unit: 'tsp' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
      { name: 'water', quantity: 700, unit: 'ml' },
    ],
    steps: [
      'Bring the water to a boil with the sliced ginger, smashed garlic and a pinch of salt.',
      'Poach the whole chicken breasts in the broth for 12 minutes, then lift out and slice.',
      'Soak the rice noodles in hot water for 3 minutes until soft, then drain.',
      'Wash and halve the bok choy.',
      'Divide the noodles and bok choy between bowls, pour over the steaming broth and top with the chicken slices.',
      'Finish with white pepper and spring onion.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    baseServings: 2,
  },
  {
    id: 'fallback-beehoon-goreng',
    title: 'Vegan Fried Beehoon',
    description:
      'Everywhere-food in Malaysia: thin rice noodles fried with cabbage, carrot and beansprouts. Simple, vegan, satisfying.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'rice noodles', quantity: 200, unit: 'g' },
      { name: 'cabbage', quantity: 100, unit: 'g' },
      { name: 'carrot', quantity: 1, unit: 'piece' },
      { name: 'beansprouts', quantity: 80, unit: 'g' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'soy sauce', quantity: 1.5, unit: 'tbsp' },
      { name: 'tomato sauce', quantity: 1, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Soak the rice noodles in warm water until pliable, then drain thoroughly.',
      'Shred the cabbage and julienne the carrot.',
      'Fry the garlic in oil until fragrant, then add the carrot and cabbage and stir-fry for 2 minutes.',
      'Add the noodles with the soy and tomato sauces and toss until evenly coloured.',
      'Throw in the beansprouts at the very end and toss for 30 seconds so they keep their snap.',
      'Serve hot, ideally with sliced chili on the side.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 8,
    baseServings: 2,
  },
  {
    id: 'fallback-nasi-lemak-simple',
    title: 'Simple Nasi Lemak',
    description:
      'The national plate: coconut rice, fried egg, crispy anchovies and peanuts with chili sauce and cool cucumber.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'coconut milk', quantity: 100, unit: 'ml' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'dried anchovies', quantity: 40, unit: 'g' },
      { name: 'peanuts', quantity: 30, unit: 'g' },
      { name: 'cucumber', quantity: 0.5, unit: 'piece' },
      { name: 'chili sauce', quantity: 2, unit: 'tbsp' },
      { name: 'salt', quantity: 0.25, unit: 'tsp' },
    ],
    steps: [
      'Cook the rice with the coconut milk, a pinch of salt and water to the usual level.',
      'While the rice steams, fry the dried anchovies in a little oil until crisp, then drain.',
      'Fry the peanuts in the same oil for 1–2 minutes until lightly golden.',
      'Fry the eggs sunny-side up until the edges are crisp.',
      'Fluff the coconut rice and plate with the egg, anchovies, peanuts, chili sauce and sliced cucumber.',
      'Everything should be arranged in small piles around the rice — that is what makes it nasi lemak.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 25,
    baseServings: 2,
  },
  {
    id: 'fallback-sambal-udang',
    title: 'Prawn Sambal',
    description:
      'Prawns tossed through a sticky, sweet-hot sambal with a squeeze of lime. Fifteen minutes of effort, maximum reward.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget', 'high_protein'],
    ingredients: [
      { name: 'prawns', quantity: 300, unit: 'g' },
      { name: 'sambal paste', quantity: 2, unit: 'tbsp' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'palm sugar', quantity: 0.5, unit: 'tbsp' },
      { name: 'lime', quantity: 0.5, unit: 'piece' },
      { name: 'cooking oil', quantity: 1.5, unit: 'tbsp' },
    ],
    steps: [
      'Peel the prawns, leaving the tails on, and pat dry.',
      'Fry the sliced onion and garlic in oil until soft and just browning.',
      'Add the sambal paste and palm sugar and fry for 2 minutes until the oil turns red.',
      'Tip in the prawns and toss for 3–4 minutes until they curl and turn opaque.',
      'Squeeze over the lime, toss once and take off the heat immediately — prawns toughen fast.',
      'Serve with rice, mopping up the sambal.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 10,
    baseServings: 2,
  },
  {
    id: 'fallback-ayam-masak-kicap',
    title: 'Soy Sauce Chicken (Ayam Masak Kicap)',
    description:
      'Chicken braised in sweet dark soy with ginger and palm sugar — glossy, sticky and endlessly good with rice.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken thigh', quantity: 400, unit: 'g' },
      { name: 'soy sauce', quantity: 2.5, unit: 'tbsp' },
      { name: 'palm sugar', quantity: 1.5, unit: 'tbsp' },
      { name: 'garlic', quantity: 4, unit: 'clove' },
      { name: 'ginger', quantity: 10, unit: 'g' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Cut the chicken thighs into chunks and slice the ginger into matchsticks.',
      'Brown the chicken in oil for 3–4 minutes.',
      'Add the garlic, ginger and sliced onion and fry until the onion is soft.',
      'Pour in the soy sauce with the palm sugar and half a cup of water.',
      'Cover and simmer for 15 minutes, then uncover and reduce until the sauce glazes the chicken.',
      'The dish is ready when you can drag a spoon through the sauce and it stays parted.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 25,
    baseServings: 2,
  },
  {
    id: 'fallback-maggi-goreng-mamak',
    title: 'Maggi Goreng Mamak Style',
    description:
      'The famous mamak-stall fried instant noodles: springy noodles tossed with egg, cabbage and a sweet-spicy sauce.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'instant noodles', quantity: 2, unit: 'piece' },
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'cabbage', quantity: 80, unit: 'g' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'tomato sauce', quantity: 1, unit: 'tbsp' },
      { name: 'chili sauce', quantity: 1, unit: 'tbsp' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Boil the instant noodles for barely 2 minutes — they will keep cooking in the wok — and drain.',
      'Toss the noodles immediately with a splash of oil so they do not clump.',
      'Fry the garlic and onion until fragrant, then add the shredded cabbage and stir-fry for a minute.',
      'Push the vegetables aside, crack in the egg and scramble.',
      'Add the noodles with both sauces and the soy, and toss everything over high heat for 2 minutes.',
      'Serve straight from the wok while the noodles are still springy.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 8,
    baseServings: 2,
  },
  {
    id: 'fallback-roti-telur-bowl',
    title: 'Roti Canai with Egg Curry Dip',
    description:
      'Flaky pan-frozen roti canai with a quick turmeric egg curry for dipping — the breakfast of champions at home.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget', 'vegetarian', 'halal'],
    ingredients: [
      { name: 'frozen roti canai', quantity: 2, unit: 'piece' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'curry powder', quantity: 1, unit: 'tsp' },
      { name: 'turmeric powder', quantity: 0.25, unit: 'tsp' },
      { name: 'water', quantity: 200, unit: 'ml' },
      { name: 'salt', quantity: 0.25, unit: 'tsp' },
    ],
    steps: [
      'Pan-fry the frozen roti canai in a dry pan over medium heat, 2–3 minutes per side, until golden and flaky.',
      'Meanwhile, boil the eggs for 8 minutes, then peel and quarter.',
      'Fry the sliced onion with the curry powder and turmeric for 2 minutes.',
      'Pour in the water and simmer for 5 minutes until slightly thickened.',
      'Slide in the egg quarters and warm through for a minute.',
      'Serve the curry in a bowl beside the roti for tearing and dipping.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    baseServings: 2,
  },
]
