import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, Volume2, X } from 'lucide-react'
import { accessibilityActions } from '../accessibility'

/** The parts every room window is built from. New room screens use these instead of their own styles. */

const BUTTON =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:cursor-default disabled:opacity-45'
/** One per view: the thing to do next. */
export const PRIMARY = `${BUTTON} bg-white text-ink enabled:hover:bg-white/85`
export const SECONDARY = `${BUTTON} bg-white/10 text-white enabled:hover:bg-white/18`
export const ICON =
  'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white'
export const FIELD =
  'h-11 w-full min-w-0 rounded-lg border border-white/15 bg-white/5 px-3 text-base text-white placeholder:text-white/55 disabled:opacity-60 sm:text-sm'
/** A full-width choice in a list of answers. */
export const CHOICE =
  'min-h-12 w-full cursor-pointer rounded-lg border px-4 py-2.5 text-left text-base transition-colors disabled:cursor-default'
export const CHOICE_IDLE = 'border-white/15 text-white hover:border-white/35 hover:bg-white/8'
export const CHOICE_RIGHT = 'border-good/70 bg-good/12 text-good'
export const CHOICE_WRONG = 'border-bad/70 bg-bad/12 text-bad'

interface PanelProps {
  title: string
  subtitle?: string
  closeLabel?: string
  onClose: () => void
  /** Shows a back arrow; Escape then goes back first. */
  onBack?: () => void
  /** Stays in place between the title and the scrolling part. */
  toolbar?: ReactNode
  footer?: ReactNode
  children: ReactNode
}

/** A window docked beside the room. The room stays visible and usable, so it is not modal. */
export function Panel({ title, subtitle, closeLabel = 'Kapat', onClose, onBack, toolbar, footer, children }: PanelProps) {
  const titleId = useId()
  const ref = useRef<HTMLElement>(null)
  const escape = useRef(onClose)
  useEffect(() => {
    escape.current = onBack ?? onClose
  })

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) escape.current()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  return (
    <motion.section
      ref={ref}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="room-surface flex max-h-full min-h-0 flex-col overflow-hidden rounded-2xl outline-none"
    >
      <header className="flex min-h-14 shrink-0 items-center gap-1 py-1.5 pl-4 pr-1.5">
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Geri" className={`${ICON} -ml-2.5`}>
            <ArrowLeft className="size-5" strokeWidth={1.75} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="truncate text-lg font-semibold leading-tight">
            {title}
          </h2>
          {subtitle && <p className="truncate text-sm text-white/65">{subtitle}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label={closeLabel} className={ICON}>
          <X className="size-5" strokeWidth={1.75} />
        </button>
      </header>
      {toolbar && <div className="shrink-0 px-4 pb-3">{toolbar}</div>}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-white/10 px-4 py-4">{children}</div>
      {footer && <div className="shrink-0 border-t border-white/10 p-4">{footer}</div>}
    </motion.section>
  )
}

export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-lg bg-white/8 p-1">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={option.id === value}
          onClick={() => onChange(option.id)}
          className={`min-h-9 flex-auto cursor-pointer whitespace-nowrap rounded-md px-2.5 text-sm transition-colors ${
            option.id === value ? 'bg-white font-semibold text-ink' : 'text-white/75 hover:text-white'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Listen({ text, label }: { text: string | string[]; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => accessibilityActions.speak(text, { force: true })}
      className={ICON}
    >
      <Volume2 className="size-5" strokeWidth={1.75} />
    </button>
  )
}

/** Steps done, the current one half lit. */
export function Progress({ done, total, label }: { done: number; total: number; label: string }) {
  return (
    <div role="img" aria-label={label} className="flex flex-1 gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-1 flex-1 rounded-full ${i < done ? 'bg-white' : i === done ? 'bg-white/50' : 'bg-white/15'}`}
        />
      ))}
    </div>
  )
}
