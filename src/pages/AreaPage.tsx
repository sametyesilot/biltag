import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Accessibility,
  BellOff,
  Eye,
  GraduationCap,
  Lightbulb,
  Shirt,
  Swords,
  Trophy,
  Users,
} from 'lucide-react'
import type { AreaId, ItemDef, Reward, RoomPlayer, TaskDef } from '@/types'
import type { DuelCandidate } from '@/types/duel'
import {
  RoomScene,
  triggerDoorEntry,
  triggerMentorAction,
  useCameraMode,
  useKidsMode,
} from '@/three'
import type { CameraMode } from '@/three'
import { isSmartboard, setBoardItem } from '@/three/cameraStore'
import { firebaseConfigured, useAuth } from '@/firebase'
import { DEFAULT_AVATAR } from '@/game/avatar'
import { calculateDuelReward } from '@/game/duelRewards'
import type { DuelOutcome } from '@/game/duelRewards'
import { HINT_COST, WRONG_ANSWER_COST } from '@/game/earnings'
import { examReward, useAreaProgress } from '@/game/progress'
import { useOnlineStatus } from '@/offline'
import {
  canHint,
  duelBlockedReason,
  sendChat,
  sendReaction,
  setDnd,
  updateMyPresence,
  useChat,
  usePlayersInArea,
  useReactions,
  useRoom,
  useRoomLikes,
} from '@/multiplayer'
import { blockPlayer, reportMessage, sendHint, useBlocked } from '@/multiplayer/safety'
import { getAreaById, isValidAreaId } from '@/ui/contentLoader'
import { appActions, useAppStore } from '@/ui/appStore'
import { LaptopScreen } from '@/ui/laptop/LaptopScreen'
import { BoardScreen } from '@/ui/board/BoardScreen'
import { accessibilityActions } from '@/ui/accessibility'
import { useI18n } from '@/ui/i18n'
import { AreaErrorBoundary } from '@/ui/AreaErrorBoundary'
import { TaskPanel } from '@/ui/TaskPanel'
import { ComparePanel } from '@/ui/room/ComparePanel'
import { MentorPanel } from '@/ui/room/MentorPanel'
import { PRIMARY, Panel, SECONDARY } from '@/ui/room/kit'
import { PlayerCard } from '@/ui/room/PlayerCard'
import { RoomChat } from '@/ui/room/RoomChat'
import { RoomDock } from '@/ui/room/RoomDock'
import { TryOnBar } from '@/ui/room/TryOnBar'
import { CarGarage } from '@/ui/room/CarGarage'
import { ShopPanel } from '@/ui/room/ShopPanel'
import { RoomTopBar } from '@/ui/room/RoomTopBar'
import type { RoomMenuItem } from '@/ui/room/RoomTopBar'
import { STATUS_TR, firstName } from '@/ui/room/seat'
import type { RoomMember } from '@/ui/room/seat'
import { CoinFlyAnimation } from '@/ui/CoinFlyAnimation'
import type { CoinBurstEvent } from '@/ui/CoinFlyAnimation'
import { ExamCornerPanel } from '@/ui/exam'
import { DuelPanel } from '@/ui/DuelPanel'
import { SettingsForm } from '@/ui/SettingsPanel'
import { SubtitleBar } from '@/ui/SubtitleBar'

/** Chat and tasks do not fit next to each other below this width. */
const isNarrow = () => window.matchMedia('(max-width: 1023px)').matches

/** Right of the room; on a phone a sheet above the dock, so the room stays visible over it. */
const SIDE =
  'fixed inset-x-2 bottom-[5.25rem] max-h-[58dvh] flex-col sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-16 sm:max-h-[calc(100dvh-9.5rem)] sm:w-80'

type SidePanel = 'shop' | 'mentor' | 'exam' | 'players' | 'compare' | 'settings'

export function AreaPage() {
  const { areaId: rawAreaId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const areaId: AreaId = isValidAreaId(rawAreaId) ? rawAreaId : 'room'
  const areaDef = useMemo(() => getAreaById(areaId), [areaId])
  const { t } = useI18n()

  const state = useAppStore()
  const localArea = state.areas[areaId]
  const localRoom = state.rooms[areaId]
  const preferEasy = searchParams.get('easy') === '1'
  const [inviteRoomCode] = useState<string | undefined>(
    searchParams.get('code')?.trim().toUpperCase() || undefined,
  )

  // Live Firebase / RTDB / Offline / Lite & Kids hooks
  const { user: authUser } = useAuth()
  const isOnline = useOnlineStatus()
  const kids = useKidsMode()
  const progress = useAreaProgress(areaId)
  const useLiveProgress = Boolean(firebaseConfigured && authUser && !progress.loading)
  const userArea = useLiveProgress ? progress.area : localArea
  const coinBalance = useLiveProgress ? progress.coin : state.user.coin

  const liveRoom = useRoom(areaId, inviteRoomCode)
  const liveChat = useChat()
  const liveReactions = useReactions()
  const duelCandidates = usePlayersInArea()
  const isLiveConnected = Boolean(firebaseConfigured && authUser && liveRoom.roomId)


  const { mode, setCameraMode, focusSeat, stepSeat } = useCameraMode()

  const [taskPanelOpen, setTaskPanelOpen] = useState(true)
  const [chatOpen, setChatOpen] = useState(() => !isNarrow())
  const [seenChat, setSeenChat] = useState(() => Date.now())
  const [selectedSeat, setSelectedSeat] = useState<number | null>(null)
  const [roomNotice, setRoomNotice] = useState<string | null>(null)
  const blocked = useBlocked()
  const blockedIds = useMemo(() => blocked ?? new Set<string>(), [blocked])
  const likes = useRoomLikes()
  // One window at a time beside the room; it takes the place of the tasks until it is closed.
  const [panel, setPanel] = useState<SidePanel | null>(() =>
    searchParams.get('mentor') === '1'
      ? 'mentor'
      : areaId === 'library' && searchParams.get('exam') === '1'
        ? 'exam'
        : null,
  )
  const [localDnd, setLocalDnd] = useState(false)
  const [compareNeighbor, setCompareNeighbor] = useState<RoomPlayer | null>(null)
  const [duelOpponent, setDuelOpponent] = useState<RoomMember | null>(null)
  const [activeLiveDuelId, setActiveLiveDuelId] = useState<string | null>(searchParams.get('duel'))
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null)
  const [clicked3DItemId, setClicked3DItemId] = useState<string | null>(null)
  const [laptopOpen, setLaptopOpen] = useState(false)
  const [boardOpen, setBoardOpen] = useState(false)
  const prevCameraMode = useRef<CameraMode>('1P')
  const closeLaptop = useCallback(() => {
    setLaptopOpen(false)
    setCameraMode(prevCameraMode.current === 'laptop' ? '1P' : prevCameraMode.current)
  }, [setCameraMode])
  const closeBoard = useCallback(() => {
    setBoardOpen(false)
    setCameraMode(prevCameraMode.current === 'board' ? '1P' : prevCameraMode.current)
  }, [setCameraMode])
  const [recentlyPlacedItemId, setRecentlyPlacedItemId] = useState<string | null>(null)
  const [coinBurst, setCoinBurst] = useState<CoinBurstEvent | null>(null)

  // T-10: Local-only "Alanımda Dene" preview state (NEVER written to updateMyPresence!)
  const [tryOnPreview, setTryOnPreview] = useState<{
    slotId: string
    item: ItemDef
  } | null>(null)
  const [tryOnError, setTryOnError] = useState<string | null>(null)
  // Where the learner wanted to go while the preview was still unsaved.
  const [leaveTo, setLeaveTo] = useState<string | null>(null)

  const duelActive = Boolean(duelOpponent || activeLiveDuelId)
  const mySeat = liveRoom.seat ?? 0

  // Clear local try-on & duel when switching areas, and animate door entry on arrival
  useEffect(() => {
    setTryOnPreview(null)
    setTryOnError(null)
    setLeaveTo(null)
    setSelectedSeat(null)
    // Arrive looking at your own character in the room, not at the wall behind the desk.
    setCameraMode('3P')
  }, [areaId, setCameraMode])

  useEffect(() => triggerDoorEntry(mySeat), [areaId, mySeat])

  // An accepted invitation brings the player here with ?duel=<id>.
  const invitedDuel = searchParams.get('duel')
  useEffect(() => {
    setDuelOpponent(null)
    setActiveLiveDuelId(invitedDuel)
    if (invitedDuel) setPanel(null)
  }, [areaId, invitedDuel])

  useEffect(() => {
    if (!roomNotice) return
    const timer = window.setTimeout(() => setRoomNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [roomNotice])

  // Focus our live seat once assigned
  useEffect(() => {
    if (isLiveConnected && liveRoom.seat !== undefined) {
      focusSeat(liveRoom.seat)
    }
  }, [isLiveConnected, liveRoom.seat, focusSeat])

  // Sync confirmed user displayName/avatar when live room connects (progress hook syncs placed/power/level)
  useEffect(() => {
    if (!isLiveConnected || useLiveProgress) return
    const localSelf = localRoom.players.find((p) => p.seat === 0)
    void updateMyPresence({
      displayName: state.user.displayName,
      avatar: state.user.avatar,
      placed: userArea.placed,
      power: userArea.power,
      status: localSelf?.status ?? 'idle',
    }).catch(() => {})
  }, [
    isLiveConnected,
    useLiveProgress,
    state.user.displayName,
    state.user.avatar,
    userArea.placed,
    userArea.power,
    localRoom.players,
  ])

  // Keyboard ← / → seat stepping in Room mode (when not typing in inputs)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.key === 'ArrowLeft') {
        setCameraMode('room')
        stepSeat(-1)
      } else if (e.key === 'ArrowRight') {
        setCameraMode('room')
        stepSeat(1)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setCameraMode, stepSeat])

  const handleRewardEarned = useCallback(
    (reward: Reward) => {
      setCoinBurst({
        id: Date.now(),
        coin: reward.coin,
        areaToken: reward.areaToken,
        tokenName: areaDef.tokenName,
      })
    },
    [areaDef.tokenName],
  )

  const handleItemPlaced = useCallback((itemId: string) => {
    setRecentlyPlacedItemId(itemId)
    window.setTimeout(() => setRecentlyPlacedItemId(null), 1600)
  }, [])

  const handleTryInRoom = useCallback(
    (item: ItemDef, slotId: string) => {
      setTryOnError(null)
      setTryOnPreview({ slotId, item })
      setCameraMode('3P')
      focusSeat(mySeat)
      setRecentlyPlacedItemId(item.id)
      window.setTimeout(() => setRecentlyPlacedItemId(null), 1400)
    },
    [focusSeat, mySeat, setCameraMode],
  )

  const {
    buyItem: progressBuyItem,
    placeItem: progressPlaceItem,
    completeTask: progressCompleteTask,
    recordError: progressRecordError,
    setStatus: progressSetStatus,
  } = progress

  const handleBuyFromTryOn = useCallback(async (): Promise<boolean> => {
    if (!tryOnPreview) return false
    setTryOnError(null)
    const { item, slotId } = tryOnPreview
    const owned = userArea.owned.includes(item.id)
    if (useLiveProgress) {
      try {
        if (!owned) await progressBuyItem(item.id)
        await progressPlaceItem(slotId, item.id)
      } catch (err) {
        setTryOnError(err instanceof Error ? err.message : 'Satın alınamadı.')
        return false
      }
    } else {
      const res = owned ? { ok: true, error: undefined } : appActions.buyAreaItem(areaId, item)
      if (!res.ok) {
        setTryOnError(res.error ?? 'Satın alınamadı.')
        return false
      }
      appActions.placeAreaItem(areaId, slotId, item.id)
    }
    setTryOnPreview(null)
    setTryOnError(null)
    handleItemPlaced(item.id)
    return true
  }, [areaId, handleItemPlaced, progressBuyItem, progressPlaceItem, tryOnPreview, useLiveProgress, userArea.owned])

  const handleCompleteTask = useCallback(
    async (scenarioId: string, taskIndex: number, reward: Reward) => {
      if (useLiveProgress) {
        await progressCompleteTask(scenarioId, taskIndex)
        return
      }
      appActions.awardTaskReward(areaId, reward)
    },
    [areaId, progressCompleteTask, useLiveProgress],
  )

  const { finishDrill } = progress
  const handleDrill = useCallback(
    (task: TaskDef) => {
      if (task.type === 'dialogue') throw new Error('Bu görev türü rastgele üretilmez.')
      const word = task.type === 'objectName' || task.type === 'fillBlank' ? task.answer[0] : undefined
      return finishDrill(task.type, word)
    },
    [finishDrill],
  )

  const { finishPractice } = progress
  const handlePracticeFinish = useCallback(
    async (outcome: DuelOutcome): Promise<Reward | undefined> => {
      const reward = useLiveProgress
        ? await finishPractice(outcome)
        : appActions.awardTaskReward(
            areaId,
            calculateDuelReward({
              outcome,
              fullRewardsToday: 0,
              pairRewardsToday: 0,
              areaState: localArea,
              items: areaDef.items,
            }).reward,
          )
      if (reward) handleRewardEarned(reward)
      return reward
    },
    [areaDef.items, areaId, finishPractice, handleRewardEarned, localArea, useLiveProgress],
  )

  const handleRecordError = useCallback(
    async (taskType: TaskDef['type'], word?: string) => {
      if (useLiveProgress) {
        await progressRecordError(taskType, word)
      } else {
        appActions.loseCoins(WRONG_ANSWER_COST)
      }
    },
    [progressRecordError, useLiveProgress],
  )

  const { payForHint } = progress
  const handleHintPaid = useCallback(async () => {
    if (useLiveProgress) await payForHint()
    else appActions.loseCoins(HINT_COST)
  }, [payForHint, useLiveProgress])

  const handleTaskStatusChange = useCallback(
    (status: 'idle' | 'solving', taskId?: string) => {
      if (useLiveProgress) {
        void progressSetStatus(status, taskId).catch(() => {})
      }
    },
    [progressSetStatus, useLiveProgress],
  )

  const handleShopBuy = useCallback(
    async (item: ItemDef): Promise<{ ok: boolean; error?: string }> => {
      if (useLiveProgress) {
        try {
          await progressBuyItem(item.id)
          return { ok: true }
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : 'Satın alınamadı.' }
        }
      }
      return appActions.buyAreaItem(areaId, item)
    },
    [areaId, progressBuyItem, useLiveProgress],
  )

  const handleShopPlace = useCallback(
    async (slotId: string, item: ItemDef): Promise<{ ok: boolean; error?: string }> => {
      if (useLiveProgress) {
        try {
          await progressPlaceItem(slotId, item.id)
          return { ok: true }
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : 'Yerleştirilemedi.' }
        }
      }
      appActions.placeAreaItem(areaId, slotId, item.id)
      return { ok: true }
    },
    [areaId, progressPlaceItem, useLiveProgress],
  )

  // Signed in: only real people. The sample room is for the local demo without Firebase.
  const signedIn = Boolean(firebaseConfigured && authUser)
  const activePlayers: RoomMember[] = useMemo(() => {
    if (!signedIn) return localRoom.players
    if (liveRoom.players.length > 0) return liveRoom.players
    return [
      {
        uid: authUser?.uid,
        seat: mySeat as RoomPlayer['seat'],
        displayName: state.user.displayName,
        avatar: state.user.avatar,
        power: userArea.power,
        placed: userArea.placed,
        status: 'idle',
        online: true,
      },
    ]
  }, [signedIn, authUser?.uid, liveRoom.players, localRoom.players, mySeat, state.user.avatar, state.user.displayName, userArea.placed, userArea.power])
  const dndEnabled = signedIn ? Boolean(activePlayers.find((p) => p.seat === mySeat)?.dnd) : localDnd

  const handleToggleDnd = useCallback(async () => {
    const next = !dndEnabled
    if (!signedIn) return setLocalDnd(next)
    await setDnd(next).catch(() => setRoomNotice('Ayar kaydedilemedi. Bağlantını kontrol et.'))
  }, [dndEnabled, signedIn])

  const handleChallengeCandidate = useCallback(
    (candidate: DuelCandidate) => {
      const matchingMember = activePlayers.find((p) => p.uid === candidate.uid)
      setDuelOpponent(
        matchingMember ?? {
          uid: candidate.uid,
          seat: ((mySeat + 1) % 5) as RoomPlayer['seat'],
          displayName: candidate.displayName,
          avatar: state.user.avatar,
          power: 0,
          placed: {},
          status: candidate.status,
          online: true,
          level: candidate.level ?? undefined,
        },
      )
      setActiveLiveDuelId(null)
      setPanel(null)
    },
    [activePlayers, mySeat, state.user.avatar],
  )

  // Merge local try-on preview ONLY for our own rendered seat (never mutating presence/store)
  const scenePlayers: RoomPlayer[] = useMemo(() => {
    if (!tryOnPreview) return activePlayers
    return activePlayers.map((p) =>
      p.seat === mySeat
        ? {
            ...p,
            placed: {
              ...p.placed,
              [tryOnPreview.slotId]: tryOnPreview.item.id,
            },
          }
        : p,
    )
  }, [activePlayers, mySeat, tryOnPreview])

  const selfPlayer =
    activePlayers.find((p) => p.seat === mySeat) ?? {
      seat: 0 as const,
      displayName: state.user.displayName,
      avatar: state.user.avatar,
      power: userArea.power,
      placed: userArea.placed,
      status: 'idle' as const,
      online: true,
    }

  const handleLiveChatSend = useCallback(
    async (text: string): Promise<{ ok: boolean; error?: string }> => {
      if (signedIn && !isLiveConnected) return { ok: false, error: 'Odaya bağlanılıyor. Birazdan yeniden dene.' }
      if (!isLiveConnected) {
        return appActions.sendChatMessage(areaId, text)
      }
      try {
        await sendChat(text)
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Mesaj gönderilemedi.',
        }
      }
    },
    [areaId, isLiveConnected, signedIn],
  )

  const handleLiveReactionSend = useCallback(
    async (target: RoomMember, emoji: string) => {
      if (signedIn) {
        try {
          await sendReaction(target.uid ?? '', emoji)
        } catch (err) {
          setRoomNotice(err instanceof Error ? err.message : 'Tepki gönderilemedi.')
        }
        return
      }
      appActions.sendReaction(areaId, target.seat, emoji)
    },
    [areaId, signedIn],
  )

  const chatMessages = (signedIn ? liveChat : localRoom.chat).filter((m) => !blockedIds.has(m.uid))
  const lastChatTs = chatMessages.at(-1)?.ts ?? 0
  useEffect(() => {
    if (chatOpen) setSeenChat((seen) => Math.max(seen, lastChatTs))
  }, [chatOpen, lastChatTs])
  const unread = chatOpen ? 0 : chatMessages.filter((m) => m.ts > seenChat && m.uid !== authUser?.uid).length

  const selectedPlayer =
    selectedSeat === null || selectedSeat === mySeat
      ? undefined
      : activePlayers.find((p) => p.seat === selectedSeat)

  const likesOf = (p: RoomMember) =>
    signedIn ? (p.uid ? (likes.counts[p.uid] ?? 0) : 0) : (localRoom.likes[p.seat] ?? 0)
  const likedByMe = (p: RoomMember) =>
    signedIn ? Boolean(p.uid && likes.mine.has(p.uid)) : localRoom.likedSeats.includes(p.seat)

  const attempt = async (work: () => Promise<unknown>, done?: string) => {
    try {
      await work()
      if (done) setRoomNotice(done)
      return true
    } catch (err) {
      setRoomNotice(err instanceof Error ? err.message : 'Bu işlem yapılamadı. Yeniden dene.')
      return false
    }
  }
  const handleLike = async (p: RoomMember) => {
    if (signedIn && p.uid) await attempt(() => likes.toggle(p.uid!))
    else appActions.toggleLikeSeat(areaId, p.seat)
  }
  const handleBlock = (p: RoomMember) => {
    const isBlocked = blockedIds.has(p.uid!)
    return attempt(
      () => blockPlayer(p.uid!, !isBlocked),
      isBlocked ? `${p.displayName} engeli kalktı.` : `${p.displayName} engellendi. Mesajlarını görmeyeceksin.`,
    )
  }
  const handleHint = (p: RoomMember, text: string) =>
    attempt(() => sendHint(p.uid!, text), 'İpucun gönderildi.')
  const handleReport = (id: string) =>
    void attempt(() => reportMessage(id, 'Uygunsuz içerik bildirimi'), 'Mesajı bildirdin.')

  const challenge = (p: RoomMember) => {
    setActiveLiveDuelId(null)
    setDuelOpponent(p)
    setSelectedSeat(null)
    setPanel(null)
  }
  const openPanel = (next: SidePanel) => {
    setPanel(next)
    if (isNarrow()) {
      setChatOpen(false)
      setSelectedSeat(null)
    }
  }
  const closePanel = () => {
    setPanel(null)
    setCompareNeighbor(null)
  }
  const chooseSeat = (seat: number) => {
    if (seat === mySeat) {
      setSelectedSeat(null)
      setCameraMode('3P')
    } else {
      setCameraMode('room')
      setSelectedSeat(selectedSeat === seat ? null : seat)
      if (isNarrow()) {
        setPanel(null)
        setTaskPanelOpen(false)
        setChatOpen(false)
      }
    }
    focusSeat(seat)
  }
  const practiceWithBot = () =>
    challenge({
      seat: ((mySeat + 1) % 5) as RoomPlayer['seat'],
      displayName: 'Pratik botu',
      avatar: DEFAULT_AVATAR,
      power: 0,
      placed: {},
      status: 'idle',
      online: true,
    })
  const chooseView = (next: CameraMode) => {
    setCameraMode(next)
    setSelectedSeat(null)
    if (next !== 'room') focusSeat(mySeat)
  }

  const lastReaction = (signedIn ? liveReactions : localRoom.reactions).at(-1)
  const nameOf = (id: string) =>
    id === authUser?.uid ? 'Sen' : firstName(activePlayers.find((p) => p.uid === id)?.displayName ?? 'Bir oyuncu')
  const reactionText = lastReaction
    ? `${nameOf(lastReaction.from)}: ${lastReaction.emoji}${lastReaction.to === authUser?.uid ? ' (sana)' : ''}`
    : null

  const menuIcon = 'h-5 w-5 text-white/70'
  // A preview is lost with the room: ask first.
  const leaveRoomFor = (path: string) => (tryOnPreview ? setLeaveTo(path) : navigate(path))

  const menu: RoomMenuItem[] = [
    ...(kids.kidsMode
      ? []
      : [{ label: 'Çevrimiçi oyuncular', icon: <Swords className={menuIcon} strokeWidth={1.75} />, onSelect: () => openPanel('players') }]),
    ...(areaId === 'library'
      ? [{ label: t('area.examCorner'), icon: <GraduationCap className={menuIcon} strokeWidth={1.75} />, onSelect: () => openPanel('exam') }]
      : []),
    {
      label: t('area.mentor'),
      icon: <Lightbulb className={menuIcon} strokeWidth={1.75} />,
      onSelect: () => {
        triggerMentorAction('talk')
        openPanel('mentor')
      },
    },
    { label: 'Masandan bak', icon: <Eye className={menuIcon} strokeWidth={1.75} />, onSelect: () => chooseView('1P'), phoneOnly: true },
    { label: 'Odanın tamamı', icon: <Users className={menuIcon} strokeWidth={1.75} />, onSelect: () => chooseView('room'), phoneOnly: true },
    { label: 'Dolap', icon: <Shirt className={menuIcon} strokeWidth={1.75} />, onSelect: () => leaveRoomFor('/wardrobe') },
    { label: 'Sıralama', icon: <Trophy className={menuIcon} strokeWidth={1.75} />, onSelect: () => leaveRoomFor('/leaderboard') },
    ...(isLiveConnected && !kids.kidsMode
      ? [{ label: 'Düello davetleri', icon: <BellOff className={menuIcon} strokeWidth={1.75} />, onSelect: () => void handleToggleDnd(), checked: !dndEnabled }]
      : []),
    { label: t('nav.settings'), icon: <Accessibility className={menuIcon} strokeWidth={1.75} />, onSelect: () => openPanel('settings') },
  ]

  const tryOnCompatibleSlots = useMemo(() => {
    if (!tryOnPreview) return []
    const matching = areaDef.slots.filter((s) =>
      s.accepts.includes(tryOnPreview.item.category),
    )
    return matching.length > 0 ? matching : areaDef.slots.slice(0, 4)
  }, [areaDef.slots, tryOnPreview])

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-black/25 text-slate-50">
      {/* Multi-seat room, always 3D (T-31 ErrorBoundary offers a retry) */}
      <div
        className="absolute inset-0"
        style={{ zIndex: 'var(--z-canvas)' }}
      >
          <AreaErrorBoundary label="3D Sahne" centered>
            <RoomScene
              areaId={areaId}
              areaDef={areaDef}
              seats={5}
              players={scenePlayers}
              activeSeat={mySeat}
              kidsMode={kids.kidsMode}
              highlightedItemId={highlightedItemId}
              recentlyPlacedItemId={recentlyPlacedItemId}
              onItemClick={(itemId) => {
                setClicked3DItemId(itemId)
                if (isSmartboard(itemId) && !boardOpen && !laptopOpen) {
                  prevCameraMode.current = mode
                  setBoardItem(itemId)
                  setCameraMode('board')
                  setBoardOpen(true)
                }
                if (itemId.includes('laptop') && !laptopOpen) {
                  prevCameraMode.current = mode
                  setCameraMode('laptop')
                  setLaptopOpen(true)
                }
              }}
              onDoorKnock={(seat) => {
                // Yan duvardaki kapıyı çal: o odadaki komşuya düello paneli açılır (hızlı ya da sohbet).
                const target = activePlayers.find((p) => p.seat === seat && p.seat !== mySeat)
                if (!target) return
                setActiveLiveDuelId(null)
                setDuelOpponent(target)
              }}
              onKidsSpeak={(word) => accessibilityActions.speak(word, { force: true })}
              boardOpen={boardOpen}
              laptopScreen={
                laptopOpen ? (
                  <LaptopScreen
                    areaId={areaId}
                    level={state.user.level ?? 'A1'}
                    onClose={closeLaptop}
                    onSegmentDone={async () =>
                      useLiveProgress
                        ? progress.finishDrill('listening')
                        : appActions.awardTaskReward(areaId, { coin: 14, areaToken: 6 })
                    }
                  />
                ) : undefined
              }
              className="h-full w-full"
            />
          </AreaErrorBoundary>
      </div>

      <RoomTopBar
        areaName={areaDef.name}
        coin={coinBalance}
        tokens={userArea.tokens}
        tokenName={areaDef.tokenName}
        streak={state.user.streak}
        online={isOnline}
        menu={menu}
        onBack={() => leaveRoomFor('/map')}
        onOpenShop={() => openPanel('shop')}
      />

      {/* KIDS MODE FRIENDLY BANNER (1.08 Early Childhood) */}
      {kids.kidsMode && (
        <div
          className="pointer-events-none fixed inset-x-0 top-16 flex justify-center px-4 sm:top-20"
          style={{ zIndex: 'var(--z-panel)' }}
        >
          <div className="room-surface pointer-events-auto flex items-center gap-3 rounded-lg py-1.5 pl-4 pr-1.5 text-sm">
            <span className="font-semibold">
              Eşyalara dokun ve İngilizcesini dinle
            </span>
            <button
              type="button"
              onClick={() => kids.setKidsMode(false)}
              className={SECONDARY}
            >
              Çık
            </button>
          </div>
        </div>
      )}

      {/* GENTLE COMEBACK / DUSTY AREA REMINDER (2.05 Dropout Prevention) */}
      {!kids.kidsMode && !tryOnPreview && (progress.showInactivityReminder || userArea.dusty) && (
        <div
          className="pointer-events-none fixed inset-x-0 top-16 flex justify-center px-4 sm:top-20"
          style={{ zIndex: 'var(--z-panel)' }}
        >
          <p className="room-surface rounded-lg px-4 py-2.5 text-sm">
            {progress.showInactivityReminder
              ? 'Tekrar hoş geldin. İlk görevin iki kat ödül verecek.'
              : 'Odan biraz tozlandı. Bir görev çözünce parlar.'}
          </p>
        </div>
      )}

      {/* T-10: LOCAL TRY-ON PREVIEW BANNER (never written to presence) */}
      {tryOnPreview && (
        <TryOnBar
          key={tryOnPreview.item.id}
          item={tryOnPreview.item}
          slotId={tryOnPreview.slotId}
          slots={tryOnCompatibleSlots.map(({ id }, i) => ({ id, label: `Yer ${i + 1}` }))}
          owned={userArea.owned.includes(tryOnPreview.item.id)}
          tokenName={areaDef.tokenName}
          error={tryOnError}
          leaving={leaveTo !== null}
          onSlot={(slotId) => setTryOnPreview({ ...tryOnPreview, slotId })}
          onSave={handleBuyFromTryOn}
          onDiscard={() => {
            setTryOnPreview(null)
            setTryOnError(null)
          }}
          onLeave={() => leaveTo && navigate(leaveTo)}
          onStay={() => setLeaveTo(null)}
        />
      )}

      {/* RIGHT: TASKS, OR THE WINDOW OPENED OVER THEM. Tasks stay mounted so an answer in progress is kept. */}
      {taskPanelOpen && !duelActive && (
        <div className={`${SIDE} ${laptopOpen || boardOpen || panel || (tryOnPreview && isNarrow()) ? 'hidden' : 'flex'}`} style={{ zIndex: 'var(--z-panel)' }}>
          <AreaErrorBoundary label="Görev paneli">
            <TaskPanel
              key={`${areaId}-${useLiveProgress}`}
              areaDef={areaDef}
              userArea={userArea}
              clicked3DItemId={clicked3DItemId}
              preferEasy={preferEasy}
              nextTasks={useLiveProgress ? progress.nextTasks : undefined}
              onHighlightItem={setHighlightedItemId}
              onRewardEarned={handleRewardEarned}
              onCompleteTask={useLiveProgress ? handleCompleteTask : undefined}
              onDrill={handleDrill}
              onRecordError={handleRecordError}
              onHint={handleHintPaid}
              onStatusChange={handleTaskStatusChange}
              onOpenShop={() => openPanel('shop')}
            />
          </AreaErrorBoundary>
        </div>
      )}

      {panel && (
        <div key={panel} className={`${SIDE} flex`} style={{ zIndex: 'var(--z-panel)' }}>
          <AreaErrorBoundary label="Pencere">
            {panel === 'shop' && (
              <ShopPanel
                areaDef={areaDef}
                userArea={userArea}
                userCoin={coinBalance}
                onBuyItem={handleShopBuy}
                onPlaceItem={handleShopPlace}
                onClose={closePanel}
                onItemPlaced={handleItemPlaced}
                onTryInRoom={handleTryInRoom}
              />
            )}
            {panel === 'mentor' && <MentorPanel areaDef={areaDef} onClose={closePanel} />}
            {panel === 'compare' && compareNeighbor && (
              <ComparePanel areaDef={areaDef} selfPlayer={selfPlayer} neighbor={compareNeighbor} onClose={closePanel} />
            )}
            {panel === 'settings' && (
              <Panel title={t('settings.title')} closeLabel={t('settings.close')} onClose={closePanel}>
                <SettingsForm />
              </Panel>
            )}
            {panel === 'exam' && (
              <ExamCornerPanel
                onClose={closePanel}
                onComplete={(scorePct) => {
                  if (!useLiveProgress) {
                    const applied = appActions.awardTaskReward(areaId, examReward(scorePct))
                    handleRewardEarned(applied)
                    return Promise.resolve(applied)
                  }
                  return progress.finishExam(scorePct).then((reward) => {
                    if (reward) handleRewardEarned(reward)
                    return reward
                  })
                }}
              />
            )}
            {panel === 'players' && (
              <Panel
                title="Çevrimiçi oyuncular"
                onClose={closePanel}
                footer={
                  <button type="button" onClick={practiceWithBot} className={`${SECONDARY} w-full`}>
                    Botla pratik yap
                  </button>
                }
              >
                {duelCandidates.length === 0 && (
                  <p className="text-sm text-white/75">Şu an senden başka çevrimiçi kimse yok. Beklerken botla pratik yapabilirsin.</p>
                )}
                <ul className="-my-2 divide-y divide-white/10">
                  {duelCandidates.map((cand) => (
                    <li key={cand.uid} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{cand.displayName}</p>
                        <p className="text-sm text-white/65">
                          {getAreaById(cand.areaId).name}, {STATUS_TR[cand.status]}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!cand.invitable}
                        onClick={() => handleChallengeCandidate(cand)}
                        className={PRIMARY}
                      >
                        {cand.invitable ? 'Düelloya çağır' : 'Davet kapalı'}
                      </button>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </AreaErrorBoundary>
        </div>
      )}

      {/* LEFT: CHAT */}
      {chatOpen && !laptopOpen && !boardOpen && (
        <div
          className="fixed inset-x-2 bottom-[5.25rem] flex max-h-[min(20rem,50dvh)] flex-col sm:inset-x-auto sm:left-4 sm:bottom-20 sm:w-72"
          style={{ zIndex: 'var(--z-panel)' }}
        >
          <RoomChat
            messages={chatMessages}
            players={activePlayers}
            myUid={authUser?.uid}
            onSend={handleLiveChatSend}
            onReport={isLiveConnected ? handleReport : undefined}
            onClose={() => setChatOpen(false)}
          />
        </div>
      )}

      {signedIn && (liveRoom.full || liveRoom.error) && (
        <div
          role="alert"
          className="room-surface fixed left-1/2 top-20 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-4 rounded-2xl py-2 pl-4 pr-2 text-sm"
          style={{ zIndex: 'var(--z-modal)' }}
        >
          <span>
            {liveRoom.full ? 'Sunucu dolu (5/5). Yer açılınca kendiliğinden girersin.' : `Odaya bağlanılamadı: ${liveRoom.error}`}
          </span>
          <button
            type="button"
            onClick={() => liveRoom.retry()}
            className={PRIMARY}
          >
            Yeniden dene
          </button>
        </div>
      )}

      {/* CENTRE: THE CHOSEN PERSON, AND SHORT NEWS FROM THE ROOM */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-24 flex flex-col items-center gap-2 px-3"
        style={{ zIndex: 'var(--z-panel)' }}
      >
        {(roomNotice || reactionText) && (
          <p role="status" className="room-surface rounded-lg px-4 py-2.5 text-sm">
            {roomNotice ?? reactionText}
          </p>
        )}
        {selectedPlayer && !duelActive && (
          <PlayerCard
            key={selectedPlayer.uid ?? selectedPlayer.seat}
            player={selectedPlayer}
            likes={likesOf(selectedPlayer)}
            liked={likedByMe(selectedPlayer)}
            blocked={Boolean(selectedPlayer.uid && blockedIds.has(selectedPlayer.uid))}
            duelBlockedBy={isLiveConnected ? duelBlockedReason(selectedPlayer) : undefined}
            canHint={isLiveConnected && canHint(selectedPlayer)}
            onDuel={kids.kidsMode ? undefined : () => challenge(selectedPlayer)}
            onCompare={() => {
              setCompareNeighbor(selectedPlayer)
              openPanel('compare')
            }}
            onLike={() => void handleLike(selectedPlayer)}
            onReact={(emoji) => void handleLiveReactionSend(selectedPlayer, emoji)}
            onBlock={isLiveConnected && selectedPlayer.uid ? () => void handleBlock(selectedPlayer) : undefined}
            onHint={(text) => handleHint(selectedPlayer, text)}
            onClose={() => setSelectedSeat(null)}
          />
        )}
      </div>

      {!laptopOpen && !boardOpen && (
        <RoomDock
          players={activePlayers}
          mySeat={mySeat}
          selectedSeat={selectedSeat}
          mode={mode}
          unread={unread}
          chatOpen={chatOpen}
          tasksOpen={taskPanelOpen && !panel}
          onSeat={chooseSeat}
          onView={chooseView}
          onToggleChat={() => {
            setChatOpen(!chatOpen)
            if (!chatOpen && isNarrow()) {
              setPanel(null)
              setTaskPanelOpen(false)
              setSelectedSeat(null)
            }
          }}
          onToggleTasks={() => {
            // With another window in the way, the button brings the tasks back instead of closing them.
            const show = !taskPanelOpen || panel !== null
            closePanel()
            setTaskPanelOpen(show)
            if (show && isNarrow()) {
              setChatOpen(false)
              setSelectedSeat(null)
            }
          }}
        />
      )}

      {/* COIN FLY REWARD ANIMATION (T-05) */}
      <CoinFlyAnimation burst={coinBurst} />

      {/* VS DUEL PANEL (Sprint 4/5 T-17/T-30 — live multiplayer + demo fallback, hidden in Kids Mode) */}
      {!kids.kidsMode && (duelOpponent || activeLiveDuelId) && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-24 flex justify-center px-3"
          style={{ zIndex: 'var(--z-panel)' }}
        >
          <AreaErrorBoundary label="VS Düello Paneli">
            <DuelPanel
              key={activeLiveDuelId ?? duelOpponent?.uid ?? 'practice'}
              areaDef={areaDef}
              userArea={userArea}
              selfPlayer={selfPlayer}
              opponent={
                duelOpponent ?? {
                  seat: ((mySeat + 1) % 5) as RoomPlayer['seat'],
                  displayName: 'Rakip',
                  avatar: state.user.avatar,
                  power: 0,
                  placed: {},
                  status: 'duel',
                  online: true,
                }
              }
              mySeat={mySeat}
              initialLiveDuelId={activeLiveDuelId}
              canUseLiveDuel={Boolean(isLiveConnected && duelOpponent?.uid)}
              // settleDuel has already paid a live duel; this only plays the coin animation.
              onFinishReward={(coin, areaToken) => handleRewardEarned({ coin, areaToken })}
              onPracticeFinish={handlePracticeFinish}
              onClose={() => {
                setDuelOpponent(null)
                setActiveLiveDuelId(null)
                if (invitedDuel) navigate(`/area/${areaId}`, { replace: true })
              }}
            />
          </AreaErrorBoundary>
        </div>
      )}

      <SubtitleBar top />
      {areaId === 'car' && !laptopOpen && <CarGarage coin={coinBalance} />}
      {boardOpen && <BoardScreen level={state.user.level ?? 'A1'} onClose={closeBoard} />}
      {laptopOpen && (
        <button
          type="button"
          onClick={closeLaptop}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-4 py-1.5 text-xs text-white backdrop-blur hover:bg-black/75"
          style={{ zIndex: 'var(--z-modal, 60)' }}
        >
          Laptoptan kalk (Esc)
        </button>
      )}
    </div>
  )
}
