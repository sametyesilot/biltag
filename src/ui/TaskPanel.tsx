import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CheckCircle2,
  ChevronDown,
  Shuffle,
  Volume2,
  XCircle,
} from 'lucide-react'
import { CHOICE, CHOICE_IDLE, CHOICE_RIGHT, CHOICE_WRONG, FIELD, Listen, PRIMARY, Progress, SECONDARY } from './room/kit'
import type { AreaDef, DuelRound, Reward, ScenarioDef, TaskDef, UserArea } from '@/types'
import { applyBonuses, explainReward, MAX_AREA_TOKEN_BOOST } from '@/game/economy'
import { HINT_COST, WRONG_ANSWER_COST, coinsLost } from '@/game/earnings'
import { checkAnswer, normalizeAnswer } from '@/game/tasks'
import { bilgeAccepts } from '@/ai/bilgeCheck'
import { useHint } from '@/multiplayer/safety'
import { appActions, useAppStore } from './appStore'
import { accessibilityActions } from './accessibility'
import { TaskHints } from './TaskHints'
import { missedWord } from './taskWord'
import { SpeakingTask } from './SpeakingTask'
import { canListen } from './speechInput'
import { taskHints } from './hintSteps.ts'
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
  /** Takes the price of one opened hint. */
  onHint?: () => Promise<void> | void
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
  onHint,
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
      speaking: canListen(),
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
  // 'waiting': the account could not be charged now; the entry stays in the queue.
  const [lost, setLost] = useState<number | 'waiting' | null>(null)
  const [showTranscript, setShowTranscript] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)

  // FillBlank / ObjectName state
  const [textInput, setTextInput] = useState('')
  const [checking, setChecking] = useState(false)

  const activeScenario: ScenarioDef | undefined =
    mode === 'random' ? randomScenario : scenarios[scenarioIdx]
  const isGeneratedActive = mode === 'random'
  const activeTask: TaskDef | undefined = activeScenario?.tasks[taskIdx]
  const activeTaskKey = activeScenario ? `${activeScenario.id}_${taskIdx}` : undefined
  const peerHint = useHint(activeTaskKey)

  const hints = useMemo(
    () =>
      activeTask
        ? taskHints(
            activeTask,
            [...randomPool.levelWords, ...areaDef.vocabulary],
            activeTask.type === 'objectName' ? areaDef.items.find((it) => it.id === activeTask.itemId) : undefined,
          )
        : [],
    [activeTask, areaDef, randomPool.levelWords],
  )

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
        speaking: canListen(),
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
            speaking: canListen(),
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
      speaking: canListen(),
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

  function chargeFailed(error: unknown) {
    console.warn('[coin]', error)
    setLost('waiting')
  }

  /** Every different wrong answer costs a little until the task is solved. */
  function payForMistake(answer: string, taskType: TaskDef['type'], word?: string) {
    if (paidFor.current.has(answer)) return
    paidFor.current.add(answer)
    setLost(coinsLost(state.user.coin))
    void Promise.resolve(onRecordError?.(taskType, word)).catch(chargeFailed)
  }

  function payForHint() {
    setLost(coinsLost(state.user.coin, HINT_COST))
    void Promise.resolve(onHint?.()).catch(chargeFailed)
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
      payForMistake(String(originalIdx), taskType, missedWord(activeTask, areaDef))
      setFeedback({ ok: false, text: t('task.tryAgain') })
    }
  }

  async function handleTextSubmit(accepted: string[], reward: Reward, taskType: TaskDef['type']) {
    if (taskCompleted || !activeTask || checking) return
    let matched = checkAnswer(activeTask, textInput)
    let bySense = false
    if (!matched) {
      setChecking(true)
      bySense = await bilgeAccepts(textInput, accepted)
      setChecking(false)
      matched = bySense
    }
    appActions.recordTaskOutcome(taskType, matched)
    if (matched) {
      setFeedback({
        ok: true,
        text: bySense ? `Anlam olarak doğru (Bilge). Beklenen: "${accepted[0]}"` : `Doğru! ("${accepted[0]}")`,
      })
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
      className="room-surface flex max-h-full min-h-0 flex-col overflow-hidden rounded-2xl"
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => setListOpen((v) => !v)}
          aria-expanded={listOpen}
          className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 py-2 text-start hover:bg-white/5"
        >
          <h2 className="min-w-0 flex-1 text-lg font-semibold leading-tight">
            {activeScenario.title}
            <span className="ml-2 text-sm font-normal text-white/65">{activeScenario.level}</span>
          </h2>
          <span className="flex items-center gap-1 text-sm text-white/70">
            Değiştir
            <ChevronDown className={`h-4 w-4 transition-transform ${listOpen ? 'rotate-180' : ''}`} strokeWidth={1.75} />
          </span>
        </button>
      </div>

      {listOpen && (
        <ul className="min-h-0 overflow-y-auto border-t border-white/10 p-1.5">
          <li>
            <button
              type="button"
              aria-current={mode === 'random'}
              onClick={() => {
                startNewRandomScenario()
                setListOpen(false)
              }}
              className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 text-start text-sm ${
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
                  className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 text-start text-sm ${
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
      <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-white/10 px-4 py-4 ${listOpen ? 'hidden' : ''}`}>
        <AnimatePresence mode="wait">
          {scenarioFinished ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
              className="space-y-5 py-2"
            >
              <div className="space-y-1">
                <h3 className="text-xl font-semibold">Senaryo bitti</h3>
                <p className="text-sm leading-relaxed text-white/75">
                  Kazandığın coinlerle mağazadan eşya alıp odanı güçlendirebilirsin.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => startNewRandomScenario()}
                  className={PRIMARY}
                >
                  <span>Yeni rastgele görevler</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenShop}
                  className={SECONDARY}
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
                  className={SECONDARY}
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
                  <Progress
                    done={taskCompleted ? taskIdx + 1 : taskIdx}
                    total={activeScenario.tasks.length}
                    label={`Görev ${taskIdx + 1} / ${activeScenario.tasks.length}`}
                  />
                  <span className="text-right text-sm font-semibold tabular-nums leading-tight text-gold">
                    +{activeTask.reward.coin} coin
                    {activeTask.type !== 'speaking' && (
                      <span className="block text-xs font-normal text-white/70">
                        {t('task.wrongCost')} −{WRONG_ANSWER_COST}
                      </span>
                    )}
                  </span>
                </div>
                {taskIdx === 0 && <p className="text-[0.95rem] leading-snug text-white/75">{activeScenario.goal}</p>}
                {peerHint && (
                  <p className="border-l-2 border-gold pl-3 text-sm">
                    <span className="block font-semibold text-gold">Oda arkadaşından ipucu, +2 coin</span>
                    {peerHint.text}
                  </p>
                )}
              </div>

              {/* TASK TYPE 1: CHOICE */}
              {activeTask.type === 'choice' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                  <p className="pt-1.5 text-xl font-semibold leading-snug text-white">
                    {activeTask.question}
                  </p>
                    {choiceSpeech && <Listen text={choiceSpeech} label={t('task.listen')} />}
                  </div>
                  <div className="flex flex-col gap-2">
                    {(shuffledChoice?.options ?? activeTask.options).map((opt, idx) => {
                      const originalIdx = shuffledChoice?.originalIndices[idx] ?? idx
                      const isChosen = selectedOption === idx
                      const isRight = originalIdx === activeTask.answer
                      let cls =
                        CHOICE_IDLE
                      if (taskCompleted && isRight) {
                        cls = CHOICE_RIGHT
                      } else if (isChosen && !isRight) {
                        cls = CHOICE_WRONG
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
                            className={`${CHOICE} ${cls}`}
                          >
                            {opt}
                          </button>
                          {optionSpeech(opt, isGeneratedActive) && (
                            <Listen text={opt} label={`${opt} seçeneğini dinle`} />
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
                    <Listen text={blankSpeech(activeTask.sentence)} label={t('task.listen')} />
                  </div>
                  <p className="text-lg font-medium leading-relaxed">
                    {activeTask.sentence.split('___').map((part, i, arr) => (
                      <span key={i}>
                        {part}
                        {i < arr.length - 1 && (
                          <span className="mx-1 inline-block min-w-14 border-b-2 border-white/50 px-1 text-center">
                            {textInput || '\u00a0'}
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
                      aria-label="Eksik kelime"
                      placeholder="Eksik kelimeyi yaz"
                      className={FIELD}
                    />
                    <button
                      type="submit"
                      disabled={taskCompleted || checking || !textInput.trim()}
                      className={`${PRIMARY} shrink-0`}
                    >
                      Kontrol et
                    </button>
                  </form>
                  <TaskHints
                    key={activeTaskKey + activeTask.answer[0]}
                    id={activeTaskKey + activeTask.answer[0]}
                    hints={hints}
                    answer={activeTask.answer[0]}
                    solved={taskCompleted}
                    onOpen={payForHint}
                  />
                </div>
              )}

              {/* TASK TYPE 3: OBJECT NAME */}
              {activeTask.type === 'objectName' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-white/60">
                      {t('task.objectName')}
                    </span>
                    <Listen
                      text={targetObjectItem?.nameEn ?? activeTask.answer[0] ?? activeTask.itemId}
                      label={t('task.listen')}
                    />
                  </div>
                  <div>
                    <p className="text-lg font-medium first-letter:uppercase">{targetObjectItem?.nameTr ?? activeTask.itemId}</p>
                    <p className="mt-0.5 text-sm text-white/65">
                      {isTargetObjectClicked
                        ? 'Eşyayı buldun. Şimdi İngilizce adını yaz.'
                        : 'Odada eşyaya dokun ya da İngilizcesini doğrudan yaz.'}
                    </p>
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
                      aria-label="Eşyanın İngilizce adı"
                      placeholder="İngilizce adını yaz"
                      className={FIELD}
                    />
                    <button
                      type="submit"
                      disabled={taskCompleted || checking || !textInput.trim()}
                      className={`${PRIMARY} shrink-0`}
                    >
                      Gönder
                    </button>
                  </form>
                  <TaskHints
                    key={activeTaskKey + activeTask.answer[0]}
                    id={activeTaskKey + activeTask.answer[0]}
                    hints={hints}
                    answer={activeTask.answer[0]}
                    solved={taskCompleted}
                    onOpen={payForHint}
                  />
                </div>
              )}

              {/* TASK TYPE 4: LISTENING */}
              {activeTask.type === 'listening' && (
                <div className="flex flex-col gap-3">
                  <span className="text-sm text-white/60">
                    Dinleme
                  </span>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handlePlayAudio(activeTask.audioText, 1)}
                      className={`${PRIMARY} flex-1`}
                    >
                      <Volume2 className="size-5" strokeWidth={1.75} />
                      {isSpeaking ? 'Okunuyor…' : 'Dinle'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePlayAudio(activeTask.audioText, 0.78)}
                      className={SECONDARY}
                    >
                      Yavaş
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTranscript((prev) => !prev)}
                      aria-pressed={showTranscript}
                      className={SECONDARY}
                    >
                      {showTranscript ? 'Gizle' : 'Metin'}
                    </button>
                  </div>

                  {showTranscript && (
                    <p lang="en" className="text-base text-white/75">
                      {activeTask.audioText}
                    </p>
                  )}

                  <p className="text-xl font-semibold leading-snug text-white">{activeTask.question}</p>
                  <div className="flex flex-col gap-2">
                    {(shuffledChoice?.options ?? activeTask.options).map((opt, idx) => {
                      const originalIdx = shuffledChoice?.originalIndices[idx] ?? idx
                      const isChosen = selectedOption === idx
                      const isRight = originalIdx === activeTask.answer
                      let cls =
                        CHOICE_IDLE
                      if (taskCompleted && isRight) {
                        cls = CHOICE_RIGHT
                      } else if (isChosen && !isRight) {
                        cls = CHOICE_WRONG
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
                          className={`${CHOICE} ${cls}`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {activeTask.type === 'speaking' && (
                <SpeakingTask
                  key={activeTaskKey + activeTask.text}
                  task={activeTask}
                  completed={taskCompleted}
                  onPass={() => {
                    appActions.recordTaskOutcome('speaking', true)
                    grantReward(activeTask.reward)
                  }}
                  onSkip={handleAdvanceTask}
                />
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
                  {lost === 'waiting' ? t('task.coinWaiting') : lost > 0 ? `−${lost} coin` : t('task.noCoinLost')}
                </p>
              )}
              {feedback && (
                <div role="status" className={`flex items-start gap-2 text-sm ${feedback.ok ? 'text-good' : 'text-bad'}`}>
                  {feedback.ok ? (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
                  ) : (
                    <XCircle className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              {/* T-15 Fair AI: "Neden bu puan?" expandable explanation via @/game explainReward */}
              {taskCompleted && whyScoreLines.length > 0 && (
                <div className="border-t border-white/10 text-sm">
                  <button
                    type="button"
                    onClick={() => setShowWhyScore((prev) => !prev)}
                    aria-expanded={showWhyScore}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between text-white/75 hover:text-white"
                  >
                    <span>{t('task.whyScore')}</span>
                    <span>{showWhyScore ? 'Gizle' : 'Aç'}</span>
                  </button>
                  {showWhyScore && (
                    <div className="space-y-1">
                      {whyScoreLines.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                      <p className="text-white/60">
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
      {!scenarioFinished && taskCompleted && !listOpen && (
        <div className="border-t border-white/10 p-4">
          {saveError && (
            <div role="alert" className="mb-3 text-sm text-bad">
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
            className={`${PRIMARY} w-full`}
          >
            <span>
              {saving
                ? 'Kaydediliyor…'
                : taskIdx + 1 < activeScenario.tasks.length
                  ? 'Sonraki görev'
                  : 'Senaryoyu bitir'}
            </span>
          </button>
        </div>
      )}
    </aside>
  )
}
