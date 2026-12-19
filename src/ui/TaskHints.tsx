import { useEffect, useRef, useState } from 'react'
import { Lightbulb } from 'lucide-react'
import { letterSteps, openLetters } from './hintSteps.ts'
import type { Hint } from './hintSteps.ts'

/** Hints that open one at a time, ending with the letters of the answer. Give it a new `key` per task. */
export function TaskHints({ hints, answer }: { hints: Hint[]; answer: string }) {
  const [step, setStep] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  // The panel scrolls on small screens: keep the newest hint and the button in view.
  useEffect(() => {
    if (step > 0) root.current?.scrollIntoView({ block: 'end' })
  }, [step])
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
      {step < last && (
        <button
          type="button"
          onClick={() => setStep(step + 1)}
          className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold text-amber-300 hover:text-amber-200"
        >
          <Lightbulb className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          {step === 0 ? 'İpucu göster' : step < hints.length ? 'Bir ipucu daha' : letters === 0 ? 'Harfleri göster' : 'Birkaç harf daha aç'}
        </button>
      )}
    </div>
  )
}
