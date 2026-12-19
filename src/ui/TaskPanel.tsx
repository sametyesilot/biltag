import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CheckCircle2,
  ChevronRight,
  Crosshair,
  Headphones,
  Info,
  Lightbulb,
  MessageSquare,
  Mic,
  Send,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react'
import type { AreaDef, Reward, ScenarioDef, TaskDef, UserArea } from '@/types'
import { checkAnswer } from '@/game/tasks'
import { useHint } from '@/multiplayer/safety'
import { appActions, computeAreaBonuses, useAppStore } from './appStore'
import { accessibilityActions } from './accessibility'
import { useI18n } from './i18n'

interface TaskPanelProps {
  areaDef: AreaDef
  userArea?: UserArea
  clicked3DItemId: string | null
  preferEasy?: boolean
  onHighlightItem: (itemId: string | null) => void
  onRewardEarned: (reward: Reward) => void
  onCompleteTask?: (scenarioId: string, taskIndex: number, reward: Reward) => Promise<void> | void
  onRecordError?: (taskType: TaskDef['type'], word?: string) => Promise<void> | void
  onStatusChange?: (status: 'idle' | 'solving', taskId?: string) => void
  onOpenShop: () => void
}

interface DialogueMessage {
  sender: 'npc' | 'user'
  text: string
  feedback?: string
  correct?: boolean
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const

export function TaskPanel({
  areaDef,
  userArea: externalUserArea,
  clicked3DItemId,
  preferEasy = false,
  onHighlightItem,
  onRewardEarned,
  onCompleteTask,
  onRecordError,
  onStatusChange,
  onOpenShop,
}: TaskPanelProps) {
  const state = useAppStore()
  const { t } = useI18n()
  const userArea = externalUserArea ?? state.areas[areaDef.id]
  const bonuses = useMemo(
    () => computeAreaBonuses(areaDef, userArea.placed),
    [areaDef, userArea.placed],
  )

  const scenarios = areaDef.scenarios
  const [scenarioIdx, setScenarioIdx] = useState(0)
  const [taskIdx, setTaskIdx] = useState(0)
  const [taskCompleted, setTaskCompleted] = useState(false)
  const [scenarioFinished, setScenarioFinished] = useState(false)
  const [showWhyScore, setShowWhyScore] = useState(false)

  // Choice / Listening state
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [showTranscript, setShowTranscript] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)

  // FillBlank / ObjectName state
  const [textInput, setTextInput] = useState('')
  const [hintVisible, setHintVisible] = useState(false)

  // Dialogue state
  const [dialogueStep, setDialogueStep] = useState(0)
  const [dialogueLog, setDialogueLog] = useState<DialogueMessage[]>([])
  const [freeWriteMode, setFreeWriteMode] = useState(false)
  const [freeInput, setFreeInput] = useState('')
  const [isListeningMic, setIsListeningMic] = useState(false)

  const activeScenario: ScenarioDef | undefined = scenarios[scenarioIdx]
  const activeTask: TaskDef | undefined = activeScenario?.tasks[taskIdx]
  const activeTaskKey = activeScenario ? `${activeScenario.id}_${taskIdx}` : undefined
  const peerHint = useHint(activeTaskKey)

  // Reset per-area when areaDef changes (pick A1 first if preferEasy)
  useEffect(() => {
    const easyIdx = preferEasy ? scenarios.findIndex((s) => s.level === 'A1') : 0
    setScenarioIdx(easyIdx >= 0 ? easyIdx : 0)
    setTaskIdx(0)
    setScenarioFinished(false)
  }, [areaDef.id, preferEasy, scenarios])

  // Sync player solving status & 3D object highlight
  useEffect(() => {
    const nextStatus = scenarioFinished ? 'idle' : 'solving'
    appActions.setPlayerStatus(areaDef.id, nextStatus)
    onStatusChange?.(nextStatus, scenarioFinished ? undefined : activeTaskKey)
    return () => {
      appActions.setPlayerStatus(areaDef.id, 'idle')
      onStatusChange?.('idle')
    }
  }, [areaDef.id, scenarioFinished, activeTaskKey, onStatusChange])

  useEffect(() => {
    setTaskCompleted(false)
    setSelectedOption(null)
    setFeedback(null)
    setTextInput('')
    setHintVisible(false)
    setShowTranscript(false)
    setShowWhyScore(false)
    setDialogueStep(0)
    setFreeInput('')

    if (activeTask?.type === 'objectName') {
      onHighlightItem(activeTask.itemId)
    } else {
      onHighlightItem(null)
    }

    if (activeTask?.type === 'dialogue') {
      const firstNpcLine = activeTask.script?.[0]?.npc
      setDialogueLog(
        firstNpcLine
          ? [{ sender: 'npc', text: firstNpcLine }]
          : [{ sender: 'npc', text: activeTask.prompt }],
      )
      setFreeWriteMode(!activeTask.script || activeTask.script.length === 0)
    } else {
      setDialogueLog([])
      setFreeWriteMode(false)
    }
  }, [scenarioIdx, taskIdx, activeTask, onHighlightItem])

  function grantReward(reward: Reward) {
    if (taskCompleted) return
    setTaskCompleted(true)
    if (onCompleteTask && activeScenario) {
      void Promise.resolve(onCompleteTask(activeScenario.id, taskIdx, reward)).catch(() => {})
      onRewardEarned(reward)
      return
    }
    const applied = appActions.awardTaskReward(areaDef.id, reward)
    onRewardEarned(applied)
  }

  function handleAdvanceTask() {
    if (!activeScenario) return
    if (taskIdx + 1 < activeScenario.tasks.length) {
      setTaskIdx((prev) => prev + 1)
    } else {
      appActions.completeScenario(areaDef.id, activeScenario.id)
      setScenarioFinished(true)
      onHighlightItem(null)
    }
  }

  function handleOptionAnswer(
    idx: number,
    _correctIdx: number,
    explanation: string,
    reward: Reward,
    taskType: TaskDef['type'],
  ) {
    if (taskCompleted || !activeTask) return
    setSelectedOption(idx)
    const isCorrect = checkAnswer(activeTask, idx)
    appActions.recordTaskOutcome(taskType, isCorrect)
    if (isCorrect) {
      setFeedback({ ok: true, text: explanation || t('task.correct') })
      grantReward(reward)
    } else {
      void Promise.resolve(onRecordError?.(taskType)).catch(() => {})
      setFeedback({ ok: false, text: t('task.tryAgain') })
    }
  }

  function handleTextSubmit(accepted: string[], reward: Reward, taskType: TaskDef['type']) {
    if (taskCompleted || !activeTask) return
    const matched = checkAnswer(activeTask, textInput)
    appActions.recordTaskOutcome(taskType, matched)
    if (matched) {
      setFeedback({ ok: true, text: `Doğru! ("${accepted[0]}")` })
      grantReward(reward)
    } else {
      void Promise.resolve(onRecordError?.(taskType, accepted[0])).catch(() => {})
      setFeedback({
        ok: false,
        text: 'Tam eşleşmedi. Yazımını kontrol edip tekrar dene veya ipucu al.',
      })
    }
  }

  function handlePlayAudio(text: string, rate: number) {
    setIsSpeaking(true)
    accessibilityActions.speak(text, { rate, force: true })
    window.setTimeout(() => setIsSpeaking(false), 1800)
  }

  function handleDialogueChoice(
    choice: { text: string; correct: boolean; feedback: string },
    task: Extract<TaskDef, { type: 'dialogue' }>,
  ) {
    if (taskCompleted) return
    appActions.recordTaskOutcome('dialogue', choice.correct)
    const nextLog: DialogueMessage[] = [
      ...dialogueLog,
      { sender: 'user', text: choice.text, feedback: choice.feedback, correct: choice.correct },
    ]

    if (!choice.correct) {
      void Promise.resolve(onRecordError?.('dialogue')).catch(() => {})
      setDialogueLog(nextLog)
      return
    }

    const nextStep = dialogueStep + 1
    if (nextStep < task.script.length) {
      nextLog.push({ sender: 'npc', text: task.script[nextStep].npc })
      setDialogueLog(nextLog)
      setDialogueStep(nextStep)
    } else {
      setDialogueLog(nextLog)
      grantReward(task.reward)
    }
  }

  function handleFreeDialogueSubmit(task: Extract<TaskDef, { type: 'dialogue' }>) {
    const clean = freeInput.trim()
    if (!clean || taskCompleted) return
    const words = clean.split(/\s+/).filter(Boolean)
    const politeOrFull = words.length >= 4
    appActions.recordTaskOutcome('dialogue', politeOrFull)
    const nextLog: DialogueMessage[] = [
      ...dialogueLog,
      {
        sender: 'user',
        text: clean,
        correct: politeOrFull,
        feedback: politeOrFull
          ? 'Güzel ve doğal bir cümle! (Faz 2 Gemini değerlendirmesi hazır olduğunda detaylı gramer geri bildirimi verecek.)'
          : 'Biraz daha uzun ve tam bir İngilizce cümle kurmayı dene (en az 4 kelime).',
      },
    ]
    setDialogueLog(nextLog)
    setFreeInput('')
    if (politeOrFull) {
      grantReward(task.reward)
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
      setFeedback({ ok: false, text: 'Tarayıcın sesli tanımayı desteklemiyor; yazarak devam et.' })
      return
    }
    const recognition = new Rec()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    setIsListeningMic(true)
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? ''
      if (transcript) setFreeInput(transcript)
    }
    recognition.onend = () => setIsListeningMic(false)
    recognition.onerror = () => setIsListeningMic(false)
    recognition.start()
  }

  if (!activeScenario) {
    return (
      <div className="hud-glass rounded-2xl p-5 text-sm text-slate-300">
        Bu alan için senaryo bulunamadı.
      </div>
    )
  }

  const targetObjectItem =
    activeTask?.type === 'objectName'
      ? areaDef.items.find((i) => i.id === activeTask.itemId)
      : undefined
  const isTargetObjectClicked =
    activeTask?.type === 'objectName' && clicked3DItemId === activeTask.itemId

  return (
    <aside className="hud-glass-strong flex h-full max-h-[calc(100dvh-7.5rem)] flex-col overflow-hidden rounded-[1.5rem] text-slate-100">
      {/* Top Scenario Switcher */}
      <div className="border-b border-white/10 px-4 py-3.5">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 text-indigo-300 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <h2 className="truncate text-sm font-semibold text-white font-[var(--font-heading)]">
              Görevler
            </h2>
          </div>
          {bonuses.tokenBoost > 0 && (
            <span className="rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-200 font-[var(--font-mono)]">
              +{Math.round(bonuses.tokenBoost * 100)}% Jeton
            </span>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {scenarios.map((sc, idx) => {
            const done = userArea.completedScenarios.includes(sc.id)
            const active = idx === scenarioIdx
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setScenarioIdx(idx)
                  setTaskIdx(0)
                  setScenarioFinished(false)
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                }`}
              >
                <span className="font-[var(--font-mono)] text-[10px] opacity-85">{sc.level}</span>
                <span>{sc.title}</span>
                {done && <CheckCircle2 className="h-3 w-3 text-emerald-300" strokeWidth={1.75} />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <AnimatePresence mode="wait">
          {scenarioFinished ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
              className="flex flex-col items-center justify-center gap-4 py-8 text-center"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                <CheckCircle2 className="h-7 w-7" strokeWidth={1.5} />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white font-[var(--font-heading)]">
                  Senaryo Tamamlandı!
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  &ldquo;{activeScenario.title}&rdquo; görevlerini bitirdin. Kazandığın puanlarla
                  mağazadan eşya alıp alanını güçlendirebilirsin.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="rounded-full bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                >
                  Mağazayı Aç
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextSc = (scenarioIdx + 1) % scenarios.length
                    setScenarioIdx(nextSc)
                    setTaskIdx(0)
                    setScenarioFinished(false)
                  }}
                  className="rounded-full border border-white/14 bg-white/[0.05] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  Sonraki Senaryo
                </button>
              </div>
            </motion.div>
          ) : activeTask ? (
            <motion.div
              key={`${activeScenario.id}-${taskIdx}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="flex flex-col gap-4"
            >
              {/* Progress & Goal */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-[var(--font-mono)] text-slate-400">
                    Görev {taskIdx + 1} / {activeScenario.tasks.length}
                  </span>
                  <span className="font-[var(--font-mono)] text-amber-300">
                    +{activeTask.reward.coin} Coin · +{activeTask.reward.areaToken}{' '}
                    {areaDef.tokenName}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-transform duration-300 origin-left"
                    style={{
                      transform: `scaleX(${(taskIdx + 1) / activeScenario.tasks.length})`,
                    }}
                  />
                </div>
                <p className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-xs text-slate-300">
                  <strong className="text-slate-100">{t('task.goal')}:</strong> {activeScenario.goal}
                </p>
                {peerHint && (
                  <div className="rounded-xl border border-amber-400/40 bg-amber-500/14 px-3 py-2 text-xs text-amber-100">
                    <p className="font-semibold text-amber-200">
                      Akran Mentor İpucu (+2 Coin):
                    </p>
                    <p className="mt-0.5">{peerHint.text}</p>
                  </div>
                )}
              </div>

              {/* TASK TYPE 1: CHOICE */}
              {activeTask.type === 'choice' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-fit rounded-full border border-sky-400/30 bg-sky-500/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-200">
                      {t('task.choice')}
                    </span>
                    <button
                      type="button"
                      onClick={() => accessibilityActions.speak(activeTask.question, { force: true })}
                      aria-label={t('task.listen')}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/5 text-indigo-300 hover:bg-white/15 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-white">
                    {activeTask.question}
                  </p>
                  <div className="flex flex-col gap-2">
                    {activeTask.options.map((opt, idx) => {
                      const isChosen = selectedOption === idx
                      const isRight = idx === activeTask.answer
                      let cls =
                        'border-white/12 bg-white/[0.04] text-slate-100 hover:border-indigo-400/50 hover:bg-indigo-500/12'
                      if (taskCompleted && isRight) {
                        cls = 'border-emerald-400/60 bg-emerald-500/18 text-emerald-100'
                      } else if (isChosen && !isRight) {
                        cls = 'border-rose-400/60 bg-rose-500/16 text-rose-100'
                      }
                      return (
                        <div key={opt} className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleOptionAnswer(
                                idx,
                                activeTask.answer,
                                activeTask.explanation,
                                activeTask.reward,
                                'choice',
                              )
                            }
                            className={`flex-1 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${cls}`}
                          >
                            {opt}
                          </button>
                          <button
                            type="button"
                            onClick={() => accessibilityActions.speak(opt, { force: true })}
                            aria-label={`${opt} seçeneğini dinle`}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/12 hover:text-white cursor-pointer"
                          >
                            <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* TASK TYPE 2: FILL BLANK */}
              {activeTask.type === 'fillBlank' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-fit rounded-full border border-violet-400/30 bg-violet-500/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-200">
                      {t('task.fillBlank')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        accessibilityActions.speak(
                          activeTask.sentence.replace('___', 'blank'),
                          { force: true },
                        )
                      }
                      aria-label={t('task.listen')}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/5 text-indigo-300 hover:bg-white/15 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                  <p className="rounded-xl border border-white/10 bg-[#0b101b] px-4 py-3 text-sm font-medium text-white leading-relaxed">
                    {activeTask.sentence.split('___').map((part, i, arr) => (
                      <span key={i}>
                        {part}
                        {i < arr.length - 1 && (
                          <span className="mx-1 inline-block rounded-md border border-indigo-400/50 bg-indigo-500/20 px-2 py-0.5 font-[var(--font-mono)] text-indigo-200">
                            {textInput || '___'}
                          </span>
                        )}
                      </span>
                    ))}
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      handleTextSubmit(activeTask.answer, activeTask.reward, 'fillBlank')
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      disabled={taskCompleted}
                      placeholder="Eksik kelimeyi yaz..."
                      className="flex-1 rounded-xl border border-white/14 bg-white/[0.05] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={taskCompleted || !textInput.trim()}
                      className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40 cursor-pointer"
                    >
                      Kontrol Et
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => setHintVisible(true)}
                    className="inline-flex w-fit items-center gap-1.5 text-[11px] text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>
                      {hintVisible
                        ? `İpucu: "${activeTask.answer[0][0]}..." (${activeTask.answer[0].length} harf)`
                        : 'İpucu Göster'}
                    </span>
                  </button>
                </div>
              )}

              {/* TASK TYPE 3: OBJECT NAME */}
              {activeTask.type === 'objectName' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-fit rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                      {t('task.objectName')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        accessibilityActions.speak(
                          targetObjectItem?.nameEn ?? activeTask.answer[0] ?? activeTask.itemId,
                          { force: true },
                        )
                      }
                      aria-label={t('task.listen')}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/5 text-indigo-300 hover:bg-white/15 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                  <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-xs text-emerald-100 flex items-start gap-2.5">
                    <Crosshair className="h-4 w-4 shrink-0 mt-0.5 text-emerald-300" strokeWidth={1.5} />
                    <div>
                      <p className="font-semibold">
                        Aranan eşya: {targetObjectItem?.nameTr ?? activeTask.itemId}
                      </p>
                      <p className="mt-0.5 text-[11px] text-emerald-200/80">
                        {isTargetObjectClicked
                          ? '3D sahnede eşyayı seçtin! Şimdi İngilizce adını yaz.'
                          : '1P modunda 3D eşyaya tıklayabilir veya doğrudan İngilizcesini yazabilirsin.'}
                      </p>
                    </div>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      handleTextSubmit(activeTask.answer, activeTask.reward, 'objectName')
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      disabled={taskCompleted}
                      placeholder="İngilizce adını yaz..."
                      className="flex-1 rounded-xl border border-white/14 bg-white/[0.05] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={taskCompleted || !textInput.trim()}
                      className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40 cursor-pointer"
                    >
                      Gönder
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => setHintVisible(true)}
                    className="inline-flex w-fit items-center gap-1.5 text-[11px] text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>
                      {hintVisible
                        ? `İpucu: "${activeTask.answer[0].slice(0, 2)}..."`
                        : 'İpucu Göster'}
                    </span>
                  </button>
                </div>
              )}

              {/* TASK TYPE 4: LISTENING */}
              {activeTask.type === 'listening' && (
                <div className="flex flex-col gap-3">
                  <span className="w-fit rounded-full border border-cyan-400/30 bg-cyan-500/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
                    Dinleme Görevi
                  </span>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0b101b] p-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePlayAudio(activeTask.audioText, 1)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>{isSpeaking ? 'Okunuyor...' : 'Dinle (1x)'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlayAudio(activeTask.audioText, 0.78)}
                        className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[11px] text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        <Headphones className="h-3 w-3" strokeWidth={1.5} />
                        <span>Yavaş</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTranscript((prev) => !prev)}
                      className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      {showTranscript ? 'Gizle' : 'Metin'}
                    </button>
                  </div>

                  {showTranscript && (
                    <p className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-xs italic text-slate-300">
                      &ldquo;{activeTask.audioText}&rdquo;
                    </p>
                  )}

                  <p className="text-sm font-medium text-white">{activeTask.question}</p>
                  <div className="flex flex-col gap-2">
                    {activeTask.options.map((opt, idx) => {
                      const isChosen = selectedOption === idx
                      const isRight = idx === activeTask.answer
                      let cls =
                        'border-white/12 bg-white/[0.04] text-slate-100 hover:border-indigo-400/50 hover:bg-indigo-500/12'
                      if (taskCompleted && isRight) {
                        cls = 'border-emerald-400/60 bg-emerald-500/18 text-emerald-100'
                      } else if (isChosen && !isRight) {
                        cls = 'border-rose-400/60 bg-rose-500/16 text-rose-100'
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            handleOptionAnswer(
                              idx,
                              activeTask.answer,
                              'Doğru duydun! Tebrikler.',
                              activeTask.reward,
                              'listening',
                            )
                          }
                          className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${cls}`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* TASK TYPE 5: DIALOGUE (NPC Chat Bubbles — Faz 1 Choices + Faz 2 Free Write) */}
              {activeTask.type === 'dialogue' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500/25 border border-indigo-400/40 text-xs font-bold text-indigo-200">
                        {activeScenario.npc.name[0]}
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-white">
                          {activeScenario.npc.name}
                        </p>
                        <p className="text-[10px] capitalize text-slate-400">
                          {activeScenario.npc.role}
                        </p>
                      </div>
                    </div>

                    {activeTask.script && activeTask.script.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setFreeWriteMode((prev) => !prev)}
                        className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[10px] font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
                      >
                        <MessageSquare className="h-3 w-3" strokeWidth={1.5} />
                        <span>{freeWriteMode ? 'Seçenekli Mod' : 'Serbest Yaz'}</span>
                      </button>
                    )}
                  </div>

                  {/* Chat Bubble Stream */}
                  <div className="flex max-h-52 flex-col gap-2.5 overflow-y-auto rounded-2xl border border-white/8 bg-[#0b101b]/90 p-3">
                    {dialogueLog.map((entry, idx) => (
                      <div
                        key={idx}
                        className={`flex flex-col gap-1 ${
                          entry.sender === 'user' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div className="flex items-start gap-1.5 max-w-[95%]">
                          <div
                            className={`rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                              entry.sender === 'user'
                                ? entry.correct
                                  ? 'bg-indigo-600 text-white rounded-br-sm'
                                  : 'bg-rose-500/25 border border-rose-400/40 text-rose-100 rounded-br-sm'
                                : 'bg-white/[0.08] border border-white/10 text-slate-100 rounded-bl-sm'
                            }`}
                          >
                            {entry.text}
                          </div>
                          {entry.sender === 'npc' && (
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
                        {entry.feedback && (
                          <span
                            className={`text-[10px] px-1 ${
                              entry.correct ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {entry.feedback}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Faz 1: Scripted Choices */}
                  {!freeWriteMode &&
                    !taskCompleted &&
                    activeTask.script?.[dialogueStep] && (
                      <div className="flex flex-col gap-2">
                        {activeTask.script[dialogueStep].choices.map((choice) => (
                          <div key={choice.text} className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDialogueChoice(choice, activeTask)}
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

                  {/* Faz 2: Free Text + Optional Mic */}
                  {freeWriteMode && !taskCompleted && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        handleFreeDialogueSubmit(activeTask)
                      }}
                      className="flex items-center gap-2"
                    >
                      <button
                        type="button"
                        onClick={handleMicInput}
                        aria-label="Sesli konuş"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border cursor-pointer ${
                          isListeningMic
                            ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                            : 'border-white/12 bg-white/[0.05] text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <Mic className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                      <input
                        type="text"
                        value={freeInput}
                        onChange={(e) => setFreeInput(e.target.value)}
                        placeholder="İngilizce cevabını yaz..."
                        className="flex-1 rounded-xl border border-white/14 bg-white/[0.05] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!freeInput.trim()}
                        aria-label="Gönder"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-40 cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* Feedback Banner */}
              {feedback && (
                <div
                  className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
                    feedback.ok
                      ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-100'
                      : 'border-rose-400/35 bg-rose-500/12 text-rose-100'
                  }`}
                >
                  {feedback.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" strokeWidth={1.5} />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-300" strokeWidth={1.5} />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              {/* T-15 Fair AI: "Neden bu puan?" expandable explanation */}
              {taskCompleted && state.lastRewardBreakdown && (
                <div className="rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-3 py-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setShowWhyScore((prev) => !prev)}
                    aria-expanded={showWhyScore}
                    className="flex w-full items-center justify-between font-semibold text-indigo-200 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Info className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t('task.whyScore')}
                    </span>
                    <span>{showWhyScore ? 'Gizle' : 'Aç'}</span>
                  </button>
                  {showWhyScore && (
                    <div className="mt-2 space-y-1 border-t border-white/10 pt-2 text-slate-200">
                      <p>
                        Taban ödül:{' '}
                        <strong className="font-[var(--font-mono)] text-amber-300">
                          +{state.lastRewardBreakdown.baseCoin} Coin
                        </strong>{' '}
                        ·{' '}
                        <strong className="font-[var(--font-mono)] text-cyan-300">
                          +{state.lastRewardBreakdown.baseToken}{' '}
                          {state.lastRewardBreakdown.tokenName}
                        </strong>
                      </p>
                      <p>
                        Eşya bonusu:{' '}
                        <strong className="font-[var(--font-mono)] text-emerald-300">
                          +%{Math.round(state.lastRewardBreakdown.cappedBoost * 100)}
                        </strong>{' '}
                        (Adil oyun üst sınırı: %
                        {Math.round(state.lastRewardBreakdown.capLimit * 100)})
                      </p>
                      {state.lastRewardBreakdown.contributingItems.length > 0 && (
                        <p className="text-[10px] text-slate-300">
                          Katkı sağlayanlar:{' '}
                          {state.lastRewardBreakdown.contributingItems
                            .map((i) => `${i.nameTr} (+%${Math.round(i.boost * 100)})`)
                            .join(', ')}
                        </p>
                      )}
                      <p className="text-[10px] text-slate-400">
                        Kazanmak için para yoktur; aksan veya yazım hızı cezalandırılmaz.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Footer Next Action */}
      {!scenarioFinished && taskCompleted && (
        <div className="border-t border-white/10 p-3.5">
          <button
            type="button"
            onClick={handleAdvanceTask}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 py-2.5 text-xs font-bold text-[#06281e] transition-transform duration-200 hover:bg-emerald-400 active:scale-[0.98] cursor-pointer"
          >
            <span>
              {taskIdx + 1 < activeScenario.tasks.length ? 'Sonraki Görev' : 'Senaryoyu Bitir'}
            </span>
            <ChevronRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      )}
    </aside>
  )
}
