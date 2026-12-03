import { describe, expect, it } from 'vitest'

import {
  ASSISTANT_DISCLAIMER,
  ASSISTANT_SUGGESTED_QUESTIONS,
  FAQ_ENTRIES,
  matchFaqEntry,
  resolveCatalogueFood,
  validateLogFoodAction,
} from '@shared/assistant'

const EM_DASH = /[\u2014\u2013]/

describe('matchFaqEntry — deterministic keyword matching', () => {
  it('matches a logging question to the log-meal entry', () => {
    const entry = matchFaqEntry('How do I log a meal I actually ate?')
    expect(entry?.id).toBe('log-meal')
  })

  it('matches case-insensitively', () => {
    const entry = matchFaqEntry('WHAT IS GUEST MODE?')
    expect(entry?.id).toBe('guest-mode')
  })

  it('matches a budget question to the budget entry', () => {
    const entry = matchFaqEntry('why am i over my weekly budget?')
    expect(entry?.id).toBe('budget-planner')
  })

  it('returns null when nothing matches (honest cannot-answer path)', () => {
    expect(matchFaqEntry('zzz qqq xxx vvv')).toBeNull()
  })

  it('prefers the stronger match when multiple entries hit', () => {
    // "student" (7 chars) beats "plan" (4 chars) on keyword-length scoring.
    const entry = matchFaqEntry('how does the student plan work?')
    expect(entry?.id).toBe('student-mode')
  })

  it('is deterministic: the same question always returns the same entry', () => {
    const question = 'how do I replace an ingredient in the editor?'
    expect(matchFaqEntry(question)?.id).toBe(matchFaqEntry(question)?.id)
    expect(matchFaqEntry(question)?.id).toBe('substitution')
  })
})

describe('FAQ and assistant copy integrity', () => {
  it('every FAQ answer is non-empty and length-bounded', () => {
    for (const entry of FAQ_ENTRIES) {
      expect(entry.answer.trim().length).toBeGreaterThan(0)
      expect(entry.answer.length).toBeLessThanOrEqual(900)
      expect(entry.keywords.length).toBeGreaterThan(0)
    }
  })

  it('contains no em-dashes in any user-visible assistant copy', () => {
    for (const entry of FAQ_ENTRIES) {
      expect(entry.answer).not.toMatch(EM_DASH)
    }
    for (const question of ASSISTANT_SUGGESTED_QUESTIONS) {
      expect(question).not.toMatch(EM_DASH)
    }
    expect(ASSISTANT_DISCLAIMER).not.toMatch(EM_DASH)
  })

  it('has unique entry ids and unique suggested questions', () => {
    const ids = FAQ_ENTRIES.map((entry) => entry.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(ASSISTANT_SUGGESTED_QUESTIONS).size).toBe(
      ASSISTANT_SUGGESTED_QUESTIONS.length,
    )
  })
})

describe('resolveCatalogueFood — trusted catalogue resolution', () => {
  it('resolves by canonical id', () => {
    expect(resolveCatalogueFood('egg')?.id).toBe('egg')
  })

  it('resolves by display name case-insensitively', () => {
    expect(resolveCatalogueFood('EGG')?.id).toBe('egg')
  })

  it('resolves by alias', () => {
    expect(resolveCatalogueFood('telur')?.id).toBe('egg')
  })

  it('resolves a free-text phrase containing the alias as whole tokens', () => {
    expect(resolveCatalogueFood('boiled eggs')?.id).toBe('egg')
  })

  it('returns null for a food outside the catalogue (nothing invented)', () => {
    expect(resolveCatalogueFood('dragon fruit')).toBeNull()
  })

  it('returns null for empty or whitespace input', () => {
    expect(resolveCatalogueFood('')).toBeNull()
    expect(resolveCatalogueFood('   ')).toBeNull()
  })
})

describe('validateLogFoodAction — deterministic proposal validation', () => {
  it('accepts a valid proposal and normalises it to the catalogue item', () => {
    const result = validateLogFoodAction({
      food: 'egg',
      quantity: 2,
      unit: 'piece',
      mealSlot: 'breakfast',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.action).toEqual({
        kind: 'log-food',
        foodId: 'egg',
        displayName: 'Egg',
        quantity: 2,
        unit: 'piece',
        mealSlot: 'breakfast',
      })
    }
  })

  it('resolves the food by alias and normalises casing of unit and slot', () => {
    const result = validateLogFoodAction({
      food: 'boiled eggs',
      quantity: 1,
      unit: 'Piece',
      mealSlot: 'Breakfast',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.action.foodId).toBe('egg')
      expect(result.action.unit).toBe('piece')
      expect(result.action.mealSlot).toBe('breakfast')
    }
  })

  it('rounds the quantity to one decimal place', () => {
    const result = validateLogFoodAction({
      food: 'rice',
      quantity: 123.456,
      unit: 'g',
      mealSlot: 'lunch',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.action.quantity).toBe(123.5)
    }
  })

  it('rejects a food outside the trusted catalogue', () => {
    const result = validateLogFoodAction({
      food: 'dragon fruit',
      quantity: 1,
      unit: 'piece',
      mealSlot: 'snack',
    })
    expect(result).toEqual({ ok: false, reason: 'unknown-food' })
  })

  it('rejects non-objects and missing food', () => {
    expect(validateLogFoodAction(null)).toEqual({ ok: false, reason: 'not-an-object' })
    expect(validateLogFoodAction('egg')).toEqual({ ok: false, reason: 'not-an-object' })
    expect(
      validateLogFoodAction({ quantity: 1, unit: 'g', mealSlot: 'lunch' }),
    ).toEqual({ ok: false, reason: 'invalid-food' })
  })

  it('rejects non-finite, zero, negative and absurd quantities', () => {
    const base = { food: 'egg', unit: 'piece', mealSlot: 'breakfast' }
    expect(validateLogFoodAction({ ...base, quantity: 0 })).toEqual({
      ok: false,
      reason: 'quantity-out-of-range',
    })
    expect(validateLogFoodAction({ ...base, quantity: -3 })).toEqual({
      ok: false,
      reason: 'quantity-out-of-range',
    })
    expect(validateLogFoodAction({ ...base, quantity: 3000 })).toEqual({
      ok: false,
      reason: 'quantity-out-of-range',
    })
    expect(validateLogFoodAction({ ...base, quantity: Number.NaN })).toEqual({
      ok: false,
      reason: 'invalid-quantity',
    })
    expect(validateLogFoodAction({ ...base, quantity: 'two' })).toEqual({
      ok: false,
      reason: 'invalid-quantity',
    })
  })

  it('rejects units outside the portion-calculator whitelist', () => {
    const result = validateLogFoodAction({
      food: 'egg',
      quantity: 1,
      unit: 'litre',
      mealSlot: 'breakfast',
    })
    expect(result).toEqual({ ok: false, reason: 'unknown-unit' })
  })

  it('rejects meal slots outside the enum', () => {
    const result = validateLogFoodAction({
      food: 'egg',
      quantity: 1,
      unit: 'piece',
      mealSlot: 'supper',
    })
    expect(result).toEqual({ ok: false, reason: 'unknown-meal-slot' })
  })
})
