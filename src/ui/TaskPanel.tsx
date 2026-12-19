import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CheckCircle2,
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
import { checkAnswer } from '@/game/tasks'
import { useHint } from '@/multiplayer/safety'
import { appActions, computeAreaBonuses, useAppStore } from './appStore'
import { accessibilityActions } from './accessibility'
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
  onHighlightItem: (itemId: string | null) => void
  onRewardEarned: (reward: Reward) => void
  onCompleteTask?: (scenarioId: string, taskIndex: number, reward: Reward) => Promise<void> | void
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
    setMode('random')
    setRandomSetNumber(1)
    setTaskIdx(0)
    setScenarioFinished(false)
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
  }, [areaDef, preferEasy, state.user.level])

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
    setSelectedOption(null)
    setFeedback(null)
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

  function grantReward(reward: Reward) {
    if (taskCompleted) return
    setTaskCompleted(true)
    if (!isGeneratedActive && onCompleteTask && activeScenario) {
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
            <h2 className="truncate text-xl font-semibold tracking-tight text-white">
              Görevler
            </h2>
          </div>
          {bonuses.tokenBoost > 0 && (
            <span className="rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2 py-0.5 text-xs font-semibold text-cyan-200">
              +{Math.round(bonuses.tokenBoost * 100)}% Jeton
            </span>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => startNewRandomScenario()}
            title="Yeni rastgele kelime ve senaryo seti oluştur"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              mode === 'random'
                ? 'bg-emerald-400 text-[#0c1a14]'
                : 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
            }`}
          >
            <Shuffle className="h-3 w-3" strokeWidth={2} />
            <span>{mode === 'random' ? 'Yeni Rastgele' : 'Rastgele'}</span>
          </button>
          {scenarios.map((sc, idx) => {
            const done = userArea.completedScenarios.includes(sc.id)
            const active = mode === 'static' && idx === scenarioIdx
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setMode('static')
                  setScenarioIdx(idx)
                  setTaskIdx(0)
                  setScenarioFinished(false)
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#14102a]'
                    : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                }`}
              >
                <span className=" text-xs opacity-85">{sc.level}</span>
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
                <h3 className="text-lg font-bold text-white">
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
                  onClick={() => startNewRandomScenario()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-5 py-2 text-xs font-semibold text-[#0c1a14] hover:bg-emerald-300 cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Yeni Rastgele Senaryo</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#14102a] hover:bg-white/85 cursor-pointer"
                >
                  Mağazayı Aç
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextSc = pickNextScenarioIndex(
                      scenarios,
                      mode === 'static' ? scenarioIdx : -1,
                      userArea.completedScenarios,
                    )
                    setMode('static')
                    setScenarioIdx(nextSc)
                    setTaskIdx(0)
                    setScenarioFinished(false)
                  }}
                  className="rounded-full border border-white/14 bg-white/[0.05] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  Hikaye Senaryosu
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
                <div className="flex items-center justify-between text-xs">
                  <span className=" text-slate-400">
                    Görev {taskIdx + 1} / {activeScenario.tasks.length}
                  </span>
                  <span className=" text-amber-300">
                    +{activeTask.reward.coin} Coin · +{activeTask.reward.areaToken}{' '}
                    {areaDef.tokenName}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-white transition-transform duration-300 origin-left"
                    style={{
                      transform: `scaleX(${(taskIdx + 1) / activeScenario.tasks.length})`,
                    }}
                  />
                </div>
                <p className="text-sm text-white/70">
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
                    <span className="text-sm text-white/60">
                      {t('task.choice')}
                    </span>
                    <button
                      type="button"
                      onClick={() => accessibilityActions.speak(activeTask.question, { force: true })}
                      aria-label={t('task.listen')}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white/80 hover:bg-white/15 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                  <p className="text-lg font-semibold leading-snug text-white">
                    {activeTask.question}
                  </p>
                  <div className="flex flex-col gap-2">
                    {(shuffledChoice?.options ?? activeTask.options).map((opt, idx) => {
                      const originalIdx = shuffledChoice?.originalIndices[idx] ?? idx
                      const isChosen = selectedOption === idx
                      const isRight = originalIdx === activeTask.answer
                      let cls =
                        'border-white/12 bg-white/[0.04] text-slate-100 hover:border-white/20 hover:bg-white/15'
                      if (taskCompleted && isRight) {
                        cls = 'border-emerald-400/60 bg-emerald-500/18 text-emerald-100'
                      } else if (isChosen && !isRight) {
                        cls = 'border-rose-400/60 bg-rose-500/16 text-rose-100'
                      }
                      return (
                        <div key={`${idx}-${opt}`} className="flex items-center gap-1.5">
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
                            className={`flex-1 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer ${cls}`}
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
                    <span className="text-sm text-white/60">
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
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white/80 hover:bg-white/15 cursor-pointer"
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
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white/80 hover:bg-white/15 cursor-pointer"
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

                  <p className="text-lg font-semibold leading-snug text-white">{activeTask.question}</p>
                  <div className="flex flex-col gap-2">
                    {(shuffledChoice?.options ?? activeTask.options).map((opt, idx) => {
                      const originalIdx = shuffledChoice?.originalIndices[idx] ?? idx
                      const isChosen = selectedOption === idx
                      const isRight = originalIdx === activeTask.answer
                      let cls =
                        'border-white/12 bg-white/[0.04] text-slate-100 hover:border-white/20 hover:bg-white/15'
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
                          className={`rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer ${cls}`}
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
                  onWrongChoice={() => {
                    appActions.recordTaskOutcome('dialogue', false)
                    void Promise.resolve(onRecordError?.('dialogue')).catch(() => {})
                  }}
                  onFeedback={setFeedback}
                />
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
          <button
            type="button"
            onClick={handleAdvanceTask}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-semibold text-[#14102a] transition-transform duration-200 hover:bg-white/85 active:scale-[0.98] cursor-pointer"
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
