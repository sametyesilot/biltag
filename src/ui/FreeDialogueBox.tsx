import { useEffect, useState } from 'react'
import { MessageSquare, Mic, Send, Sparkles, Volume2 } from 'lucide-react'
import type { Reward, ScenarioDef, TaskDef } from '@/types'
import { useFreeDialogue } from '@/ai'
import { accessibilityActions } from './accessibility'

type DialogueTask = Extract<TaskDef, { type: 'dialogue' }>

export interface FreeDialogueBoxProps {
  task: DialogueTask
  scenario: ScenarioDef
  completed: boolean
  onComplete: (reward: Reward) => void
  onWrongChoice: () => void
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
    const res = ai.chooseFallback(idx)
    setLastChoiceFeedback({ ok: res.correct, text: res.feedback })
    if (!res.correct) {
      onWrongChoice()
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
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500/25 border border-indigo-400/40 text-xs font-bold text-indigo-200">
            {scenario.npc.name[0]}
          </span>
          <div>
            <p className="text-xs font-semibold text-white">{scenario.npc.name}</p>
            <p className="text-[10px] capitalize text-slate-400">{scenario.npc.role}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {ai.mode === 'ai' && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
              <Sparkles className="h-2.5 w-2.5" strokeWidth={1.75} />
              AI
            </span>
          )}
          {ai.mode === 'ai' && ai.choices.length > 0 && (
            <button
              type="button"
              onClick={() => setPreferScripted((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[10px] font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
            >
              <MessageSquare className="h-3 w-3" strokeWidth={1.5} />
              <span>{preferScripted ? 'Serbest Yaz (AI)' : 'Seçenekli Mod'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Chat Bubble Stream */}
      <div className="flex max-h-52 flex-col gap-2.5 overflow-y-auto rounded-2xl border border-white/8 bg-[#0b101b]/90 p-3">
        {ai.history.map((entry, idx) => (
          <div
            key={idx}
            className={`flex flex-col gap-1 ${
              entry.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div className="flex items-start gap-1.5 max-w-[95%]">
              <div
                className={`rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                  entry.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-sm'
                    : 'bg-white/[0.08] border border-white/10 text-slate-100 rounded-bl-sm'
                }`}
              >
                {entry.text}
              </div>
              {entry.role === 'npc' && (
                <button
                  type="button"
                  onClick={() => accessibilityActions.speak(entry.text, { force: true })}
                  aria-label="NPC repliğini dinle"
                  className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-indigo-300 hover:bg-white/15 cursor-pointer"
                >
                  <Volume2 className="h-3 w-3" strokeWidth={1.5} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* AI Error / Automatic Safe Fallback Banner */}
      {ai.error && (
        <p className="rounded-xl border border-amber-400/35 bg-amber-500/12 px-3 py-2 text-[11px] text-amber-100">
          {ai.error}
        </p>
      )}

      {/* AI Grade & Corrections */}
      {ai.grade && (
        <div className="rounded-xl border border-indigo-400/35 bg-indigo-500/12 px-3 py-2 text-[11px] text-indigo-100 space-y-1">
          <p className="font-semibold">
            {ai.grade.success ? '✓ Hedefe ulaştın!' : 'Biraz daha devam et!'} ({ai.grade.score0to100}/100)
          </p>
          {ai.grade.corrections.map((c, i) => (
            <p key={i} className="text-slate-300">
              “{c.wrong}” → <strong className="text-emerald-200">{c.right}</strong> ({c.why_tr})
            </p>
          ))}
        </div>
      )}

      {/* Last Scripted Choice Feedback */}
      {lastChoiceFeedback && (
        <p
          className={`rounded-xl border px-3 py-2 text-[11px] ${
            lastChoiceFeedback.ok
              ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-100'
              : 'border-amber-400/35 bg-amber-500/12 text-amber-100'
          }`}
        >
          {lastChoiceFeedback.text}
        </p>
      )}

      {/* AI Free Text Input + Mic */}
      {showFreeInput && !completed && (
        <form onSubmit={(e) => void handleSubmit(e)} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            disabled={ai.pending}
            onChange={(e) => setInput(e.target.value)}
            placeholder="İngilizce yanıtını yaz..."
            className="flex-1 rounded-xl border border-white/15 bg-[#0b101b] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none disabled:opacity-60"
          />
          <button
            type="button"
            onClick={handleMicInput}
            aria-label="Sesle yaz"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              isListeningMic
                ? 'border-rose-400 bg-rose-500/25 text-rose-200 animate-pulse'
                : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/12'
            }`}
          >
            <Mic className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="submit"
            disabled={ai.pending || !input.trim()}
            aria-label="Gönder"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </form>
      )}

      {/* Scripted Choices (default when VITE_AI_ENABLED !== 'true', offline, PII, or timeout fallback) */}
      {!showFreeInput && !completed && ai.choices.length > 0 && (
        <div className="flex flex-col gap-2">
          {ai.choices.map((choice, idx) => (
            <div key={choice.text} className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleChoose(idx)}
                className="flex-1 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2.5 text-left text-xs text-slate-100 transition-colors hover:border-indigo-400/55 hover:bg-indigo-500/15 cursor-pointer"
              >
                {choice.text}
              </button>
              <button
                type="button"
                onClick={() => accessibilityActions.speak(choice.text, { force: true })}
                aria-label={`${choice.text} seçeneğini dinle`}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/12 hover:text-white cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
