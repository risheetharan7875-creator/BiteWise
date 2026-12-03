/**
 * Indonesian-cuisine additions to the BiteWise fallback library.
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

export const INDONESIAN_FALLBACK_RECIPES: FallbackRecipe[] = [
  {
    id: 'fallback-nasi-goreng-kampung',
    title: 'Village Fried Rice (Nasi Goreng Kampung)',
    description:
      'Indonesian village-style fried rice with crispy anchovies, chili and egg — sweet-savoury from kecap manis.',
    cuisine: 'indonesian',
    dietTags: ['balanced', 'budget', 'halal'],
    ingredients: [
      { name: 'white rice', quantity: 2, unit: 'cup' },
      { name: 'dried anchovies', quantity: 40, unit: 'g' },
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'soy sauce', quantity: 1.5, unit: 'tbsp' },
      { name: 'cucumber', quantity: 0.25, unit: 'piece' },
      { name: 'tomato', quantity: 1, unit: 'piece' },
    ],
    steps: [
      'Use cold cooked rice from the day before if possible.',
      'Fry the dried anchovies in a little oil until crisp, then drain on kitchen paper.',
      'Fry the garlic and chilies in the same oil for 30 seconds.',
      'Add the rice and toss to separate the grains, then season with the soy sauce.',
      'Push the rice aside and scramble the egg into the empty side before folding it through.',
      'Serve topped with the crispy anchovies, tomato wedges and cucumber slices.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 8,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-tempeh-kecap',
    title: 'Sweet Soy Tempeh (Tempeh Kecap)',
    description:
      'Golden fried tempeh glazed in sweet soy with garlic and chili — Indonesia\u2019s favourite way to eat protein for almost nothing.',
    cuisine: 'indonesian',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'tempeh', quantity: 250, unit: 'g' },
      { name: 'soy sauce', quantity: 2, unit: 'tbsp' },
      { name: 'palm sugar', quantity: 1, unit: 'tbsp' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Cut the tempeh into thin fingers.',
      'Fry the tempeh in oil until golden on both sides, about 4 minutes total.',
      'Add the sliced garlic and chili and fry for 30 seconds more.',
      'Pour in the soy sauce with the palm sugar and 2 tablespoons of water.',
      'Toss over low heat until the glaze coats every piece and the pan is nearly dry.',
      'Serve hot with rice — the glaze should be sticky, not soupy.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-gado-gado-plate',
    title: 'Gado Gado Salad with Peanut Sauce',
    description:
      'Blanched vegetables and egg under a rich sweet-spicy peanut sauce — Indonesia\u2019s answer to the salad.',
    cuisine: 'indonesian',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'beansprouts', quantity: 100, unit: 'g' },
      { name: 'long beans', quantity: 100, unit: 'g' },
      { name: 'spinach', quantity: 100, unit: 'g' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'peanuts', quantity: 50, unit: 'g' },
      { name: 'palm sugar', quantity: 1, unit: 'tbsp' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'lime', quantity: 0.5, unit: 'piece' },
    ],
    steps: [
      'Boil the eggs for 8 minutes, then peel and quarter.',
      'Blanch the long beans for 2 minutes, the spinach and beansprouts for just 30 seconds, then rinse under cold water.',
      'Grind the peanuts with the garlic, chili, palm sugar and soy sauce — a rough paste with texture is right.',
      'Loosen the peanut sauce with hot water, a spoonful at a time, until it pours thickly.',
      'Arrange the vegetables and egg on a plate.',
      'Spoon the sauce generously over everything and finish with a squeeze of lime.',
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 10,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-ayam-kecap-manis',
    title: 'Chicken in Sweet Soy (Ayam Kecap)',
    description:
      'Indonesian chicken braised in sweet soy sauce with ginger, garlic and chili until glossy and tender.',
    cuisine: 'indonesian',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken thigh', quantity: 400, unit: 'g' },
      { name: 'soy sauce', quantity: 2.5, unit: 'tbsp' },
      { name: 'palm sugar', quantity: 1.5, unit: 'tbsp' },
      { name: 'garlic', quantity: 4, unit: 'clove' },
      { name: 'ginger', quantity: 10, unit: 'g' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Cut the chicken into serving pieces and pat dry.',
      'Brown the chicken well in hot oil, about 4 minutes.',
      'Add the garlic, ginger, onion and chilies and fry until the onion softens.',
      'Pour in the soy sauce, palm sugar and half a cup of water.',
      'Cover and simmer for 15 minutes, then uncover and cook until the sauce reduces to a glaze.',
      'Serve with rice, spooning the remaining glaze over the chicken.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 25,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-soto-ayam-lite',
    title: 'Turmeric Chicken Noodle Soup (Soto Ayam Style)',
    description:
      'Golden turmeric broth with rice noodles, shredded chicken and a bright squeeze of lime — Indonesia in a bowl.',
    cuisine: 'indonesian',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken breast', quantity: 250, unit: 'g' },
      { name: 'rice noodles', quantity: 100, unit: 'g' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'turmeric powder', quantity: 0.5, unit: 'tsp' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'ginger', quantity: 10, unit: 'g' },
      { name: 'lemongrass', quantity: 1, unit: 'piece' },
      { name: 'lime', quantity: 0.5, unit: 'piece' },
      { name: 'spring onion', quantity: 2, unit: 'piece' },
      { name: 'water', quantity: 800, unit: 'ml' },
    ],
    steps: [
      'Simmer the chicken in the water with the garlic, ginger, lemongrass and turmeric for 15 minutes.',
      'Lift out the chicken, shred it with two forks and keep it warm.',
      'Boil the eggs in the broth for 8 minutes, then peel and halve.',
      'Soak the rice noodles in hot water until soft, then drain and divide between bowls.',
      'Strain the golden broth and pour it steaming over the noodles.',
      'Top with shredded chicken, egg halves, spring onion and a firm squeeze of lime.',
    ],
    prepTimeMinutes: 12,
    cookTimeMinutes: 18,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-perkedel-kentang',
    title: 'Potato Fritters (Perkedel)',
    description:
      'Fluffy mashed potato patties fried until crisp — the side dish every Indonesian meal is happy to see.',
    cuisine: 'indonesian',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'potato', quantity: 400, unit: 'g' },
      { name: 'corn flour', quantity: 3, unit: 'tbsp' },
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'spring onion', quantity: 2, unit: 'piece' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
      { name: 'cooking oil', quantity: 3, unit: 'tbsp' },
    ],
    steps: [
      'Boil the potatoes until completely soft, then drain and dry them over low heat for a minute.',
      'Mash the potatoes with the minced garlic, spring onion and salt.',
      'Beat the egg and stir half of it into the mash; keep the rest for dipping.',
      'Shape the mash into thick round patties.',
      'Dip each patty in the remaining egg and shallow-fry for 3–4 minutes per side until deeply golden.',
      'Drain on kitchen paper and serve warm.',
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 10,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-sambal-terong',
    title: 'Eggplant in Chili Sauce (Terong Sambal)',
    description:
      'Fried eggplant folded through a fresh tomato-chili sambal — smoky, spicy and completely vegan.',
    cuisine: 'indonesian',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'eggplant', quantity: 350, unit: 'g' },
      { name: 'red chili', quantity: 4, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'tomato', quantity: 2, unit: 'piece' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'palm sugar', quantity: 0.5, unit: 'tbsp' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Cut the eggplant into wedges and salt lightly for 10 minutes, then pat dry.',
      'Fry the eggplant in oil until golden and soft, then set aside.',
      'Blend or pound the chilies, garlic, onion and one tomato into a rough sambal.',
      'Fry the sambal in the same pan for 2 minutes until it smells cooked rather than raw.',
      'Add the chopped remaining tomato with the palm sugar and soy sauce and simmer for 3 minutes.',
      'Return the eggplant, fold gently so the wedges keep their shape, and serve with rice.',
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 15,
    baseServings: 2,
    equipment: ['stove'],
  },
]
