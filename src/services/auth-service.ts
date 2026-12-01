import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'

import { getFirebaseAuth, isFirebaseConfigured } from './firebase'

export interface AuthOperationResult {
  success: boolean
  error: string | null
}

/** Register a new user with email and password. */
export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string,
): Promise<AuthOperationResult> {
  try {
    const auth = getFirebaseAuth()
    const credential = await createUserWithEmailAndPassword(auth, email, password)

    if (displayName) {
      await updateProfile(credential.user, { displayName })
    }

    return { success: true, error: null }
  } catch (error) {
    return { success: false, error: toAuthErrorMessage(error) }
  }
}

/** Sign in an existing user with email and password. */
export async function signInWithEmail(
  email: string,
  password: string,
): Promise<AuthOperationResult> {
  try {
    const auth = getFirebaseAuth()
    await signInWithEmailAndPassword(auth, email, password)
    return { success: true, error: null }
  } catch (error) {
    return { success: false, error: toAuthErrorMessage(error) }
  }
}

/** Sign in with Google using a popup. */
export async function signInWithGoogle(): Promise<AuthOperationResult> {
  try {
    const auth = getFirebaseAuth()
    const provider = new GoogleAuthProvider()
    await signInWithPopup(auth, provider)
    return { success: true, error: null }
  } catch (error) {
    return { success: false, error: toAuthErrorMessage(error) }
  }
}

/** Send a password reset email. */
export async function sendPasswordReset(email: string): Promise<AuthOperationResult> {
  try {
    const auth = getFirebaseAuth()
    await sendPasswordResetEmail(auth, email)
    return { success: true, error: null }
  } catch (error) {
    return { success: false, error: toAuthErrorMessage(error) }
  }
}

/** Sign out the current user. */
export async function signOutUser(): Promise<AuthOperationResult> {
  try {
    const auth = getFirebaseAuth()
    await signOut(auth)
    return { success: true, error: null }
  } catch (error) {
    return { success: false, error: toAuthErrorMessage(error) }
  }
}

/**
 * Subscribe to authentication state changes.
 * Returns an unsubscribe function.
 */
export function subscribeToAuthChanges(
  callback: (user: User | null) => void,
): () => void {
  if (!isFirebaseConfigured()) {
    callback(null)
    return () => {}
  }

  const auth = getFirebaseAuth()
  return onAuthStateChanged(auth, callback)
}

/** Convert Firebase auth errors to readable messages. */
function toAuthErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code: string }).code

    switch (code) {
      case 'auth/email-already-in-use':
        return 'An account with this email already exists.'
      case 'auth/invalid-email':
        return 'Please enter a valid email address.'
      case 'auth/weak-password':
        return 'Password must be at least 6 characters.'
      case 'auth/user-not-found':
        return 'No account found with this email.'
      case 'auth/wrong-password':
        return 'Incorrect password. Please try again.'
      case 'auth/invalid-credential':
        return 'Incorrect email or password.'
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait and try again.'
      case 'auth/popup-closed-by-user':
        return 'Sign-in was cancelled.'
      case 'auth/popup-blocked':
        return 'Popup was blocked by your browser. Please allow popups.'
      case 'auth/network-request-failed':
        return 'Network error. Please check your connection.'
      default:
        return 'Authentication failed. Please try again.'
    }
  }

  return 'An unexpected error occurred.'
}
