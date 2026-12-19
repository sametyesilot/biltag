import { LiveChatDuel } from './LiveChatDuel'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  Clock,
  Drama,
  Flag,
  RefreshCw,
  Swords,
  Trophy,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react'
import type { AreaDef, AreaId, Reward, RoomPlayer, UserArea } from '@/types'
import type { DuelDef, DuelMode, DuelRound, RoleCard } from '@/types/duel'
import {
  DUEL_DAILY_FULL_REWARD_LIMIT,
  DUEL_PAIR_FULL_REWARD_LIMIT,
  resolveDuelWinner,
  scoreDuelAnswer,
} from '@/game'
import type { DuelOutcome } from '@/game'
import { settleDuel } from '@/game/progress'
import type { DuelSettlement } from '@/game/progress'
import {
  cancelInvite,
  forfeitDuel,
  inviteSecondsLeft,
  sendInvite,
  chatSeconds,
  serverNow,
  submitAnswer,
  useDuel,
  useOnlinePlayer,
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
import { getAreaById } from './contentLoader'
import { genitive } from './turkish'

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
  /** Live duels only: the reward is already saved, this plays the animation. */
  onFinishReward: (coin: number, areaToken: number) => void
  /** Saves a practice duel. Undefined means today's practice rewards are used up. */
  onPracticeFinish?: (outcome: DuelOutcome) => Promise<Reward | undefined>
  onClose: () => void
}

export function DuelPanel({
  areaDef,
  selfPlayer,
  opponent,
  mySeat,
  initialLiveDuelId = null,
  canUseLiveDuel = false,
  onFinishReward,
  onPracticeFinish,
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
  // The rival as the server sees them now: real outfit and seat, in whatever area they are.
  const rivalUid = live.opponent?.uid ?? opponent.uid
  const online = useOnlinePlayer(rivalUid)
  const contentAreaId: AreaId = live.session?.areaId ?? areaDef.id

  // An invitation accepted while this panel is open (a rematch) replaces the duel it shows.
  useEffect(() => {
    if (initialLiveDuelId) setLiveDuelId(initialLiveDuelId)
  }, [initialLiveDuelId])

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
  const [practice, setPractice] = useState<{ saving?: boolean; reward?: Reward; error?: string }>({})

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

  // Same room: the invited player walks to the host's desk, and both clients show the same scene.
  // Different areas: each player sees the rival as a visitor next to their own desk.
  const rivalSeat = online?.seat ?? (opponent.uid && opponent.uid === rivalUid ? opponent.seat : undefined)
  const rivalAvatar = online?.avatar ?? opponent.avatar
  const { session: liveSession, me: liveMe, opponent: liveRival, isHost } = live
  const stagedRef = useRef('')
  useEffect(() => {
    if (!liveSession || !liveMe || !liveRival) return
    const over = liveSession.status === 'finished' || liveSession.status === 'forfeit'
    if (!over && liveSession.status !== 'countdown' && liveSession.status !== 'active') return
    const sameRoom = liveSession.hostAreaId === liveSession.areaId && liveSession.hostRoomId === liveSession.guestRoomId
    if (sameRoom && rivalSeat === undefined) return
    const meFirst = !sameRoom || isHost
    const [first, second] = meFirst ? [liveMe, liveRival] : [liveRival, liveMe]
    const hostSeat = meFirst ? mySeat : rivalSeat!
    const guestSeat = !sameRoom ? undefined : meFirst ? rivalSeat : mySeat
    setDuelStage({
      active: true,
      hostSeat,
      opponentSeat: guestSeat,
      isCrossAreaGuest: !sameRoom,
      hostName: first.displayName,
      guestName: second.displayName,
      hostScore: first.score,
      guestScore: second.score,
      hostAvatar: meFirst ? selfPlayer.avatar : rivalAvatar,
      guestAvatar: meFirst ? rivalAvatar : selfPlayer.avatar,
      winner: !over ? null : !liveSession.winnerUid ? 'draw' : liveSession.winnerUid === first.uid ? 'host' : 'guest',
    })
    // Doors and camera move once per duel, not on every answer.
    const scene = [liveSession.id, hostSeat, guestSeat].join()
    if (over || stagedRef.current === scene) return
    stagedRef.current = scene
    acceptDoorKnock(hostSeat)
    setDuelSeats(hostSeat, guestSeat ?? hostSeat)
    setCameraMode('duel')
  }, [liveSession, liveMe, liveRival, isHost, mySeat, rivalSeat, rivalAvatar, selfPlayer.avatar])

  // A rematch starts clean: no result of the previous duel may stay on screen.
  useEffect(() => {
    setLiveSettlement(null)
    setLiveSettleState('idle')
    setLiveSettleMessage(null)
    return () => {
      if (settleRetryTimerRef.current) window.clearTimeout(settleRetryTimerRef.current)
    }
  }, [liveDuelId])

  // Clear round feedback when moving to next live round.
  useEffect(() => {
    setLiveRoundFeedback(null)
  }, [live.session?.round, live.session?.id])

  // Live timer synced from session.roundStartedAt + serverNow() offset.
  useEffect(() => {
    if (!live.session) return
    const { status, roundStartedAt, expiresAt, mode: sessionMode } = live.session
    if (status !== 'invited' && status !== 'countdown' && status !== 'active') return
    const limitSec =
      status === 'countdown'
        ? 3
        : sessionMode === 'chat'
          ? chatSeconds(activeRoleCard?.durationSec)
          : (liveRound?.timeLimitSec ?? 15)

    function tick() {
      if (status === 'invited') {
        setLiveTimeLeft(inviteSecondsLeft(expiresAt, Date.now() + serverOffsetMs))
        return
      }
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

  const savePractice = useCallback(
    async (outcome: DuelOutcome) => {
      if (!onPracticeFinish) return
      setPractice({ saving: true })
      try {
        setPractice({ reward: await onPracticeFinish(outcome) })
      } catch (err) {
        setPractice({ error: err instanceof Error ? err.message : 'Ödül kaydedilemedi.' })
      }
    },
    [onPracticeFinish],
  )

  const settleDemo = useCallback(
    (finalHost: number, finalGuest: number) => {
      const winner = resolveDuelWinner(finalHost, finalGuest)
      setDuelStage({ hostScore: finalHost, guestScore: finalGuest, winner })
      setDemoPhase('finished')
      void savePractice(winner === 'host' ? 'win' : winner === 'draw' ? 'draw' : 'loss')
    },
    [savePractice],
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

  async function invite(inviteMode: DuelMode) {
    if (!rivalUid || sendingInvite) return
    setLiveInviteError(null)
    setSendingInvite(true)
    try {
      const duelId = await sendInvite(
        rivalUid,
        inviteMode,
        loadedDef && (online?.areaId ?? areaDef.id) === loadedDef.areaId ? loadedDef : undefined,
      )
      if (rivalSeat !== undefined && (!online || online.areaId === areaDef.id)) triggerKnock(rivalSeat)
      clearDuelStage()
      setCameraMode('3P')
      setLiveDuelId(duelId)
    } catch (err) {
      setLiveInviteError(err instanceof Error ? err.message : 'Davet gönderilemedi.')
    } finally {
      setSendingInvite(false)
    }
  }

  async function handleKnockAndInvite() {
    const line = inviteLines[selectedInvite]?.en
    if (opponent.uid) {
      // A real person is never replaced by the practice bot.
      if (!canUseLiveDuel) {
        setLiveInviteError('Sunucuya bağlanılıyor. Birazdan tekrar dene.')
        return
      }
      if (line) accessibilityActions.speak(line)
      await invite(mode)
      return
    }
    setLiveInviteError(null)
    if (line) accessibilityActions.speak(line)
    triggerKnock(mySeat)

    // Demo / offline flow
    setDemoPhase('knocking')
    window.setTimeout(() => {
      acceptDoorKnock(mySeat)
      setDuelSeats(mySeat, mySeat)
      setDuelStage({
        active: true,
        hostSeat: mySeat,
        opponentSeat: undefined,
        isCrossAreaGuest: true,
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
    : (online?.displayName ?? opponent.displayName)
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

  // The duel may be gone, for example after opening an old link.
  const unavailable = isLiveSession && !live.session && Boolean(live.error)
  const waiting = isLiveSession && !unavailable && (!liveStatus || liveStatus === 'invited')
  const starting = liveStatus === 'countdown' || (!isLiveSession && demoPhase === 'knocking')
  const inviting = !isLiveSession && demoPhase === 'invite'
  const chatting = isLiveSession
    ? liveStatus === 'active' && live.session?.mode === 'chat'
    : demoPhase === 'roleplay'
  const quizzing = isLiveSession
    ? liveStatus === 'active' && live.session?.mode === 'quick'
    : demoPhase === 'active'
  const running = isLiveSession && (liveStatus === 'active' || liveStatus === 'countdown')
  const subtitle = inviting
    ? opponent.uid
      ? 'Düello türünü ve davet cümleni seç'
      : 'Pratik düello, rakibin bir bot'
    : waiting
      ? 'Davet gönderildi'
      : starting
        ? 'Düello başlıyor'
        : chatting
          ? 'Sohbet düellosu'
          : quizzing
            ? `Tur ${shownRoundNum} / ${totalRounds}, ${activeRound?.level ?? 'A2'}`
            : isCancelled || unavailable
              ? 'Davet sonuçlandı'
              : 'Düello bitti'
  const myRole = activeRoleCard && (isLiveSession && !live.isHost ? activeRoleCard.roleB : activeRoleCard.roleA)
  const rivalRole = activeRoleCard && (isLiveSession && !live.isHost ? activeRoleCard.roleA : activeRoleCard.roleB)

  function resultTitle() {
    if (isLiveSession && liveStatus === 'forfeit') {
      return live.session?.winnerUid === live.me?.uid ? `${oppDisplayName} ayrıldı, kazandın` : 'Düellodan çekildin'
    }
    const outcome =
      isLiveSession && liveSettlement
        ? liveSettlement.outcome
        : myScore > oppScore
          ? 'win'
          : oppScore > myScore
            ? 'loss'
            : 'draw'
    if (outcome === 'win') return 'Kazandın'
    if (outcome === 'draw') return 'Berabere bitti'
    if (outcome === 'loss') return `${oppDisplayName} kazandı`
    return 'Düello geçersiz sayıldı'
  }

  function rewardLine() {
    if (!isLiveSession) {
      if (!onPracticeFinish) return null
      if (practice.saving) return <p className="text-white/75">Ödülün kaydediliyor…</p>
      if (practice.error) return <p role="alert" className="text-rose-200">{practice.error}</p>
      if (!practice.reward) {
        return <p className="text-white/75">Bugünkü 3 pratik ödülünü aldın. Yarın yeniden kazanabilirsin.</p>
      }
      return (
        <p className="font-semibold text-emerald-200">
          Ödül: +{practice.reward.coin} coin, +{practice.reward.areaToken} {areaDef.tokenName}
        </p>
      )
    }
    if (!liveSettlement) {
      return (
        <div className="flex flex-col items-center gap-3">
          <p className="text-white/75">{liveSettleMessage ?? 'Sonuç doğrulanıyor…'}</p>
          {liveSettleState === 'error' && live.session && (
            <button
              type="button"
              onClick={() => void runLiveSettlement(live.session!.id, 0)}
              className={`${SECONDARY} inline-flex items-center gap-2`}
            >
              <RefreshCw className="size-4" strokeWidth={1.75} aria-hidden />
              Sonucu tekrar kontrol et
            </button>
          )}
        </div>
      )
    }
    const { awarded, reward, limit, rating, ratingChange } = liveSettlement
    return (
      <div>
        <p className={awarded ? 'font-semibold text-emerald-200' : 'text-white/75'}>
          {awarded
            ? `Ödül: +${reward.coin} coin, +${reward.areaToken} ${getAreaById(contentAreaId).tokenName}${limit === 'daily' ? ' (günlük sınırdan sonra yarım)' : ''}`
            : limit === 'pair'
              ? `Bu rakiple günlük ${DUEL_PAIR_FULL_REWARD_LIMIT} ödül sınırı doldu.`
              : limit === 'daily'
                ? `Günlük ${DUEL_DAILY_FULL_REWARD_LIMIT} ödül sınırı doldu.`
                : 'Ödül uygulanmadı.'}
        </p>
        {typeof rating === 'number' && (
          <p className="mt-1 text-white/70">
            Düello puanı {rating} ({ratingChange >= 0 ? '+' : ''}
            {ratingChange})
          </p>
        )}
      </div>
    )
  }

  return (
    <motion.section
      aria-label="Düello"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="room-surface pointer-events-auto flex max-h-[min(40rem,calc(100dvh-8rem))] w-[min(35rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[1.25rem] text-sm"
    >
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold leading-tight">
            {waiting || inviting ? `${oppDisplayName} ile düello` : `${myDisplayName} ve ${oppDisplayName}`}
          </h2>
          <p className="text-sm text-white/70">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => void handleExit()}
          aria-label={running ? 'Düellodan çekil' : 'Düelloyu kapat'}
          title={running ? 'Düellodan çekil' : undefined}
          className="-mr-1 grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
        >
          {running ? <Flag className="size-5" strokeWidth={1.75} /> : <X className="size-5" strokeWidth={1.75} />}
        </button>
      </div>

      {liveInviteError && (
        <p role="alert" className="mx-5 mb-3 rounded-xl bg-rose-500/20 px-4 py-2.5 text-rose-100">
          {liveInviteError}
        </p>
      )}

      <div className="min-h-0 overflow-y-auto px-5 pb-5">
        {inviting && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Düello türü">
              {(
                [
                  ['quick', 'Hızlı düello', '5 soru, süreli', Swords],
                  ['chat', 'Sohbet düellosu', 'Sırayla 10 mesaj', Drama],
                ] as const
              ).map(([id, label, note, Icon]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={mode === id}
                  disabled={id === 'chat' && roleCards.length === 0 && !canUseLiveDuel}
                  onClick={() => setMode(id)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-left disabled:opacity-45 ${choice(mode === id)}`}
                >
                  <Icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
                  <span>
                    <span className="block font-semibold">{label}</span>
                    <span className="block opacity-75">{note}</span>
                  </span>
                </button>
              ))}
            </div>
            <div className="space-y-2" role="group" aria-label="Davet cümlesi">
              {inviteLines.map((line, i) => (
                <button
                  key={line.en}
                  type="button"
                  aria-pressed={selectedInvite === i}
                  onClick={() => setSelectedInvite(i)}
                  className={`w-full cursor-pointer rounded-xl px-4 py-2.5 text-left ${
                    selectedInvite === i ? 'bg-white/20' : 'bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <span className="block font-semibold">{line.en}</span>
                  <span className="block text-white/70">{line.tr}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={sendingInvite}
              onClick={() => void handleKnockAndInvite()}
              className={`${PRIMARY} w-full`}
            >
              {sendingInvite ? 'Davet gönderiliyor…' : opponent.uid ? 'Düelloya çağır' : 'Pratiğe başla'}
            </button>
          </div>
        )}

        {waiting && (
          <div className="flex flex-col items-center gap-4 py-5 text-center">
            <p role="status" className="text-lg font-semibold">
              {liveStatus
                ? `${genitive(oppDisplayName)} yanıtı bekleniyor, ${shownTimeLeft} sn`
                : 'Düelloya bağlanılıyor…'}
            </p>
            <button type="button" onClick={() => void handleExit()} className={SECONDARY}>
              {liveStatus ? 'Daveti iptal et' : 'Vazgeç'}
            </button>
          </div>
        )}

        {starting && (
          <p role="status" className="py-8 text-center text-lg font-semibold">
            {isLiveSession ? `${shownTimeLeft} saniye içinde başlıyor` : 'Başlıyor…'}
          </p>
        )}

        {(isCancelled || unavailable) && (
          <div className="flex flex-col items-center gap-4 py-5 text-center">
            <p role="status" className="text-lg font-semibold">
              {unavailable
                ? 'Bu düelloya artık ulaşılamıyor.'
                : liveStatus === 'declined'
                  ? live.isHost
                    ? `${oppDisplayName} daveti reddetti.`
                    : 'Daveti reddettin.'
                  : live.isHost
                    ? `${oppDisplayName} yanıt vermedi.`
                    : 'Davetin süresi doldu.'}
            </p>
            <div className="flex gap-3">
              {live.isHost && live.session && (
                <button
                  type="button"
                  disabled={sendingInvite}
                  onClick={() => void invite(live.session!.mode)}
                  className={PRIMARY}
                >
                  Tekrar çağır
                </button>
              )}
              <button type="button" onClick={() => void handleExit()} className={SECONDARY}>
                Odaya dön
              </button>
            </div>
          </div>
        )}

        {(chatting || quizzing) && isLiveSession && live.opponent && !live.opponent.connected && (
          <p role="status" className="mb-3 flex items-center gap-2 rounded-xl bg-amber-500/20 px-4 py-2.5 text-amber-100">
            <WifiOff className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
            {genitive(oppDisplayName)} bağlantısı koptu. 10 saniye içinde dönmezse kazanırsın.
          </p>
        )}

        {chatting && activeRoleCard && myRole && rivalRole && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              {isLiveSession ? (
                <span className="inline-flex items-center gap-1.5 tabular-nums text-white/75">
                  <Clock className="size-4" strokeWidth={1.75} aria-hidden />
                  {shownTimeLeft} sn, {activeRoleCard.level}
                </span>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {roleCards.map((card, idx) => (
                    <button
                      key={card.id}
                      type="button"
                      aria-pressed={idx === selectedRoleIdx}
                      onClick={() => setSelectedRoleIdx(idx)}
                      className={`h-11 cursor-pointer rounded-xl px-4 font-semibold ${choice(idx === selectedRoleIdx)}`}
                    >
                      Kart {idx + 1}, {card.level}
                    </button>
                  ))}
                </div>
              )}
              <ListenButton text={activeRoleCard.openingLine} label="Açılış cümlesini dinle" />
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-3">
              <p className="font-semibold">Rolün: {myRole.role}</p>
              <p className="mt-0.5 text-white/80">{myRole.goal}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {myRole.targetPhrases.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    title="Dinle"
                    onClick={() => accessibilityActions.speak(phrase, { force: true })}
                    className="cursor-pointer rounded-xl bg-white/10 px-3 py-1.5 text-left hover:bg-white/20"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-white/70">
              {oppDisplayName}: {rivalRole.role}
            </p>
            {!isLiveSession ? (
              <button
                type="button"
                onClick={() => {
                  setDemoHostScore(100)
                  setDemoGuestScore(100)
                  settleDemo(100, 100)
                }}
                className={`${PRIMARY} w-full`}
              >
                Rol pratiğini tamamla
              </button>
            ) : live.session && myUidForChat ? (
              <LiveChatDuel
                duel={live.session}
                myUid={myUidForChat}
                myName={myDisplayName}
                oppName={oppDisplayName}
                situation={`${myRole.role}: ${myRole.goal}`}
                openingHint={live.isHost ? activeRoleCard.openingLine : undefined}
                targetPhrases={myRole.targetPhrases}
              />
            ) : null}
          </div>
        )}

        {quizzing && activeRound && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-2.5 font-semibold tabular-nums">
              <span>
                {myDisplayName} {myScore}
              </span>
              <span className={shownTimeLeft <= 5 ? 'text-rose-200' : 'text-white/75'}>{shownTimeLeft} sn</span>
              <span>
                {oppScore} {oppDisplayName}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-white/70">{activeRound.situation.tr}</p>
                <p className="mt-0.5 text-base font-semibold">{activeRound.npc}</p>
              </div>
              <ListenButton text={activeRound.npc} label="Soruyu dinle" />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label="Cevaplar">
              {displayedOptions.map((opt) => (
                <button
                  key={`${activeRound.id}-${opt.originalIndex}`}
                  type="button"
                  disabled={isLiveSession ? Boolean(live.me?.answered) : demoLocked}
                  onClick={() => void handlePickOption(opt)}
                  className="min-h-11 cursor-pointer rounded-xl bg-white/10 px-4 py-2.5 text-left hover:bg-white/20 disabled:opacity-55"
                >
                  {opt.text}
                </button>
              ))}
            </div>
            {(isLiveSession ? liveRoundFeedback : demoFeedback) ? (
              <p role="status" className="rounded-xl bg-emerald-500/15 px-4 py-2.5 text-emerald-100">
                {isLiveSession ? liveRoundFeedback : demoFeedback}
              </p>
            ) : (
              isLiveSession &&
              live.me?.answered && (
                <p role="status" className="text-white/70">
                  Yanıtın gönderildi, {oppDisplayName} bekleniyor…
                </p>
              )
            )}
          </div>
        )}

        {isFinished && (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <Trophy className="size-9 text-amber-300" strokeWidth={1.5} aria-hidden />
            <div>
              <h3 className="text-xl font-semibold">{resultTitle()}</h3>
              <p className="mt-1 tabular-nums text-white/75">
                {myDisplayName} {myScore}, {oppDisplayName} {oppScore}
              </p>
              {isLiveSession && liveStatus === 'finished' && myScore === oppScore && live.session?.winnerUid && (
                <p className="text-white/75">Puanlar eşit, daha hızlı cevaplayan kazandı.</p>
              )}
            </div>
            {rewardLine()}
            <div className="flex gap-3">
              {isLiveSession && live.session && (
                <button
                  type="button"
                  disabled={sendingInvite}
                  onClick={() => void invite(live.session!.mode)}
                  className={PRIMARY}
                >
                  {sendingInvite ? 'Davet gönderiliyor…' : 'Rövanş'}
                </button>
              )}
              <button type="button" onClick={() => void handleExit()} className={isLiveSession ? SECONDARY : PRIMARY}>
                Odaya dön
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.section>
  )
}

const PRIMARY =
  'h-11 cursor-pointer rounded-xl bg-white px-5 font-semibold text-[#1d1730] hover:bg-white/85 disabled:opacity-60'
const SECONDARY = 'h-11 cursor-pointer rounded-xl bg-white/10 px-5 font-semibold text-white hover:bg-white/20'
const choice = (selected: boolean) => (selected ? 'bg-white text-[#1d1730]' : 'bg-white/10 text-white hover:bg-white/20')

function ListenButton({ text, label }: { text: string; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => accessibilityActions.speak(text, { force: true })}
      className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-white/10 hover:bg-white/20"
    >
      <Volume2 className="size-5" strokeWidth={1.75} />
    </button>
  )
}
