/**
 * BiteWise built-in recipe library. The labelled fallback dataset.
 *
 * These recipes are deterministic application content, NEVER AI-generated.
 * Every ingredient references the trusted catalogue by canonical name,
 * so allergens, nutrition and cost are derived from reference data.
 *
 * The library holds 6500 hand-authored recipes: 12 originals in this file,
 * 107 cuisine additions, 13 equipment-specific student recipes, 369 thematic
 * additions (everyday rice, noodles, skillet proteins, vegetarian mains,
 * eggs, soups, fish, chicken, beef, street food, salads, desserts, pantry
 * staples), 799 traditional-and-everyday expansions and 5200 further
 * traditional-and-everyday recipes across 52 files in
 * `shared/fallback-library/`, topping every offered cuisine up to exactly
 * 500 recipes — every one a proper named traditional or everyday dish of
 * its cuisine. Every recipe declares its equipment tags explicitly
 * (2026-12): `[]` means a genuinely no-cook recipe, and a missing tag on an
 * AI-generated recipe resolves to the stove baseline. Cuisine, diet and
 * allergen coverage is enforced by `src/test/shared-fallback-recipes.test.ts`.
 */

import { checkAllergens, checkCustomAllergens } from './allergen-check'
import { CUISINE_LABELS } from './registries'
import type { AllergenId, CuisineId, DietaryPreferenceId, EquipmentId } from './types'
import { AFRICAN_FALLBACK_RECIPES } from './fallback-library/african'
import { CHINESE_FALLBACK_RECIPES } from './fallback-library/chinese'
import { INDIAN_FALLBACK_RECIPES } from './fallback-library/indian'
import { INDONESIAN_FALLBACK_RECIPES } from './fallback-library/indonesian'
import { ITALIAN_FALLBACK_RECIPES } from './fallback-library/italian'
import { JAPANESE_FALLBACK_RECIPES } from './fallback-library/japanese'
import { KOREAN_FALLBACK_RECIPES } from './fallback-library/korean'
import { MALAY_FALLBACK_RECIPES } from './fallback-library/malay'
import { MALAYSIAN_FALLBACK_RECIPES } from './fallback-library/malaysian'
import { MEXICAN_FALLBACK_RECIPES } from './fallback-library/mexican'
import { MIDDLE_EASTERN_FALLBACK_RECIPES } from './fallback-library/middle-eastern'
import { STUDENT_EQUIPMENT_RECIPES } from './fallback-library/student-equipment'
import { STUDENT_EQUIPMENT_EXTRA_RECIPES } from './fallback-library/student-equipment-extra'
import { STUDENT_EQUIPMENT_EXTRA_RECIPES_2 } from './fallback-library/student-equipment-extra-2'
import { EVERYDAY_RICE_RECIPES } from './fallback-library/everyday-rice'
import { NOODLE_MEAL_RECIPES } from './fallback-library/noodle-meals'
import { SKILLET_PROTEIN_RECIPES } from './fallback-library/skillet-proteins'
import { VEGETARIAN_MAIN_RECIPES } from './fallback-library/vegetarian-mains'
import { EGG_BREAKFAST_RECIPES } from './fallback-library/eggs-and-breakfast'
import { SOUP_ONE_POT_RECIPES } from './fallback-library/soups-and-one-pot'
import { FISH_SEAFOOD_MAIN_RECIPES } from './fallback-library/fish-and-seafood'
import { CHICKEN_MAIN_RECIPES } from './fallback-library/chicken-mains'
import { BEEF_MAIN_RECIPES } from './fallback-library/beef-mains'
import { STREET_FOOD_SNACK_RECIPES } from './fallback-library/street-food-snacks'
import { SALAD_BOWL_RECIPES } from './fallback-library/salads-and-bowls'
import { DESSERT_SWEET_RECIPES } from './fallback-library/desserts-and-sweets'
import { PANTRY_STAPLE_RECIPES } from './fallback-library/pantry-staples'
import { THAI_FALLBACK_RECIPES } from './fallback-library/thai'
import { WESTERN_FALLBACK_RECIPES } from './fallback-library/western'
import { CHINESE_TRADITIONAL_RECIPES } from './fallback-library/chinese-traditional'
import { INDIAN_TRADITIONAL_RECIPES } from './fallback-library/indian-traditional'
import { INDIAN_EVERYDAY_RECIPES } from './fallback-library/indian-everyday'
import { MALAY_TRADITIONAL_RECIPES } from './fallback-library/malay-traditional'
import { MALAY_EVERYDAY_RECIPES } from './fallback-library/malay-everyday'
import { MALAYSIAN_TRADITIONAL_RECIPES } from './fallback-library/malaysian-traditional'
import { WESTERN_TRADITIONAL_RECIPES } from './fallback-library/western-traditional'
import { THAI_TRADITIONAL_RECIPES } from './fallback-library/thai-traditional'
import { THAI_EVERYDAY_RECIPES } from './fallback-library/thai-everyday'
import { INDONESIAN_TRADITIONAL_RECIPES } from './fallback-library/indonesian-traditional'
import { INDONESIAN_EVERYDAY_RECIPES } from './fallback-library/indonesian-everyday'
import { ITALIAN_TRADITIONAL_RECIPES } from './fallback-library/italian-traditional'
import { ITALIAN_EVERYDAY_RECIPES } from './fallback-library/italian-everyday'
import { MEXICAN_TRADITIONAL_RECIPES } from './fallback-library/mexican-traditional'
import { MEXICAN_EVERYDAY_RECIPES } from './fallback-library/mexican-everyday'
import { JAPANESE_TRADITIONAL_RECIPES } from './fallback-library/japanese-traditional'
import { JAPANESE_EVERYDAY_RECIPES } from './fallback-library/japanese-everyday'
import { KOREAN_TRADITIONAL_RECIPES } from './fallback-library/korean-traditional'
import { KOREAN_EVERYDAY_RECIPES } from './fallback-library/korean-everyday'
import { MIDDLE_EASTERN_TRADITIONAL_RECIPES } from './fallback-library/middle-eastern-traditional'
import { MIDDLE_EASTERN_EVERYDAY_RECIPES } from './fallback-library/middle-eastern-everyday'
import { AFRICAN_TRADITIONAL_RECIPES } from './fallback-library/african-traditional'
import { AFRICAN_EVERYDAY_RECIPES } from './fallback-library/african-everyday'
import { AFRICAN_TRADITIONAL_RECIPES_2 } from './fallback-library/african-traditional-2'
import { AFRICAN_TRADITIONAL_RECIPES_3 } from './fallback-library/african-traditional-3'
import { AFRICAN_EVERYDAY_RECIPES_2 } from './fallback-library/african-everyday-2'
import { AFRICAN_EVERYDAY_RECIPES_3 } from './fallback-library/african-everyday-3'
import { CHINESE_TRADITIONAL_RECIPES_2 } from './fallback-library/chinese-traditional-2'
import { CHINESE_TRADITIONAL_RECIPES_3 } from './fallback-library/chinese-traditional-3'
import { CHINESE_EVERYDAY_RECIPES_2 } from './fallback-library/chinese-everyday-2'
import { CHINESE_EVERYDAY_RECIPES_3 } from './fallback-library/chinese-everyday-3'
import { INDIAN_TRADITIONAL_RECIPES_2 } from './fallback-library/indian-traditional-2'
import { INDIAN_TRADITIONAL_RECIPES_3 } from './fallback-library/indian-traditional-3'
import { INDIAN_EVERYDAY_RECIPES_2 } from './fallback-library/indian-everyday-2'
import { INDIAN_EVERYDAY_RECIPES_3 } from './fallback-library/indian-everyday-3'
import { INDONESIAN_TRADITIONAL_RECIPES_2 } from './fallback-library/indonesian-traditional-2'
import { INDONESIAN_TRADITIONAL_RECIPES_3 } from './fallback-library/indonesian-traditional-3'
import { INDONESIAN_EVERYDAY_RECIPES_2 } from './fallback-library/indonesian-everyday-2'
import { INDONESIAN_EVERYDAY_RECIPES_3 } from './fallback-library/indonesian-everyday-3'
import { ITALIAN_TRADITIONAL_RECIPES_2 } from './fallback-library/italian-traditional-2'
import { ITALIAN_TRADITIONAL_RECIPES_3 } from './fallback-library/italian-traditional-3'
import { ITALIAN_EVERYDAY_RECIPES_2 } from './fallback-library/italian-everyday-2'
import { ITALIAN_EVERYDAY_RECIPES_3 } from './fallback-library/italian-everyday-3'
import { JAPANESE_TRADITIONAL_RECIPES_2 } from './fallback-library/japanese-traditional-2'
import { JAPANESE_TRADITIONAL_RECIPES_3 } from './fallback-library/japanese-traditional-3'
import { JAPANESE_EVERYDAY_RECIPES_2 } from './fallback-library/japanese-everyday-2'
import { JAPANESE_EVERYDAY_RECIPES_3 } from './fallback-library/japanese-everyday-3'
import { KOREAN_TRADITIONAL_RECIPES_2 } from './fallback-library/korean-traditional-2'
import { KOREAN_TRADITIONAL_RECIPES_3 } from './fallback-library/korean-traditional-3'
import { KOREAN_EVERYDAY_RECIPES_2 } from './fallback-library/korean-everyday-2'
import { KOREAN_EVERYDAY_RECIPES_3 } from './fallback-library/korean-everyday-3'
import { MALAY_TRADITIONAL_RECIPES_2 } from './fallback-library/malay-traditional-2'
import { MALAY_TRADITIONAL_RECIPES_3 } from './fallback-library/malay-traditional-3'
import { MALAY_EVERYDAY_RECIPES_2 } from './fallback-library/malay-everyday-2'
import { MALAY_EVERYDAY_RECIPES_3 } from './fallback-library/malay-everyday-3'
import { MALAYSIAN_TRADITIONAL_RECIPES_2 } from './fallback-library/malaysian-traditional-2'
import { MALAYSIAN_TRADITIONAL_RECIPES_3 } from './fallback-library/malaysian-traditional-3'
import { MALAYSIAN_EVERYDAY_RECIPES_2 } from './fallback-library/malaysian-everyday-2'
import { MALAYSIAN_EVERYDAY_RECIPES_3 } from './fallback-library/malaysian-everyday-3'
import { MEXICAN_TRADITIONAL_RECIPES_2 } from './fallback-library/mexican-traditional-2'
import { MEXICAN_TRADITIONAL_RECIPES_3 } from './fallback-library/mexican-traditional-3'
import { MEXICAN_EVERYDAY_RECIPES_2 } from './fallback-library/mexican-everyday-2'
import { MEXICAN_EVERYDAY_RECIPES_3 } from './fallback-library/mexican-everyday-3'
import { MIDDLE_EASTERN_TRADITIONAL_RECIPES_2 } from './fallback-library/middle-eastern-traditional-2'
import { MIDDLE_EASTERN_TRADITIONAL_RECIPES_3 } from './fallback-library/middle-eastern-traditional-3'
import { MIDDLE_EASTERN_EVERYDAY_RECIPES_2 } from './fallback-library/middle-eastern-everyday-2'
import { MIDDLE_EASTERN_EVERYDAY_RECIPES_3 } from './fallback-library/middle-eastern-everyday-3'
import { THAI_TRADITIONAL_RECIPES_2 } from './fallback-library/thai-traditional-2'
import { THAI_TRADITIONAL_RECIPES_3 } from './fallback-library/thai-traditional-3'
import { THAI_EVERYDAY_RECIPES_2 } from './fallback-library/thai-everyday-2'
import { THAI_EVERYDAY_RECIPES_3 } from './fallback-library/thai-everyday-3'
import { WESTERN_TRADITIONAL_RECIPES_2 } from './fallback-library/western-traditional-2'
import { WESTERN_TRADITIONAL_RECIPES_3 } from './fallback-library/western-traditional-3'
import { WESTERN_EVERYDAY_RECIPES_2 } from './fallback-library/western-everyday-2'
import { WESTERN_EVERYDAY_RECIPES_3 } from './fallback-library/western-everyday-3'

export interface FallbackIngredient {
  name: string
  quantity: number
  unit: string
}

export interface FallbackRecipe {
  id: string
  title: string
  description: string
  cuisine: Exclude<CuisineId, 'any'>
  dietTags: DietaryPreferenceId[]
  ingredients: FallbackIngredient[]
  steps: string[]
  prepTimeMinutes: number
  cookTimeMinutes: number
  baseServings: number
  /**
   * Trusted equipment tags (Phase 6). Every library recipe declares its
   * appliances explicitly (2026-12): `[]` means a genuinely no-cook recipe.
   * Saved AI recipes default to the stove baseline when unstated. See
   * `requiredEquipment` in student-mode.ts.
   */
  equipment: EquipmentId[]
  /** Hand-authored one-pot flag used by Student Survival Mode ranking. */
  onePot?: boolean
}

export const FALLBACK_RECIPES: FallbackRecipe[] = [
  {
    id: 'fallback-garlic-egg-fried-rice',
    title: 'Garlic Egg Fried Rice',
    description:
      'A quick Malaysian Chinese-style fried rice with fluffy egg and fragrant garlic. A reliable way to use leftover rice.',
    cuisine: 'chinese',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'spring onion', quantity: 2, unit: 'piece' },
      { name: 'soy sauce', quantity: 1.5, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
      { name: 'white pepper', quantity: 0.5, unit: 'tsp' },
    ],
    steps: [
      'Cook the rice ahead (or use day-old rice) and let it cool so the grains stay separate.',
      'Lightly beat the eggs with a pinch of white pepper.',
      'Heat the oil in a wok over medium-high heat, then scramble the eggs until just set. Remove and set aside.',
      'Fry the minced garlic in the same wok until golden and fragrant, about 30 seconds.',
      'Add the cold rice and stir-fry for 2–3 minutes, breaking up any clumps.',
      'Return the eggs to the wok, add the soy sauce, and toss everything together for another minute.',
      'Off the heat, fold in the sliced spring onion and serve immediately.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-sambal-fried-rice',
    title: 'Sambal Fried Rice (Nasi Goreng)',
    description:
      'Spicy Malay-style fried rice with sambal, anchovies and a fried egg on top. Cheap, fast and filling.',
    cuisine: 'malay',
    dietTags: ['balanced', 'budget'],
    ingredients: [
      { name: 'white rice', quantity: 1.5, unit: 'cup' },
      { name: 'chili sauce', quantity: 1.5, unit: 'tbsp' },
      { name: 'dried anchovies', quantity: 30, unit: 'g' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
      { name: 'cucumber', quantity: 0.25, unit: 'piece' },
    ],
    steps: [
      'Fry the dried anchovies in hot oil until crisp, then drain on kitchen paper.',
      'In the same oil, fry the sliced onion and minced garlic until soft and fragrant.',
      'Add the sambal and stir-fry for 30 seconds until the oil turns red.',
      'Add the cold rice and toss well to coat every grain in the sambal.',
      'Season with soy sauce and push the rice to one side of the wok.',
      'Fry the eggs sunny-side up in the empty space, then plate the rice and top with the eggs.',
      'Scatter the crispy anchovies over the top and serve with cucumber slices.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-tomato-egg',
    title: 'Tomato Egg Stir Fry',
    description:
      'A comforting Chinese home classic: silky eggs folded through a sweet-sour tomato sauce. Ready in 15 minutes.',
    cuisine: 'chinese',
    dietTags: ['balanced', 'budget', 'vegetarian'],
    ingredients: [
      { name: 'egg', quantity: 3, unit: 'piece' },
      { name: 'tomato', quantity: 2, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'spring onion', quantity: 1, unit: 'piece' },
      { name: 'sugar', quantity: 0.5, unit: 'tsp' },
      { name: 'salt', quantity: 0.25, unit: 'tsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
    ],
    steps: [
      'Beat the eggs with the salt until uniform.',
      'Cut the tomatoes into wedges and slice the spring onion.',
      'Heat half the oil and scramble the eggs until just set. They should still look glossy. Remove them.',
      'Add the rest of the oil and fry the garlic briefly, then add the tomato wedges.',
      'Cook the tomatoes for 2–3 minutes until they soften and release their juices.',
      'Stir in the sugar, then return the eggs and gently fold everything together.',
      'Finish with the spring onion and serve hot with rice.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-dal-tadka',
    title: 'Simple Dal Tadka',
    description:
      'A gentle Indian lentil stew tempered with garlic and turmeric. Cheap, protein-rich and freezer friendly.',
    cuisine: 'indian',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'red lentils', quantity: 1, unit: 'cup' },
      { name: 'onion', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'turmeric powder', quantity: 0.5, unit: 'tsp' },
      { name: 'curry powder', quantity: 1, unit: 'tsp' },
      { name: 'cooking oil', quantity: 1.5, unit: 'tbsp' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
      { name: 'coriander', quantity: 10, unit: 'g' },
    ],
    steps: [
      'Rinse the lentils until the water runs clear.',
      'Simmer the lentils with 2.5 cups of water and the turmeric for 15–20 minutes until soft, skimming any foam.',
      'Meanwhile, fry the sliced onion and minced garlic in the oil until golden.',
      'Stir the curry powder into the fried onions for 30 seconds. This is the tadka.',
      'Pour the tadka into the lentils and season with salt.',
      'Simmer 2 more minutes until the dal is creamy; loosen with hot water if too thick.',
      'Scatter coriander leaves on top and serve with rice or bread.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 25,
    baseServings: 3,
    equipment: ['stove'],
  },
  {
    id: 'fallback-turmeric-chicken-rice',
    title: 'Turmeric Chicken Rice Bowl',
    description:
      'Golden pan-fried turmeric chicken thigh over steamed rice with a fresh cucumber side. A simplified ayam goreng kunyit.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget', 'halal', 'high_protein'],
    ingredients: [
      { name: 'chicken thigh', quantity: 300, unit: 'g' },
      { name: 'white rice', quantity: 1, unit: 'cup' },
      { name: 'turmeric powder', quantity: 1, unit: 'tsp' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'curry powder', quantity: 0.5, unit: 'tsp' },
      { name: 'salt', quantity: 0.5, unit: 'tsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
      { name: 'cucumber', quantity: 0.25, unit: 'piece' },
      { name: 'lime', quantity: 1, unit: 'piece' },
    ],
    steps: [
      'Cut the chicken into bite-sized pieces and marinate with turmeric, curry powder, minced garlic and salt for 15 minutes.',
      'Start steaming the rice while the chicken marinates.',
      'Shallow-fry the chicken in hot oil until deeply golden, about 4 minutes per side.',
      'Drain the chicken on kitchen paper to remove excess oil.',
      'Slice the cucumber and cut the lime into wedges.',
      'Serve the chicken over hot rice with cucumber and a squeeze of lime.',
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 15,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-kangkung-belacan',
    title: 'Stir-Fried Kangkung',
    description:
      'Classic Malaysian water spinach stir fry with garlic and chili. The fastest hot vegetable side you can make.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan'],
    ingredients: [
      { name: 'water spinach', quantity: 300, unit: 'g' },
      { name: 'garlic', quantity: 4, unit: 'clove' },
      { name: 'red chili', quantity: 2, unit: 'piece' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 1.5, unit: 'tbsp' },
      { name: 'salt', quantity: 0.25, unit: 'tsp' },
    ],
    steps: [
      'Wash the kangkung thoroughly and cut into 10 cm lengths, keeping stems and leaves separate.',
      'Slice the garlic and cut the chilies diagonally.',
      'Heat the oil in a wok until smoking, then flash-fry the garlic and chili for 15 seconds.',
      'Add the kangkung stems first and stir-fry for 30 seconds.',
      'Add the leaves, soy sauce and salt, and toss for another 30–45 seconds. The leaves should just wilt.',
      'Serve immediately; kangkung overcooks very quickly.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 5,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-sardine-sambal',
    title: 'Sambal Sardine Bowl',
    description:
      'Pantry-friendly canned sardines cooked in a quick chili sambal, served over rice. A Malaysian student staple.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget', 'high_protein'],
    ingredients: [
      { name: 'canned sardines', quantity: 125, unit: 'g' },
      { name: 'white rice', quantity: 1, unit: 'cup' },
      { name: 'chili sauce', quantity: 1, unit: 'tbsp' },
      { name: 'onion', quantity: 0.5, unit: 'piece' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'tomato sauce', quantity: 1, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 1, unit: 'tbsp' },
      { name: 'lime', quantity: 0.5, unit: 'piece' },
    ],
    steps: [
      'Drain the sardines and break them into large chunks.',
      'Fry the sliced onion and minced garlic until fragrant.',
      'Add the sambal and tomato sauce and fry for 30 seconds.',
      'Gently fold in the sardines and simmer for 2 minutes. Do not stir hard or they will break apart.',
      'Squeeze in the lime juice and taste for seasoning.',
      'Serve hot over freshly steamed rice.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-mee-goreng',
    title: 'Simple Mee Goreng',
    description:
      'Malaysian-style fried noodles with egg, soy and a touch of chili. Ready in the time it takes to boil the noodles.',
    cuisine: 'malaysian',
    dietTags: ['balanced', 'budget'],
    ingredients: [
      { name: 'instant noodles', quantity: 2, unit: 'piece' },
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'beansprouts', quantity: 100, unit: 'g' },
      { name: 'bok choy', quantity: 100, unit: 'g' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'soy sauce', quantity: 1.5, unit: 'tbsp' },
      { name: 'chili sauce', quantity: 1, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 1.5, unit: 'tbsp' },
    ],
    steps: [
      'Boil the noodles for 1 minute less than the packet says, then drain and rinse with cold water.',
      'Heat the oil and fry the minced garlic until fragrant.',
      'Push the garlic aside and scramble the egg in the same wok.',
      'Add the bok choy stems and beansprouts and stir-fry for 1 minute.',
      'Add the noodles, soy sauce and chili sauce, and toss everything together for 1–2 minutes.',
      'Fold in the bok choy leaves until just wilted and serve hot.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-tofu-scramble',
    title: 'Soy Garlic Tofu',
    description:
      'Crispy pan-fried tofu glazed in a soy-garlic sauce. A cheap high-protein dish that works with any vegetable.',
    cuisine: 'chinese',
    dietTags: ['balanced', 'budget', 'vegetarian', 'vegan', 'high_protein'],
    ingredients: [
      { name: 'tofu', quantity: 300, unit: 'g' },
      { name: 'garlic', quantity: 4, unit: 'clove' },
      { name: 'bok choy', quantity: 150, unit: 'g' },
      { name: 'soy sauce', quantity: 2, unit: 'tbsp' },
      { name: 'corn flour', quantity: 1, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 2, unit: 'tbsp' },
      { name: 'white pepper', quantity: 0.25, unit: 'tsp' },
    ],
    steps: [
      'Press the tofu with kitchen paper for 10 minutes to remove moisture, then cut into cubes.',
      'Toss the tofu in corn flour with a pinch of white pepper.',
      'Fry the tofu in hot oil until golden on all sides, about 6–8 minutes. Remove from the wok.',
      'Fry the minced garlic for 20 seconds, then add the bok choy and stir-fry for 1 minute.',
      'Return the tofu, add the soy sauce and 2 tablespoons of water, and toss to glaze.',
      'Cook for 1 more minute so the sauce clings to the tofu and serve.',
    ],
    prepTimeMinutes: 12,
    cookTimeMinutes: 12,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-maggi-sayur',
    title: 'Veggie Instant Noodle Soup',
    onePot: true,
    description:
      'Instant noodles upgraded with egg and green vegetables. The honest student survival dinner in 10 minutes.',
    cuisine: 'malaysian',
    dietTags: ['budget', 'vegetarian', 'balanced'],
    ingredients: [
      { name: 'instant noodles', quantity: 2, unit: 'piece' },
      { name: 'egg', quantity: 1, unit: 'piece' },
      { name: 'spinach', quantity: 100, unit: 'g' },
      { name: 'tomato', quantity: 1, unit: 'piece' },
      { name: 'garlic', quantity: 1, unit: 'clove' },
      { name: 'soy sauce', quantity: 0.5, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 0.5, unit: 'tbsp' },
    ],
    steps: [
      'Fry the sliced garlic in the oil until fragrant.',
      'Add the tomato wedges and 500 ml of water, and bring to a boil.',
      'Add the noodle seasoning and soy sauce, then the noodles.',
      'Cook the noodles for 2 minutes, stirring to separate them.',
      'Swirl in the egg and let it set for 30 seconds before stirring.',
      'Add the spinach, turn off the heat, and let it wilt in the hot soup. Serve at once.',
    ],
    prepTimeMinutes: 3,
    cookTimeMinutes: 8,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-cabbage-egg',
    title: 'Cabbage and Egg Stir Fry',
    description:
      'Humbl fridge-clearing stir fry of cabbage and egg with plenty of garlic. Costs almost nothing and cooks in 10 minutes.',
    cuisine: 'chinese',
    dietTags: ['budget', 'vegetarian', 'balanced'],
    ingredients: [
      { name: 'cabbage', quantity: 300, unit: 'g' },
      { name: 'egg', quantity: 2, unit: 'piece' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'red chili', quantity: 1, unit: 'piece' },
      { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
      { name: 'cooking oil', quantity: 1.5, unit: 'tbsp' },
      { name: 'salt', quantity: 0.25, unit: 'tsp' },
    ],
    steps: [
      'Shred the cabbage and slice the garlic and chili.',
      'Beat the eggs with a pinch of salt.',
      'Scramble the eggs in half the oil until just set, then remove.',
      'Fry the garlic and chili in the remaining oil until fragrant.',
      'Add the cabbage and stir-fry over high heat for 2–3 minutes until it softens but keeps some bite.',
      'Return the eggs, add the soy sauce, toss once and serve.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 8,
    baseServings: 2,
    equipment: ['stove'],
  },
  {
    id: 'fallback-overnight-oats',
    title: 'Banana Overnight Oats',
    description:
      'No-cook budget breakfast: oats soaked in milk with sliced banana. Prepare tonight, eat tomorrow morning.',
    cuisine: 'western',
    dietTags: ['budget', 'vegetarian', 'balanced'],
    ingredients: [
      { name: 'rolled oats', quantity: 0.5, unit: 'cup' },
      { name: 'milk', quantity: 1, unit: 'cup' },
      { name: 'banana', quantity: 1, unit: 'piece' },
      { name: 'peanuts', quantity: 1, unit: 'tbsp' },
    ],
    steps: [
      'Combine the oats and milk in a jar or bowl.',
      'Cover and refrigerate for at least 4 hours, ideally overnight.',
      'In the morning, slice the banana on top.',
      'Sprinkle over the crushed peanuts and eat cold.',
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 0,
    baseServings: 1,
    equipment: [],
  },
  ...MALAY_FALLBACK_RECIPES,
  ...CHINESE_FALLBACK_RECIPES,
  ...INDIAN_FALLBACK_RECIPES,
  ...MALAYSIAN_FALLBACK_RECIPES,
  ...THAI_FALLBACK_RECIPES,
  ...INDONESIAN_FALLBACK_RECIPES,
  ...ITALIAN_FALLBACK_RECIPES,
  ...MEXICAN_FALLBACK_RECIPES,
  ...JAPANESE_FALLBACK_RECIPES,
  ...KOREAN_FALLBACK_RECIPES,
  ...WESTERN_FALLBACK_RECIPES,
  ...MIDDLE_EASTERN_FALLBACK_RECIPES,
  ...AFRICAN_FALLBACK_RECIPES,
  ...STUDENT_EQUIPMENT_RECIPES,
  ...STUDENT_EQUIPMENT_EXTRA_RECIPES,
  ...STUDENT_EQUIPMENT_EXTRA_RECIPES_2,
  ...EVERYDAY_RICE_RECIPES,
  ...NOODLE_MEAL_RECIPES,
  ...SKILLET_PROTEIN_RECIPES,
  ...VEGETARIAN_MAIN_RECIPES,
  ...EGG_BREAKFAST_RECIPES,
  ...SOUP_ONE_POT_RECIPES,
  ...FISH_SEAFOOD_MAIN_RECIPES,
  ...CHICKEN_MAIN_RECIPES,
  ...BEEF_MAIN_RECIPES,
  ...STREET_FOOD_SNACK_RECIPES,
  ...SALAD_BOWL_RECIPES,
  ...DESSERT_SWEET_RECIPES,
  ...PANTRY_STAPLE_RECIPES,
  ...CHINESE_TRADITIONAL_RECIPES,
  ...INDIAN_TRADITIONAL_RECIPES,
  ...INDIAN_EVERYDAY_RECIPES,
  ...MALAY_TRADITIONAL_RECIPES,
  ...MALAY_EVERYDAY_RECIPES,
  ...MALAYSIAN_TRADITIONAL_RECIPES,
  ...WESTERN_TRADITIONAL_RECIPES,
  ...THAI_TRADITIONAL_RECIPES,
  ...THAI_EVERYDAY_RECIPES,
  ...INDONESIAN_TRADITIONAL_RECIPES,
  ...INDONESIAN_EVERYDAY_RECIPES,
  ...ITALIAN_TRADITIONAL_RECIPES,
  ...ITALIAN_EVERYDAY_RECIPES,
  ...MEXICAN_TRADITIONAL_RECIPES,
  ...MEXICAN_EVERYDAY_RECIPES,
  ...JAPANESE_TRADITIONAL_RECIPES,
  ...JAPANESE_EVERYDAY_RECIPES,
  ...KOREAN_TRADITIONAL_RECIPES,
  ...KOREAN_EVERYDAY_RECIPES,
  ...MIDDLE_EASTERN_TRADITIONAL_RECIPES,
  ...MIDDLE_EASTERN_EVERYDAY_RECIPES,
  ...AFRICAN_TRADITIONAL_RECIPES,
  ...AFRICAN_EVERYDAY_RECIPES,
  ...AFRICAN_TRADITIONAL_RECIPES_2,
  ...AFRICAN_TRADITIONAL_RECIPES_3,
  ...AFRICAN_EVERYDAY_RECIPES_2,
  ...AFRICAN_EVERYDAY_RECIPES_3,
  ...CHINESE_TRADITIONAL_RECIPES_2,
  ...CHINESE_TRADITIONAL_RECIPES_3,
  ...CHINESE_EVERYDAY_RECIPES_2,
  ...CHINESE_EVERYDAY_RECIPES_3,
  ...INDIAN_TRADITIONAL_RECIPES_2,
  ...INDIAN_TRADITIONAL_RECIPES_3,
  ...INDIAN_EVERYDAY_RECIPES_2,
  ...INDIAN_EVERYDAY_RECIPES_3,
  ...INDONESIAN_TRADITIONAL_RECIPES_2,
  ...INDONESIAN_TRADITIONAL_RECIPES_3,
  ...INDONESIAN_EVERYDAY_RECIPES_2,
  ...INDONESIAN_EVERYDAY_RECIPES_3,
  ...ITALIAN_TRADITIONAL_RECIPES_2,
  ...ITALIAN_TRADITIONAL_RECIPES_3,
  ...ITALIAN_EVERYDAY_RECIPES_2,
  ...ITALIAN_EVERYDAY_RECIPES_3,
  ...JAPANESE_TRADITIONAL_RECIPES_2,
  ...JAPANESE_TRADITIONAL_RECIPES_3,
  ...JAPANESE_EVERYDAY_RECIPES_2,
  ...JAPANESE_EVERYDAY_RECIPES_3,
  ...KOREAN_TRADITIONAL_RECIPES_2,
  ...KOREAN_TRADITIONAL_RECIPES_3,
  ...KOREAN_EVERYDAY_RECIPES_2,
  ...KOREAN_EVERYDAY_RECIPES_3,
  ...MALAY_TRADITIONAL_RECIPES_2,
  ...MALAY_TRADITIONAL_RECIPES_3,
  ...MALAY_EVERYDAY_RECIPES_2,
  ...MALAY_EVERYDAY_RECIPES_3,
  ...MALAYSIAN_TRADITIONAL_RECIPES_2,
  ...MALAYSIAN_TRADITIONAL_RECIPES_3,
  ...MALAYSIAN_EVERYDAY_RECIPES_2,
  ...MALAYSIAN_EVERYDAY_RECIPES_3,
  ...MEXICAN_TRADITIONAL_RECIPES_2,
  ...MEXICAN_TRADITIONAL_RECIPES_3,
  ...MEXICAN_EVERYDAY_RECIPES_2,
  ...MEXICAN_EVERYDAY_RECIPES_3,
  ...MIDDLE_EASTERN_TRADITIONAL_RECIPES_2,
  ...MIDDLE_EASTERN_TRADITIONAL_RECIPES_3,
  ...MIDDLE_EASTERN_EVERYDAY_RECIPES_2,
  ...MIDDLE_EASTERN_EVERYDAY_RECIPES_3,
  ...THAI_TRADITIONAL_RECIPES_2,
  ...THAI_TRADITIONAL_RECIPES_3,
  ...THAI_EVERYDAY_RECIPES_2,
  ...THAI_EVERYDAY_RECIPES_3,
  ...WESTERN_TRADITIONAL_RECIPES_2,
  ...WESTERN_TRADITIONAL_RECIPES_3,
  ...WESTERN_EVERYDAY_RECIPES_2,
  ...WESTERN_EVERYDAY_RECIPES_3,
]

/**
 * Filter a fallback pool down to recipes whose titles match a requested
 * dish name (2026-12-05 specific-dish expansion). Best-effort matching:
 * a recipe matches when its title contains every meaningful word of the
 * request (with simple plural tolerance). An empty result means no
 * library recipe matches, and the caller relaxes honestly with a warning.
 */
export function filterFallbackPoolByDishName(
  pool: FallbackRecipe[],
  dishName: string,
): FallbackRecipe[] {
  const tokens = dishName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3)
  if (tokens.length === 0) {
    return []
  }

  const titleMatches = (recipe: FallbackRecipe, token: string): boolean => {
    const words = recipe.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
    return words.some(
      (word) =>
        word === token ||
        (token.length >= 4 && word.startsWith(token)) ||
        (word.length >= 4 && token.startsWith(word)),
    )
  }

  return pool.filter((recipe) => tokens.every((token) => titleMatches(recipe, token)))
}

/**
 * Titles that mark the fried-rice / rice-bowl suggestion formats the recipe
 * generator deliberately de-duplicates (2026-12-05): once one such dish is
 * already in a suggestion set, the fallback fill avoids adding another.
 */
const RICE_DISH_FORMAT_PATTERN = /\b(fried rice|rice bowl|nasi goreng|fried-rice)\b/i

export function isRiceDishFormat(title: string): boolean {
  return RICE_DISH_FORMAT_PATTERN.test(title)
}

/**
 * Memoised hard-constraint filter (added with the 6500-recipe library
 * expansion, 2026-12-05): the meal-plan fallback evaluates up to 224
 * rotations of the SAME constraints within one request and the recipe
 * generator's fill loop repeats its constraints too — only the seed
 * differs, and the seed is applied after filtering. Re-scanning 6500
 * recipes with allergen checks each time cost ~18 ms per call, so the
 * cache turns a worst-case plan build from seconds into one scan. The
 * cache is keyed by pool identity (WeakMap), so tests that pass custom
 * pools keep full isolation; the library arrays are immutable module
 * content, so entries never go stale.
 */
const hardFilterCache = new WeakMap<FallbackRecipe[], Map<string, FallbackRecipe[]>>()

function hardFilterPool(
  pool: FallbackRecipe[],
  allergies: AllergenId[],
  dietaryPreferences: DietaryPreferenceId[],
  equipment: EquipmentId[] | undefined,
  customAllergies: string[],
): FallbackRecipe[] {
  let byConstraints = hardFilterCache.get(pool)
  if (!byConstraints) {
    byConstraints = new Map()
    hardFilterCache.set(pool, byConstraints)
  }
  const cacheKey = JSON.stringify([
    allergies,
    dietaryPreferences,
    equipment !== undefined && equipment.length > 0 ? equipment : null,
    customAllergies,
  ])
  const cached = byConstraints.get(cacheKey)
  if (cached) {
    return cached
  }

  const filtered = pool.filter((recipe) => {
    // Allergen check via the same deterministic engine used for Gemini output.
    const allergenCheck = checkAllergens(recipe.ingredients, allergies)
    if (allergenCheck.conflicts.length > 0) {
      return false
    }
    // Free-text allergies: conservative ingredient-name match.
    if (checkCustomAllergens(recipe.ingredients, customAllergies).length > 0) {
      return false
    }
    // Vegetarian / vegan preferences are hard requirements.
    if (dietaryPreferences.includes('vegetarian') && !recipe.dietTags.includes('vegetarian')) {
      return false
    }
    if (dietaryPreferences.includes('vegan') && !recipe.dietTags.includes('vegan')) {
      return false
    }
    // Equipment is a hard requirement: never suggest a recipe whose methods
    // need something the user does not own. Untagged recipes need a stove.
    if (equipment !== undefined && equipment.length > 0) {
      const required: EquipmentId[] =
        recipe.equipment === undefined ? ['stove'] : recipe.equipment
      if (!required.every((item) => equipment.includes(item))) {
        return false
      }
    }
    return true
  })

  byConstraints.set(cacheKey, filtered)
  return filtered
}

/**
 * Select a deterministic fallback recipe.
 *
 * Allergies (registry and free-text), vegetarian/vegan preferences and
 * (when provided) the user's equipment are HARD constraints. Cuisine and
 * cooking time are SOFT constraints: when nothing matches, the constraint
 * is relaxed with an explicit warning. Never silently. Returns null when
 * no recipe can satisfy the hard constraints.
 *
 * `preferredIngredients` (2026-12-05) is an even softer tier: names (already
 * canonicalised) of the user's tier-1 centerpieces. Candidates containing
 * one of them win when any exist, with no warning otherwise — it is a
 * steering preference, not a promise.
 */
export function selectFallbackRecipe(
  allergies: AllergenId[],
  dietaryPreferences: DietaryPreferenceId[],
  cuisine: CuisineId,
  maxCookingMinutes: number,
  seed: number,
  pool: FallbackRecipe[] = FALLBACK_RECIPES,
  equipment?: EquipmentId[],
  customAllergies: string[] = [],
  preferredIngredients: string[] = [],
): { recipe: FallbackRecipe | null; warnings: string[] } {
  const warnings: string[] = []

  const hardFiltered = hardFilterPool(pool, allergies, dietaryPreferences, equipment, customAllergies)

  if (hardFiltered.length === 0) {
    return { recipe: null, warnings }
  }

  let candidates = hardFiltered

  // Soft: cuisine match.
  if (cuisine && cuisine !== 'any') {
    const cuisineMatches = candidates.filter((r) => r.cuisine === cuisine)
    if (cuisineMatches.length > 0) {
      candidates = cuisineMatches
    } else {
      warnings.push(
        `No BiteWise library recipe matched ${CUISINE_LABELS[cuisine] ?? cuisine} cuisine, so a different cuisine was used.`,
      )
    }
  }

  // Soft: total time fit.
  const timeMatches = candidates.filter(
    (r) => r.prepTimeMinutes + r.cookTimeMinutes <= maxCookingMinutes,
  )
  if (timeMatches.length > 0) {
    candidates = timeMatches
  } else {
    warnings.push(
      'The closest library recipe takes a little longer than the cooking time you selected.',
    )
  }

  // Softest: the user's identified main ingredient (tier-1 centerpiece).
  // Steering only: applied when matches exist, silently skipped otherwise.
  if (preferredIngredients.length > 0) {
    const preferred = candidates.filter((r) =>
      r.ingredients.some((ingredient) => preferredIngredients.includes(ingredient.name)),
    )
    if (preferred.length > 0) {
      candidates = preferred
    }
  }

  // Deterministic rotation using the seed.
  const index = Math.abs(Math.floor(seed)) % candidates.length
  return { recipe: candidates[index], warnings }
}

/** Scale fallback ingredient quantities from base servings to target servings. */
export function scaleFallbackIngredients(
  recipe: FallbackRecipe,
  servings: number,
): Array<{ name: string; quantity: number; unit: string }> {
  const factor = servings / recipe.baseServings
  return recipe.ingredients.map((ingredient) => ({
    name: ingredient.name,
    quantity: round2(ingredient.quantity * factor),
    unit: ingredient.unit,
  }))
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}
