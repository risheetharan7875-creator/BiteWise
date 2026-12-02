/**
 * Korean-cuisine additions to the BiteWise fallback library.
 *
 * Hand-authored deterministic content — NEVER AI-generated. Every ingredient
 * references the trusted catalogue by canonical name, so allergens, nutrition
 * and cost are derived from reference data. The kimchi-style fried rice uses
 * a quick vinegar-chili cabbage instead of fermented kimchi — the catalogue
 * contains none.
 *
 * Labelling rules applied here (enforced by shared-fallback-recipes.test.ts):
 * - `vegetarian`/`vegan` tags never appear on recipes containing catalogue
 *   meat, fish or seafood ingredients.
 * - `halal` tagged recipes never use oyster sauce, shrimp paste or sambal
 *   paste (the catalogue marks all three as shellfish).
 */

import type { FallbackRecipe } from '../fallback-recipes'

export const KOREAN_FALLBACK_RECIPES: FallbackRecipe[] = [
  {
    id: 'fallback-kimchi-style-fried-rice',
    title: 'Kimchi-Style Spicy Fried Rice',
    description:
      'Quick-pickled chili cabbage stands in for kimchi in this tangy, fiery fried rice crowned with a fried egg.',
    cuisine: 'korean',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'white rice', quantity: 2, unit: 'cup' },
      { name: 'cabbage', quantity: 150, unit: 'g' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'ginger', quantity: 10, unit: 'g' },
      { name: 'vinegar', quantity: 1, unit: 'tbsp' },
      { name: 'chili sauce', quantity: 1, unit: 'tbsp' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Shred the cabbage and toss with the vinegar, half the chili, the ginger and a pinch of salt; let it sit for 10 minutes — it will pickle lightly while you cook.',
      'Use cold day-old rice if you have it.',
      'Fry the garlic in hot oil for 20 seconds.',
      'Add the pickled cabbage with its liquid and the chili sauce and stir-fry for 2 minutes.',
      'Add the rice and soy sauce and toss until every grain is stained red.',
      'Fry the egg separately until the edges are crisp and slide it on top to break into the rice.',
    ],
    prepTimeMinutes: 12,
    cookTimeMinutes: 8,
    baseServings: 2,
  },
  {
    id: 'fallback-bulgogi-beef',
    title: 'Bulgogi Beef',
    description:
      'Thin beef slices marinated in sweet soy, garlic and sesame, flash-fried and eaten over rice — Korean barbecue energy at home.',
    cuisine: 'korean',
    dietTags: ['balanced', 'budget', 'high_protein'],
    ingredients: [
      { name: 'beef', quantity: 300, unit: 'g' },
      { name: 'soy sauce', quantity: 2.5, unit: 'tbsp' },
      { name: 'sugar', quantity: 1, unit: 'tbsp' },
      { name: 'garlic', quantity: 4, unit: 'clove' },
      { name: 'ginger', quantity: 10, unit: 'g' },
      { name: 'sesame oil', quantity: 1, unit: 'tsp' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'white pepper', quantity: 0.25, unit: 'tsp' },
    ],
    steps: [
      'Slice the beef as thinly as possible — half-frozen beef slices easiest.',
      'Marinate the beef in the soy sauce, sugar, grated garlic and ginger, sesame oil and white pepper for 15 minutes.',
      'Cook the rice while the beef marinates.',
      'Get a pan very hot and sear the onion first for 1 minute.',
      'Add the beef with all its marinade and cook in a single layer for 1–2 minutes, flipping once — thin slices cook in moments.',
      'Pile over rice and drizzle over the pan juices.',
    ],
    prepTimeMinutes: 20,
    cookTimeMinutes: 8,
    baseServings: 2,
  },
  {
    id: 'fallback-dak-galbi-chicken',
    title: 'Spicy Chicken Stir Fry (Dak Galbi Style)',
    description:
      'Chicken and cabbage tossed in a sweet-hot chili glaze — the crowd-pleasing one-pan dish of Korean student dinners.',
    cuisine: 'korean',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken breast', quantity: 300, unit: 'g' },
      { name: 'cabbage', quantity: 150, unit: 'g' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'chili sauce', quantity: 1.5, unit: 'tbsp' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'palm sugar', quantity: 1, unit: 'tsp' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'ginger', quantity: 10, unit: 'g' },
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
    ],
    steps: [
      'Cook the rice.',
      'Cube the chicken and mix with the chili sauce, soy sauce, palm sugar, grated garlic and ginger.',
      'Let it sit for 10 minutes if you have them.',
      'Heat a pan until very hot and add the chicken with all its sauce.',
      'Stir-fry for 4 minutes until the chicken is cooked and the glaze thickens.',
      'Add the shredded cabbage and sliced chilies and toss for 2 minutes until just wilted.',
      'Serve over rice, scraping every bit of glaze from the pan.',
    ],
    prepTimeMinutes: 12,
    cookTimeMinutes: 10,
    baseServings: 2,
  },
  {
    id: 'fallback-tofu-chili-stew',
    title: 'Soft Tofu Chili Stew (Sundubu Style)',
    onePot: true,
    description:
      'Bubbling chili broth with spoon-soft tofu and a just-set egg stirred in at the table — Korean comfort in a pot.',
    cuisine: 'korean',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'tofu', quantity: 350, unit: 'g' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'sesame oil', quantity: 0.5, unit: 'tsp' },
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'spring onion', quantity: 2, unit: 'piece' },
      { name: 'white pepper', quantity: 0.25, unit: 'tsp' },
    ],
    steps: [
      'Blend the chilies and garlic with the soy sauce into a rough paste.',
      'Fry the paste in the sesame oil in a small pot for 1 minute.',
      'Add 500 ml of water and bring to a boil.',
      'Slide in the tofu, broken into big spoonfuls rather than cut — it should look rustic.',
      'Simmer for 5 minutes, then season with white pepper.',
      'Crack the egg straight into the bubbling stew and let it set for 1 minute without stirring.',
      'Finish with spring onion and serve bubbling hot.',
    ],
    prepTimeMinutes: 8,
    cookTimeMinutes: 12,
    baseServings: 2,
  },
  {
    id: 'fallback-japchae-noodles',
    title: 'Japchae-Style Glass Noodles',
    description:
      'Slippery rice noodles stir-fried with spinach, carrot and sesame — glossy, savoury and naturally vegan.',
    cuisine: 'korean',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'rice noodles', quantity: 200, unit: 'g' },
      { name: 'spinach', quantity: 150, unit: 'g' },
      { name: 'carrot', quantity: 1, unit: 'piece' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'soy sauce', quantity: 2, unit: 'tbsp' },
      { name: 'palm sugar', quantity: 1, unit: 'tsp' },
      { name: 'sesame oil', quantity: 1, unit: 'tsp' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
    ],
    steps: [
      'Soak the rice noodles in hot water until pliable, then drain and cut roughly with scissors into shorter lengths.',
      'Blanch the spinach for 30 seconds, squeeze dry, and season with a little soy sauce.',
      'Stir-fry the julienned carrot and onion separately for 1–2 minutes each — japchae is about distinct pieces, not a heap.',
      'Fry the garlic and chili for 20 seconds, then add the noodles with the soy sauce and palm sugar.',
      'Toss over medium heat until the noodles turn glossy and drink up the sauce.',
      'Fold in the spinach, drizzle with sesame oil, and serve warm or at room temperature.',
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 12,
    baseServings: 2,
  },
  {
    id: 'fallback-scallion-pancake',
    title: 'Savory Scallion Pancake (Pajeon)',
    description:
      'Crisp-edged, chewy-centred pancakes packed with spring onion, fried until golden and dipped in soy.',
    cuisine: 'korean',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'wheat flour', quantity: 5, unit: 'tbsp' },
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'spring onion', quantity: 4, unit: 'piece' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'water', quantity: 200, unit: 'ml' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 3, unit: 'tbsp' },
      { name: 'salt', quantity: 0.25, unit: 'tsp' },
    ],
    steps: [
      'Cut the spring onions into finger-length batons and slice the chili.',
      'Whisk the flour, egg, salt and water into a thin batter — it should pour like heavy cream.',
      'Fold the spring onion and chili through the batter.',
      'Heat a generous layer of oil in a flat pan until it shimmers.',
      'Pour in half the batter and flatten the vegetables into an even layer.',
      'Fry for 3–4 minutes until the bottom is deep gold and crisp, then flip and repeat.',
      'Cut into wedges and serve with soy sauce for dipping.',
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 10,
    baseServings: 2,
  },
  {
    id: 'fallback-chicken-rice-porridge',
    title: 'Chicken Rice Porridge (Juk)',
    onePot: true,
    description:
      'Rice simmered into a soft, silky porridge with shredded chicken and ginger — the Korean answer to feeling under the weather.',
    cuisine: 'korean',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'white rice', quantity: 1, unit: 'cup' },
      { name: 'chicken breast', quantity: 200, unit: 'g' },
      { name: 'ginger', quantity: 10, unit: 'g' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'spring onion', quantity: 1, unit: 'piece' },
      { name: 'sesame oil', quantity: 0.5, unit: 'tsp' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
      { name: 'water', quantity: 900, unit: 'ml' },
    ],
    steps: [
      'Rinse the rice, then simmer it with the water, sliced ginger and smashed garlic for 25 minutes, stirring now and then.',
      'Poach the chicken breast in the porridge for the last 12 minutes, then lift out and shred.',
      'Keep simmering until the rice grains burst and the porridge turns creamy — add hot water if it gets too thick.',
      'Return the shredded chicken and season with salt.',
      'Finish with sesame oil and sliced spring onion, and eat while it steams.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 30,
    baseServings: 2,
  },
  {
    id: 'fallback-bibimbap-style-bowl',
    title: 'Bibimbap-Style Rice Bowl',
    description:
      'Rice topped with seasoned vegetables and a fried egg — mix it all together so every spoonful carries the whole bowl.',
    cuisine: 'korean',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'spinach', quantity: 100, unit: 'g' },
      { name: 'carrot', quantity: 1, unit: 'piece' },
      { name: 'beansprouts', quantity: 100, unit: 'g' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'sesame oil', quantity: 1, unit: 'tsp' },
      { name: 'chili sauce', quantity: 1, unit: 'tbsp' },
      { name: 'garlic', quantity: 1, unit: 'clove' },
    ],
    steps: [
      'Cook the rice.',
      'Blanch the spinach and beansprouts separately for 30 seconds, squeeze dry, and dress each with a little garlic, soy sauce and sesame oil.',
      'Julienne the carrot and stir-fry for 2 minutes until just bending.',
      'Fry the eggs until the whites are set but the yolks still run.',
      'Pile the rice into a bowl and arrange the vegetables in separate wedges like a colour wheel.',
      'Place the eggs in the centre with a stripe of chili sauce.',
      'Add a drop more sesame oil, then mix everything vigorously before the first bite — that is the ritual.',
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 10,
    baseServings: 2,
  },
]
