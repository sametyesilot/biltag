import { useCallback, useEffect, useMemo, useState } from 'react'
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
  X,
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
import { firebaseConfigured, useAuth } from '@/firebase'
import { DEFAULT_AVATAR } from '@/game/avatar'
import { calculateDuelReward } from '@/game/duelRewards'
import type { DuelOutcome } from '@/game/duelRewards'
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
import { accessibilityActions } from '@/ui/accessibility'
import { useI18n } from '@/ui/i18n'
import { AreaErrorBoundary } from '@/ui/AreaErrorBoundary'
import { TaskPanel } from '@/ui/TaskPanel'
import { ShopDrawer } from '@/ui/ShopDrawer'
import { PlayerCard } from '@/ui/room/PlayerCard'
import { RoomChat } from '@/ui/room/RoomChat'
import { RoomDock } from '@/ui/room/RoomDock'
import { RoomTopBar } from '@/ui/room/RoomTopBar'
import type { RoomMenuItem } from '@/ui/room/RoomTopBar'
import { STATUS_TR, firstName } from '@/ui/room/seat'
import type { RoomMember } from '@/ui/room/seat'
import { CompareModal } from '@/ui/CompareModal'
import { CoinFlyAnimation } from '@/ui/CoinFlyAnimation'
import type { CoinBurstEvent } from '@/ui/CoinFlyAnimation'
import { MentorModal } from '@/ui/MentorModal'
import { ExamCornerPanel } from '@/ui/exam'
import { DuelPanel } from '@/ui/DuelPanel'
import { SettingsPanel } from '@/ui/SettingsPanel'
import { SubtitleBar } from '@/ui/SubtitleBar'

/** Chat and tasks do not fit next to each other below this width. */
const isNarrow = () => window.matchMedia('(max-width: 1023px)').matches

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
  const [shopOpen, setShopOpen] = useState(false)
  const [duelLobbyOpen, setDuelLobbyOpen] = useState(false)
  const [localDnd, setLocalDnd] = useState(false)
  const [mentorOpen, setMentorOpen] = useState(searchParams.get('mentor') === '1')
  const [examOpen, setExamOpen] = useState(
    areaId === 'library' && searchParams.get('exam') === '1',
  )
  const [compareNeighbor, setCompareNeighbor] = useState<RoomPlayer | null>(null)
  const [duelOpponent, setDuelOpponent] = useState<RoomMember | null>(null)
  const [activeLiveDuelId, setActiveLiveDuelId] = useState<string | null>(searchParams.get('duel'))
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null)
  const [clicked3DItemId, setClicked3DItemId] = useState<string | null>(null)
  const [recentlyPlacedItemId, setRecentlyPlacedItemId] = useState<string | null>(null)
  const [coinBurst, setCoinBurst] = useState<CoinBurstEvent | null>(null)

  // T-10: Local-only "Alanımda Dene" preview state (NEVER written to updateMyPresence!)
  const [tryOnPreview, setTryOnPreview] = useState<{
    slotId: string
    item: ItemDef
  } | null>(null)
  const [tryOnError, setTryOnError] = useState<string | null>(null)

  const duelActive = Boolean(duelOpponent || activeLiveDuelId)
  const mySeat = liveRoom.seat ?? 0

  // Clear local try-on & duel when switching areas, and animate door entry on arrival
  useEffect(() => {
    setTryOnPreview(null)
    setTryOnError(null)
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

  const handleBuyFromTryOn = useCallback(async () => {
    if (!tryOnPreview) return
    const { item, slotId } = tryOnPreview
    if (useLiveProgress) {
      try {
        await progressBuyItem(item.id)
        await progressPlaceItem(slotId, item.id)
      } catch (err) {
        setTryOnError(err instanceof Error ? err.message : 'Satın alınamadı.')
        return
      }
    } else {
      const res = appActions.buyAreaItem(areaId, item)
      if (!res.ok) {
        setTryOnError(res.error ?? 'Satın alınamadı.')
        return
      }
      appActions.placeAreaItem(areaId, slotId, item.id)
    }
    setTryOnPreview(null)
    setTryOnError(null)
    handleItemPlaced(item.id)
  }, [areaId, handleItemPlaced, progressBuyItem, progressPlaceItem, tryOnPreview, useLiveProgress])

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
      }
    },
    [progressRecordError, useLiveProgress],
  )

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
      setDuelLobbyOpen(false)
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
  }
  const chooseSeat = (seat: number) => {
    if (seat === mySeat) {
      setSelectedSeat(null)
      setCameraMode('3P')
    } else {
      setCameraMode('room')
      setSelectedSeat(selectedSeat === seat ? null : seat)
      if (isNarrow()) {
        setTaskPanelOpen(false)
        setChatOpen(false)
      }
    }
    focusSeat(seat)
  }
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
  const menu: RoomMenuItem[] = [
    ...(kids.kidsMode
      ? []
      : [{ label: 'Çevrimiçi oyuncular', icon: <Swords className={menuIcon} strokeWidth={1.75} />, onSelect: () => setDuelLobbyOpen(true) }]),
    ...(areaId === 'library'
      ? [{ label: t('area.examCorner'), icon: <GraduationCap className={menuIcon} strokeWidth={1.75} />, onSelect: () => setExamOpen(true) }]
      : []),
    {
      label: t('area.mentor'),
      icon: <Lightbulb className={menuIcon} strokeWidth={1.75} />,
      onSelect: () => {
        triggerMentorAction('talk')
        setMentorOpen(true)
      },
    },
    { label: 'Masandan bak', icon: <Eye className={menuIcon} strokeWidth={1.75} />, onSelect: () => chooseView('1P'), phoneOnly: true },
    { label: 'Odanın tamamı', icon: <Users className={menuIcon} strokeWidth={1.75} />, onSelect: () => chooseView('room'), phoneOnly: true },
    { label: 'Dolap', icon: <Shirt className={menuIcon} strokeWidth={1.75} />, onSelect: () => navigate('/wardrobe') },
    { label: 'Sıralama', icon: <Trophy className={menuIcon} strokeWidth={1.75} />, onSelect: () => navigate('/leaderboard') },
    ...(isLiveConnected && !kids.kidsMode
      ? [{ label: 'Düello davetleri', icon: <BellOff className={menuIcon} strokeWidth={1.75} />, onSelect: () => void handleToggleDnd(), checked: !dndEnabled }]
      : []),
    { label: t('nav.settings'), icon: <Accessibility className={menuIcon} strokeWidth={1.75} />, onSelect: () => accessibilityActions.setPanelOpen(true) },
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
      <div className="absolute inset-0" style={{ zIndex: 'var(--z-canvas)' }}>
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
              onItemClick={(itemId) => setClicked3DItemId(itemId)}
              onDoorKnock={(seat) => {
                // Yan duvardaki kapıyı çal: o odadaki komşuya düello paneli açılır (hızlı ya da sohbet).
                const target = activePlayers.find((p) => p.seat === seat && p.seat !== mySeat)
                if (!target) return
                setActiveLiveDuelId(null)
                setDuelOpponent(target)
              }}
              onKidsSpeak={(word) => accessibilityActions.speak(word, { force: true })}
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
        onBack={() => navigate('/map')}
        onOpenShop={() => setShopOpen(true)}
      />

      {/* KIDS MODE FRIENDLY BANNER (1.08 Early Childhood) */}
      {kids.kidsMode && (
        <div
          className="pointer-events-none fixed inset-x-0 top-16 flex justify-center px-4 sm:top-20"
          style={{ zIndex: 'var(--z-panel)' }}
        >
          <div className="pointer-events-auto hud-glass-strong flex items-center gap-3 rounded-full border border-amber-400/50 px-5 py-2 text-xs sm:text-sm text-amber-100">
            <span className="font-semibold">
              Çocuk Modu Açık — Eşyalara dokun ve İngilizcesini dinle!
            </span>
            <button
              type="button"
              onClick={() => kids.setKidsMode(false)}
              className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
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
          <div className="pointer-events-auto hud-glass flex flex-wrap items-center gap-2.5 rounded-full border border-amber-400/40 px-4 py-1.5 text-xs text-amber-100">
            <span>
              {progress.showInactivityReminder
                ? 'Tekrar hoş geldin! İlk görevinde 2x Geri Dönüş Ödülü otomatik eklenecek.'
                : 'Bu alan biraz tozlanmış — 1 görev çözünce hemen parlar!'}
            </span>
          </div>
        </div>
      )}

      {/* T-10: LOCAL TRY-ON PREVIEW BANNER (never written to presence) */}
      {tryOnPreview && (
        <div
          className="pointer-events-none fixed inset-x-0 top-16 flex justify-center px-4 sm:top-20"
          style={{ zIndex: 'var(--z-panel)' }}
        >
          <div className="pointer-events-auto hud-glass-strong flex flex-wrap items-center gap-3 rounded-2xl border border-white/20 px-4 py-2.5 text-xs">
            <img
              src={`/models/thumbs/${tryOnPreview.item.areaId}/${tryOnPreview.item.id}.png`}
              alt={tryOnPreview.item.nameTr}
              className="h-9 w-9 rounded-lg border border-white/10 bg-black/25 object-contain p-1"
            />
            <div>
              <p className="font-semibold text-white">
                Deneme Önizlemesi: <span className="capitalize">{tryOnPreview.item.nameTr}</span>
              </p>
              <p className="text-xs text-white/80">
                Sadece sende görünür · Slot:{' '}
                <span className="">{tryOnPreview.slotId}</span>
              </p>
              {tryOnError && <p className="text-xs text-rose-300">{tryOnError}</p>}
            </div>

            {tryOnCompatibleSlots.length > 1 && (
              <div className="flex items-center gap-1 border-l border-white/10 pl-2">
                {tryOnCompatibleSlots.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setTryOnPreview({ ...tryOnPreview, slotId: slot.id })}
                    className={`rounded-lg px-2 py-1 text-xs cursor-pointer ${
                      tryOnPreview.slotId === slot.id
                        ? 'bg-white text-[#14102a]'
                        : 'bg-white/8 text-slate-300 hover:bg-white/15'
                    }`}
                  >
                    {slot.id}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleBuyFromTryOn()}
                className="rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-[#06281e] hover:bg-emerald-400 cursor-pointer"
              >
                Satın Al &amp; Yerleştir
              </button>
              <button
                type="button"
                onClick={() => {
                  setTryOnPreview(null)
                  setTryOnError(null)
                }}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Vazgeç</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RIGHT FLOATING TASK PANEL (T-05 + T-31 ErrorBoundary) — hidden while VS Duel is active */}
      {taskPanelOpen && !duelActive && (
        <div
          className="fixed right-3 top-[4.75rem] w-[min(23rem,calc(100vw-1.5rem))] sm:right-4 sm:top-20"
          style={{ zIndex: 'var(--z-panel)' }}
        >
          <AreaErrorBoundary label="Görev Paneli">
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
              onStatusChange={handleTaskStatusChange}
              onOpenShop={() => setShopOpen(true)}
            />
          </AreaErrorBoundary>
        </div>
      )}

      {/* LEFT: CHAT */}
      {chatOpen && (
        <div
          className="fixed bottom-24 left-3 w-[min(20rem,calc(100vw-1.5rem))] sm:left-4"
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
            className="h-11 shrink-0 cursor-pointer rounded-xl bg-white px-4 font-semibold text-[#1d1730] hover:bg-white/85"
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
          <p role="status" className="room-surface rounded-xl px-4 py-2.5 text-sm">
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
            onCompare={() => setCompareNeighbor(selectedPlayer)}
            onLike={() => void handleLike(selectedPlayer)}
            onReact={(emoji) => void handleLiveReactionSend(selectedPlayer, emoji)}
            onBlock={isLiveConnected && selectedPlayer.uid ? () => void handleBlock(selectedPlayer) : undefined}
            onHint={(text) => handleHint(selectedPlayer, text)}
            onClose={() => setSelectedSeat(null)}
          />
        )}
      </div>

      <RoomDock
        players={activePlayers}
        mySeat={mySeat}
        selectedSeat={selectedSeat}
        mode={mode}
        unread={unread}
        chatOpen={chatOpen}
        tasksOpen={taskPanelOpen}
        onSeat={chooseSeat}
        onView={chooseView}
        onToggleChat={() => {
          setChatOpen(!chatOpen)
          if (!chatOpen && isNarrow()) {
            setTaskPanelOpen(false)
            setSelectedSeat(null)
          }
        }}
        onToggleTasks={() => {
          setTaskPanelOpen(!taskPanelOpen)
          if (!taskPanelOpen && isNarrow()) {
            setChatOpen(false)
            setSelectedSeat(null)
          }
        }}
      />

      {/* SHOP MODAL (T-06 + T-10 + T-16) */}
      <ShopDrawer
        open={shopOpen}
        areaDef={areaDef}
        userArea={userArea}
        userCoin={coinBalance}
        onBuyItem={handleShopBuy}
        onPlaceItem={handleShopPlace}
        onClose={() => setShopOpen(false)}
        onItemPlaced={handleItemPlaced}
        onTryInRoom={handleTryInRoom}
      />

      {/* COMPARE MODAL (T-08) */}
      <CompareModal
        open={Boolean(compareNeighbor)}
        areaDef={areaDef}
        selfPlayer={selfPlayer}
        neighbor={compareNeighbor}
        onClose={() => setCompareNeighbor(null)}
      />

      {/* COIN FLY REWARD ANIMATION (T-05) */}
      <CoinFlyAnimation burst={coinBurst} />

      {/* MENTOR MODAL (T-14) */}
      <MentorModal open={mentorOpen} areaDef={areaDef} onClose={() => setMentorOpen(false)} />

      {/* LIBRARY EXAM CORNER (sametanti @/ui/exam — DÖNGÜ 1/4 HATA-1 birleştirildi) */}
      {areaId === 'library' && examOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black/25 p-4 backdrop-blur-sm"
          style={{ zIndex: 'var(--z-modal)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Sınav Köşesi"
          onClick={() => setExamOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <ExamCornerPanel
              onClose={() => setExamOpen(false)}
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
          </div>
        </div>
      )}

      {/* DUEL LOBBY MODAL (T-30 — usePlayersInArea across same & all areas) */}
      {!kids.kidsMode && duelLobbyOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black/25 p-4 backdrop-blur-sm"
          style={{ zIndex: 'var(--z-modal)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Çevrimiçi oyuncular"
          onClick={() => setDuelLobbyOpen(false)}
        >
          <div className="room-surface w-full max-w-md rounded-[1.25rem] p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold tracking-tight">Çevrimiçi oyuncular</h2>
              <button
                type="button"
                onClick={() => setDuelLobbyOpen(false)}
                aria-label="Kapat"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>
            {duelCandidates.length === 0 && (
              <p className="mt-2 text-white/75">Şu an senden başka çevrimiçi kimse yok.</p>
            )}
            <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto">
              {duelCandidates.map((cand) => (
                <li key={cand.uid} className="flex min-h-14 items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{cand.displayName}</p>
                    <p className="text-sm text-white/70">
                      {getAreaById(cand.areaId).name}, {STATUS_TR[cand.status]}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!cand.invitable}
                    onClick={() => handleChallengeCandidate(cand)}
                    className="h-11 cursor-pointer rounded-xl bg-white px-4 text-sm font-semibold text-[#1d1730] hover:bg-white/85 disabled:cursor-default disabled:opacity-45"
                  >
                    {cand.invitable ? 'Düelloya çağır' : 'Davet kapalı'}
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                setDuelLobbyOpen(false)
                setActiveLiveDuelId(null)
                setDuelOpponent({
                  seat: ((mySeat + 1) % 5) as RoomPlayer['seat'],
                  displayName: 'Pratik botu',
                  avatar: DEFAULT_AVATAR,
                  power: 0,
                  placed: {},
                  status: 'idle',
                  online: true,
                })
              }}
              className="mt-3 h-12 w-full cursor-pointer rounded-xl bg-white/10 font-semibold hover:bg-white/20"
            >
              Botla pratik yap
            </button>
          </div>
        </div>
      )}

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

      {/* ACCESSIBILITY & SUBTITLES (T-11 / T-12) */}
      <SettingsPanel />
      <SubtitleBar />
    </div>
  )
}
