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

/** The server said no to this entry; sending it again at once cannot help, but the next entries may be fine. */
export function isRefused(error: unknown) {
  const code = (error as { code?: unknown } | null)?.code
  return code === 'permission-denied' || code === 'invalid-argument' || code === 'not-found'
}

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
    /**
     * Sends the entries in order. A refused entry stays in the queue without holding up the others;
     * any other error (no connection) stops the run. Returns the refused entries.
     */
    async flush(send: (id: string, action: T) => Promise<unknown>) {
      const refused = new Map<string, unknown>()
      for (const key of Object.keys(storage)
        .filter((key) => key.startsWith(prefix))
        .sort()) {
        const value = storage.getItem(key)
        if (!value) continue
        const id = key.slice(prefix.length)
        try {
          await send(id, JSON.parse(value))
        } catch (error) {
          if (!isRefused(error)) throw error
          refused.set(id, error)
          continue
        }
        storage.removeItem(key)
      }
      return refused
    },
  }
}
