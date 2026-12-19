import { shouldShowInactivityReminder } from '../game/streak.ts'
import { getApps, initializeApp } from 'firebase/app'
import { getAI, GoogleAIBackend } from 'firebase/ai'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { connectAuthEmulator, getAuth, GoogleAuthProvider, onAuthStateChanged, getRedirectResult, signInWithPopup, signInWithRedirect, signOut, type User } from 'firebase/auth'
import { connectFirestoreEmulator, setDoc, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, getFirestore, doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore'
import { connectDatabaseEmulator, getDatabase } from 'firebase/database'
import { useEffect, useState } from 'react'
import type { UserProfile } from '../types/index.ts'

const env = import.meta.env ?? {}
const emulate = env.MODE === 'emulator'
const config = emulate ? {
  projectId:'demo-biltag', apiKey:'demo-key', appId:'demo-biltag',
  authDomain:'demo-biltag.firebaseapp.com', databaseURL:'https://demo-biltag-default-rtdb.firebaseio.com',
} : {
  apiKey: env.VITE_FIREBASE_API_KEY,
  appId: env.VITE_FIREBASE_APP_ID,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: env.VITE_FIREBASE_DATABASE_URL,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
}
export const firebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId)
export function services() {
  const existing = getApps().find(app => app.name === '[DEFAULT]')
  if (!existing && !firebaseConfigured) throw new Error('Firebase yapılandırması eksik.')
  const app = existing ?? initializeApp(config)
  if (!existing && typeof indexedDB !== 'undefined') {
    initializeFirestore(app, {localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})
  }
  // App Check starts only when the site key exists, see .env.example.
  if (!existing && !emulate && typeof document !== 'undefined' && env.VITE_RECAPTCHA_SITE_KEY) {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    })
  }
  if (!existing && emulate) {
    connectAuthEmulator(getAuth(app),'http://127.0.0.1:19099')
    connectFirestoreEmulator(getFirestore(app),'127.0.0.1',18080)
    connectDatabaseEmulator(getDatabase(app),'127.0.0.1',19000)
  }
  return { app, auth: getAuth(app), db: getFirestore(app), realtime: getDatabase(app) }
}

// AI Logic stays idle until phase two.
export const getFirebaseAI = () => getAI(services().app, { backend: new GoogleAIBackend() })

export function initialProfile(name: string | null): Omit<UserProfile, 'lastActiveAt'> {
  return { displayName: name?.trim().slice(0,80) || 'Misafir', coin: 100, level: null,
    streak: 0, avatar: { outfitIds: [], hair: 'default' } }
}

export async function ensureProfile(user: User) {
  const { db } = services()
  const target = doc(db, 'users', user.uid)
  await runTransaction(db, async tx => {
    const snapshot = await tx.get(target)
    const lastActiveAt = serverTimestamp()
    if (snapshot.exists()) {
      const prior = snapshot.data() as UserProfile
      const returning = shouldShowInactivityReminder(prior.lastActiveAt)
      tx.update(target, returning ? {lastActiveAt, comebackFrom:prior.lastActiveAt} : {lastActiveAt})
    }
    else tx.set(target, { ...initialProfile(user.displayName), lastActiveAt })
  })
  // Summary permissions may lag behind Auth while local rules are being tested.
  void setDoc(doc(target,'summary','current'),{lastActiveAt:serverTimestamp()},{merge:true})
    .catch(error => { if (error.code !== 'permission-denied') console.warn(error.code) })
  return user
}

/**
 * Follows the signed-in user's profile. A session can outlive its profile document (login is the only
 * other place that creates it), so a missing one is recreated here instead of breaking every write.
 */
export function watchProfile(user: User, next: (profile: UserProfile | undefined) => void, fail: (error: Error) => void) {
  return onSnapshot(doc(services().db, 'users', user.uid), snapshot => {
    next(snapshot.data() as UserProfile | undefined)
    if (!snapshot.exists()) void ensureProfile(user).catch(fail)
  }, fail)
}

export async function loginWithGoogle() {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    const { user } = await signInWithPopup(services().auth, provider)
    return ensureProfile(user)
  } catch (error) {
    // Pop-up engellendiyse (Safari, uygulama içi tarayıcılar) yönlendirmeyle giriş yap.
    const code = (error as { code?: string }).code
    // Yönlendirme yedeği sadece yayındaki sitede: localhost'ta Chrome'un depolama kısıtı dönüşte oturumu kaybettirir.
    const deployed = typeof window !== 'undefined' && window.location.protocol === 'https:'
    if (deployed && (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment')) {
      await signInWithRedirect(services().auth, provider)
      return new Promise<never>(() => {}) // sayfa Google'a gidiyor
    }
    throw error
  }
}

/** Yönlendirmeli girişten dönüşte profili hazırlar; giriş yoksa null döner. */
export async function completeRedirectLogin() {
  if (!firebaseConfigured) return null
  const result = await getRedirectResult(services().auth)
  return result?.user ? ensureProfile(result.user) : null
}
/** Misafir girişi kapatıldı: platform sadece Google hesabıyla kullanılır. */
export async function loginAsGuest(): Promise<never> {
  throw new Error('Misafir girişi kapalı. Google ile giriş yap.')
}
export const logout = () => signOut(services().auth)
export function useAuth() {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  useEffect(() => {
    if (!firebaseConfigured && !getApps().length) { setUser(null); return }
    return onAuthStateChanged(services().auth, setUser)
  }, [])
  return { user: user ?? null, loading: user === undefined }
}
