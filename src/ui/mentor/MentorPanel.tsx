import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { HelpCircle, RefreshCw, Sparkles, Volume2, X } from 'lucide-react'
import type { AreaDef, TaskDef } from '@/types'
import { speakEnglishWord, triggerMentorAction } from '@/three'
import { buildMentorTip } from './mentorUtils.ts'

export interface MentorPanelProps {
  areaDef: AreaDef
  currentTask?: TaskDef | null
  autoReadAloud?: boolean
}

function readAccessibilitySpeechSetting(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const raw = window.localStorage.getItem('biltag-a11y')
    if (!raw) return false
    const parsed = JSON.parse(raw) as { autoRead?: boolean; tts?: boolean }
    return Boolean(parsed.autoRead ?? parsed.tts)
  } catch {
    return false
  }
}

export function MentorPanel({
  areaDef,
  currentTask,
  autoReadAloud,
}: MentorPanelProps) {
  const [open, setOpen] = useState(false)
  const [tipIndex, setTipIndex] = useState(0)

  const taskPrompt = useMemo(() => {
    if (!currentTask) return undefined
    if (currentTask.type === 'dialogue') return currentTask.prompt
    if (currentTask.type === 'choice' || currentTask.type === 'listening') {
      return currentTask.question
    }
    if (currentTask.type === 'fillBlank') return currentTask.sentence
    return currentTask.itemId
  }, [currentTask])

  const tip = useMemo(
    () =>
      buildMentorTip({
        areaName: areaDef.name,
        phrases: areaDef.phrases,
        vocabulary: areaDef.vocabulary,
        taskPrompt,
        tipIndex,
      }),
    [areaDef, taskPrompt, tipIndex],
  )

  function handleOpenToggle() {
    const next = !open
    setOpen(next)
    if (next) {
      triggerMentorAction('talk')
    }
    const shouldSpeak = autoReadAloud ?? readAccessibilitySpeechSetting()
    if (next && shouldSpeak && tip.phrase) {
      speakEnglishWord(tip.phrase.en)
    }
  }

  function handleNextTip() {
    const nextIdx = tipIndex + 1
    setTipIndex(nextIdx)
    triggerMentorAction('point')
    const shouldSpeak = autoReadAloud ?? readAccessibilitySpeechSetting()
    if (shouldSpeak && areaDef.phrases.length > 0) {
      const nextPhrase = areaDef.phrases[nextIdx % areaDef.phrases.length]
      if (nextPhrase) speakEnglishWord(nextPhrase.en)
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleOpenToggle}
        className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/20 px-3.5 py-1.5 text-xs font-semibold text-violet-100 shadow transition hover:bg-violet-500/30 cursor-pointer"
      >
        <HelpCircle className="h-3.5 w-3.5 text-violet-300" />
        Mentor
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="hud-glass-strong absolute right-0 bottom-11 z-40 w-80 rounded-2xl p-4 text-left text-slate-50 shadow-2xl"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-200">
                <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                Alan Mentoru · {areaDef.name}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Mentoru kapat"
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mb-3 text-xs leading-relaxed text-slate-300">
              {tip.hintTr}
            </p>

            {tip.phrase && (
              <div className="mb-2.5 rounded-xl border border-violet-400/25 bg-violet-500/10 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-white">
                      “{tip.phrase.en}”
                    </p>
                    <p className="mt-0.5 text-[11px] text-violet-200/85">
                      {tip.phrase.tr}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakEnglishWord(tip.phrase!.en)}
                    aria-label="Kalıbı sesli dinle"
                    className="shrink-0 rounded-lg border border-white/15 bg-white/10 p-1.5 text-white hover:bg-white/20 cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1.5 text-[10px] text-slate-400">
                  Bağlam: {tip.phrase.context}
                </p>
              </div>
            )}

            {tip.vocab && (
              <div className="mb-3 rounded-xl border border-white/10 bg-slate-900/70 p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-emerald-300">
                    {tip.vocab.en}
                  </span>
                  <span className="text-slate-400">{tip.vocab.tr}</span>
                </div>
                <p className="mt-1 text-[11px] italic text-slate-300">
                  {tip.vocab.example}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleNextTip}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/14 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Başka İpucu Göster
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
