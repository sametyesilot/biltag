import { useEffect, useState } from 'react'
import { Mic, Send } from 'lucide-react'
import { CHOICE, CHOICE_IDLE, FIELD, ICON, Listen, PRIMARY } from './room/kit'
import type { Reward, ScenarioDef, TaskDef } from '@/types'
import { useFreeDialogue } from '@/ai'

type DialogueTask = Extract<TaskDef, { type: 'dialogue' }>

export interface FreeDialogueBoxProps {
  task: DialogueTask
  scenario: ScenarioDef
  completed: boolean
  onComplete: (reward: Reward) => void
  onWrongChoice: (text: string) => void
  onFeedback?: (msg: { ok: boolean; text: string }) => void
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
  const [preferScripted, setPreferScripted] = useState(false)
  const [input, setInput] = useState('')
  const [isListeningMic, setIsListeningMic] = useState(false)
  const [lastChoiceFeedback, setLastChoiceFeedback] = useState<{
    ok: boolean
    text: string
  } | null>(null)

  useEffect(() => {
    setInput('')
    setLastChoiceFeedback(null)
    setPreferScripted(false)
  }, [task, scenario])

  useEffect(() => {
    if (!completed && ai.grade?.success) {
      onComplete(task.reward)
    }
  }, [ai.grade, completed, onComplete, task.reward])

  const showFreeInput = ai.mode === 'ai' && !preferScripted

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const clean = input.trim()
    if (!clean || completed || ai.pending) return
    setInput('')
    await ai.submit(clean)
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
    type SpeechRecCtor = new () => {
      lang: string
      interimResults: boolean
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
      onend: (() => void) | null
      onerror: (() => void) | null
      start: () => void
    }
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor
      webkitSpeechRecognition?: SpeechRecCtor
    }
    const Rec = win.SpeechRecognition ?? win.webkitSpeechRecognition
    if (!Rec) {
      onFeedback?.({
        ok: false,
        text: 'Tarayıcın sesli tanımayı desteklemiyor; yazarak devam et.',
      })
      return
    }
    const recognition = new Rec()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    setIsListeningMic(true)
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? ''
      if (transcript) setInput(transcript)
    }
    recognition.onend = () => setIsListeningMic(false)
    recognition.onerror = () => setIsListeningMic(false)
    recognition.start()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-white/65">
          <span className="font-semibold text-white">{scenario.npc.name}</span>, {scenario.npc.role}
        </p>
        {ai.mode === 'ai' && ai.choices.length > 0 && (
          <button
            type="button"
            onClick={() => setPreferScripted((prev) => !prev)}
            className="min-h-11 cursor-pointer text-sm text-white/75 underline underline-offset-4 hover:text-white"
          >
            {preferScripted ? 'Kendin yaz' : 'Seçeneklerden seç'}
          </button>
        )}
      </div>

      <div className="flex max-h-52 flex-col gap-2 overflow-y-auto" aria-live="polite">
        {ai.history.map((entry, idx) => (
          <div key={idx} className={`flex items-start gap-1 ${entry.role === 'user' ? 'justify-end' : ''}`}>
            <p
              lang="en"
              className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-base leading-snug ${
                entry.role === 'user' ? 'bg-white text-ink' : 'bg-white/10'
              }`}
            >
              {entry.text}
            </p>
            {entry.role === 'npc' && <Listen text={entry.text} label="Cümleyi dinle" />}
          </div>
        ))}
      </div>

      {ai.error && <p className="text-sm text-gold">{ai.error}</p>}

      {ai.grade && (
        <div className="space-y-1 text-sm text-white/75">
          <p className="font-semibold text-white">
            {ai.grade.success ? 'Hedefe ulaştın' : 'Biraz daha devam et'}, {ai.grade.score0to100} / 100
          </p>
          {ai.grade.corrections.map((c, i) => (
            <p key={i}>
              “{c.wrong}” yerine <strong className="text-good">{c.right}</strong>: {c.why_tr}
            </p>
          ))}
        </div>
      )}

      {lastChoiceFeedback && (
        <p role="status" className={`text-sm ${lastChoiceFeedback.ok ? 'text-good' : 'text-gold'}`}>
          {lastChoiceFeedback.text}
        </p>
      )}

      {showFreeInput && !completed && (
        <form onSubmit={(e) => void handleSubmit(e)} className="flex items-center gap-1">
          <input
            type="text"
            value={input}
            disabled={ai.pending}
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

      {/* Scripted choices: AI off, offline, personal data in the text, or a timeout */}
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
