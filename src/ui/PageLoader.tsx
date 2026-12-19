import { useLayoutEffect } from 'react'

let waiting = 0

/** Waits two frames, so that one waiting step can hand over to the next without a flash. */
export function hideSplashWhenReady() {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (waiting === 0) document.getElementById('splash')?.setAttribute('data-done', '')
    }),
  )
}

/** Shows the opening screen of index.html for as long as it is mounted. */
export function PageLoader() {
  useLayoutEffect(() => {
    waiting += 1
    document.getElementById('splash')?.removeAttribute('data-done')
    return () => {
      waiting -= 1
      hideSplashWhenReady()
    }
  }, [])
  return null
}
