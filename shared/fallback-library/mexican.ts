/**
 * Mexican-cuisine additions to the BiteWise fallback library.
 *
 * Hand-authored deterministic content — NEVER AI-generated. Every ingredient
 * references the trusted catalogue by canonical name, so allergens, nutrition
 * and cost are derived from reference data. Simple flour tortillas are made
 * from wheat flour and water where needed — the catalogue has none ready-made.
 *
 * Labelling rules applied here (enforced by shared-fallback-recipes.test.ts):
 * - `vegetarian`/`vegan` tags never appear on recipes containing catalogue
 *   meat, fish or seafood ingredients.
 */

import type { FallbackRecipe } from '../fallback-recipes'

export const MEXICAN_FALLBACK_RECIPES: FallbackRecipe[] = [
  {
    id: 'fallback-chicken-fajita-rice-bowl',
    title: 'Chicken Fajita Rice Bowl',
    description:
      'Chili-and-lime chicken with charred onions and peppers over rice — deconstructed fajitas without the tortillas.',
    cuisine: 'mexican',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken breast', quantity: 300, unit: 'g' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'tomato', quantity: 2, unit: 'piece' },
      { name: 'lime', quantity: 0.5, unit: 'piece' },
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Cook the rice while you prepare everything else.',
      'Slice the chicken into strips and toss with the minced garlic, a squeeze of lime and a pinch of salt.',
      'Slice the onion into thick wedges and the chilies into strips.',
      'Get the pan very hot and sear the chicken for 3 minutes without moving it, then toss once more until cooked.',
      'Add the onion and chili and let them char in spots — the black bits are the flavour.',
      'Stir in the chopped tomatoes for a final minute.',
      'Pile everything over rice with the remaining lime squeezed on top.',
    ],
    prepTimeMinutes: 12,
    cookTimeMinutes: 12,
    baseServings: 2,
  },
  {
    id: 'fallback-bean-rice-bowl',
    title: 'Chickpea and Rice Mexican Bowl',
    description:
      'A vegan burrito bowl: lime-dressed rice with warm spiced chickpeas, tomato and coriander. Cheap protein, big flavour.',
    cuisine: 'mexican',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'chickpeas', quantity: 300, unit: 'g' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'tomato', quantity: 1, unit: 'piece' },
      { name: 'lime', quantity: 0.5, unit: 'piece' },
      { name: 'coriander', quantity: 10, unit: 'g' },
      { name: 'cooking oil', quantity: 1.5, unit: 'tbsp' },
    ],
    steps: [
      'Cook the rice, then dress it with a squeeze of lime while still warm.',
      'Fry the sliced onion and chili in oil until the edges brown.',
      'Add the chickpeas with a pinch of salt and toss for 3 minutes until they crackle slightly.',
      'Fold in the chopped tomato and warm through for a minute.',
      'Pile the chickpeas over the rice.',
      'Finish with coriander and the last of the lime.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    baseServings: 2,
  },
  {
    id: 'fallback-beef-taco-skillet',
    title: 'Beef Taco Skillet with Homemade Tortillas',
    description:
      'Spiced beef simmered with tomato in one pan, served over quick griddled flour tortillas with cheese and cabbage.',
    cuisine: 'mexican',
    dietTags: ['balanced', 'budget', 'high_protein'],
    ingredients: [
      { name: 'beef', quantity: 300, unit: 'g' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'tomato', quantity: 2, unit: 'piece' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'cabbage', quantity: 100, unit: 'g' },
      { name: 'cheddar cheese', quantity: 60, unit: 'g' },
      { name: 'lime', quantity: 0.5, unit: 'piece' },
      { name: 'wheat flour', quantity: 3, unit: 'tbsp' },
      { name: 'water', quantity: 100, unit: 'ml' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Mix the flour with a pinch of salt and enough water to make a soft dough; rest it for 10 minutes.',
      'Divide into four balls and roll or press each into a thin circle.',
      'Griddle the tortillas in a dry hot pan for about 40 seconds per side until they puff lightly; keep warm.',
      'Brown the minced beef in a pan, breaking it up as it cooks.',
      'Add the onion, chilies and chopped tomatoes and simmer for 10 minutes until thick.',
      'Shred the cabbage and grate the cheese.',
      'Serve the beef in the warm tortillas with cabbage, cheese and lime.',
    ],
    prepTimeMinutes: 20,
    cookTimeMinutes: 20,
    baseServings: 2,
  },
  {
    id: 'fallback-cheese-bean-quesadilla',
    title: 'Cheese and Bean Quesadillas',
    description:
      'Crisp griddled tortillas molten with cheese and mashed spiced chickpeas — the after-school classic grown up.',
    cuisine: 'mexican',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'wheat flour', quantity: 3, unit: 'tbsp' },
      { name: 'cheddar cheese', quantity: 100, unit: 'g' },
      { name: 'chickpeas', quantity: 150, unit: 'g' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'water', quantity: 100, unit: 'ml' },
      { name: 'salt', quantity: 0.25, unit: 'tsp' },
      { name: 'cooking oil', quantity: 1, unit: 'tbsp' },
    ],
    steps: [
      'Make a soft dough with the flour, salt and water and rest for 10 minutes.',
      'Roll into two thin rounds.',
      'Mash the chickpeas with the fried onion, chili and a pinch of salt.',
      'Heat a dry pan and griddle one tortilla for 30 seconds.',
      'Flip it, spread half with the bean mash and cheese, fold over, and press gently until the cheese melts.',
      'Repeat with the second tortilla and slice into wedges to serve.',
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 10,
    baseServings: 2,
  },
  {
    id: 'fallback-mexican-rice',
    title: 'Mexican Red Rice',
    description:
      'Rice toasted in oil then simmered with tomato, onion and chili — fluffy, faintly smoky, the perfect side that steals the show.',
    cuisine: 'mexican',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'tomato', quantity: 2, unit: 'piece' },
      { name: 'tomato sauce', quantity: 2, unit: 'tbsp' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'carrot', quantity: 1, unit: 'piece' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
      { name: 'water', quantity: 400, unit: 'ml' },
    ],
    steps: [
      'Blend the tomatoes with the tomato sauce and half the water until smooth.',
      'Fry the dry rice in oil over medium heat, stirring, until it turns opaque and smells nutty.',
      'Add the onion, garlic and chili and fry for 2 minutes.',
      'Pour in the tomato liquid with the carrot coins and a good pinch of salt.',
      'Cover, turn the heat to the lowest setting and cook for 15 minutes without peeking.',
      'Rest off the heat for 5 minutes, then fluff with a fork.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 20,
    baseServings: 2,
  },
  {
    id: 'fallback-loaded-nacho-plate',
    title: 'Loaded Nacho Plate',
    description:
      'Crisp fried tortilla wedges buried under warm chili beans and melted cheese — a whole plate of party for two.',
    cuisine: 'mexican',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'wheat flour', quantity: 4, unit: 'tbsp' },
      { name: 'cheddar cheese', quantity: 80, unit: 'g' },
      { name: 'chickpeas', quantity: 200, unit: 'g' },
      { name: 'tomato', quantity: 1, unit: 'piece' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'onion', quantity: 0.25, unit: 'piece' },
      { name: 'lime', quantity: 0.25, unit: 'piece' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
      { name: 'cooking oil', quantity: 3, unit: 'tbsp' },
    ],
    steps: [
      'Mix the flour and salt with water to a soft dough and rest 10 minutes.',
      'Roll thin, cut into wedges, and shallow-fry until crisp and golden; drain.',
      'Simmer the chickpeas with the onion, chili and a splash of water for 8 minutes, mashing roughly into chili beans.',
      'Spread the warm chips over a plate.',
      'Spoon the beans over and scatter with grated cheese.',
      'Finish with chopped tomato, a squeeze of lime, and eat immediately before anything softens.',
    ],
    prepTimeMinutes: 20,
    cookTimeMinutes: 15,
    baseServings: 2,
  },
  {
    id: 'fallback-breakfast-egg-burrito',
    title: 'Breakfast Egg Burrito',
    description:
      'Soft scrambled eggs with tomato and chili wrapped in a warm flour tortilla with cheese — morning fuel in ten minutes.',
    cuisine: 'mexican',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'egg', quantity: 3, unit: 'piece' },
      { name: 'cheddar cheese', quantity: 50, unit: 'g' },
      { name: 'tomato', quantity: 1, unit: 'piece' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'onion', quantity: 0.25, unit: 'piece' },
      { name: 'wheat flour', quantity: 3, unit: 'tbsp' },
      { name: 'water', quantity: 100, unit: 'ml' },
      { name: 'salt', quantity: 0.25, unit: 'tsp' },
    ],
    steps: [
      'Make a soft tortilla dough with the flour, salt and water; rest 10 minutes while you prep the filling.',
      'Roll into two thin rounds and griddle about 40 seconds per side; keep warm.',
      'Fry the onion and chili in a little oil until soft, then add the chopped tomato for 2 minutes.',
      'Beat the eggs with salt and pour in, stirring gently over low heat until just set — they keep cooking off the heat.',
      'Pile the eggs onto the tortillas with the grated cheese.',
      'Fold in the sides, roll up tight, and halve on the diagonal.',
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 10,
    baseServings: 2,
  },
]
