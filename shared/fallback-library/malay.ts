/**
 * Malay-cuisine additions to the BiteWise fallback library.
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

export const MALAY_FALLBACK_RECIPES: FallbackRecipe[] = [
  {
    id: 'fallback-ayam-masak-lemak',
    title: 'Chicken in Creamy Chili Gravy (Ayam Masak Lemak)',
    description:
      'Malay comfort food: chicken simmered in turmeric coconut gravy with fresh chilies. Mild, rich and cheap to make.',
    cuisine: 'malay',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken thigh', quantity: 400, unit: 'g' },
      { name: 'coconut milk', quantity: 200, unit: 'ml' },
      { name: 'red chili', quantity: 3, unit: 'piece' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'turmeric powder', quantity: 0.5, unit: 'tsp' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Cut the chicken thighs into bite-sized pieces and rinse them clean.',
      'Pound or blend the chilies, onion, garlic and turmeric into a rough paste.',
      'Fry the paste in a pot for 2–3 minutes until it smells fragrant.',
      'Add the chicken and stir until every piece is coated in the paste.',
      'Pour in the coconut milk, season with salt, and simmer for 20 minutes until the chicken is tender.',
      'Serve hot with plain white rice.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 25,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-daging-rendang',
    title: 'Simplified Beef Rendang',
    description:
      'A home-cook rendang: beef slowly braised in spiced coconut milk until the sauce thickens into a rich glaze.',
    cuisine: 'malay',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'beef', quantity: 400, unit: 'g' },
      { name: 'coconut milk', quantity: 300, unit: 'ml' },
      { name: 'turmeric powder', quantity: 1, unit: 'tsp' },
      { name: 'curry powder', quantity: 1, unit: 'tbsp' },
      { name: 'palm sugar', quantity: 1, unit: 'tbsp' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Slice the beef against the grain into thin strips.',
      'Pound the onion, garlic and turmeric into a paste.',
      'Fry the paste in a heavy pot until fragrant, then add the curry powder and stir for 30 seconds.',
      'Add the beef and toss until browned on all sides.',
      'Pour in the coconut milk with the palm sugar and salt, then simmer uncovered on low heat for about an hour, stirring now and then, until the sauce coats the meat.',
      'The rendang is ready when the gravy has thickened and turned a deep golden brown.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 60,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-nasi-ayam-goreng',
    title: 'Turmeric Fried Chicken Rice (Nasi Ayam Goreng)',
    description:
      'Golden turmeric-marinated fried chicken served with rice and cucumber. A mamak-stall favourite made simple.',
    cuisine: 'malay',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken thigh', quantity: 300, unit: 'g' },
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'turmeric powder', quantity: 1, unit: 'tsp' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
      { name: 'cooking oil', quantity: 3, unit: 'tbsp' },
      { name: 'cucumber', quantity: 0.5, unit: 'piece' },
    ],
    steps: [
      'Rub the chicken thighs with crushed garlic, turmeric and salt, then leave to marinate for at least 10 minutes.',
      'Cook the rice while the chicken marinates.',
      'Shallow-fry the chicken in hot oil for 6–8 minutes per side until deeply golden and cooked through.',
      'Rest the chicken on kitchen paper for 2 minutes, then slice.',
      'Serve over hot rice with sliced cucumber on the side.',
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 20,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-sayur-lemak-lodeh',
    title: 'Vegetable Coconut Stew (Sayur Lemak Lodeh)',
    onePot: true,
    description:
      'Mixed vegetables gently simmered in lightly spiced coconut milk. A one-pot vegan dish that pairs with anything.',
    cuisine: 'malay',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'cabbage', quantity: 200, unit: 'g' },
      { name: 'long beans', quantity: 100, unit: 'g' },
      { name: 'carrot', quantity: 1, unit: 'piece' },
      { name: 'eggplant', quantity: 150, unit: 'g' },
      { name: 'coconut milk', quantity: 300, unit: 'ml' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'turmeric powder', quantity: 0.5, unit: 'tsp' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Cut the cabbage into wedges, the carrot into coins, the long beans into short lengths and the eggplant into chunks.',
      'Pound the onion, garlic and chilies into a rough paste.',
      'Simmer the paste with the coconut milk and turmeric for 3 minutes — do not let it boil hard or the milk may split.',
      'Add the carrot and long beans first and cook for 5 minutes, then the cabbage and eggplant for another 5.',
      'Season with salt and take off the heat once the vegetables are tender but not mushy.',
      'Serve on its own or with rice.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-ikan-asam-pedas',
    title: 'Sour Spicy Fish Stew (Ikan Asam Pedas)',
    onePot: true,
    description:
      'Malay-style mackerel stew with chilies, turmeric and lime. Hot, sour and punchy — best mopped up with rice.',
    cuisine: 'malay',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'mackerel', quantity: 300, unit: 'g' },
      { name: 'red chili', quantity: 4, unit: 'piece' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'turmeric powder', quantity: 0.5, unit: 'tsp' },
      { name: 'coconut milk', quantity: 200, unit: 'ml' },
      { name: 'lime', quantity: 1, unit: 'piece' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Cut the mackerel into steaks and rub with a little salt and turmeric.',
      'Blend the chilies, onion and garlic into a paste with the remaining turmeric.',
      'Fry the paste in a pot until the oil separates at the edges.',
      'Add the coconut milk and 100 ml of water, then bring to a gentle simmer.',
      'Slip in the fish and poach for 8–10 minutes — turn the pieces only once, carefully.',
      'Squeeze in the lime juice, check the salt, and serve with rice.',
    ],
    prepTimeMinutes: 12,
    cookTimeMinutes: 18,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-telur-dadar',
    title: 'Malay Chilli Omelette (Telur Dadar)',
    description:
      'A fluffy omelette loaded with onion, chili and spring onion. Five minutes from pan to plate.',
    cuisine: 'malay',
    dietTags: ['balanced', 'budget', 'vegetarian', 'halal'],
    ingredients: [
      { name: 'egg', quantity: 3, unit: 'piece' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'spring onion', quantity: 2, unit: 'piece' },
      { name: 'salt', quantity: 0.25, unit: 'tsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Beat the eggs with the salt until completely uniform.',
      'Fold in the finely sliced onion, chili and spring onion.',
      'Heat the oil in a flat pan until it shimmers.',
      'Pour in the egg mixture and tilt the pan so it spreads into a thin round.',
      'Cook for 2 minutes until the edges set and brown lightly, then flip and cook for one more minute.',
      'Slide onto a plate and serve with rice or bread.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 5,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-telur-masak-merah',
    title: 'Eggs in Tomato Chilli Gravy (Telur Masak Merah)',
    description:
      'Fried eggs simmered in a sweet tomato and chilli gravy — a cheap Malaysian classic that turns two eggs into a full meal with rice.',
    cuisine: 'malay',
    dietTags: ['balanced', 'budget', 'vegetarian', 'halal'],
    ingredients: [
      { name: 'egg', quantity: 4, unit: 'piece' },
      { name: 'tomato', quantity: 2, unit: 'piece' },
      { name: 'tomato sauce', quantity: 3, unit: 'tbsp' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'sugar', quantity: 0.5, unit: 'tsp' },
      { name: 'salt', quantity: 0.25, unit: 'tsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Fry the eggs one at a time in a little oil until the edges are crisp, then set aside.',
      'In the same pan, fry the sliced onion, garlic and chilies until soft.',
      'Add the chopped tomatoes and tomato sauce with a splash of water.',
      'Simmer for 5 minutes until the tomatoes break down into a thick gravy.',
      'Season with sugar and salt, then return the fried eggs to the pan.',
      'Spoon the gravy over the eggs and simmer for 2 more minutes before serving with rice.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    baseServings: 2,
    equipment: ['stove'],
  },
]
