import { useEffect, useRef, useState } from 'react'
import { Check, Mic, Send } from 'lucide-react'
import { CHOICE, CHOICE_IDLE, FIELD, ICON, Listen, PRIMARY } from './room/kit'
import type { Reward, ScenarioDef, TaskDef } from '@/types'
import { MAX_LINE } from '@/ai/dialogue'
import { useFreeDialogue } from '@/ai'
import { accessibilityActions } from './accessibility'
import { listenOnce } from './speechInput'

type DialogueTask = Extract<TaskDef, { type: 'dialogue' }>

export interface FreeDialogueBoxProps {
  task: DialogueTask
  scenario: ScenarioDef
  completed: boolean
  onComplete: (reward: Reward) => void
  onWrongChoice: (text: string) => void
  onFeedback?: (msg: { ok: boolean; text: string } | null) => void
}

export function FreeDialogueBox({
  task,
  scenario,
  completed,
  onComplete,
  onWrongChoice,
  onFeedback,
}: FreeDialogueBoxProps) {
  const ai = useFreeDialogue(task, scenario)
  const [input, setInput] = useState('')
  const [isListeningMic, setIsListeningMic] = useState(false)
  const microphone = useRef<ReturnType<typeof listenOnce> | null>(null)
  const [lastChoiceFeedback, setLastChoiceFeedback] = useState<{
    ok: boolean
    text: string
  } | null>(null)

  useEffect(() => {
    setInput('')
    setLastChoiceFeedback(null)
    setIsListeningMic(false)
    return () => microphone.current?.abort()
  }, [task, scenario])

  useEffect(() => {
    if (!completed && ai.done) {
      onComplete(task.reward)
    }
  }, [ai.done, completed, onComplete, task.reward])

  const showFreeInput = ai.mode === 'ai'
  const list = useRef<HTMLDivElement>(null)
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
    // The panel itself scrolls on a phone: keep the field in view while talking.
    if (ai.history.length > 1) form.current?.scrollIntoView({ block: 'nearest' })
  }, [ai.history, ai.pending])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const clean = input.trim()
    if (!clean || completed || ai.pending) return
    onFeedback?.(null)
    setInput('')
    // A line that was not sent goes back into the field.
    if (!(await ai.submit(clean))) setInput(clean)
  }

  function handleChoose(idx: number) {
    if (completed) return
    const text = ai.choices[idx]?.text ?? String(idx)
    const res = ai.chooseFallback(idx)
    setLastChoiceFeedback({ ok: res.correct, text: res.feedback })
    if (!res.correct) {
      onWrongChoice(text)
      return
    }
    if (res.done) {
      onComplete(task.reward)
    }
  }

  function handleMicInput() {
    if (isListeningMic) return
    accessibilityActions.stopSpeaking()
    setIsListeningMic(true)
    microphone.current = listenOnce({
      onHeard: ([best]) => setInput(best),
      onError: (text) => onFeedback?.({ ok: false, text }),
      onEnd: () => setIsListeningMic(false),
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-white/65">
          <span className="font-semibold text-white">{scenario.npc.name}</span>, {scenario.npc.role}
        </p>
        {!completed && !ai.pending && ai.canWrite && (
          <button
            type="button"
            onClick={() => {
              setLastChoiceFeedback(null)
              ai.setMode(showFreeInput ? 'scripted' : 'ai')
            }}
            className="min-h-11 cursor-pointer text-sm text-white/75 underline underline-offset-4 hover:text-white"
          >
            {showFreeInput ? 'Şıkları göster' : 'Kendin yaz'}
          </button>
        )}
      </div>

      {showFreeInput && (
        <ul lang="en" aria-label="Konuşmanın hedefleri" className="flex flex-col gap-1 text-sm">
          {task.successCriteria.map((text, i) => (
            <li key={text} className={`flex items-center gap-2 ${ai.met[i] ? 'text-good' : 'text-white/75'}`}>
              <span aria-hidden="true" className={`grid size-4 shrink-0 place-items-center rounded-full border ${ai.met[i] ? 'border-good' : 'border-white/40'}`}>
                {ai.met[i] && <Check className="size-3" strokeWidth={3} />}
              </span>
              <span className="first-letter:uppercase">{text}</span>
              {ai.met[i] && <span lang="tr" className="sr-only">tamam</span>}
            </li>
          ))}
        </ul>
      )}

      <div ref={list} className="flex max-h-52 flex-col gap-2 overflow-y-auto sm:max-h-64" aria-live="polite">
        {ai.history.map((entry, idx) => (
          <div key={idx} className={entry.role === 'user' ? 'flex flex-col items-end' : 'flex items-start gap-1'}>
            <p
              lang="en"
              className={`max-w-[85%] break-words rounded-lg px-3.5 py-2.5 text-base leading-snug ${
                entry.role === 'user' ? 'bg-white text-ink' : 'bg-white/10'
              }`}
            >
              {entry.text}
            </p>
            {entry.role === 'npc' && <Listen text={entry.text} label="Cümleyi dinle" />}
            {(entry.better || entry.whyTr) && (
              <div className="mt-1.5 max-w-[92%] text-sm leading-snug">
                {entry.better && (
                  <p className={entry.accepted ? 'text-good' : 'text-gold'}>
                    Daha iyisi: <span lang="en" className="font-semibold">{entry.better}</span>
                  </p>
                )}
                {entry.whyTr && <p className="text-white/75">{entry.whyTr}</p>}
              </div>
            )}
          </div>
        ))}
        {ai.pending && <p className="animate-pulse text-sm text-white/70 motion-reduce:animate-none">{scenario.npc.name} yazıyor</p>}
      </div>

      {ai.error && <p role="status" className="text-sm text-gold">{ai.error}</p>}

      {!showFreeInput && lastChoiceFeedback && (
        <p role="status" className={`text-sm ${lastChoiceFeedback.ok ? 'text-good' : 'text-gold'}`}>
          {lastChoiceFeedback.text}
        </p>
      )}

      {showFreeInput && !completed && (
        <form ref={form} onSubmit={(e) => void handleSubmit(e)} className="flex items-center gap-1">
          <input
            type="text"
            value={input}
            maxLength={MAX_LINE}
            autoComplete="off"
            onChange={(e) => setInput(e.target.value)}
            aria-label="Yanıtın"
            placeholder="İngilizce yanıtını yaz"
            className={FIELD}
          />
          <button
            type="button"
            onClick={handleMicInput}
            aria-label="Sesle yaz"
            aria-pressed={isListeningMic}
            className={`${ICON} ${isListeningMic ? 'bg-bad/20 text-bad' : ''}`}
          >
            <Mic className="size-5" strokeWidth={1.75} />
          </button>
          <button type="submit" disabled={ai.pending || !input.trim()} aria-label="Gönder" className={`${PRIMARY} px-3`}>
            <Send className="size-5" strokeWidth={1.75} />
          </button>
        </form>
      )}
      {showFreeInput && !completed && (
        <p className="text-xs text-white/60">
          Serbest cevap coin kesmez. {scenario.npc.name} adına yapay zekâ yazar, yanılabilir. Gerçek adını ya da adresini yazma.
        </p>
      )}

      {/* Ready-made answers: chosen by the learner, no AI server, or no connection */}
      {!showFreeInput && !completed && ai.choices.length > 0 && (
        <div className="flex flex-col gap-2">
          {ai.choices.map((choice, idx) => (
            <div key={choice.text} className="flex items-center gap-1">
              <button type="button" onClick={() => handleChoose(idx)} className={`${CHOICE} ${CHOICE_IDLE}`}>
                {choice.text}
              </button>
              <Listen text={choice.text} label={`${choice.text} seçeneğini dinle`} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
