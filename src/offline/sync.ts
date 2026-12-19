import { onAuthStateChanged } from 'firebase/auth'
import { services, firebaseConfigured } from '../firebase/client.ts'
import { syncProgress } from '../game/progress.ts'

export function startSync() {
  if (!firebaseConfigured) return () => {}
  const { auth } = services()
  let timer: number | undefined
  function retry() {
    window.clearTimeout(timer)
    if (!navigator.onLine || !auth.currentUser) return
    void syncProgress(auth.currentUser.uid).catch(() => {
      timer = window.setTimeout(retry, 30000)
    })
  }
  const stop = onAuthStateChanged(auth, retry)
  window.addEventListener('online', retry)
  return () => {
    stop()
    window.removeEventListener('online', retry)
    window.clearTimeout(timer)
  }
}
