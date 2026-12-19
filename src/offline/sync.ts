import { onAuthStateChanged } from 'firebase/auth'
import { services, firebaseConfigured } from '../firebase/client.ts'

export function startSync() {
  if (!firebaseConfigured) return () => {}
  const { auth } = services()
  let timer: number | undefined
  function retry() {
    window.clearTimeout(timer)
    if (!navigator.onLine || !auth.currentUser) return
    const uid = auth.currentUser.uid
    void import('../game/progress.ts')
      .then(({ syncProgress }) => syncProgress(uid))
      .catch(() => {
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
