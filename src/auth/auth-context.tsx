import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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
  /**
   * Guest data found at sign-in that can be imported into the account.
   * Non-null only between a successful sign-in/sign-up and the user
   * accepting or declining the migration prompt.
   */
  pendingMigration: GuestData | null
  /** Import the pending guest data into the signed-in account. */
  acceptMigration: () => Promise<MigrationSummary | null>
  /** Decline the migration; the guest data stays in this browser. */
  declineMigration: () => void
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
  const [pendingMigration, setPendingMigration] = useState<GuestData | null>(
    null,
  )

  // Subscribe to Firebase auth state changes
  useEffect(() => {
    if (!firebaseConfigured) {
      return
    }

    const unsubscribe = subscribeToAuthChanges((firebaseUser) => {
      setUser(firebaseUser)
      setLoading(false)

      // When a user signs in, exit guest mode view
      if (firebaseUser) {
        setGuestState({ guest: false, data: null })
      }
    })

    return unsubscribe
  }, [firebaseConfigured])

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

  /**
   * Offer the guest-to-account migration after a successful sign-in or
   * sign-up: guest localStorage data with at least one migratable record
   * (ARCHITECTURE §15, PRD §11.4). The prompt itself asks for the
   * explicit permission.
   */
  const maybeOfferMigration = useCallback(() => {
    const data = readGuestData()
    if (data && summariseGuestRecords(data).total > 0) {
      setPendingMigration(data)
    }
  }, [])

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      const result = await signUpWithEmail(email, password, displayName)
      if (result.success) {
        exitGuestMode()
        maybeOfferMigration()
      }
      return { error: result.error }
    },
    [exitGuestMode, maybeOfferMigration],
  )

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await signInWithEmail(email, password)
      if (result.success) {
        exitGuestMode()
        maybeOfferMigration()
      }
      return { error: result.error }
    },
    [exitGuestMode, maybeOfferMigration],
  )

  const signInGoogle = useCallback(async () => {
    const result = await signInWithGoogle()
    if (result.success) {
      exitGuestMode()
      maybeOfferMigration()
    }
    return { error: result.error }
  }, [exitGuestMode, maybeOfferMigration])

  const resetPassword = useCallback(async (email: string) => {
    const result = await sendPasswordReset(email)
    return { error: result.error }
  }, [])

  const logout = useCallback(async () => {
    // Clear guest session but preserve guest data for future return
    setGuestState({ guest: false, data: null })
    setPendingMigration(null)
    const result = await signOutUser()
    return { error: result.error }
  }, [])

  /**
   * Import the pending guest data. The guest localStorage is cleared
   * only after the migration service verified every destination
   * document (LS-08); on failure the data is preserved for a retry.
   */
  const acceptMigration = useCallback(async (): Promise<MigrationSummary | null> => {
    if (!user || !pendingMigration) {
      return null
    }
    const summary = await executeGuestMigration(user, pendingMigration)
    if (summary.verified) {
      clearGuestData()
      setPendingMigration(null)
    }
    return summary
  }, [user, pendingMigration])

  const declineMigration = useCallback(() => {
    // The guest data stays in this browser; the prompt can reappear on
    // the next sign-in while the data exists.
    setPendingMigration(null)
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
      pendingMigration,
      acceptMigration,
      declineMigration,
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
      pendingMigration,
      acceptMigration,
      declineMigration,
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
