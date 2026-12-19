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

/** Errors that concern every entry: no connection, or nobody is signed in. */
const FOR_ALL = new Set(['unavailable', 'deadline-exceeded', 'cancelled', 'resource-exhausted', 'unauthenticated'])
export class SessionChangedError extends Error {
  constructor() {
    super('Oturum değişti.')
  }
}

/** Only this entry is at fault (the server refused it, or its task no longer exists); the next ones may be fine. */
export function isRefused(error: unknown) {
  if (error instanceof SessionChangedError || (typeof navigator !== 'undefined' && navigator.onLine === false)) return false
  return !FOR_ALL.has(String((error as { code?: unknown } | null)?.code))
}

// One entry per operation so a tab cannot replace another tab's queue.
export function outbox<T>(uid: string, storage: Storage = localStorage) {
  const prefix = 'biltag:pending:' + uid + ':'
  return {
    add(id: string, action: T) {
      storage.setItem(prefix + id, JSON.stringify(action))
    },
    remove(id: string) {
      storage.removeItem(prefix + id)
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
