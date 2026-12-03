/**
 * Middle-Eastern-cuisine additions to the BiteWise fallback library.
 *
 * Hand-authored deterministic content — NEVER AI-generated. Every ingredient
 * references the trusted catalogue by canonical name, so allergens, nutrition
 * and cost are derived from reference data. Sesame oil stands in for tahini
 * in the dips — the catalogue contains none.
 *
 * Labelling rules applied here (enforced by shared-fallback-recipes.test.ts):
 * - `vegetarian`/`vegan` tags never appear on recipes containing catalogue
 *   meat, fish or seafood ingredients.
 * - `halal` tagged recipes never use oyster sauce, shrimp paste or sambal
 *   paste (the catalogue marks all three as shellfish).
 */

import type { FallbackRecipe } from '../fallback-recipes'

export const MIDDLE_EASTERN_FALLBACK_RECIPES: FallbackRecipe[] = [
  {
    id: 'fallback-shakshuka',
    title: 'Shakshuka',
    description:
      'Eggs poached in a smoky chili-tomato sauce, scooped up with bread — the Middle East\u2019s gift to breakfast and lazy dinners.',
    cuisine: 'middle_eastern',
    dietTags: ['balanced', 'budget', 'vegetarian', 'halal'],
    ingredients: [
      { name: 'egg', quantity: 4, unit: 'piece' },
      { name: 'tomato', quantity: 4, unit: 'piece' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'curry powder', quantity: 0.5, unit: 'tsp' },
      { name: 'sugar', quantity: 0.5, unit: 'tsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
      { name: 'bread', quantity: 2, unit: 'slice' },
    ],
    steps: [
      'Fry the sliced onion in oil until soft and golden, about 6 minutes.',
      'Add the garlic, sliced chili and curry powder and fry for 1 minute.',
      'Tip in the chopped tomatoes with the sugar and a pinch of salt and simmer for 10 minutes until thick and jammy.',
      'Make four wells in the sauce with the back of a spoon.',
      'Crack an egg into each well, cover the pan, and cook on low for 5–6 minutes until the whites set but the yolks stay liquid.',
      'Toast the bread and serve the pan straight to the table for scooping.',
    ],
    prepTimeMinutes: 8,
    cookTimeMinutes: 18,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-chicken-shawarma-rice',
    title: 'Chicken Shawarma Rice Bowl',
    description:
      'Yogurt-and-spice marinated chicken seared until charred, served over rice with a cooling yogurt drizzle.',
    cuisine: 'middle_eastern',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken thigh', quantity: 400, unit: 'g' },
      { name: 'yogurt', quantity: 100, unit: 'g' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'turmeric powder', quantity: 0.5, unit: 'tsp' },
      { name: 'curry powder', quantity: 1, unit: 'tbsp' },
      { name: 'lime', quantity: 0.5, unit: 'piece' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Mix half the yogurt with the grated garlic, turmeric, curry powder, a squeeze of lime and salt into a marinade.',
      'Coat the chicken thighs in it and leave for at least 15 minutes.',
      'Cook the rice while the chicken marinates.',
      'Sear the chicken in a very hot pan, 5–6 minutes per side, until charred in patches and cooked through.',
      'Rest the chicken for 3 minutes, then slice into strips.',
      'Pile over rice with the sliced raw onion, and dot with the remaining yogurt loosened with lime juice.',
    ],
    prepTimeMinutes: 20,
    cookTimeMinutes: 15,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-hummus-bread-plate',
    title: 'Hummus with Warm Bread',
    description:
      'Chickpeas whipped with garlic, sesame and lime into a smooth dip, served with pan-warmed bread for tearing.',
    cuisine: 'middle_eastern',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'chickpeas', quantity: 300, unit: 'g' },
      { name: 'sesame oil', quantity: 1, unit: 'tbsp' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'lime', quantity: 1, unit: 'piece' },
      { name: 'water', quantity: 60, unit: 'ml' },
      { name: 'bread', quantity: 4, unit: 'slice' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Blend the chickpeas with the sesame oil, garlic, lime juice, salt and cold water until completely smooth — scrape down and blend again; patience makes it creamy.',
      'Warm a dry pan and toast the bread until it blisters and puffs.',
      'Spread the hummus in a wide bowl and drag a spoon through the middle to make a channel.',
      'Drizzle a little more sesame oil into the channel.',
      'Tear the warm bread and scoop.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 5,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-lentil-rice-mujadara',
    title: 'Lentils and Rice with Crispy Onions (Mujadara)',
    description:
      'Red lentils and rice cooked together and buried under a heap of crispy fried onions — legendary peasant food for good reason.',
    cuisine: 'middle_eastern',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'white rice', quantity: 1, unit: 'cup' },
      { name: 'red lentils', quantity: 1, unit: 'cup' },
      { name: 'onion', quantity: 2, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'curry powder', quantity: 0.5, unit: 'tsp' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
      { name: 'cooking oil', quantity: 3, unit: 'tbsp' },
    ],
    steps: [
      'Slice both onions into thin half-moons.',
      'Fry the onions in oil over medium-low heat, stirring rarely, for 15–20 minutes until deeply browned and crisp at the edges; set half aside for topping.',
      'Simmer the rinsed lentils with the garlic, curry powder and 2 cups of water for 12 minutes.',
      'Add the rinsed rice and salt with more water to cover by a finger-width, cover, and steam on the lowest heat for 15 minutes.',
      'Fold the remaining fried onions through the pot gently.',
      'Rest for 5 minutes off the heat, then serve crowned with the reserved crispy onions.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 35,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-pan-fried-falafel',
    title: 'Pan-Fried Falafel',
    description:
      'Herby chickpea patties fried until crusty outside and green-tinged within — vegan, and better than any takeaway bucket.',
    cuisine: 'middle_eastern',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'chickpeas', quantity: 350, unit: 'g' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'coriander', quantity: 15, unit: 'g' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'wheat flour', quantity: 3, unit: 'tbsp' },
      { name: 'lime', quantity: 0.5, unit: 'piece' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
      { name: 'cooking oil', quantity: 3, unit: 'tbsp' },
    ],
    steps: [
      'Pulse the chickpeas with the onion, garlic, chili, coriander and salt in a blender or chop very finely — the mix should hold together when pinched, not be a purée.',
      'Stir in the flour and a squeeze of lime and chill for 15 minutes.',
      'Shape into round, flattened patties.',
      'Shallow-fry for 3–4 minutes per side until dark golden and crusty.',
      'Drain briefly on kitchen paper.',
      'Serve with more lime, or folded into bread with cucumber and yogurt if you eat dairy.',
    ],
    prepTimeMinutes: 20,
    cookTimeMinutes: 10,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-beef-kofta-tomato',
    title: 'Beef Kofta in Tomato Sauce',
    description:
      'Spiced beef meatballs simmered in a simple tomato sauce until they give their flavour to the gravy — made for rice or bread.',
    cuisine: 'middle_eastern',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'beef', quantity: 350, unit: 'g' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'curry powder', quantity: 1, unit: 'tbsp' },
      { name: 'turmeric powder', quantity: 0.5, unit: 'tsp' },
      { name: 'tomato', quantity: 3, unit: 'piece' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Mix the minced beef with half the onion grated, half the garlic, half the curry powder and salt.',
      'Roll into torpedo-shaped kofta.',
      'Brown the kofta on all sides in hot oil, about 4 minutes, then lift out.',
      'Fry the sliced remaining onion and garlic in the same pan until soft.',
      'Add the chopped tomatoes and remaining spices and simmer for 8 minutes until saucy.',
      'Return the kofta, cover, and simmer gently for 15 minutes until cooked through.',
      'Serve with rice, letting the sauce soak in.',
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 25,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-baba-ghanoush',
    title: 'Baba Ghanoush',
    description:
      'Smoky charred eggplant whipped with sesame and lime into a silky dip — the sophisticated sibling of hummus.',
    cuisine: 'middle_eastern',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'eggplant', quantity: 400, unit: 'g' },
      { name: 'sesame oil', quantity: 1, unit: 'tbsp' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'lime', quantity: 1, unit: 'piece' },
      { name: 'coriander', quantity: 10, unit: 'g' },
      { name: 'bread', quantity: 4, unit: 'slice' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Prick the eggplants and char them whole in a dry hot pan, turning, until the skin blackens and the flesh collapses, about 15 minutes.',
      'Split them open and scoop the flesh into a bowl, discarding the skins.',
      'Mash the flesh with the sesame oil, crushed garlic, lime juice and salt — a fork gives a rustic texture, which is traditional.',
      'Taste and add more lime — it should be smoky, nutty and sharp at once.',
      'Warm the bread in the same pan.',
      'Spread the dip into a shallow plate, scatter with coriander, and serve with the warm bread.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 20,
    baseServings: 2,
    equipment: ['stove'],
  },
]
