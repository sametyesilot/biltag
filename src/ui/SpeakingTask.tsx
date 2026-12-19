import { useEffect, useRef, useState } from 'react'
import { Mic, Square, Volume2 } from 'lucide-react'
import type { TaskDef } from '@/types'
import { accessibilityActions } from './accessibility'
import { PRIMARY, SECONDARY } from './room/kit'
import { listenOnce } from './speechInput'
import { matchSpeech } from './speechMatch'
import type { SpeechMatch } from './speechMatch'

interface Props {
  task: Extract<TaskDef, { type: 'speaking' }>
  completed: boolean
  onPass: () => void
  /** Goes on without a reward: not everybody can speak aloud right now. */
  onSkip: () => void
}

/** Say the sentence aloud and see which words were understood. A miss costs nothing. Give it a `key` per task. */
export function SpeakingTask({ task, completed, onPass, onSkip }: Props) {
  const [listening, setListening] = useState(false)
  const [match, setMatch] = useState<SpeechMatch | null>(null)
  const [error, setError] = useState<string | null>(null)
  const session = useRef<ReturnType<typeof listenOnce> | null>(null)

  useEffect(() => () => session.current?.abort(), [])

  function play(rate: number) {
    session.current?.abort()
    setListening(false)
    accessibilityActions.speak(task.text, { rate, force: true })
  }

  function toggle() {
    if (listening) return session.current?.stop()
    // Otherwise the microphone hears the app itself.
    accessibilityActions.stopSpeaking()
    setError(null)
    setMatch(null)
    setListening(true)
    session.current = listenOnce({
      onHeard: (guesses) => {
        const result = matchSpeech(task.text, guesses)
        setMatch(result)
        if (result.passed) onPass()
      },
      onError: setError,
      onEnd: () => setListening(false),
    })
  }

  const missed = match?.words.filter((word) => !word.ok).map((word) => word.text.replace(/[.,!?]+$/, '')) ?? []

  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm text-white/60">Sesli söyle</span>
      <div>
        <p lang="en" className="text-xl font-semibold leading-snug">
          {match
            ? match.words.map((word, i) => (
                <span key={i} className={word.ok ? 'text-good' : 'text-bad underline decoration-2 underline-offset-4'}>
                  {word.text}{' '}
                </span>
              ))
            : task.text}
        </p>
        <p className="mt-1 text-base text-white/70">{task.textTr}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => play(1)} className={SECONDARY}>
          <Volume2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
          Dinle
        </button>
        <button type="button" onClick={() => play(0.78)} className={SECONDARY}>
          Yavaş
        </button>
        {!completed && (
          <button type="button" onClick={toggle} className={`${PRIMARY} w-full ${listening ? 'animate-pulse motion-reduce:animate-none' : ''}`}>
            {listening ? (
              <Square className="size-4" fill="currentColor" aria-hidden="true" />
            ) : (
              <Mic className="size-5" strokeWidth={1.75} aria-hidden="true" />
            )}
            {listening ? 'Dinliyorum' : match || error ? 'Yeniden söyle' : 'Söyle'}
          </button>
        )}
      </div>

      <div role="status" className="text-sm empty:hidden">
        {error && <p className="text-amber-200">{error}</p>}
        {match && !match.passed && (
          <>
            <p className="text-white/85">
              Anlaşılmayan: <span lang="en">{missed.join(', ')}</span>. Önce yavaş dinle, sonra yeniden söyle.
            </p>
            <p className="mt-1 text-white/60">
              Duyduğum: <span lang="en">“{match.heard}”</span>
            </p>
          </>
        )}
        {match?.passed && <p className="text-good">{missed.length ? 'Anlaşıldı. Altı çizili kelimeyi bir daha dinleyebilirsin.' : 'Her kelime anlaşıldı.'}</p>}
      </div>

      {!completed && (
        <>
          <button type="button" onClick={onSkip} className="min-h-11 w-fit cursor-pointer text-sm text-white/75 underline underline-offset-4 hover:text-white">
            Şu an konuşamıyorum, geç
          </button>
          <p className="text-xs text-white/60">Yanlış söylersen coin gitmez. Sesini tarayıcının ses tanıma hizmeti yazıya çevirir, EduLife kaydetmez.</p>
        </>
      )}
    </div>
  )
}
