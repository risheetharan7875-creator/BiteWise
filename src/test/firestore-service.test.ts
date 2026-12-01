import { describe, expect, it } from 'vitest'

import type { UserProfile } from '@/types/firestore'

describe('firestore-service type contracts', () => {
  it('UserProfile has all required fields', () => {
    const profile: UserProfile = {
      uid: 'test-uid',
      email: 'test@example.com',
      displayName: 'Test User',
      currency: 'MYR',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    expect(profile.uid).toBe('test-uid')
    expect(profile.email).toBe('test@example.com')
    expect(profile.displayName).toBe('Test User')
    expect(profile.currency).toBe('MYR')
    expect(() => new Date(profile.createdAt)).not.toThrow()
    expect(() => new Date(profile.updatedAt)).not.toThrow()
  })
})

describe('auth-service exports', () => {
  it('exports expected functions', async () => {
    const authModule = await import('@/services/auth-service')
    expect(typeof authModule.subscribeToAuthChanges).toBe('function')
    expect(typeof authModule.signOutUser).toBe('function')
  })
})
