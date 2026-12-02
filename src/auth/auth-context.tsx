import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { User } from 'firebase/auth'

import {
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  subscribeToAuthChanges,
} from '@/services/auth-service'
import { isFirebaseConfigured } from '@/services/firebase'
import {
  clearGuestData,
  createEmptyGuestData,
  readGuestData,
  writeGuestData,
} from '@/services/guest-storage'
import {
  executeGuestMigration,
  summariseGuestRecords,
  type MigrationSummary,
} from '@/services/guest-migration-service'
import type { GuestData } from '@/types/guest'

interface AuthContextValue {
  /** Firebase auth user, null when signed out or in guest mode */
  user: User | null
  /** True while Firebase auth state is being determined */
  loading: boolean
  /** True when the user has entered guest mode */
  isGuest: boolean
  /** Current guest data, null when not in guest mode */
  guestData: GuestData | null
  /** Firebase configuration status */
  firebaseConfigured: boolean
  /** Enter guest mode */
  enterGuestMode: () => void
  /** Exit guest mode without clearing data */
  exitGuestMode: () => void
  /** Re-read guest data from localStorage after external updates */
  refreshGuestData: () => GuestData | null
  /** Sign up with email/password */
  signUp: (
    email: string,
    password: string,
    displayName: string,
  ) => Promise<{ error: string | null }>
  /** Sign in with email/password */
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  /** Sign in with Google */
  signInGoogle: () => Promise<{ error: string | null }>
  /** Send password reset email */
  resetPassword: (email: string) => Promise<{ error: string | null }>
  /** Sign out and return to welcome page */
  logout: () => Promise<{ error: string | null }>
  /** Clear guest data permanently */
  clearGuest: () => void
  /** True while guest data is being transferred into the account. */
  migrationRunning: boolean
  /**
   * Result of the automatic guest-to-account migration, shown as a
   * notice card. Non-null from the moment the transfer finishes (the
   * guest data is migrated automatically on sign-in/sign-up — no
   * permission prompt) until it is dismissed or the user signs out.
   */
  migrationResult: MigrationSummary | null
  /** Re-run the migration after a failure (guest data was preserved). */
  retryMigration: () => Promise<void>
  /** Dismiss the migration result notice. */
  dismissMigrationResult: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

interface AuthProviderProps {
  children: ReactNode
}

function initialiseGuestState(): { guest: boolean; data: GuestData | null } {
  const data = readGuestData()
  return { guest: data !== null, data }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const firebaseConfigured = isFirebaseConfigured()

  // Initialise guest state from localStorage synchronously
  const [guestState, setGuestState] = useState(initialiseGuestState)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(firebaseConfigured)
  const [migrationRunning, setMigrationRunning] = useState(false)
  const [migrationResult, setMigrationResult] = useState<MigrationSummary | null>(
    null,
  )
  const previousUserRef = useRef<User | null>(null)

  /**
   * Transfer guest localStorage data into the signed-in account
   * automatically (2026-12-03 product decision): the migration runs as
   * soon as the user signs in or signs up — no permission prompt. The
   * guest data is still cleared only after the migration service
   * verified every destination document (LS-08); on failure it is
   * preserved and the result notice offers a retry.
   */
  const migrateGuestData = useCallback(async (firebaseUser: User) => {
    const data = readGuestData()
    if (!data || summariseGuestRecords(data).total === 0) {
      return
    }
    setMigrationRunning(true)
    try {
      const summary = await executeGuestMigration(firebaseUser, data)
      if (summary.verified) {
        clearGuestData()
        setGuestState({ guest: false, data: null })
      }
      setMigrationResult(summary)
    } catch (error) {
      setMigrationResult({
        status: 'error',
        verified: false,
        written: 0,
        skipped: [],
        replaced: [],
        error:
          error instanceof Error
            ? error.message
            : 'The import could not be completed. Please try again.',
      })
    } finally {
      setMigrationRunning(false)
    }
  }, [])

  // Subscribe to Firebase auth state changes
  useEffect(() => {
    if (!firebaseConfigured) {
      return
    }

    const unsubscribe = subscribeToAuthChanges((firebaseUser) => {
      const wasSignedIn = previousUserRef.current !== null
      previousUserRef.current = firebaseUser
      setUser(firebaseUser)
      setLoading(false)

      // When a user signs in, exit guest mode view
      if (firebaseUser) {
        setGuestState({ guest: false, data: null })

        // Auto-migrate guest data on the signed-out -> signed-in
        // transition (sign-in, sign-up or a session restore after a
        // reload; re-emissions for the same session do not re-trigger).
        if (!wasSignedIn) {
          void migrateGuestData(firebaseUser)
        }
      } else {
        // Signed out (explicit sign-out or an expired session): drop
        // any stale migration result.
        setMigrationResult(null)
      }
    })

    return unsubscribe
  }, [firebaseConfigured, migrateGuestData])

  const enterGuestMode = useCallback(() => {
    const existing = readGuestData()
    if (existing) {
      setGuestState({ guest: true, data: existing })
      return
    }

    // Create fresh guest data
    const fresh = createEmptyGuestData()

    if (writeGuestData(fresh)) {
      setGuestState({ guest: true, data: fresh })
    }
  }, [])

  const exitGuestMode = useCallback(() => {
    setGuestState({ guest: false, data: null })
  }, [])

  const refreshGuestData = useCallback((): GuestData | null => {
    const data = readGuestData()
    setGuestState({ guest: data !== null, data })
    return data
  }, [])

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      const result = await signUpWithEmail(email, password, displayName)
      if (result.success) {
        // The auth-state subscription detects the sign-in transition
        // and auto-migrates any guest data.
        exitGuestMode()
      }
      return { error: result.error }
    },
    [exitGuestMode],
  )

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await signInWithEmail(email, password)
      if (result.success) {
        // The auth-state subscription detects the sign-in transition
        // and auto-migrates any guest data.
        exitGuestMode()
      }
      return { error: result.error }
    },
    [exitGuestMode],
  )

  const signInGoogle = useCallback(async () => {
    const result = await signInWithGoogle()
    if (result.success) {
      exitGuestMode()
    }
    return { error: result.error }
  }, [exitGuestMode])

  const resetPassword = useCallback(async (email: string) => {
    const result = await sendPasswordReset(email)
    return { error: result.error }
  }, [])

  const logout = useCallback(async () => {
    // Clear guest session but preserve guest data for future return
    setGuestState({ guest: false, data: null })
    setMigrationResult(null)
    const result = await signOutUser()
    return { error: result.error }
  }, [])

  /** Re-run the migration after a failure (guest data was preserved). */
  const retryMigration = useCallback(async () => {
    if (user) {
      await migrateGuestData(user)
    }
  }, [user, migrateGuestData])

  const dismissMigrationResult = useCallback(() => {
    setMigrationResult(null)
  }, [])

  const clearGuest = useCallback(() => {
    clearGuestData()
    setGuestState({ guest: false, data: null })
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isGuest: guestState.guest,
      guestData: guestState.data,
      firebaseConfigured,
      enterGuestMode,
      exitGuestMode,
      refreshGuestData,
      signUp,
      signIn,
      signInGoogle,
      resetPassword,
      logout,
      clearGuest,
      migrationRunning,
      migrationResult,
      retryMigration,
      dismissMigrationResult,
    }),
    [
      user,
      loading,
      guestState,
      firebaseConfigured,
      enterGuestMode,
      exitGuestMode,
      refreshGuestData,
      signUp,
      signIn,
      signInGoogle,
      resetPassword,
      logout,
      clearGuest,
      migrationRunning,
      migrationResult,
      retryMigration,
      dismissMigrationResult,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/** Hook to access the auth context. Must be used inside AuthProvider. */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
