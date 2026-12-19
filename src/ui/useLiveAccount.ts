import { useEffect } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { services, watchProfile } from '@/firebase'
import type { AreaId, UserArea } from '@/types'
import { appActions } from './appStore'

/** Copies the signed-in user's Firestore profile and areas into the app store, so no page shows sample data. */
export function useLiveAccount(user: User | null) {
  useEffect(() => {
    if (!user) return
    const warn = (error: Error) => console.warn('Hesap verisi okunamadı', error.message)
    const stopProfile = watchProfile(user, (profile) => profile && appActions.syncProfile(user.uid, profile), warn)
    const stopAreas = onSnapshot(
      collection(services().db, 'users', user.uid, 'areas'),
      (snap) =>
        appActions.syncAreas(
          Object.fromEntries(snap.docs.map((row) => [row.id, row.data()])) as Partial<Record<AreaId, UserArea>>,
        ),
      warn,
    )
    return () => {
      stopProfile()
      stopAreas()
    }
  }, [user])
}
