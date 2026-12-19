import { useEffect, useRef, useState } from 'react'
import { Lightbulb } from 'lucide-react'
import { HINT_COST } from '@/game/earnings'
import { letterSteps, openLetters } from './hintSteps.ts'
import type { Hint } from './hintSteps.ts'

/** Hints already paid for, so that closing and reopening the task does not charge for them again. */
const opened = new Map<string, number>()

interface Props {
  /** Identifies the task; give it as `key` too. */
  id: string
  hints: Hint[]
  answer: string
  solved: boolean
  /** Called once for every newly opened hint. */
  onOpen: () => void
}

/** Hints that open one at a time, ending with the letters of the answer. Each costs HINT_COST coins. */
export function TaskHints({ id, hints, answer, solved, onOpen }: Props) {
  const [step, setStep] = useState(() => opened.get(id) ?? 0)
  const root = useRef<HTMLDivElement>(null)
  // The panel scrolls on small screens: keep the newest hint and the button in view.
  useEffect(() => {
    if (step > 0) root.current?.scrollIntoView({ block: 'end' })
  }, [step])
  // The next time this task is played its hints start closed.
  useEffect(() => {
    if (solved) opened.delete(id)
  }, [solved, id])

  function openNext() {
    opened.set(id, step + 1)
    setStep(step + 1)
    onOpen()
  }

  const letters = Math.max(0, step - hints.length)
  const last = hints.length + letterSteps(answer)

  return (
    <div ref={root} className="flex flex-col gap-2">
      {step > 0 && (
        <div aria-live="polite" className="flex flex-col gap-3 rounded-xl bg-amber-300/10 px-4 py-3">
          {hints.slice(0, step).map((hint) => (
            <div key={hint.label}>
              <p className="text-xs font-semibold text-amber-300">{hint.label}</p>
              <p className="mt-0.5 text-[0.95rem] leading-snug text-white">{hint.text}</p>
            </div>
          ))}
          {letters > 0 && (
            <div>
              <p className="text-xs font-semibold text-amber-300">
                Harfler ({answer.replace(/[^\p{L}\p{N}]/gu, '').length})
              </p>
              <p lang="en" aria-label={openLetters(answer, letters).join(' ')} className="mt-1.5 flex flex-wrap gap-1">
                {openLetters(answer, letters).map((char, i) =>
                  char === ' ' ? (
                    <span key={i} className="w-2" />
                  ) : (
                    <span
                      key={i}
                      aria-hidden="true"
                      className={`grid h-8 w-6 place-items-center rounded-md text-base font-semibold ${
                        char === '_' ? 'bg-white/10' : 'bg-white text-[#1d1730]'
                      }`}
                    >
                      {char === '_' ? '' : char}
                    </span>
                  ),
                )}
              </p>
            </div>
          )}
        </div>
      )}
      {!solved && step < last && (
        <button
          type="button"
          onClick={openNext}
          className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold text-amber-300 hover:text-amber-200"
        >
          <Lightbulb className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          {step === 0 ? 'İpucu göster' : step < hints.length ? 'Bir ipucu daha' : letters === 0 ? 'Harfleri göster' : 'Birkaç harf daha aç'}
          <span className="font-normal tabular-nums text-white/70">−{HINT_COST} coin</span>
        </button>
      )}
    </div>
  )
}
