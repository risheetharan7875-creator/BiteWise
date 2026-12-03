/**
 * Student Survival Mode profile storage (Phase 6).
 *
 * A single profile per session: Firestore document at
 * `users/{uid}/profile/student` for registered users (the profile
 * subcollection permitted by the rules published in Phase 1), the optional
 * `studentProfile` field of the guest payload for guests. The two shapes
 * match field-for-field, exactly like every other BiteWise feature.
 */

import type { StudentProfile } from '@shared/student-mode'
import type { EquipmentId, AllergenId, CuisineId } from '@shared/types'
import { isCuisineId, isCleanCustomEntry, isEquipmentId } from '@shared/student-mode'

import type { User } from 'firebase/auth'

import {
  loadUserStudentProfile,
  saveUserStudentProfile,
} from './firestore-service'
import { readGuestData, touchGuestData, writeGuestData } from './guest-storage'
import type { GuestData, GuestStudentProfile } from '@/types/guest'
import type { StudentProfileDocument } from '@/types/firestore'

export interface StudentStoreUser {
  user: User | null
  guestData: GuestData | null
}

const ALLERGEN_SET = new Set<string>([
  'milk',
  'egg',
  'peanut',
  'tree_nut',
  'soy',
  'wheat',
  'fish',
  'shellfish',
  'sesame',
  'mustard',
  'mollusc',
])

/** Coerce a stored profile of unknown age into a valid StudentProfile. */
function sanitiseStudentProfile(raw: unknown): StudentProfile | null {
  if (typeof raw !== 'object' || raw === null) {
    return null
  }
  const v = raw as Record<string, unknown>
  const preset = v.preset
  if (
    preset !== 'tight' &&
    preset !== 'standard' &&
    preset !== 'comfortable' &&
    preset !== 'custom'
  ) {
    return null
  }
  const experience = v.experience
  if (experience !== 'beginner' && experience !== 'some-experience' && experience !== 'confident') {
    return null
  }
  const customWeeklyBudget =
    typeof v.customWeeklyBudget === 'number' && v.customWeeklyBudget > 0
      ? v.customWeeklyBudget
      : 50
  const maxCookTimeMinutes =
    typeof v.maxCookTimeMinutes === 'number' && v.maxCookTimeMinutes > 0
      ? Math.round(v.maxCookTimeMinutes)
      : 30
  const equipment = Array.isArray(v.equipment)
    ? (v.equipment.filter(isEquipmentId) as EquipmentId[])
    : []
  const allergies = Array.isArray(v.allergies)
    ? (v.allergies.filter(
        (item): item is AllergenId => typeof item === 'string' && ALLERGEN_SET.has(item),
      ) as AllergenId[])
    : []
  // New optional fields (2026-12 UX expansion): anything unreadable or too
  // old to have them degrades to the previous behaviour.
  const cuisine: CuisineId = isCuisineId(v.cuisine) ? v.cuisine : 'any'
  const customAllergies = Array.isArray(v.customAllergies)
    ? v.customAllergies
        .filter(isCleanCustomEntry)
        .map((item) => item.trim())
        .slice(0, 10)
    : []
  const customEquipment = Array.isArray(v.customEquipment)
    ? v.customEquipment
        .filter(isCleanCustomEntry)
        .map((item) => item.trim())
        .slice(0, 8)
    : []
  return {
    preset,
    customWeeklyBudget,
    equipment,
    experience,
    maxCookTimeMinutes,
    allergies,
    cuisine,
    customAllergies,
    customEquipment,
  }
}

/** Load the saved student profile, or null when none exists yet. */
export async function loadStudentProfile({
  user,
  guestData,
}: StudentStoreUser): Promise<StudentProfile | null> {
  if (user) {
    const document = await loadUserStudentProfile(user.uid)
    return document ? sanitiseStudentProfile(document) : null
  }
  const data = readGuestData() ?? guestData
  const stored = data?.studentProfile
  return stored ? sanitiseStudentProfile(stored) : null
}

/** Create or replace the student profile for the current session. */
export async function saveStudentProfile(
  { user, guestData }: StudentStoreUser,
  profile: StudentProfile,
): Promise<StudentProfileDocument> {
  const now = new Date().toISOString()
  const document: StudentProfileDocument = {
    id: 'student',
    ownerId: user?.uid ?? '',
    preset: profile.preset,
    customWeeklyBudget: profile.customWeeklyBudget,
    equipment: [...profile.equipment],
    experience: profile.experience,
    maxCookTimeMinutes: profile.maxCookTimeMinutes,
    allergies: [...profile.allergies],
    cuisine: profile.cuisine ?? 'any',
    customAllergies: [...(profile.customAllergies ?? [])],
    customEquipment: [...(profile.customEquipment ?? [])],
    createdAt: now,
    updatedAt: now,
  }

  if (user) {
    const existing = await loadUserStudentProfile(user.uid)
    await saveUserStudentProfile(user.uid, {
      ...document,
      createdAt: existing?.createdAt ?? now,
    })
    return document
  }

  const data = readGuestData() ?? guestData
  if (!data) {
    throw new Error('No active session to save the student profile into.')
  }

  const previous = data.studentProfile
  const stored: GuestStudentProfile = {
    ...profile,
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
  }
  const updated = touchGuestData({ ...data, studentProfile: stored })
  if (!writeGuestData(updated)) {
    throw new Error('Could not save the student profile to local storage.')
  }
  return document
}
