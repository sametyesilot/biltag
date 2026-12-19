import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Headphones,
  Info,
  Lightbulb,
  Shuffle,
  Volume2,
  XCircle,
} from 'lucide-react'
import type { AreaDef, DuelRound, Reward, ScenarioDef, TaskDef, UserArea } from '@/types'
import { applyBonuses, explainReward, MAX_AREA_TOKEN_BOOST } from '@/game/economy'
import { WRONG_ANSWER_COST, coinsLost } from '@/game/earnings'
import { checkAnswer, normalizeAnswer } from '@/game/tasks'
import { useHint } from '@/multiplayer/safety'
import { appActions, useAppStore } from './appStore'
import { accessibilityActions } from './accessibility'
import { blankSpeech, optionSpeech, questionSpeech } from './taskSpeech'
import { FreeDialogueBox } from './FreeDialogueBox'
import { useI18n } from './i18n'
import {
  generateRandomScenario,
  pickNextScenarioIndex,
  shuffleOptions,
  type GeneratedScenario,
  type LevelVocabWord,
} from './randomScenario'
import { loadAreaRandomPool } from './randomScenarioLoader'

interface TaskPanelProps {
  areaDef: AreaDef
  userArea?: UserArea
  clicked3DItemId: string | null
  preferEasy?: boolean
  /** Saved position per scenario; the panel continues from there. */
  nextTasks?: Record<string, number>
  onHighlightItem: (itemId: string | null) => void
  onRewardEarned: (reward: Reward) => void
  onCompleteTask?: (scenarioId: string, taskIndex: number, reward: Reward) => Promise<void>
  /** Saves a generated task, which has no place in the story scenarios. Resolves to the paid reward. */
  onDrill?: (task: TaskDef) => Promise<Reward>
  onRecordError?: (taskType: TaskDef['type'], word?: string) => Promise<void> | void
  onStatusChange?: (status: 'idle' | 'solving', taskId?: string) => void
  onOpenShop: () => void
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const

export function TaskPanel({
  areaDef,
  userArea: externalUserArea,
  clicked3DItemId,
  preferEasy = false,
  nextTasks,
  onHighlightItem,
  onRewardEarned,
  onCompleteTask,
  onDrill,
  onRecordError,
  onStatusChange,
  onOpenShop,
}: TaskPanelProps) {
  const state = useAppStore()
  const { t } = useI18n()
  const userArea = externalUserArea ?? state.areas[areaDef.id]

  const scenarios = areaDef.scenarios
  const [scenarioIdx, setScenarioIdx] = useState(0)
  const [mode, setMode] = useState<'random' | 'static'>('random')
  const [randomSetNumber, setRandomSetNumber] = useState(1)
  const usedRandomKeysRef = useRef<Set<string>>(new Set())
  const [randomPool, setRandomPool] = useState<{
    areaId: AreaDef['id']
    levelWords: LevelVocabWord[]
    duelRounds: DuelRound[]
  }>({ areaId: areaDef.id, levelWords: [], duelRounds: [] })
  const [randomScenario, setRandomScenario] = useState<GeneratedScenario>(() =>
    generateRandomScenario({
      areaDef,
      userLevel: preferEasy ? 'A1' : (state.user.level ?? 'A1'),
      usedKeys: usedRandomKeysRef.current,
      setNumber: 1,
    }),
  )
  const [taskIdx, setTaskIdx] = useState(0)
  // Positions reached in this visit go before the saved ones.
  const reached = useRef<Record<string, number>>({})
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  function openScenario(idx: number) {
    const id = scenarios[idx]?.id ?? ''
    setMode('static')
    setScenarioIdx(idx)
    setTaskIdx(reached.current[id] ?? nextTasks?.[id] ?? 0)
    setScenarioFinished(false)
  }
  const [taskCompleted, setTaskCompleted] = useState(false)
  const taskIdxRef = useRef(0)
  const taskCompletedRef = useRef(false)
  taskIdxRef.current = taskIdx
  taskCompletedRef.current = taskCompleted
  const [scenarioFinished, setScenarioFinished] = useState(false)
  const [showWhyScore, setShowWhyScore] = useState(false)

  // Choice / Listening state
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  // Wrong answers of this task that were already paid for: tapping the same one again is free.
  const paidFor = useRef(new Set<string>())
  const [lost, setLost] = useState<number | null>(null)
  const [showTranscript, setShowTranscript] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)

  // FillBlank / ObjectName state
  const [textInput, setTextInput] = useState('')
  const [hintVisible, setHintVisible] = useState(false)

  const activeScenario: ScenarioDef | undefined =
    mode === 'random' ? randomScenario : scenarios[scenarioIdx]
  const isGeneratedActive = mode === 'random'
  const activeTask: TaskDef | undefined = activeScenario?.tasks[taskIdx]
  const activeTaskKey = activeScenario ? `${activeScenario.id}_${taskIdx}` : undefined
  const peerHint = useHint(activeTaskKey)

  const shuffledChoice = useMemo(() => {
    if (!activeTask || (activeTask.type !== 'choice' && activeTask.type !== 'listening')) {
      return null
    }
    return shuffleOptions(activeTask.options, activeTask.answer)
  }, [activeTask])

  const whyScoreLines = useMemo(() => {
    if (!activeTask) return []
    const byId = new Map(areaDef.items.map((item) => [item.id, item]))
    const contributingItems: { nameTr: string; boost: number }[] = []
    let rawBoost = 0
    for (const itemId of new Set(Object.values(userArea.placed))) {
      const item = byId.get(itemId)
      if (item?.effect?.type === 'tokenBoost' && Number.isFinite(item.effect.value)) {
        rawBoost += Math.max(0, item.effect.value)
        contributingItems.push({ nameTr: item.nameTr, boost: item.effect.value })
      }
    }
    const applied = applyBonuses(activeTask.reward, userArea, areaDef.items)
    return explainReward({
      baseCoin: activeTask.reward.coin,
      baseToken: activeTask.reward.areaToken,
      finalCoin: applied.coin,
      finalToken: applied.areaToken,
      cappedBoost: Math.min(MAX_AREA_TOKEN_BOOST, rawBoost),
      capLimit: MAX_AREA_TOKEN_BOOST,
      contributingItems,
      tokenName: areaDef.tokenName,
    })
  }, [activeTask, areaDef.items, areaDef.tokenName, userArea])

  // Load rich vocabulary + duel pool per area and start with a fresh random scenario
  useEffect(() => {
    let alive = true
    usedRandomKeysRef.current = new Set()
    const level = preferEasy ? 'A1' : (state.user.level ?? 'A1')
    reached.current = {}
    setRandomSetNumber(1)
    // An unfinished story goes on where it was left; otherwise start with a fresh random set.
    const unfinished = areaDef.scenarios.findIndex((s) => (nextTasks?.[s.id] ?? 0) > 0)
    if (unfinished >= 0) {
      openScenario(unfinished)
    } else {
      setMode('random')
      setTaskIdx(0)
      setScenarioFinished(false)
    }
    setRandomScenario(
      generateRandomScenario({
        areaDef,
        userLevel: level,
        usedKeys: usedRandomKeysRef.current,
        setNumber: 1,
      }),
    )

    void loadAreaRandomPool(areaDef.id).then((pool) => {
      if (!alive) return
      setRandomPool({ areaId: areaDef.id, ...pool })
      // Upgrade initial untouched random set with full CEFR vocabulary & duel situations
      if (taskIdxRef.current === 0 && !taskCompletedRef.current) {
        usedRandomKeysRef.current = new Set()
        setRandomScenario(
          generateRandomScenario({
            areaDef,
            levelWords: pool.levelWords,
            duelRounds: pool.duelRounds,
            userLevel: level,
            usedKeys: usedRandomKeysRef.current,
            setNumber: 1,
          }),
        )
      }
    })

    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaDef, preferEasy, state.user.level, nextTasks])

  function startNewRandomScenario(nextNumber?: number) {
    const setNum = nextNumber ?? randomSetNumber + 1
    const pool = randomPool.areaId === areaDef.id ? randomPool : { levelWords: [], duelRounds: [] }
    const nextScenario = generateRandomScenario({
      areaDef,
      levelWords: pool.levelWords,
      duelRounds: pool.duelRounds,
      userLevel: preferEasy ? 'A1' : (state.user.level ?? 'A1'),
      usedKeys: usedRandomKeysRef.current,
      setNumber: setNum,
    })
    setRandomSetNumber(setNum)
    setRandomScenario(nextScenario)
    setMode('random')
    setTaskIdx(0)
    setScenarioFinished(false)
  }

  const onStatusChangeRef = useRef(onStatusChange)
  onStatusChangeRef.current = onStatusChange

  // Sync player solving status & 3D object highlight
  useEffect(() => {
    const nextStatus = scenarioFinished ? 'idle' : 'solving'
    appActions.setPlayerStatus(areaDef.id, nextStatus)
    onStatusChangeRef.current?.(nextStatus, scenarioFinished ? undefined : activeTaskKey)
    return () => {
      appActions.setPlayerStatus(areaDef.id, 'idle')
      onStatusChangeRef.current?.('idle')
    }
  }, [areaDef.id, scenarioFinished, activeTaskKey])

  useEffect(() => {
    setTaskCompleted(false)
    setSaveError(null)
    setSelectedOption(null)
    setFeedback(null)
    paidFor.current.clear()
    setLost(null)
    setTextInput('')
    setHintVisible(false)
    setShowTranscript(false)
    setShowWhyScore(false)

    if (activeTask?.type === 'objectName') {
      onHighlightItem(activeTask.itemId)
    } else {
      onHighlightItem(null)
    }
  }, [scenarioIdx, taskIdx, activeTask, onHighlightItem])

  async function save(reward: Reward) {
    if (!onCompleteTask || !activeScenario) return
    setSaveError(null)
    setSaving(true)
    try {
      if (isGeneratedActive) {
        onRewardEarned((await onDrill?.(activeTask!)) ?? reward)
        return
      }
      await onCompleteTask(activeScenario.id, taskIdx, reward)
      reached.current[activeScenario.id] = (taskIdx + 1) % activeScenario.tasks.length
      onRewardEarned(reward)
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Bilinmeyen hata')
    } finally {
      setSaving(false)
    }
  }

  /** Every different wrong answer costs a little until the task is solved. */
  function payForMistake(answer: string, taskType: TaskDef['type'], word?: string) {
    if (paidFor.current.has(answer)) return
    paidFor.current.add(answer)
    setLost(coinsLost(state.user.coin))
    void Promise.resolve(onRecordError?.(taskType, word)).catch(() => {})
  }

  function grantReward(reward: Reward) {
    if (taskCompleted) return
    setLost(null)
    setTaskCompleted(true)
    if (onCompleteTask && activeScenario) {
      void save(reward)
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
      if (!isGeneratedActive) {
        appActions.completeScenario(areaDef.id, activeScenario.id)
      }
      setScenarioFinished(true)
      onHighlightItem(null)
    }
  }

  function handleOptionAnswer(
    displayIdx: number,
    originalIdx: number,
    explanation: string,
    reward: Reward,
    taskType: TaskDef['type'],
  ) {
    if (taskCompleted || !activeTask) return
    setSelectedOption(displayIdx)
    const isCorrect = checkAnswer(activeTask, originalIdx)
    appActions.recordTaskOutcome(taskType, isCorrect)
    if (isCorrect) {
      setFeedback({ ok: true, text: explanation || t('task.correct') })
      grantReward(reward)
    } else {
      payForMistake(String(originalIdx), taskType)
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
      payForMistake(normalizeAnswer(textInput), taskType, accepted[0])
      setFeedback({
        ok: false,
        text: 'Tam eşleşmedi. Yazımını kontrol edip tekrar dene veya ipucu al.',
      })
    }
  }

  const choiceSpeech =
    activeTask?.type === 'choice' ? questionSpeech(activeTask.question, isGeneratedActive) : null

  function handlePlayAudio(text: string, rate: number) {
    setIsSpeaking(true)
    accessibilityActions.speak(text, { rate, force: true })
    window.setTimeout(() => setIsSpeaking(false), 1800)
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
    <aside
      aria-label="Görevler"
      className="room-surface flex max-h-[calc(100dvh-12rem)] flex-col overflow-hidden rounded-[1.25rem]"
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => setListOpen((v) => !v)}
          aria-expanded={listOpen}
          className="flex min-h-16 w-full cursor-pointer items-center gap-3 px-4 py-2 text-start hover:bg-white/5"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/12 text-sm font-semibold">
            {activeScenario.level}
          </span>
          <h2 className="min-w-0 flex-1 text-lg font-semibold leading-tight tracking-tight">{activeScenario.title}</h2>
          <span className="flex items-center gap-1 text-sm text-white/70">
            Değiştir
            <ChevronDown className={`h-4 w-4 transition-transform ${listOpen ? 'rotate-180' : ''}`} strokeWidth={1.75} />
          </span>
        </button>
      </div>

      {listOpen && (
        <ul className="max-h-72 shrink-0 overflow-y-auto border-y border-white/10 p-1.5">
          <li>
            <button
              type="button"
              aria-current={mode === 'random'}
              onClick={() => {
                startNewRandomScenario()
                setListOpen(false)
              }}
              className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 text-start text-sm ${
                mode === 'random' ? 'bg-white/15' : 'hover:bg-white/10'
              }`}
            >
              <Shuffle className="h-4 w-7 text-white/70" strokeWidth={1.75} />
              <span className="flex-1 font-medium">Yeni rastgele görevler</span>
            </button>
          </li>
          {scenarios.map((sc, idx) => {
            const solved = reached.current[sc.id] ?? nextTasks?.[sc.id] ?? 0
            return (
              <li key={sc.id}>
                <button
                  type="button"
                  aria-current={mode === 'static' && idx === scenarioIdx}
                  onClick={() => {
                    openScenario(idx)
                    setListOpen(false)
                  }}
                  className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 text-start text-sm ${
                    mode === 'static' && idx === scenarioIdx ? 'bg-white/15' : 'hover:bg-white/10'
                  }`}
                >
                  <span className="w-7 font-semibold text-white/70">{sc.level}</span>
                  <span className="flex-1 font-medium">{sc.title}</span>
                  <span className="text-white/70">
                    {userArea.completedScenarios.includes(sc.id)
                      ? 'Bitti'
                      : solved > 0
                        ? `${solved} / ${sc.tasks.length}`
                        : ''}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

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
                <h3 className="text-lg font-bold text-white">
                  Senaryo bitti
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  &ldquo;{activeScenario.title}&rdquo; görevlerini bitirdin. Kazandığın puanlarla
                  mağazadan eşya alıp alanını güçlendirebilirsin.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => startNewRandomScenario()}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#1d1730] hover:bg-white/85"
                >
                  <Shuffle className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Yeni rastgele görevler</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="min-h-11 cursor-pointer rounded-xl bg-white/10 px-4 text-sm font-medium hover:bg-white/20"
                >
                  Mağazayı aç
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openScenario(
                      pickNextScenarioIndex(
                        scenarios,
                        mode === 'static' ? scenarioIdx : -1,
                        userArea.completedScenarios,
                      ),
                    )
                  }}
                  className="min-h-11 cursor-pointer rounded-xl bg-white/10 px-4 text-sm font-medium hover:bg-white/20"
                >
                  Hikâye senaryosu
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
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div
                    role="img"
                    aria-label={`Görev ${taskIdx + 1} / ${activeScenario.tasks.length}`}
                    className="flex flex-1 gap-1"
                  >
                    {activeScenario.tasks.map((_, i) => (
                      <span
                        key={i}
                        className={`h-1.5 flex-1 rounded-full ${
                          i < taskIdx || (i === taskIdx && taskCompleted)
                            ? 'bg-white'
                            : i === taskIdx
                              ? 'bg-white/55'
                              : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-right text-sm font-semibold tabular-nums leading-tight text-[#ffd479]">
                    +{activeTask.reward.coin} coin
                    <span className="block text-xs font-normal text-white/70">
                      {t('task.wrongCost')} −{WRONG_ANSWER_COST}
                    </span>
                  </span>
                </div>
                {taskIdx === 0 && <p className="text-[0.95rem] leading-snug text-white/75">{activeScenario.goal}</p>}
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
                  <div className="flex items-start justify-between gap-2">
                  <p className="pt-1.5 text-xl font-semibold leading-snug tracking-tight text-white">
                    {activeTask.question}
                  </p>
                    {choiceSpeech && (
                      <button
                        type="button"
                        onClick={() => accessibilityActions.speak(choiceSpeech, { force: true })}
                        aria-label={t('task.listen')}
                        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
                      >
                        <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    {(shuffledChoice?.options ?? activeTask.options).map((opt, idx) => {
                      const originalIdx = shuffledChoice?.originalIndices[idx] ?? idx
                      const isChosen = selectedOption === idx
                      const isRight = originalIdx === activeTask.answer
                      let cls =
                        'border-transparent bg-white/10 text-white hover:bg-white/20'
                      if (taskCompleted && isRight) {
                        cls = 'border-emerald-400/60 bg-emerald-500/18 text-emerald-100'
                      } else if (isChosen && !isRight) {
                        cls = 'border-rose-400/60 bg-rose-500/16 text-rose-100'
                      }
                      return (
                        <div key={`${idx}-${opt}`} className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleOptionAnswer(
                                idx,
                                originalIdx,
                                activeTask.explanation,
                                activeTask.reward,
                                'choice',
                              )
                            }
                            className={`flex-1 min-h-12 rounded-xl border px-4 py-2.5 text-left text-base font-medium transition-colors cursor-pointer ${cls}`}
                          >
                            {opt}
                          </button>
                          {optionSpeech(opt, isGeneratedActive) && (
                            <button
                              type="button"
                              onClick={() => accessibilityActions.speak(opt, { force: true })}
                              aria-label={`${opt} seçeneğini dinle`}
                              className="flex h-12 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
                            >
                              <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                          )}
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
                    <span className="text-sm text-white/60">
                      {t('task.fillBlank')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        accessibilityActions.speak(
                          blankSpeech(activeTask.sentence),
                          { force: true },
                        )
                      }
                      aria-label={t('task.listen')}
                      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
                    >
                      <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                  <p className="rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm font-medium text-white leading-relaxed">
                    {activeTask.sentence.split('___').map((part, i, arr) => (
                      <span key={i}>
                        {part}
                        {i < arr.length - 1 && (
                          <span className="mx-1 inline-block rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-white/80">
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
                      className="flex-1 rounded-xl border border-white/14 bg-white/[0.05] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-white/20 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={taskCompleted || !textInput.trim()}
                      className="rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#14102a] hover:bg-white/85 disabled:opacity-40 cursor-pointer"
                    >
                      Kontrol Et
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => setHintVisible(true)}
                    className="inline-flex w-fit items-center gap-1.5 text-xs text-amber-300 hover:text-amber-200 cursor-pointer"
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
                    <span className="text-sm text-white/60">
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
                      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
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
                      <p className="mt-0.5 text-xs text-emerald-200/80">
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
                      className="flex-1 rounded-xl border border-white/14 bg-white/[0.05] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-white/20 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={taskCompleted || !textInput.trim()}
                      className="rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#14102a] hover:bg-white/85 disabled:opacity-40 cursor-pointer"
                    >
                      Gönder
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => setHintVisible(true)}
                    className="inline-flex w-fit items-center gap-1.5 text-xs text-amber-300 hover:text-amber-200 cursor-pointer"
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
                  <span className="text-sm text-white/60">
                    Dinleme Görevi
                  </span>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 p-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePlayAudio(activeTask.audioText, 1)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14102a] hover:bg-white/85 cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>{isSpeaking ? 'Okunuyor...' : 'Dinle (1x)'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlayAudio(activeTask.audioText, 0.78)}
                        className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        <Headphones className="h-3 w-3" strokeWidth={1.5} />
                        <span>Yavaş</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTranscript((prev) => !prev)}
                      className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      {showTranscript ? 'Gizle' : 'Metin'}
                    </button>
                  </div>

                  {showTranscript && (
                    <p className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-xs italic text-slate-300">
                      &ldquo;{activeTask.audioText}&rdquo;
                    </p>
                  )}

                  <p className="text-xl font-semibold leading-snug tracking-tight text-white">{activeTask.question}</p>
                  <div className="flex flex-col gap-2">
                    {(shuffledChoice?.options ?? activeTask.options).map((opt, idx) => {
                      const originalIdx = shuffledChoice?.originalIndices[idx] ?? idx
                      const isChosen = selectedOption === idx
                      const isRight = originalIdx === activeTask.answer
                      let cls =
                        'border-transparent bg-white/10 text-white hover:bg-white/20'
                      if (taskCompleted && isRight) {
                        cls = 'border-emerald-400/60 bg-emerald-500/18 text-emerald-100'
                      } else if (isChosen && !isRight) {
                        cls = 'border-rose-400/60 bg-rose-500/16 text-rose-100'
                      }
                      return (
                        <button
                          key={`${idx}-${opt}`}
                          type="button"
                          onClick={() =>
                            handleOptionAnswer(
                              idx,
                              originalIdx,
                              'Doğru duydun! Tebrikler.',
                              activeTask.reward,
                              'listening',
                            )
                          }
                          className={`min-h-12 rounded-xl border px-4 py-2.5 text-left text-base font-medium transition-colors cursor-pointer ${cls}`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* TASK TYPE 5: DIALOGUE (T-30 @/ai useFreeDialogue + Safe Scripted Fallback) */}
              {activeTask.type === 'dialogue' && (
                <FreeDialogueBox
                  task={activeTask}
                  scenario={activeScenario}
                  completed={taskCompleted}
                  onComplete={(reward) => {
                    appActions.recordTaskOutcome('dialogue', true)
                    grantReward(reward)
                  }}
                  onWrongChoice={(text) => {
                    appActions.recordTaskOutcome('dialogue', false)
                    payForMistake(text, 'dialogue')
                  }}
                  onFeedback={setFeedback}
                />
              )}

              {/* Feedback Banner */}
              {lost !== null && (
                <p role="status" className="text-sm font-semibold tabular-nums text-rose-300">
                  {lost > 0 ? `−${lost} coin` : t('task.noCoinLost')}
                </p>
              )}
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

              {/* T-15 Fair AI: "Neden bu puan?" expandable explanation via @/game explainReward */}
              {taskCompleted && whyScoreLines.length > 0 && (
                <div className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowWhyScore((prev) => !prev)}
                    aria-expanded={showWhyScore}
                    className="flex w-full items-center justify-between font-semibold text-white/80 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Info className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t('task.whyScore')}
                    </span>
                    <span>{showWhyScore ? 'Gizle' : 'Aç'}</span>
                  </button>
                  {showWhyScore && (
                    <div className="mt-2 space-y-1 border-t border-white/10 pt-2 text-slate-200">
                      {whyScoreLines.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                      <p className="text-xs text-slate-400">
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
          {saveError && (
            <div role="alert" className="mb-3 text-sm text-rose-200">
              <p>Ödülün kaydedilemedi: {saveError}</p>
              <button
                type="button"
                onClick={() => void save(activeTask.reward)}
                className="mt-1 min-h-11 cursor-pointer font-semibold text-white underline underline-offset-4"
              >
                Yeniden dene
              </button>
            </div>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleAdvanceTask}
            className="flex w-full items-center justify-center gap-2 min-h-12 rounded-xl bg-white px-4 text-base font-semibold text-[#1d1730] transition-transform duration-200 hover:bg-white/85 active:scale-[0.98] cursor-pointer"
          >
            <span>
              {saving
                ? 'Kaydediliyor…'
                : taskIdx + 1 < activeScenario.tasks.length
                  ? 'Sonraki görev'
                  : 'Senaryoyu bitir'}
            </span>
            <ChevronRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      )}
    </aside>
  )
}
