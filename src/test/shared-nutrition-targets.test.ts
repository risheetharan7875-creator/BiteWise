import { describe, expect, it } from 'vitest'

import {
  ACTIVITY_FACTORS,
  calculateBmr,
  calculateNutritionTargets,
  CALORIE_CEILING,
  CALORIE_FLOOR_FEMALE,
  CALORIE_FLOOR_MALE,
  NUTRITION_GOAL_SETTINGS,
} from '@shared/nutrition-targets'

describe('calculateBmr (Mifflin-St Jeor)', () => {
  it('computes the male formula', () => {
    // 10·70 + 6.25·170 − 5·30 + 5 = 1617.5 → 1618
    expect(calculateBmr('male', 70, 170, 30)).toBe(1618)
  })

  it('computes the female formula', () => {
    // 10·55 + 6.25·160 − 5·28 − 161 = 1249
    expect(calculateBmr('female', 55, 160, 28)).toBe(1249)
  })
})

describe('calculateNutritionTargets', () => {
  it('computes maintain targets with the balanced macro split', () => {
    const targets = calculateNutritionTargets({
      sex: 'male',
      age: 30,
      heightCm: 170,
      weightKg: 70,
      activityLevel: 'sedentary',
      goal: 'maintain',
    })

    // BMR 1618 × 1.2 = 1941.6 → 1942
    expect(targets.bmr).toBe(1618)
    expect(targets.tdee).toBe(1942)
    expect(targets.calories).toBe(1942)
    // protein 20% / 4 = 97.1 → 97; carbs 50% / 4 = 242.75 → 243; fat 30% / 9 = 64.7 → 65
    expect(targets.proteinGrams).toBe(97)
    expect(targets.carbGrams).toBe(243)
    expect(targets.fatGrams).toBe(65)
    expect(targets.method).toBe('mifflin-st-jeor')
  })

  it('applies the weight-loss multiplier and higher protein split', () => {
    const targets = calculateNutritionTargets({
      sex: 'female',
      age: 28,
      heightCm: 160,
      weightKg: 55,
      activityLevel: 'moderate',
      goal: 'lose',
    })

    // BMR 1249 × 1.55 = 1935.95 → 1936; × 0.85 = 1645.6 → 1646
    expect(targets.calories).toBe(1646)
    // protein 30% / 4 = 123.45 → 123; carbs 40% / 4 = 164.6 → 165; fat 30% / 9 = 54.9 → 55
    expect(targets.proteinGrams).toBe(123)
    expect(targets.carbGrams).toBe(165)
    expect(targets.fatGrams).toBe(55)
  })

  it('applies the gain multiplier', () => {
    const targets = calculateNutritionTargets({
      sex: 'male',
      age: 25,
      heightCm: 178,
      weightKg: 75,
      activityLevel: 'light',
      goal: 'gain',
    })

    // BMR = 750 + 1112.5 − 125 + 5 = 1742.5 → 1743 (wait: rounds to 1743)
    const bmr = calculateBmr('male', 75, 178, 25)
    expect(targets.calories).toBe(Math.round(Math.round(bmr * ACTIVITY_FACTORS.light) * 1.1))
  })

  it('never goes below the sex-specific calorie floor', () => {
    const female = calculateNutritionTargets({
      sex: 'female',
      age: 90,
      heightCm: 120,
      weightKg: 30,
      activityLevel: 'sedentary',
      goal: 'lose',
    })
    expect(female.calories).toBe(CALORIE_FLOOR_FEMALE)

    const male = calculateNutritionTargets({
      sex: 'male',
      age: 90,
      heightCm: 120,
      weightKg: 30,
      activityLevel: 'sedentary',
      goal: 'lose',
    })
    expect(male.calories).toBe(CALORIE_FLOOR_MALE)
  })

  it('never goes above the calorie ceiling', () => {
    const targets = calculateNutritionTargets({
      sex: 'male',
      age: 15,
      heightCm: 220,
      weightKg: 200,
      activityLevel: 'active',
      goal: 'gain',
    })
    expect(targets.calories).toBe(CALORIE_CEILING)
  })

  it('clamps out-of-range profile values instead of producing NaN', () => {
    const targets = calculateNutritionTargets({
      sex: 'female',
      age: Number.NaN,
      heightCm: -10,
      weightKg: Number.POSITIVE_INFINITY,
      activityLevel: 'nonsense' as never,
      goal: 'nonsense' as never,
    })

    expect(Number.isFinite(targets.calories)).toBe(true)
    expect(targets.age).toBeGreaterThanOrEqual(15)
    expect(targets.heightCm).toBeGreaterThanOrEqual(120)
    expect(targets.activityLevel).toBe('sedentary')
    expect(targets.goal).toBe('maintain')
  })

  it('macro energy splits sum to one for every goal', () => {
    for (const settings of Object.values(NUTRITION_GOAL_SETTINGS)) {
      expect(settings.carbs + settings.protein + settings.fat).toBeCloseTo(1)
    }
  })
})
