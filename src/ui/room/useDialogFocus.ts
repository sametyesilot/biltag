import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/** Keeps the keyboard inside an open dialog, closes it with Escape and gives the focus back afterwards. */
export function useDialogFocus(box: RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') return close.current()
      if (event.key !== 'Tab') return
      const buttons = [...(box.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])]
      const [first, last] = [buttons[0], buttons[buttons.length - 1]]
      const at = document.activeElement
      if (event.shiftKey ? at === first || at === box.current : at === last) {
        event.preventDefault()
        ;(event.shiftKey ? last : first)?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      before?.focus()
    }
  }, [box])
}
