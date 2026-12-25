import { getApp, getApps, initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check'
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth'
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore'
import { firebaseConfig, firebaseConfigured, firestoreDatabaseId } from './firebase-config.js'

const firebaseApp = firebaseConfigured
  ? getApps().length
    ? getApp()
    : initializeApp(firebaseConfig)
  : null

if (firebaseApp && import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY) {
  initializeAppCheck(firebaseApp, {
    provider: new ReCaptchaV3Provider(import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  })
}

let authInstance = null

export function getFirebaseAuth() {
  if (!firebaseApp) throw new Error('Firebase is not configured.')
  if (!authInstance) {
    authInstance = getAuth(firebaseApp)
    // Send verification and reset emails in the visitor's language.
    authInstance.useDeviceLanguage()
  }
  return authInstance
}

export function getFirestoreDb() {
  if (!firebaseApp) throw new Error('Firebase is not configured.')
  return getFirestore(firebaseApp, firestoreDatabaseId)
}

export function getFirestoreErrorMessage(error) {
  if (error?.code === 'unavailable' || error?.code === 'failed-precondition') {
    return 'Could not reach the selected Firestore database. Check your connection, confirm the database is in Native mode (not Datastore mode), and verify VITE_FIREBASE_DATABASE_ID.'
  }
  if (error?.code === 'permission-denied') {
    return 'You do not have permission to do that. Make sure your email is verified, then try again.'
  }
  return cleanFirebaseMessage(error?.message) || 'Firestore request failed.'
}

const authErrorMessages = {
  'auth/email-already-in-use': 'An account already uses this email. Sign in instead.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/missing-email': 'Enter your email address.',
  'auth/missing-password': 'Enter your password.',
  'auth/weak-password': 'Choose a stronger password: at least 8 characters with a mix of letters and numbers.',
  'auth/password-does-not-meet-requirements':
    'That password does not meet this site’s requirements. Try a longer one with letters, numbers, and a symbol.',
  'auth/invalid-credential': 'That email and password combination was not recognized.',
  'auth/wrong-password': 'That email and password combination was not recognized.',
  'auth/user-not-found': 'That email and password combination was not recognized.',
  'auth/user-disabled': 'This account has been disabled. Contact support if you think this is a mistake.',
  'auth/too-many-requests': 'Too many attempts. Wait a little while, then try again.',
  'auth/network-request-failed': 'We could not reach the server. Check your connection and try again.',
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.',
  'auth/account-exists-with-different-credential':
    'This email is already registered with a different sign-in method. Sign in with your email and password instead.',
  'auth/requires-recent-login': 'For your security, sign in again to continue.',
  'auth/user-token-expired': 'Your session expired. Sign in again to continue.',
  'auth/admin-restricted-operation':
    'This sign-in method is disabled for this Firebase project. In Firebase Console, open Authentication → Sign-in method and enable it.',
  'auth/operation-not-allowed':
    'This sign-in method is disabled for this Firebase project. In Firebase Console, open Authentication → Sign-in method and enable it.',
  'auth/unauthorized-domain':
    'This site is not authorized for Firebase Authentication. Add its hostname in Firebase Console → Authentication → Settings → Authorized domains.',
}

/** Errors that mean the person backed out on purpose; nothing to show. */
const silentAuthErrors = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'])

export function isSilentAuthError(error) {
  return silentAuthErrors.has(error?.code)
}

function cleanFirebaseMessage(message) {
  return message?.replace(/^Firebase:\s*/, '').replace(/\s*\(auth\/[\w-]+\)\.?$/, '')
}

export function getAuthErrorMessage(error) {
  return authErrorMessages[error?.code] || cleanFirebaseMessage(error?.message) || 'Firebase Authentication request failed.'
}

export function subscribeToUser(onUser, onError) {
  const auth = getFirebaseAuth()
  return onAuthStateChanged(auth, onUser, onError)
}

async function applyPersistence(remember) {
  await setPersistence(getFirebaseAuth(), remember ? browserLocalPersistence : browserSessionPersistence)
}

export async function createAccount(email, password, { remember = true } = {}) {
  await applyPersistence(remember)
  return createUserWithEmailAndPassword(getFirebaseAuth(), email.trim(), password)
}

export async function signIn(email, password, { remember = true } = {}) {
  await applyPersistence(remember)
  return signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password)
}

/**
 * Sign in with Google. Falls back to a full-page redirect when the browser
 * blocks pop-ups (common on mobile Safari); the auth listener picks up the
 * result when the page comes back.
 */
export async function signInWithGoogle({ remember = true } = {}) {
  await applyPersistence(remember)
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    return await signInWithPopup(getFirebaseAuth(), provider)
  } catch (error) {
    if (error?.code === 'auth/popup-blocked' || error?.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(getFirebaseAuth(), provider)
      return null
    }
    throw error
  }
}

export function sendPasswordReset(email) {
  return sendPasswordResetEmail(getFirebaseAuth(), email.trim())
}

export function sendVerificationEmail(user) {
  return sendEmailVerification(user)
}

export async function refreshUser(user) {
  await reload(user)
  await user.getIdToken(true)
  return getFirebaseAuth().currentUser
}

export function signOutUser() {
  return signOut(getFirebaseAuth())
}

export const usernamePattern = /^[a-z0-9_]{3,20}$/

export function normalizeUsername(value) {
  return value.trim().toLowerCase()
}

/**
 * Best-effort availability check. Returns true/false, or null when the
 * check could not be completed (for example, rules deny anonymous reads).
 * The transaction in claimUsername stays the source of truth.
 */
export async function checkUsernameAvailable(value) {
  const username = normalizeUsername(value)
  if (!usernamePattern.test(username)) return null
  try {
    const snapshot = await getDoc(doc(getFirestoreDb(), 'usernames', username))
    return !snapshot.exists()
  } catch {
    return null
  }
}

export async function getUserProfile(uid) {
  const profile = await getDoc(doc(getFirestoreDb(), 'users', uid))
  return profile.exists() ? profile.data() : null
}

export async function claimUsername(uid, value) {
  const username = normalizeUsername(value)
  if (!usernamePattern.test(username)) {
    throw new Error('Choose a handle with 3–20 letters, numbers, or underscores.')
  }

  const db = getFirestoreDb()
  const usernameRef = doc(db, 'usernames', username)
  const profileRef = doc(db, 'users', uid)

  return runTransaction(db, async (transaction) => {
    const [usernameSnapshot, profileSnapshot] = await Promise.all([
      transaction.get(usernameRef),
      transaction.get(profileRef),
    ])

    if (profileSnapshot.exists()) {
      const currentUsername = profileSnapshot.data().username
      if (currentUsername !== username) {
        throw new Error(`This account already uses @${currentUsername}.`)
      }
      return currentUsername
    }

    if (usernameSnapshot.exists()) {
      throw new Error('That handle is already taken. Try another one.')
    }

    transaction.set(usernameRef, { uid, username, createdAt: serverTimestamp() })
    transaction.set(profileRef, { username, createdAt: serverTimestamp() })
    return username
  })
}

export function createPost({ username, company, message, outcome }) {
  return addDoc(collection(getFirestoreDb(), 'posts'), {
    username,
    company: company.trim(),
    message: message.trim(),
    outcome,
    createdAt: serverTimestamp(),
  })
}

export function createReply({ postId, parentId, username, message }) {
  const trimmedMessage = message.trim()
  if (!trimmedMessage || trimmedMessage.length > 2000) {
    throw new Error('Replies must be between 1 and 2,000 characters.')
  }

  return addDoc(collection(getFirestoreDb(), 'posts', postId, 'replies'), {
    username,
    message: trimmedMessage,
    parentId: parentId ?? null,
    createdAt: serverTimestamp(),
  })
}

export function subscribeToPosts(onPosts, onError) {
  const postsQuery = query(collection(getFirestoreDb(), 'posts'), orderBy('createdAt', 'desc'), limit(50))
  return onSnapshot(
    postsQuery,
    (snapshot) => onPosts(snapshot.docs.map((post) => ({ id: post.id, ...post.data() }))),
    onError,
  )
}

export function subscribeToReplies(postId, onReplies, onError) {
  const repliesQuery = query(
    collection(getFirestoreDb(), 'posts', postId, 'replies'),
    orderBy('createdAt', 'asc'),
  )
  return onSnapshot(
    repliesQuery,
    (snapshot) =>
      onReplies(snapshot.docs.map((reply) => ({ id: reply.id, ...reply.data() }))),
    onError,
  )
}
