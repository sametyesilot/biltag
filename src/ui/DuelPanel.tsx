import { LiveChatDuel } from './LiveChatDuel'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  Clock,
  DoorOpen,
  Drama,
  Flag,
  RefreshCw,
  Swords,
  Trophy,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react'
import type { AreaDef, AreaId, RoomPlayer, UserArea } from '@/types'
import type { DuelDef, DuelMode, DuelRound, RoleCard } from '@/types/duel'
import {
  DUEL_DAILY_FULL_REWARD_LIMIT,
  DUEL_PAIR_FULL_REWARD_LIMIT,
  calculateDuelReward,
  resolveDuelWinner,
  scoreDuelAnswer,
} from '@/game'
import type { DuelRewardResult } from '@/game'
import { settleDuel } from '@/game/progress'
import type { DuelSettlement } from '@/game/progress'
import {
  cancelInvite,
  forfeitDuel,
  sendInvite,
  serverNow,
  submitAnswer,
  useDuel,
} from '@/multiplayer'
import {
  acceptDoorKnock,
  clearDuelStage,
  setCameraMode,
  setDuelSeats,
  setDuelStage,
  triggerKnock,
} from '@/three'
import { accessibilityActions } from './accessibility'

const duelLoaders = import.meta.glob<{ default: DuelDef }>(
  '../../content/duels/*.json',
)

const DEFAULT_INVITE_LINES = [
  {
    en: 'Knock knock! Care for a quick 5-round English duel?',
    tr: 'Tık tık! Kısa 5 turluk İngilizce düellosuna var mısın?',
  },
  {
    en: 'Hey neighbor! Let us practice English together!',
    tr: 'Selam komşu! Birlikte İngilizce pratik yapalım mı?',
  },
]

function shuffleDeterministic<T>(items: readonly T[], seed: number): T[] {
  const arr = [...items]
  let s = seed >>> 0
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0
    const j = s % (i + 1)
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

function buildFallbackRounds(areaDef: AreaDef): DuelRound[] {
  const fromScenarios: DuelRound[] = []
  for (const sc of areaDef.scenarios) {
    for (let i = 0; i < sc.tasks.length; i++) {
      const task = sc.tasks[i]
      if (task.type === 'choice' && task.options.length >= 3) {
        const opts = task.options.slice(0, 4).map((text, idx) => ({
          text,
          quality: (idx === task.answer ? 3 : idx === 0 ? 1 : 0) as 0 | 1 | 2 | 3,
          feedback:
            idx === task.answer
              ? task.explanation
              : 'Daha doğal bir ifade seçebilirsin.',
        }))
        fromScenarios.push({
          id: `${sc.id}-${i}`,
          level: sc.level,
          situation: {
            en: `${areaDef.nameEn} · ${sc.title}`,
            tr: `${areaDef.name} · ${sc.title}`,
          },
          npc: task.question,
          options: opts,
          timeLimitSec: 15,
        })
      }
    }
  }

  if (fromScenarios.length >= 5) return fromScenarios.slice(0, 5)

  const extras: DuelRound[] = areaDef.phrases.slice(0, 5).map((phrase, idx) => ({
    id: `phrase-${idx}`,
    level: 'A2',
    situation: {
      en: `${areaDef.nameEn} (${phrase.context})`,
      tr: `${areaDef.name} (${phrase.context})`,
    },
    npc: `How would you naturally say: "${phrase.tr}"?`,
    options: [
      { text: phrase.en, quality: 3, feedback: 'Doğal ve tam yerinde bir kalıp!' },
      {
        text: `Maybe ${phrase.en.toLowerCase()}`,
        quality: 2,
        feedback: 'Anlaşılır ama biraz tereddütlü.',
      },
      {
        text: 'I want this thing please.',
        quality: 1,
        feedback: 'Çok genel — bağlama özel kalıp daha iyi.',
      },
      {
        text: 'No English today.',
        quality: 0,
        feedback: 'Bağlama uygun yanıt vermelisin.',
      },
    ],
    timeLimitSec: 15,
  }))

  return [...fromScenarios, ...extras].slice(0, 5)
}

interface IndexedOption {
  originalIndex: number
  text: string
  quality: 0 | 1 | 2 | 3
  feedback: string
}

type DemoPhase = 'invite' | 'knocking' | 'active' | 'roleplay' | 'finished'

export interface DuelPanelProps {
  areaDef: AreaDef
  userArea?: UserArea
  selfPlayer: RoomPlayer
  opponent: RoomPlayer & { uid?: string }
  mySeat: number
  /** When set, attaches directly to an existing live RTDB duel session. */
  initialLiveDuelId?: string | null
  /** True when Firebase auth + live room are active and opponent has a real uid. */
  canUseLiveDuel?: boolean
  onFinishReward: (coin: number, areaToken: number) => void
  onClose: () => void
}

export function DuelPanel({
  areaDef,
  userArea,
  selfPlayer,
  opponent,
  mySeat,
  initialLiveDuelId = null,
  canUseLiveDuel = false,
  onFinishReward,
  onClose,
}: DuelPanelProps) {
  const [liveDuelId, setLiveDuelId] = useState<string | null>(initialLiveDuelId)
  const [liveInviteError, setLiveInviteError] = useState<string | null>(null)
  const [sendingInvite, setSendingInvite] = useState(false)
  const [loadedDef, setLoadedDef] = useState<DuelDef | null>(null)
  const [sessionSeed] = useState(() => Date.now() & 0xffff)
  const [serverOffsetMs, setServerOffsetMs] = useState(0)

  // Keep useDuel mounted for the entire live duel lifecycle (never call advanceRound/finishDuel manually).
  const live = useDuel(liveDuelId)
  const isLiveSession = Boolean(liveDuelId)
  const contentAreaId: AreaId = live.session?.areaId ?? areaDef.id

  // Sync server clock offset once for accurate remaining time with session.roundStartedAt.
  useEffect(() => {
    if (!isLiveSession) return
    let active = true
    serverNow()
      .then((now) => {
        if (active) setServerOffsetMs(now - Date.now())
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isLiveSession])

  // Lazy-load the duel JSON for the active duel's areaId.
  useEffect(() => {
    let active = true
    const key = `../../content/duels/${contentAreaId}.json`
    const loader = duelLoaders[key]
    if (!loader) {
      setLoadedDef(null)
      return
    }
    loader()
      .then((mod) => {
        if (active && mod.default?.areaId === contentAreaId) {
          setLoadedDef(mod.default)
        }
      })
      .catch(() => {
        if (active) setLoadedDef(null)
      })
    return () => {
      active = false
    }
  }, [contentAreaId])

  const inviteLines = loadedDef?.inviteLines?.length
    ? loadedDef.inviteLines
    : DEFAULT_INVITE_LINES
  const acceptLines = loadedDef?.acceptLines ?? []
  const roleCards: RoleCard[] = loadedDef?.roleCards ?? []

  // Demo-mode rounds (fallback when offline / no live opponent UID).
  const demoRounds = useMemo(() => {
    const source = loadedDef?.rounds?.length
      ? shuffleDeterministic(loadedDef.rounds, sessionSeed).slice(0, 5)
      : buildFallbackRounds(areaDef)
    return source
  }, [areaDef, loadedDef, sessionSeed])

  // Shared UI state
  const [mode, setMode] = useState<DuelMode>('quick')
  const [selectedInvite, setSelectedInvite] = useState(0)
  const [selectedRoleIdx, setSelectedRoleIdx] = useState(0)

  // Live duel UI state
  const [liveTimeLeft, setLiveTimeLeft] = useState(15)
  const [liveRoundFeedback, setLiveRoundFeedback] = useState<string | null>(null)
  const [liveSettlement, setLiveSettlement] = useState<DuelSettlement | null>(null)
  const [liveSettleState, setLiveSettleState] = useState<'idle' | 'settling' | 'waiting' | 'error'>('idle')
  const [liveSettleMessage, setLiveSettleMessage] = useState<string | null>(null)
  const settledDuelIdRef = useRef<string | null>(null)
  const settleRetryTimerRef = useRef<number | null>(null)

  // Demo solo-vs-bot fallback state
  const [demoPhase, setDemoPhase] = useState<DemoPhase>('invite')
  const [demoRoundIdx, setDemoRoundIdx] = useState(0)
  const [demoTimeLeft, setDemoTimeLeft] = useState(15)
  const [demoHostScore, setDemoHostScore] = useState(0)
  const [demoGuestScore, setDemoGuestScore] = useState(0)
  const [demoFeedback, setDemoFeedback] = useState<string | null>(null)
  const [demoLocked, setDemoLocked] = useState(false)
  const [demoSettlement, setDemoSettlement] = useState<DuelRewardResult | null>(null)

  const liveRound: DuelRound | undefined = useMemo(() => {
    if (!live.session) return undefined
    const roundId = live.session.roundIds[live.session.round]
    if (!roundId) return undefined
    return (
      loadedDef?.rounds.find((r) => r.id === roundId) ??
      demoRounds[live.session.round]
    )
  }, [live.session, loadedDef, demoRounds])

  const activeRound: DuelRound | undefined = isLiveSession
    ? liveRound
    : demoRounds[demoRoundIdx]

  // Keep original option index from content JSON while shuffling visual order!
  const displayedOptions: IndexedOption[] = useMemo(() => {
    if (!activeRound) return []
    const indexed: IndexedOption[] = activeRound.options.map((opt, idx) => ({
      originalIndex: idx,
      text: opt.text,
      quality: opt.quality,
      feedback: opt.feedback,
    }))
    const roundSeed =
      sessionSeed +
      (isLiveSession ? (live.session?.round ?? 0) * 37 : demoRoundIdx * 37)
    return shuffleDeterministic(indexed, roundSeed)
  }, [activeRound, sessionSeed, isLiveSession, live.session?.round, demoRoundIdx])

  const activeRoleCard: RoleCard | undefined = useMemo(() => {
    if (isLiveSession && live.session && roleCards.length > 0) {
      const cardId = live.session.roundIds[0]
      return roleCards.find((rc) => rc.id === cardId) ?? roleCards[0]
    }
    return roleCards[selectedRoleIdx] ?? roleCards[0]
  }, [isLiveSession, live.session, roleCards, selectedRoleIdx])

  // Ensure 3D duel stage cleans up on unmount.
  useEffect(() => {
    return () => {
      if (settleRetryTimerRef.current) {
        window.clearTimeout(settleRetryTimerRef.current)
      }
      clearDuelStage()
      setCameraMode('3P')
    }
  }, [])

  // Sync live session scores & status with 3D DuelStageOverlay & CameraRig.
  useEffect(() => {
    if (!live.session || !live.me || !live.opponent) return
    const { status } = live.session
    if (status === 'countdown' || status === 'active') {
      acceptDoorKnock(opponent.seat)
      setDuelSeats(mySeat, opponent.seat)
      setDuelStage({
        active: true,
        hostSeat: mySeat,
        opponentSeat: opponent.seat,
        hostName: live.me.displayName,
        guestName: live.opponent.displayName,
        hostScore: live.me.score,
        guestScore: live.opponent.score,
        hostAvatar: selfPlayer.avatar,
        guestAvatar: opponent.avatar,
        winner: null,
      })
      setCameraMode('duel')
    } else if (status === 'finished' || status === 'forfeit') {
      const w = resolveDuelWinner(live.me.score, live.opponent.score)
      setDuelStage({
        active: true,
        hostSeat: mySeat,
        opponentSeat: opponent.seat,
        hostName: live.me.displayName,
        guestName: live.opponent.displayName,
        hostScore: live.me.score,
        guestScore: live.opponent.score,
        winner:
          live.session.winnerUid === null
            ? 'draw'
            : live.session.winnerUid === live.me.uid
              ? 'host'
              : live.session.winnerUid === live.opponent.uid
                ? 'guest'
                : w,
      })
    }
  }, [live.session, live.me, live.opponent, mySeat, opponent.seat, opponent.avatar, selfPlayer.avatar])

  // Clear round feedback when moving to next live round.
  useEffect(() => {
    setLiveRoundFeedback(null)
  }, [live.session?.round, live.session?.id])

  // Live timer synced from session.roundStartedAt + serverNow() offset.
  useEffect(() => {
    if (!live.session) return
    const { status, roundStartedAt, mode: sessionMode } = live.session
    if (status !== 'countdown' && status !== 'active') return
    const limitSec =
      status === 'countdown'
        ? 3
        : sessionMode === 'chat'
          ? (activeRoleCard?.durationSec ?? 60)
          : (liveRound?.timeLimitSec ?? 15)

    function tick() {
      if (!roundStartedAt) {
        setLiveTimeLeft(limitSec)
        return
      }
      const nowServer = Date.now() + serverOffsetMs
      const elapsedSec = Math.max(0, (nowServer - roundStartedAt) / 1000)
      setLiveTimeLeft(Math.max(0, Math.ceil(limitSec - elapsedSec)))
    }
    tick()
    const timer = window.setInterval(tick, 250)
    return () => window.clearInterval(timer)
  }, [live.session, serverOffsetMs, liveRound?.timeLimitSec, activeRoleCard?.durationSec])

  // Automatic live settlement with retry when waiting on opponent confirmation.
  const runLiveSettlement = useCallback(
    async (duelId: string, attempt = 0) => {
      setLiveSettleState('settling')
      setLiveSettleMessage(null)
      try {
        const preset =
          loadedDef && loadedDef.areaId === areaDef.id
            ? { area: areaDef, duel: loadedDef }
            : undefined
        const result = await settleDuel(duelId, preset)
        setLiveSettlement(result)
        setLiveSettleState('idle')
        if (result.awarded && (result.reward.coin > 0 || result.reward.areaToken > 0)) {
          onFinishReward(result.reward.coin, result.reward.areaToken)
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Sonuç hesaplanamadı.'
        const waitingOpponent =
          msg.toLowerCase().includes('bekleniyor') ||
          msg.toLowerCase().includes('onay')
        if (waitingOpponent && attempt < 5) {
          setLiveSettleState('waiting')
          setLiveSettleMessage(msg)
          settleRetryTimerRef.current = window.setTimeout(() => {
            void runLiveSettlement(duelId, attempt + 1)
          }, 1600)
        } else {
          setLiveSettleState('error')
          setLiveSettleMessage(msg)
        }
      }
    },
    [areaDef, loadedDef, onFinishReward],
  )

  useEffect(() => {
    const status = live.session?.status
    const id = live.session?.id
    if (!id || (status !== 'finished' && status !== 'forfeit')) return
    if (settledDuelIdRef.current === id) return
    settledDuelIdRef.current = id
    void runLiveSettlement(id, 0)
  }, [live.session?.id, live.session?.status, runLiveSettlement])

  // Demo solo-vs-bot settlement using @/game scoreDuelAnswer & resolveDuelWinner.
  const settleDemo = useCallback(
    (finalHost: number, finalGuest: number) => {
      const winner = resolveDuelWinner(finalHost, finalGuest)
      setDuelStage({
        hostScore: finalHost,
        guestScore: finalGuest,
        winner,
      })

      const safeArea: UserArea = userArea ?? {
        tokens: 0,
        power: selfPlayer.power,
        placed: selfPlayer.placed,
        owned: [],
        completedScenarios: [],
      }

      const rewardResult = calculateDuelReward({
        outcome: winner === 'host' ? 'win' : winner === 'draw' ? 'draw' : 'loss',
        fullRewardsToday: 0,
        pairRewardsToday: 0,
        areaState: safeArea,
        items: areaDef.items,
      })

      setDemoSettlement(rewardResult)
      setDemoPhase('finished')
      if (rewardResult.awarded) {
        onFinishReward(rewardResult.reward.coin, rewardResult.reward.areaToken)
      }
    },
    [areaDef.items, onFinishReward, selfPlayer.placed, selfPlayer.power, userArea],
  )

  const advanceDemoRound = useCallback(
    (nextHost: number, nextGuest: number) => {
      window.setTimeout(() => {
        if (demoRoundIdx + 1 < demoRounds.length) {
          const nextIdx = demoRoundIdx + 1
          setDemoRoundIdx(nextIdx)
          setDemoTimeLeft(demoRounds[nextIdx]?.timeLimitSec ?? 15)
          setDemoFeedback(null)
          setDemoLocked(false)
        } else {
          settleDemo(nextHost, nextGuest)
        }
      }, 1150)
    },
    [demoRoundIdx, demoRounds, settleDemo],
  )

  // Demo round countdown timer.
  useEffect(() => {
    if (isLiveSession || demoPhase !== 'active' || demoLocked) return
    const timer = window.setInterval(() => {
      setDemoTimeLeft((prev) => {
        if (prev <= 1) {
          setDemoLocked(true)
          const opponentGain = scoreDuelAnswer(
            (((demoRoundIdx + opponent.seat) % 2) + 1) as 1 | 2,
            6,
            15,
          )
          const nextGuest = demoGuestScore + opponentGain
          setDemoGuestScore(nextGuest)
          setDuelStage({ hostScore: demoHostScore, guestScore: nextGuest })
          setDemoFeedback('Süre doldu! Bir sonraki tura geçelim.')
          advanceDemoRound(demoHostScore, nextGuest)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [
    isLiveSession,
    demoPhase,
    demoLocked,
    demoRoundIdx,
    demoHostScore,
    demoGuestScore,
    opponent.seat,
    advanceDemoRound,
  ])

  async function handleKnockAndInvite() {
    setLiveInviteError(null)
    triggerKnock(opponent.seat)
    const line = inviteLines[selectedInvite]?.en
    if (line) accessibilityActions.speak(line)

    if (canUseLiveDuel && opponent.uid) {
      setSendingInvite(true)
      try {
        const duelId = await sendInvite(
          opponent.uid,
          mode,
          loadedDef ?? undefined,
        )
        setLiveDuelId(duelId)
      } catch (err) {
        setLiveInviteError(
          err instanceof Error ? err.message : 'Davet gönderilemedi.',
        )
      } finally {
        setSendingInvite(false)
      }
      return
    }

    // Demo / offline flow
    setDemoPhase('knocking')
    window.setTimeout(() => {
      acceptDoorKnock(opponent.seat)
      setDuelSeats(mySeat, opponent.seat)
      setDuelStage({
        active: true,
        hostSeat: mySeat,
        opponentSeat: opponent.seat,
        hostName: selfPlayer.displayName,
        guestName: opponent.displayName,
        hostScore: 0,
        guestScore: 0,
        hostAvatar: selfPlayer.avatar,
        guestAvatar: opponent.avatar,
        winner: null,
      })
      setCameraMode('duel')
      if (mode === 'chat' && roleCards.length > 0) {
        setDemoPhase('roleplay')
      } else {
        setDemoRoundIdx(0)
        setDemoTimeLeft(demoRounds[0]?.timeLimitSec ?? 15)
        setDemoPhase('active')
      }
    }, 1050)
  }

  async function handlePickOption(opt: IndexedOption) {
    if (isLiveSession && live.session && liveRound) {
      if (live.session.status !== 'active' || live.me?.answered) return
      const elapsedMs = live.session.roundStartedAt
        ? Math.max(0, Math.round(Date.now() + serverOffsetMs - live.session.roundStartedAt))
        : (liveRound.timeLimitSec - liveTimeLeft) * 1000
      try {
        // CRITICAL: submit original option index from content JSON, NOT shuffled UI index.
        await submitAnswer(live.session.id, liveRound.id, opt.originalIndex, elapsedMs)
        const previewPts = scoreDuelAnswer(
          opt.quality,
          liveTimeLeft,
          liveRound.timeLimitSec,
        )
        setLiveRoundFeedback(`${opt.feedback} (+${previewPts} puan)`)
      } catch (err) {
        setLiveRoundFeedback(
          err instanceof Error ? err.message : 'Yanıt gönderilemedi.',
        )
      }
      return
    }

    // Demo fallback with @/game scoreDuelAnswer (strict 35 pts/round cap)
    if (demoLocked || demoPhase !== 'active' || !activeRound) return
    setDemoLocked(true)
    const myGain = scoreDuelAnswer(opt.quality, demoTimeLeft, activeRound.timeLimitSec)
    const botQuality = (((demoRoundIdx * 3 + opponent.seat) % 3) + 1) as 1 | 2 | 3
    const botRem = 4 + ((demoRoundIdx * 5 + opponent.seat) % 9)
    const opponentGain = scoreDuelAnswer(botQuality, botRem, activeRound.timeLimitSec)

    const nextHost = demoHostScore + myGain
    const nextGuest = demoGuestScore + opponentGain
    setDemoHostScore(nextHost)
    setDemoGuestScore(nextGuest)
    setDemoFeedback(`${opt.feedback} (+${myGain} puan)`)

    setDuelStage({
      hostScore: nextHost,
      guestScore: nextGuest,
    })
    advanceDemoRound(nextHost, nextGuest)
  }

  async function handleExit() {
    if (isLiveSession && live.session) {
      if (live.session.status === 'invited' && live.isHost) {
        await cancelInvite(live.session.id).catch(() => {})
      } else if (
        live.session.status === 'countdown' ||
        live.session.status === 'active'
      ) {
        await forfeitDuel(live.session.id).catch(() => {})
      }
    }
    clearDuelStage()
    setCameraMode('3P')
    onClose()
  }

  const liveStatus = live.session?.status
  const myUidForChat = live.session ? (live.isHost ? live.session.hostUid : live.session.guestUid) : null
  const myDisplayName = isLiveSession
    ? (live.me?.displayName ?? selfPlayer.displayName)
    : selfPlayer.displayName
  const oppDisplayName = isLiveSession
    ? (live.opponent?.displayName ?? opponent.displayName)
    : opponent.displayName
  const myScore = isLiveSession ? (live.me?.score ?? 0) : demoHostScore
  const oppScore = isLiveSession ? (live.opponent?.score ?? 0) : demoGuestScore
  const totalRounds = isLiveSession
    ? (live.session?.roundCount ?? live.session?.roundIds.length ?? 5)
    : demoRounds.length
  const shownRoundNum = isLiveSession
    ? (live.session?.round ?? 0) + 1
    : demoRoundIdx + 1
  const shownTimeLeft = isLiveSession ? liveTimeLeft : demoTimeLeft
  const isFinished = isLiveSession
    ? liveStatus === 'finished' || liveStatus === 'forfeit'
    : demoPhase === 'finished'
  const isCancelled =
    isLiveSession && (liveStatus === 'declined' || liveStatus === 'expired')

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-auto hud-glass-strong w-[min(35rem,calc(100vw-1.5rem))] overflow-hidden rounded-[1.75rem] border border-white/20 text-slate-100"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Swords className="h-4 w-4" strokeWidth={1.5} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white">
                VS Düello · {myDisplayName} vs {oppDisplayName}
              </h2>
              <span
                className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                  isLiveSession
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {isLiveSession ? 'Canlı' : 'Pratik'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {!isLiveSession && demoPhase === 'invite'
                ? 'Kapıyı çal ve İngilizce davet gönder'
                : (isLiveSession && liveStatus === 'invited') ||
                    demoPhase === 'knocking'
                  ? 'Kapı çalınıyor, yanıt bekleniyor...'
                  : liveStatus === 'countdown'
                    ? `Başlıyor… (${shownTimeLeft}s)`
                    : (isLiveSession &&
                          liveStatus === 'active' &&
                          live.session?.mode === 'chat') ||
                        demoPhase === 'roleplay'
                      ? 'Rol Kartı Canlandırma Pratiği'
                      : (isLiveSession && liveStatus === 'active') ||
                          demoPhase === 'active'
                        ? `Tur ${shownRoundNum} / ${totalRounds} · ${activeRound?.level ?? 'A2'}`
                        : isCancelled
                          ? 'Davet sonuçlandı'
                          : 'Düello tamamlandı!'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleExit()}
          aria-label={
            isLiveSession && liveStatus === 'active'
              ? 'Düellodan çekil'
              : 'Düellodan çık'
          }
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-300 hover:bg-white/15 cursor-pointer"
        >
          {isLiveSession && liveStatus === 'active' ? (
            <Flag className="h-3.5 w-3.5 text-rose-300" strokeWidth={1.5} />
          ) : (
            <X className="h-4 w-4" strokeWidth={1.5} />
          )}
        </button>
      </div>

      {/* Live Error Banner */}
      {(live.error || liveInviteError) && (
        <div className="border-b border-rose-400/30 bg-rose-500/15 px-5 py-2 text-xs text-rose-200">
          {liveInviteError ?? live.error?.message}
        </div>
      )}

      {/* Body */}
      <div className="p-5">
        {/* INVITE PHASE (before liveDuelId is created) */}
        {!isLiveSession && demoPhase === 'invite' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('quick')}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'quick'
                    ? 'border-amber-400/70 bg-amber-500/18 text-amber-100'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                }`}
              >
                <Swords className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Hızlı Düello (5 Tur)</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('chat')}
                disabled={roleCards.length === 0 && !canUseLiveDuel}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-45 cursor-pointer ${
                  mode === 'chat'
                    ? 'border-white/20 bg-white/10 text-white/80'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                }`}
              >
                <Drama className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Rol Kartı ({roleCards.length || 3})</span>
              </button>
            </div>

            <p className="text-xs text-slate-300">
              Komşunun kapısını çalarken söyleyeceğin İngilizce davet cümlesini seç:
            </p>
            <div className="flex flex-col gap-2">
              {inviteLines.map((line, i) => (
                <button
                  key={line.en}
                  type="button"
                  onClick={() => setSelectedInvite(i)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                    selectedInvite === i
                      ? 'border-white/20 bg-white/10 text-white'
                      : 'border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <p className="font-semibold">{line.en}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{line.tr}</p>
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={sendingInvite}
              onClick={() => void handleKnockAndInvite()}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#14102a] hover:bg-white/85 disabled:opacity-60 cursor-pointer"
            >
              <DoorOpen className="h-4 w-4" strokeWidth={1.5} />
              <span>
                {sendingInvite
                  ? 'Davet gönderiliyor...'
                  : mode === 'chat'
                    ? 'Kapıyı Çal & Rol Kartı Daveti Gönder'
                    : 'Kapıyı Çal & Düello Daveti Gönder'}
              </span>
            </button>
          </div>
        )}

        {/* KNOCKING / WAITING FOR ACCEPTANCE / COUNTDOWN */}
        {((!isLiveSession && demoPhase === 'knocking') ||
          (isLiveSession &&
            (!liveStatus || liveStatus === 'invited' || liveStatus === 'countdown'))) && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <DoorOpen className="h-10 w-10 text-amber-300 animate-pulse" strokeWidth={1.5} />
            <p className="text-sm font-semibold text-white">
              {liveStatus === 'countdown'
                ? `Kapı açıldı! ${shownTimeLeft} saniye içinde başlıyor…`
                : `${oppDisplayName} kapıyı açıyor…`}
            </p>
            <p className="text-xs text-slate-400">
              {liveStatus === 'countdown'
                ? (acceptLines[0]?.en ?? 'Kamera 3D VS Düello sahnesine geçiyor!')
                : 'Davet 15 saniye boyunca geçerli.'}
            </p>
            {isLiveSession && liveStatus === 'invited' && live.isHost && (
              <button
                type="button"
                onClick={() => void handleExit()}
                className="mt-1 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs text-slate-300 hover:bg-white/12 cursor-pointer"
              >
                Daveti İptal Et
              </button>
            )}
          </div>
        )}

        {/* DECLINED / EXPIRED */}
        {isCancelled && (
          <div className="flex flex-col items-center gap-3 py-5 text-center">
            <p className="text-sm font-semibold text-white">
              {liveStatus === 'declined'
                ? `${oppDisplayName} şu an meşgul — belki birazdan!`
                : 'Davet süresi doldu.'}
            </p>
            <button
              type="button"
              onClick={() => void handleExit()}
              className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#14102a] hover:bg-white/85 cursor-pointer"
            >
              Odaya Dön
            </button>
          </div>
        )}

        {/* ROLE CARD MODE (live chat mode or demo roleplay) */}
        {((!isLiveSession && demoPhase === 'roleplay') ||
          (isLiveSession &&
            liveStatus === 'active' &&
            live.session?.mode === 'chat')) &&
          activeRoleCard && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                {!isLiveSession ? (
                  <div className="flex flex-wrap gap-1.5">
                    {roleCards.map((rc, idx) => (
                      <button
                        key={rc.id}
                        type="button"
                        onClick={() => setSelectedRoleIdx(idx)}
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold cursor-pointer ${
                          idx === selectedRoleIdx
                            ? 'border-white/20 bg-white/10 text-white'
                            : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {rc.level} · {rc.durationSec}sn
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs tabular-nums text-white/80">
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                    {activeRoleCard.level} · {shownTimeLeft}sn
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    accessibilityActions.speak(activeRoleCard.openingLine, {
                      force: true,
                    })
                  }
                  aria-label="Açılış cümlesini dinle"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white/80 hover:bg-white/15 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>

              <div className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs">
                <p className="text-xs font-semibold text-white/80">
                  Açılış Repliği
                </p>
                <p className="mt-0.5 font-semibold text-white">
                  “{activeRoleCard.openingLine}”
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(() => {
                  const myRole =
                    isLiveSession && !live.isHost
                      ? activeRoleCard.roleB
                      : activeRoleCard.roleA
                  const oppRole =
                    isLiveSession && !live.isHost
                      ? activeRoleCard.roleA
                      : activeRoleCard.roleB
                  return (
                    <>
                      <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs">
                        <p className="font-bold text-emerald-200">
                          Sen: {myRole.role}
                        </p>
                        <p className="mt-1 text-xs text-slate-200">
                          {myRole.goal}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {myRole.targetPhrases.map((phrase) => (
                            <button
                              key={phrase}
                              type="button"
                              onClick={() =>
                                accessibilityActions.speak(phrase, { force: true })
                              }
                              className="rounded-full border border-emerald-400/35 bg-black/25 px-2 py-0.5 text-xs text-emerald-100 hover:bg-emerald-500/20 cursor-pointer"
                            >
                              🔊 {phrase}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs">
                        <p className="font-bold text-amber-200">
                          {oppDisplayName}: {oppRole.role}
                        </p>
                        <p className="mt-1 text-xs text-slate-200">
                          {oppRole.goal}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {oppRole.targetPhrases.map((phrase) => (
                            <button
                              key={phrase}
                              type="button"
                              onClick={() =>
                                accessibilityActions.speak(phrase, { force: true })
                              }
                              className="rounded-full border border-amber-400/35 bg-black/25 px-2 py-0.5 text-xs text-amber-100 hover:bg-amber-500/20 cursor-pointer"
                            >
                              🔊 {phrase}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )
                })()}
              </div>

              {!isLiveSession ? (
                <button
                  type="button"
                  onClick={() => {
                    setDemoHostScore(100)
                    setDemoGuestScore(100)
                    settleDemo(100, 100)
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <span>Rol Pratiğini Tamamla &amp; Katılım Ödülü Al</span>
                </button>
              ) : (
<<<<<<< Updated upstream
                <p className="text-center text-xs text-slate-400">
                  Oda sohbetinden rolünü oyna — süre bitince katılım ödülü otomatik işlenir.
                </p>
=======
                live.session && myUidForChat ? (
                  <LiveChatDuel
                    duel={live.session}
                    myUid={myUidForChat}
                    myName={myDisplayName}
                    oppName={oppDisplayName}
                    situation={`${live.isHost ? activeRoleCard.roleA.role : activeRoleCard.roleB.role}: ${live.isHost ? activeRoleCard.roleA.goal : activeRoleCard.roleB.goal}`}
                    openingHint={live.isHost ? activeRoleCard.openingLine : undefined}
                    targetPhrases={(live.isHost ? activeRoleCard.roleA : activeRoleCard.roleB).targetPhrases}
                  />
                ) : null
>>>>>>> Stashed changes
              )}
            </div>
          )}

        {/* ACTIVE QUICK DUEL (live or demo) */}
        {((!isLiveSession && demoPhase === 'active') ||
          (isLiveSession &&
            liveStatus === 'active' &&
            live.session?.mode === 'quick')) &&
          activeRound && (
            <div className="space-y-3.5">
              {/* Opponent Disconnect Warning */}
              {isLiveSession && live.opponent && !live.opponent.connected && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-100">
                  <WifiOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                  <span>
                    {oppDisplayName} bağlantısını kaybetti — 10 sn içinde dönmezse hükmen galip olacaksın.
                  </span>
                </div>
              )}

              {/* Live Scoreboard + Timer */}
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-4 py-2 text-xs">
                <span className="font-bold text-white/80">
                  {myDisplayName}: {myScore}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${
                    shownTimeLeft <= 5
                      ? 'bg-rose-500/25 text-rose-200'
                      : 'bg-white/10 text-amber-300'
                  }`}
                >
                  <Clock className="h-3 w-3" strokeWidth={1.5} />
                  {shownTimeLeft}s
                </span>
                <span className="font-bold text-emerald-300">
                  {oppDisplayName}: {oppScore}
                </span>
              </div>

              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-white/80">
                    {activeRound.situation.tr}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    {activeRound.npc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    accessibilityActions.speak(activeRound.npc, { force: true })
                  }
                  aria-label="Soruyu dinle"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white/80 hover:bg-white/15 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {displayedOptions.map((opt) => (
                  <button
                    key={`${activeRound.id}-${opt.originalIndex}`}
                    type="button"
                    disabled={isLiveSession ? Boolean(live.me?.answered) : demoLocked}
                    onClick={() => void handlePickOption(opt)}
                    className="rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2.5 text-left text-xs text-slate-100 transition-colors hover:border-white/20 hover:bg-white/15 disabled:opacity-55 cursor-pointer"
                  >
                    {opt.text}
                  </button>
                ))}
              </div>

              {isLiveSession && live.me?.answered && !liveRoundFeedback && (
                <p className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white/80">
                  Yanıtın gönderildi — {oppDisplayName} bekleniyor…
                </p>
              )}

              {(isLiveSession ? liveRoundFeedback : demoFeedback) && (
                <p className="rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-3 py-2 text-xs text-emerald-100">
                  {isLiveSession ? liveRoundFeedback : demoFeedback}
                </p>
              )}
            </div>
          )}

        {/* FINISHED SCREEN (live settlement or demo settlement) */}
        {isFinished && (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/45 bg-amber-500/18 text-amber-300">
              <Trophy className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {isLiveSession && liveSettlement
                  ? liveSettlement.outcome === 'win'
                    ? 'Kazandın! Harika performans!'
                    : liveSettlement.outcome === 'draw'
                      ? 'Berabere! İkiniz de süperdiniz!'
                      : liveSettlement.outcome === 'loss'
                        ? `${oppDisplayName} önde bitirdi — harika pratik!`
                        : 'Düello geçersiz sayıldı'
                  : myScore > oppScore
                    ? 'Kazandın! Harika performans!'
                    : oppScore > myScore
                      ? `${oppDisplayName} önde bitirdi — harika pratik!`
                      : 'Berabere! İkiniz de süperdiniz!'}
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                {myDisplayName} {myScore} — {oppScore} {oppDisplayName}
              </p>
            </div>

            {isLiveSession ? (
              liveSettlement ? (
                <div className="flex flex-col items-center gap-2">
                  {liveSettlement.awarded ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-200">
                      Ödül: +{liveSettlement.reward.coin} Coin · +
                      {liveSettlement.reward.areaToken} {areaDef.tokenName}
                      {liveSettlement.limit === 'daily' ? ' (%50 günlük)' : ''}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-500/40 bg-slate-800/70 px-3.5 py-1 text-xs text-slate-300">
                      {liveSettlement.limit === 'pair'
                        ? `Bu rakiple günlük ${DUEL_PAIR_FULL_REWARD_LIMIT} ödül sınırı doldu — pratik serbest!`
                        : liveSettlement.limit === 'daily'
                          ? `Günlük ${DUEL_DAILY_FULL_REWARD_LIMIT} ödül sınırına ulaşıldı.`
                          : 'Ödül uygulanmadı.'}
                    </span>
                  )}
                  {typeof liveSettlement.rating === 'number' && (
                    <span className="text-xs text-white/80">
                      Düello Puanı: {liveSettlement.rating} (
                      {liveSettlement.ratingChange >= 0 ? '+' : ''}
                      {liveSettlement.ratingChange})
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <p className="text-xs text-slate-300">
                    {liveSettleMessage ?? 'Sonuç doğrulanıyor…'}
                  </p>
                  {liveSettleState === 'error' && live.session && (
                    <button
                      type="button"
                      onClick={() => void runLiveSettlement(live.session!.id, 0)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/15 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Sonucu Tekrar Kontrol Et</span>
                    </button>
                  )}
                </div>
              )
            ) : demoSettlement?.awarded ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-200">
                Ödül: +{demoSettlement.reward.coin} Coin · +
                {demoSettlement.reward.areaToken} {areaDef.tokenName}
              </span>
            ) : null}

            <button
              type="button"
              onClick={() => void handleExit()}
              className="rounded-full bg-white px-6 py-2 text-xs font-bold text-[#14102a] hover:bg-white/85 cursor-pointer"
            >
              Odaya Dön
            </button>
          </div>
        )}
      </div>
    </motion.div>
  )
}
