import { Volume2, X } from 'lucide-react'
import { accessibilityActions, useAccessibility } from './accessibility'

/** `top`: in a room the bottom holds the dock, answers and buttons, so the line goes above them. */
export function SubtitleBar({ top = false }: { top?: boolean }) {
  const { subtitlesEnabled, activeSubtitle } = useAccessibility()
  if (!subtitlesEnabled || !activeSubtitle) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 flex justify-center px-4 ${top ? 'top-[4.75rem] lg:top-4' : 'bottom-20'}`}
      style={{ zIndex: 'var(--z-toast)' }}
    >
      <div className="pointer-events-auto flex max-w-xl items-center gap-3 room-surface rounded-lg py-1 pl-4 pr-1 text-base">
        <Volume2 className="h-4 w-4 shrink-0 text-white/80" strokeWidth={1.5} aria-hidden="true" />
        <p className="leading-snug">{activeSubtitle}</p>
        <button
          type="button"
          onClick={() => accessibilityActions.clearSubtitle()}
          aria-label="Altyazıyı kapat"
          className="flex size-11 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )
}
