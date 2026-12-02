/**
 * Japanese-cuisine additions to the BiteWise fallback library.
 *
 * Hand-authored deterministic content — NEVER AI-generated. Every ingredient
 * references the trusted catalogue by canonical name, so allergens, nutrition
 * and cost are derived from reference data. Egg noodles stand in for udon —
 * the catalogue contains no other thick noodle.
 *
 * Labelling rules applied here (enforced by shared-fallback-recipes.test.ts):
 * - `vegetarian`/`vegan` tags never appear on recipes containing catalogue
 *   meat, fish or seafood ingredients.
 * - `halal` tagged recipes never use oyster sauce, shrimp paste or sambal
 *   paste (the catalogue marks all three as shellfish).
 */

import type { FallbackRecipe } from '../fallback-recipes'

export const JAPANESE_FALLBACK_RECIPES: FallbackRecipe[] = [
  {
    id: 'fallback-oyakodon',
    title: 'Chicken and Egg Rice Bowl (Oyakodon)',
    description:
      'The beloved parent-and-child bowl: chicken simmered in sweet soy broth, bound with softly set egg, over rice.',
    cuisine: 'japanese',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken thigh', quantity: 300, unit: 'g' },
      { name: 'egg', quantity: 3, unit: 'piece' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'soy sauce', quantity: 2, unit: 'tbsp' },
      { name: 'sugar', quantity: 1, unit: 'tbsp' },
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'spring onion', quantity: 1, unit: 'piece' },
    ],
    steps: [
      'Start the rice so it is ready when the topping is.',
      'Slice the onion thinly and cut the chicken into bite-sized pieces.',
      'Simmer the onion with the soy sauce, sugar and half a cup of water in a shallow pan for 5 minutes until translucent.',
      'Lay the chicken in the broth in a single layer and simmer for 4 minutes until cooked.',
      'Beat the eggs only roughly — streaks of white and yolk are the point — and pour over the chicken.',
      'Count to 20: the egg should set in ribbons but stay glossy on top.',
      'Slide the whole thing over hot rice and finish with spring onion.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    baseServings: 2,
  },
  {
    id: 'fallback-veggie-yakisoba',
    title: 'Vegetable Yakisoba',
    description:
      'Street-festival noodles: cabbage, carrot and beansprouts fried with springy noodles in a sweet-soy sauce.',
    cuisine: 'japanese',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'egg noodles', quantity: 250, unit: 'g' },
      { name: 'cabbage', quantity: 150, unit: 'g' },
      { name: 'carrot', quantity: 1, unit: 'piece' },
      { name: 'beansprouts', quantity: 80, unit: 'g' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'soy sauce', quantity: 2, unit: 'tbsp' },
      { name: 'sugar', quantity: 0.5, unit: 'tsp' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Boil the noodles for 2 minutes only, drain, and toss with a little oil.',
      'Shred the cabbage, julienne the carrot.',
      'Get the pan very hot and fry the garlic and chili for 20 seconds.',
      'Add the carrot and cabbage and stir-fry until the cabbage wilts but keeps bite.',
      'Add the noodles with the soy sauce and sugar and toss until every strand is coloured.',
      'Throw in the beansprouts at the end and serve straight from the pan.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 10,
    baseServings: 2,
  },
  {
    id: 'fallback-japanese-chicken-curry',
    title: 'Japanese-Style Chicken Curry',
    onePot: true,
    description:
      'Mild, thick, faintly sweet curry gravy over rice — the comforting taste of every Japanese home and station cafeteria.',
    cuisine: 'japanese',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken breast', quantity: 300, unit: 'g' },
      { name: 'potato', quantity: 2, unit: 'piece' },
      { name: 'carrot', quantity: 1, unit: 'piece' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'curry powder', quantity: 1.5, unit: 'tbsp' },
      { name: 'wheat flour', quantity: 2, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
      { name: 'sugar', quantity: 0.5, unit: 'tsp' },
      { name: 'water', quantity: 500, unit: 'ml' },
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
    ],
    steps: [
      'Cook the rice first.',
      'Dice the chicken, potato, carrot and onion into equal chunks.',
      'Fry the onion in oil until golden, then add the chicken and brown lightly.',
      'Stir in the curry powder and flour and fry for 1 minute — this makes the gravy taste cooked, not dusty.',
      'Add the water, potato and carrot with the sugar and simmer for 20 minutes until thick and glossy.',
      'The curry is right when a spoon leaves a trail on the bottom of the pot.',
      'Serve over rice, curry on one side, rice on the other.',
    ],
    prepTimeMinutes: 12,
    cookTimeMinutes: 25,
    baseServings: 2,
  },
  {
    id: 'fallback-teriyaki-chicken',
    title: 'Teriyaki Chicken',
    description:
      'Chicken glazed in a shiny soy-sugar sauce that needs no bottling — four pantry ingredients and a hot pan.',
    cuisine: 'japanese',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken breast', quantity: 300, unit: 'g' },
      { name: 'soy sauce', quantity: 3, unit: 'tbsp' },
      { name: 'sugar', quantity: 1.5, unit: 'tbsp' },
      { name: 'ginger', quantity: 10, unit: 'g' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
    ],
    steps: [
      'Cook the rice.',
      'Mix the soy sauce and sugar with 3 tablespoons of water and the grated ginger and garlic.',
      'Pan-fry the chicken in a dry non-stick pan, 4–5 minutes per side, until golden and cooked.',
      'Pour the sauce into the pan and let it bubble around the chicken.',
      'Turn the chicken in the glaze as it thickens — the sauce is ready when it coats the back of a spoon.',
      'Slice the chicken, pour over every last drop of glaze, and serve with rice.',
    ],
    prepTimeMinutes: 8,
    cookTimeMinutes: 15,
    baseServings: 2,
  },
  {
    id: 'fallback-tamagoyaki',
    title: 'Sweet Rolled Omelette (Tamagoyaki)',
    description:
      'Japan\u2019s layered rolled omelette: thin sheets of sweet egg cooked and folded into a golden log. Bento royalty.',
    cuisine: 'japanese',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'egg', quantity: 4, unit: 'piece' },
      { name: 'sugar', quantity: 2, unit: 'tsp' },
      { name: 'soy sauce', quantity: 1, unit: 'tsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tsp' },
    ],
    steps: [
      'Beat the eggs with the sugar and soy sauce until completely smooth — no streaks.',
      'Heat a lightly oiled pan over medium-low heat.',
      'Pour in a thin layer of egg and tilt to cover the pan.',
      'When it is barely set, roll it to one side of the pan with a spatula.',
      'Oil the empty space, pour another thin layer, and roll the first roll up inside it.',
      'Repeat until all the egg is used, then brown the log lightly on all sides.',
      'Rest for a minute, then slice into thick coins.',
    ],
    prepTimeMinutes: 8,
    cookTimeMinutes: 10,
    baseServings: 2,
  },
  {
    id: 'fallback-tuna-rice-bowl',
    title: 'Canned Tuna Rice Bowl (Seafood Don)',
    description:
      'Pantry tuna fluffed with sweet onion over hot rice, glossed with soy — a two-minute topping that eats like a meal.',
    cuisine: 'japanese',
    dietTags: ['balanced', 'budget', 'high_protein'],
    ingredients: [
      { name: 'canned tuna', quantity: 150, unit: 'g' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'soy sauce', quantity: 1.5, unit: 'tbsp' },
      { name: 'sugar', quantity: 0.5, unit: 'tsp' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'spring onion', quantity: 1, unit: 'piece' },
    ],
    steps: [
      'Cook the rice.',
      'Simmer the sliced onion with the soy sauce, sugar and half a cup of water for 5 minutes until sweet and soft.',
      'Drain the tuna and fold it into the pan for 1 minute to soak up the broth.',
      'Beat the eggs, pour over, and let them set in soft ribbons like oyakodon.',
      'Pile onto hot rice and finish with spring onion.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    baseServings: 2,
  },
  {
    id: 'fallback-soy-glazed-eggplant',
    title: 'Soy-Glazed Eggplant (Nasu Dengaku Style)',
    description:
      'Rich miso-style glaze made from soy and palm sugar on creamy roasted eggplant halves. A vegan dish with umami to spare.',
    cuisine: 'japanese',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'eggplant', quantity: 350, unit: 'g' },
      { name: 'soy sauce', quantity: 2, unit: 'tbsp' },
      { name: 'palm sugar', quantity: 1, unit: 'tbsp' },
      { name: 'sesame oil', quantity: 0.5, unit: 'tsp' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
    ],
    steps: [
      'Halve the eggplants and score the cut faces in a crosshatch pattern.',
      'Grill or pan-fry cut-side down until the flesh is completely soft and browned, about 10 minutes.',
      'Warm the soy sauce, palm sugar, sesame oil, minced garlic and chili in a small pan until it forms a thick glaze.',
      'Brush the glaze generously over the cut faces.',
      'Return to the heat for 1 minute so the glaze caramelises and chars slightly at the edges.',
      'Serve warm, sprinkled with sliced chili.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    baseServings: 2,
  },
  {
    id: 'fallback-udon-style-noodle-soup',
    title: 'Udon-Style Noodle Soup with Egg',
    description:
      'Thick noodles in a clear ginger-soy broth with bok choy and a softly poached egg — gentle, restorative, ten minutes.',
    cuisine: 'japanese',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'egg noodles', quantity: 200, unit: 'g' },
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'bok choy', quantity: 150, unit: 'g' },
      { name: 'spring onion', quantity: 2, unit: 'piece' },
      { name: 'ginger', quantity: 10, unit: 'g' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'white pepper', quantity: 0.25, unit: 'tsp' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
      { name: 'water', quantity: 700, unit: 'ml' },
    ],
    steps: [
      'Simmer the sliced ginger in the water with the salt for 5 minutes.',
      'Boil the noodles until plump and bouncy, then drain and divide between two deep bowls.',
      'Poach the egg in the simmering broth for 5 minutes for a soft yolk, then lift out.',
      'Wilt the bok choy in the broth for 1 minute.',
      'Season the broth with soy sauce and white pepper, and pour over the noodles.',
      'Crown each bowl with the egg, bok choy and spring onion.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 15,
    baseServings: 2,
  },
  {
    id: 'fallback-chicken-katsu-bowl',
    title: 'Crispy Chicken Katsu Bowl',
    description:
      'Panko-free but golden: flour-and-egg crusted chicken cutlet sliced over rice with shredded cabbage and chili sauce.',
    cuisine: 'japanese',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken breast', quantity: 300, unit: 'g' },
      { name: 'wheat flour', quantity: 4, unit: 'tbsp' },
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'cabbage', quantity: 100, unit: 'g' },
      { name: 'chili sauce', quantity: 2, unit: 'tbsp' },
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'cooking oil', quantity: 3, unit: 'tbsp' },
    ],
    steps: [
      'Cook the rice.',
      'Butterfly the chicken breasts into thin cutlets and season with salt.',
      'Beat the egg; spread the flour on a plate.',
      'Dredge each cutlet in flour, then egg, then flour again for a craggy crust.',
      'Shallow-fry for 3–4 minutes per side until deep gold and crisp; drain well.',
      'Slice the katsu into strips and fan it over rice with shredded cabbage and chili sauce drizzled on top.',
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 12,
    baseServings: 2,
  },
]
