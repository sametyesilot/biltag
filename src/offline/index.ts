import { useSyncExternalStore } from 'react'

function subscribe(listener: () => void) {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}
export const useOnlineStatus = () =>
  useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  )

// One entry per operation so a tab cannot replace another tab's queue.
export function outbox<T>(uid: string, storage: Storage = localStorage) {
  const prefix = 'biltag:pending:' + uid + ':'
  return {
    add(id: string, action: T) {
      storage.setItem(prefix + id, JSON.stringify(action))
    },
    list(): T[] {
      return Object.keys(storage)
        .filter((key) => key.startsWith(prefix))
        .sort()
        .map((key) => JSON.parse(storage.getItem(key)!) as T)
    },
    async flush(send: (id: string, action: T) => Promise<unknown>) {
      for (const key of Object.keys(storage)
        .filter((key) => key.startsWith(prefix))
        .sort()) {
        const value = storage.getItem(key)
        if (!value) continue
        await send(key.slice(prefix.length), JSON.parse(value))
        storage.removeItem(key)
      }
    },
  }
}
