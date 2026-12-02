/**
 * Italian-cuisine additions to the BiteWise fallback library.
 *
 * Hand-authored deterministic content — NEVER AI-generated. Every ingredient
 * references the trusted catalogue by canonical name, so allergens, nutrition
 * and cost are derived from reference data. Egg noodles stand in for dried
 * spaghetti — the catalogue contains no other long pasta.
 *
 * Labelling rules applied here (enforced by shared-fallback-recipes.test.ts):
 * - `vegetarian`/`vegan` tags never appear on recipes containing catalogue
 *   meat, fish or seafood ingredients.
 */

import type { FallbackRecipe } from '../fallback-recipes'

export const ITALIAN_FALLBACK_RECIPES: FallbackRecipe[] = [
  {
    id: 'fallback-aglio-e-olio-noodles',
    title: 'Garlic and Chili Noodles (Aglio e Olio)',
    description:
      'The five-ingredient Roman classic: noodles, garlic, chili and oil, emulsified into a glossy sauce. Cheaper than the pan.',
    cuisine: 'italian',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'egg noodles', quantity: 250, unit: 'g' },
      { name: 'garlic', quantity: 6, unit: 'clove' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'cooking oil', quantity: 3, unit: 'tbsp' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
      { name: 'white pepper', quantity: 0.25, unit: 'tsp' },
    ],
    steps: [
      'Boil the noodles in well-salted water until just short of done, reserving a cup of the water.',
      'Meanwhile slice the garlic as thinly as you can and slice the chilies.',
      'Warm the oil in a wide pan over low heat with the garlic and chilies — it should barely bubble, never sizzle hard, until the garlic turns pale gold.',
      'Add the drained noodles to the pan with a splash of the reserved water.',
      'Toss vigorously over low heat — the starch and oil will emulsify into a creamy sauce that clings to the strands.',
      'Season with white pepper and serve immediately; the sauce waits for no one.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    baseServings: 2,
  },
  {
    id: 'fallback-simple-tomato-pasta',
    title: 'Simple Tomato Pasta',
    description:
      'Soft onions, sweet tinned-style tomato sauce and a pinch of sugar — the honest red sauce that every budget cook masters first.',
    cuisine: 'italian',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'egg noodles', quantity: 250, unit: 'g' },
      { name: 'tomato', quantity: 3, unit: 'piece' },
      { name: 'tomato sauce', quantity: 4, unit: 'tbsp' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'sugar', quantity: 0.5, unit: 'tsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Boil the noodles in salted water until al dente.',
      'Fry the sliced onion in oil for 5 minutes until soft and sweet.',
      'Add the garlic and fry for 30 seconds.',
      'Tip in the chopped tomatoes and tomato sauce with the sugar and a pinch of salt.',
      'Simmer for 10 minutes, crushing the tomatoes with your spoon, until thick.',
      'Toss the drained noodles through the sauce with a splash of pasta water and serve.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 15,
    baseServings: 2,
  },
  {
    id: 'fallback-chicken-tomato-pasta',
    title: 'Chicken and Tomato Pasta',
    description:
      'Seared chicken strips folded through a quick garlicky tomato sauce — dinner from one pan in twenty minutes.',
    cuisine: 'italian',
    dietTags: ['balanced', 'budget', 'high_protein'],
    ingredients: [
      { name: 'egg noodles', quantity: 250, unit: 'g' },
      { name: 'chicken breast', quantity: 250, unit: 'g' },
      { name: 'tomato', quantity: 2, unit: 'piece' },
      { name: 'tomato sauce', quantity: 3, unit: 'tbsp' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Slice the chicken breast into strips.',
      'Sear the chicken in hot oil until golden and cooked through, then set aside.',
      'Fry the onion and garlic in the same pan until soft.',
      'Add the chopped tomatoes and tomato sauce and simmer for 8 minutes.',
      'Cook the noodles in salted water until al dente and drain.',
      'Return the chicken to the sauce, fold in the noodles, and serve.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    baseServings: 2,
  },
  {
    id: 'fallback-pizza-toast',
    title: 'Pizza Toast',
    description:
      'All the joy of pizza in four minutes: toast, tomato sauce and melted cheese, blistered under a hot pan lid.',
    cuisine: 'italian',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'bread', quantity: 4, unit: 'slice' },
      { name: 'tomato sauce', quantity: 3, unit: 'tbsp' },
      { name: 'cheddar cheese', quantity: 60, unit: 'g' },
      { name: 'tomato', quantity: 1, unit: 'piece' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
    ],
    steps: [
      'Toast the bread lightly so it will not go soggy.',
      'Spread each slice with tomato sauce right to the edges.',
      'Scatter over the sliced tomato and grated cheddar.',
      'Add thin rings of chili if you like heat.',
      'Cover the pan with a lid over low heat and slide the toasts in for 3–4 minutes until the cheese melts and bubbles.',
      'Eat hot, cut in triangles for the full pizza effect.',
    ],
    prepTimeMinutes: 3,
    cookTimeMinutes: 7,
    baseServings: 2,
  },
  {
    id: 'fallback-minestrone-soup',
    title: 'Chickpea Minestrone',
    description:
      'A thick, hearty vegetable soup with chickpeas and tomato — vegan, cheap, and better on day two.',
    cuisine: 'italian',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'tomato', quantity: 2, unit: 'piece' },
      { name: 'carrot', quantity: 1, unit: 'piece' },
      { name: 'cabbage', quantity: 100, unit: 'g' },
      { name: 'potato', quantity: 1, unit: 'piece' },
      { name: 'chickpeas', quantity: 200, unit: 'g' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'tomato sauce', quantity: 2, unit: 'tbsp' },
      { name: 'water', quantity: 800, unit: 'ml' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Dice the onion, carrot, potato and tomato, and shred the cabbage.',
      'Fry the onion and garlic in a little oil until soft.',
      'Add the carrot and potato and stir for 2 minutes.',
      'Pour in the water with the tomatoes, tomato sauce and salt, and simmer for 15 minutes.',
      'Add the chickpeas and cabbage and cook for 10 minutes more, until everything is tender.',
      'Taste, adjust the salt, and serve — with bread if you have it.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 25,
    baseServings: 2,
  },
  {
    id: 'fallback-pea-risotto',
    title: 'Pea Risotto',
    description:
      'Creamy stovetop rice with sweet green peas and a final handful of cheese — constant stirring, big reward.',
    cuisine: 'italian',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'green peas', quantity: 200, unit: 'g' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'butter', quantity: 2, unit: 'tbsp' },
      { name: 'cheddar cheese', quantity: 40, unit: 'g' },
      { name: 'water', quantity: 700, unit: 'ml' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Fry the finely diced onion and garlic in half the butter until translucent.',
      'Add the rice and toast it for 2 minutes, stirring, until the grains look pearly at the tips.',
      'Pour in a ladle of hot water and stir until it is absorbed; keep adding water a ladle at a time.',
      'After 12 minutes, stir in the peas.',
      'Continue until the rice is creamy but still has a slight bite, about 18 minutes total.',
      'Beat in the remaining butter and the cheese off the heat — this is what makes it glossy.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 20,
    baseServings: 2,
  },
  {
    id: 'fallback-eggplant-parmesan-stacks',
    title: 'Baked Eggplant Parmesan Stacks',
    description:
      'Battered eggplant slices layered with tomato sauce and melted cheese — a lighter, faster parmigiana.',
    cuisine: 'italian',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'eggplant', quantity: 400, unit: 'g' },
      { name: 'tomato sauce', quantity: 6, unit: 'tbsp' },
      { name: 'cheddar cheese', quantity: 100, unit: 'g' },
      { name: 'wheat flour', quantity: 4, unit: 'tbsp' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'cooking oil', quantity: 3, unit: 'tbsp' },
    ],
    steps: [
      'Slice the eggplant into 1 cm rounds and salt for 10 minutes, then pat dry.',
      'Beat the eggs; spread the flour on a plate.',
      'Dip each slice in flour, then egg, then fry until golden on both sides.',
      'Warm the tomato sauce with the minced garlic.',
      'In a baking dish, layer eggplant, sauce and grated cheese; repeat twice more.',
      'Bake at 180°C for 15 minutes until the cheese is melted and bubbling.',
    ],
    prepTimeMinutes: 20,
    cookTimeMinutes: 25,
    baseServings: 2,
  },
  {
    id: 'fallback-meatballs-tomato-pasta',
    title: 'Spaghetti and Meatballs',
    description:
      'Hand-rolled beef meatballs in tomato sauce over noodles — Sunday-dinner energy for a weekday budget.',
    cuisine: 'italian',
    dietTags: ['balanced', 'budget', 'high_protein'],
    ingredients: [
      { name: 'beef', quantity: 300, unit: 'g' },
      { name: 'egg noodles', quantity: 250, unit: 'g' },
      { name: 'wheat flour', quantity: 2, unit: 'tbsp' },
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'tomato sauce', quantity: 5, unit: 'tbsp' },
      { name: 'tomato', quantity: 2, unit: 'piece' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Mix the minced beef with the egg, half the flour, half the garlic and a pinch of salt.',
      'Roll the mixture into walnut-sized balls.',
      'Fry the meatballs in oil until browned all over — they do not need to cook through yet.',
      'Add the onion and remaining garlic to the pan, then the chopped tomatoes and tomato sauce.',
      'Simmer for 15 minutes until the meatballs are cooked and the sauce is thick.',
      'Boil the noodles, drain, and serve the meatballs and sauce over the top.',
    ],
    prepTimeMinutes: 20,
    cookTimeMinutes: 25,
    baseServings: 2,
  },
]
