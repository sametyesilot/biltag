import { Volume2, X } from 'lucide-react'
import { accessibilityActions, useAccessibility } from './accessibility'

export function SubtitleBar() {
  const { subtitlesEnabled, activeSubtitle } = useAccessibility()
  if (!subtitlesEnabled || !activeSubtitle) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 flex justify-center px-4"
      style={{ zIndex: 'var(--z-toast)' }}
    >
      <div className="pointer-events-auto flex max-w-xl items-center gap-3 rounded-2xl border border-white/20 bg-black/90 px-4 py-2.5 text-sm text-white shadow-2xl">
        <Volume2 className="h-4 w-4 shrink-0 text-indigo-300" strokeWidth={1.5} aria-hidden="true" />
        <p className="leading-snug">{activeSubtitle}</p>
        <button
          type="button"
          onClick={() => accessibilityActions.clearSubtitle()}
          aria-label="Altyazıyı kapat"
          className="ml-1 rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )
}
