import { createContext, useContext, useEffect, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { auth, googleProvider } from '../services/firebase'

const Ctx = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, u => {
      setUser(u)
      setLoading(false)
    })
    return unsub
  }, [])

  function mapAuthError(error) {
    const code = error?.code || ''

    if (code === 'auth/operation-not-allowed') {
      return 'This sign-in method is not enabled in Firebase Authentication. Enable it in Firebase Console > Authentication > Sign-in method.'
    }
    if (code === 'auth/invalid-email') return 'Please enter a valid email address.'
    if (code === 'auth/missing-password') return 'Please enter your password.'
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Email or password is incorrect.'
    }
    if (code === 'auth/email-already-in-use') return 'This email is already in use. Try signing in instead.'
    if (code === 'auth/weak-password') return 'Password is too weak. Use at least 6 characters.'
    if (code === 'auth/popup-closed-by-user') return 'Sign-in popup was closed before completing authentication.'
    if (code === 'auth/popup-blocked') return 'Popup was blocked by the browser. Allow popups and try again.'
    if (code === 'auth/network-request-failed') return 'Network error. Check your connection and try again.'
    return error?.message || 'Authentication failed. Please try again.'
  }

  async function signInWithGoogle() {
    try {
      return await signInWithPopup(auth, googleProvider)
    } catch (e) {
      // Some environments block popups; redirect is a safe fallback.
      if (e?.code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, googleProvider)
        return
      }
      throw new Error(mapAuthError(e))
    }
  }

  async function signInWithEmail(email, password) {
    try {
      return await signInWithEmailAndPassword(auth, email, password)
    } catch (e) {
      throw new Error(mapAuthError(e))
    }
  }

  async function signUpWithEmail({ name, email, password }) {
    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password)
      if (name) {
        await updateProfile(credential.user, { displayName: name })
      }
      return credential
    } catch (e) {
      throw new Error(mapAuthError(e))
    }
  }

  async function logout() {
    await signOut(auth)
  }

  return <Ctx.Provider value={{ user, loading, signInWithGoogle, signInWithEmail, signUpWithEmail, logout, login: signInWithGoogle }}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
