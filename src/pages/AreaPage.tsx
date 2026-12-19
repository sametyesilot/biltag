import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Accessibility,
  ArrowLeft,
  BellOff,
  Camera,
  ChevronLeft,
  ChevronRight,
  Coins,
  DoorOpen,
  Eye,
  Flame,
  GraduationCap,
  Lightbulb,
  PanelRightClose,
  PanelRightOpen,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  Users,
  WifiOff,
  X,
} from 'lucide-react'
import type { AreaId, ItemDef, Reward, RoomPlayer, TaskDef } from '@/types'
import type { DuelCandidate, DuelInvite } from '@/types/duel'
import {
  LiteRoomScene,
  RoomScene,
  triggerDoorEntry,
  triggerMentorAction,
  useCameraMode,
  useKidsMode,
  useLiteMode,
} from '@/three'
import type { CameraMode } from '@/three'
import { firebaseConfigured, useAuth } from '@/firebase'
import { useAreaProgress } from '@/game/progress'
import { useOnlineStatus } from '@/offline'
import {
  respondInvite,
  sendChat,
  sendReaction,
  setDnd,
  updateMyPresence,
  useChat,
  useDuelGuests,
  useDuelInbox,
  usePlayersInArea,
  useReactions,
  useRoom,
} from '@/multiplayer'
import { getAreaById, isValidAreaId } from '@/ui/contentLoader'
import { appActions, useAppStore } from '@/ui/appStore'
import { accessibilityActions } from '@/ui/accessibility'
import { useI18n } from '@/ui/i18n'
import { AreaErrorBoundary, detectWebGLAvailable } from '@/ui/AreaErrorBoundary'
import { TaskPanel } from '@/ui/TaskPanel'
import { ShopDrawer } from '@/ui/ShopDrawer'
import { RoomSocialPanel } from '@/ui/RoomSocialPanel'
import type { RoomMemberView } from '@/ui/RoomSocialPanel'
import { CompareModal } from '@/ui/CompareModal'
import { CoinFlyAnimation } from '@/ui/CoinFlyAnimation'
import type { CoinBurstEvent } from '@/ui/CoinFlyAnimation'
import { MentorModal } from '@/ui/MentorModal'
import { ExamCornerPanel } from '@/ui/exam'
import { DuelPanel } from '@/ui/DuelPanel'
import { SettingsPanel } from '@/ui/SettingsPanel'
import { SubtitleBar } from '@/ui/SubtitleBar'

const CAMERA_MODES: { id: CameraMode; label: string; icon: typeof Eye }[] = [
  { id: '1P', label: '1P Masa', icon: Eye },
  { id: '3P', label: '3P Avatar', icon: Camera },
  { id: 'room', label: 'Oda (5)', icon: Users },
]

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
  const [inviteRoomCode, setInviteRoomCode] = useState<string | undefined>(
    searchParams.get('code')?.trim().toUpperCase() || undefined,
  )

  // Live Firebase / RTDB / Offline / Lite & Kids hooks
  const { user: authUser } = useAuth()
  const isOnline = useOnlineStatus()
  const lite = useLiteMode()
  const kids = useKidsMode()
  const progress = useAreaProgress(areaId)
  const useLiveProgress = Boolean(firebaseConfigured && authUser && !progress.loading)
  const userArea = useLiveProgress ? progress.area : localArea
  const coinBalance = useLiveProgress ? progress.coin : state.user.coin

  const liveRoom = useRoom(areaId, inviteRoomCode)
  const liveChat = useChat()
  const liveReactions = useReactions()
  const duelInbox = useDuelInbox()
  const duelGuests = useDuelGuests()
  const duelCandidates = usePlayersInArea()
  const isLiveConnected = Boolean(firebaseConfigured && authUser && liveRoom.roomId)

  const [webglAvailable] = useState(() => detectWebGLAvailable())
  const shouldUseLiteScene = lite.enabled || !webglAvailable

  const { mode, focusedSeat, setCameraMode, focusSeat, stepSeat } = useCameraMode()

  const [taskPanelOpen, setTaskPanelOpen] = useState(true)
  const [shopOpen, setShopOpen] = useState(false)
  const [duelLobbyOpen, setDuelLobbyOpen] = useState(false)
  const [dndEnabled, setDndEnabled] = useState(false)
  const [mentorOpen, setMentorOpen] = useState(searchParams.get('mentor') === '1')
  const [examOpen, setExamOpen] = useState(
    areaId === 'library' && searchParams.get('exam') === '1',
  )
  const [compareNeighbor, setCompareNeighbor] = useState<RoomPlayer | null>(null)
  const [duelOpponent, setDuelOpponent] = useState<RoomMemberView | null>(null)
  const [activeLiveDuelId, setActiveLiveDuelId] = useState<string | null>(null)
  const [inboxBusyId, setInboxBusyId] = useState<string | null>(null)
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

  const mySeat = isLiveConnected ? (liveRoom.seat ?? 0) : 0

  // Clear local try-on & duel when switching areas, and animate door entry on arrival
  useEffect(() => {
    setTryOnPreview(null)
    setTryOnError(null)
    setDuelOpponent(null)
    setActiveLiveDuelId(null)
    triggerDoorEntry(mySeat)
  }, [areaId, mySeat])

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

  const activePlayers: RoomMemberView[] = useMemo(() => {
    if (isLiveConnected && liveRoom.players.length > 0) {
      return liveRoom.players
    }
    return localRoom.players
  }, [isLiveConnected, liveRoom.players, localRoom.players])

  const handleToggleDnd = useCallback(async () => {
    const next = !dndEnabled
    setDndEnabled(next)
    if (isLiveConnected) {
      await setDnd(next).catch(() => {})
    }
  }, [dndEnabled, isLiveConnected])

  const handleAcceptDuelInvite = useCallback(
    async (invite: DuelInvite) => {
      setInboxBusyId(invite.id)
      try {
        await respondInvite(invite.id, true)
        const matchingMember = activePlayers.find((p) => p.uid === invite.from)
        setDuelOpponent(
          matchingMember ?? {
            uid: invite.from,
            seat: ((mySeat + 1) % 5) as RoomPlayer['seat'],
            displayName: invite.name,
            avatar: state.user.avatar,
            power: 0,
            placed: {},
            status: 'duel',
            online: true,
          },
        )
        setActiveLiveDuelId(invite.id)
      } catch {
        // Invite may have expired before acceptance
      } finally {
        setInboxBusyId(null)
      }
    },
    [activePlayers, mySeat, state.user.avatar],
  )

  const handleDeclineDuelInvite = useCallback(async (invite: DuelInvite) => {
    setInboxBusyId(invite.id)
    try {
      await respondInvite(invite.id, false)
    } catch {
      // Ignore already-expired invite
    } finally {
      setInboxBusyId(null)
    }
  }, [])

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

  const firstNeighbor = useMemo(
    () => activePlayers.find((p) => p.seat !== mySeat) ?? null,
    [activePlayers, mySeat],
  )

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
    [areaId, isLiveConnected],
  )

  const handleLiveReactionSend = useCallback(
    async (target: RoomMemberView, emoji: string) => {
      if (isLiveConnected && target.uid) {
        try {
          await sendReaction(target.uid, emoji)
          return
        } catch {
          // Fall through to local toast if RTDB fails
        }
      }
      appActions.sendReaction(areaId, target.seat, emoji)
    },
    [areaId, isLiveConnected],
  )

  const tryOnCompatibleSlots = useMemo(() => {
    if (!tryOnPreview) return []
    const matching = areaDef.slots.filter((s) =>
      s.accepts.includes(tryOnPreview.item.category),
    )
    return matching.length > 0 ? matching : areaDef.slots.slice(0, 4)
  }, [areaDef.slots, tryOnPreview])

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0b101b] text-slate-50">
      {/* Live 3D or Lite 2D Multi-Seat Room Canvas (T-31 ErrorBoundary + WebGL fallback) */}
      <div className="absolute inset-0" style={{ zIndex: 'var(--z-canvas)' }}>
        {shouldUseLiteScene ? (
          <LiteRoomScene
            areaId={areaId}
            areaDef={areaDef}
            seats={5}
            players={scenePlayers}
            activeSeat={mySeat}
            kidsMode={kids.kidsMode}
            highlightedItemId={highlightedItemId}
            recentlyPlacedItemId={recentlyPlacedItemId}
            onItemClick={(itemId) => setClicked3DItemId(itemId)}
            onKidsSpeak={(word) => accessibilityActions.speak(word, { force: true })}
            className="h-full w-full"
          />
        ) : (
          <AreaErrorBoundary
            label="3D Sahne"
            onFallbackToLite={() => lite.setPreference('lite')}
            fallback={
              <LiteRoomScene
                areaId={areaId}
                areaDef={areaDef}
                seats={5}
                players={scenePlayers}
                activeSeat={mySeat}
                kidsMode={kids.kidsMode}
                highlightedItemId={highlightedItemId}
                recentlyPlacedItemId={recentlyPlacedItemId}
                onItemClick={(itemId) => setClicked3DItemId(itemId)}
                onKidsSpeak={(word) => accessibilityActions.speak(word, { force: true })}
                className="h-full w-full"
              />
            }
          >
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
              onKidsSpeak={(word) => accessibilityActions.speak(word, { force: true })}
              className="h-full w-full"
            />
          </AreaErrorBoundary>
        )}
      </div>

      {/* TOP HUD BAR */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 flex flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:px-5 sm:pt-4"
        style={{ zIndex: 'var(--z-hud)' }}
      >
        {/* Left: Back + Area Name */}
        <div className="pointer-events-auto hud-glass flex items-center gap-2.5 rounded-full pl-2 pr-4 py-1.5">
          <button
            type="button"
            onClick={() => navigate('/map')}
            aria-label="Günün rotasına dön"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-100 hover:bg-white/20 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          </button>
          <div>
            <h1 className="text-xs font-bold leading-tight text-white sm:text-sm font-[var(--font-heading)]">
              {areaDef.name}
            </h1>
            <p className="text-[10px] text-slate-400 font-[var(--font-mono)]">
              {areaDef.timeOfDay} · Koltuk {focusedSeat + 1}/5
              {liveRoom.roomId ? ` · ${liveRoom.roomId}` : ''}
            </p>
          </div>
        </div>

        {/* Center: Economy & Power HUD Pills */}
        <div className="pointer-events-auto hud-glass flex items-center gap-3 rounded-full px-4 py-2 text-xs font-bold font-[var(--font-mono)] tabular-nums">
          {!isOnline && (
            <>
              <span className="inline-flex items-center gap-1 text-amber-300 font-[var(--font-body)] text-[11px]">
                <WifiOff className="h-3.5 w-3.5" strokeWidth={1.5} />
                Çevrimdışı
              </span>
              <span className="h-3.5 w-px bg-white/15" />
            </>
          )}
          <span className="flex items-center gap-1.5 text-amber-300" title="Coin">
            <Coins className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.5} />
            {coinBalance}
          </span>
          <span className="h-3.5 w-px bg-white/15" />
          <span className="flex items-center gap-1.5 text-cyan-200" title={areaDef.tokenName}>
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" strokeWidth={1.5} />
            {userArea.tokens}
            <span className="hidden md:inline font-[var(--font-body)] text-[11px] font-medium text-cyan-200/80">
              {areaDef.tokenName}
            </span>
          </span>
          <span className="h-3.5 w-px bg-white/15" />
          <span className="flex items-center gap-1.5 text-emerald-300" title="Alan Güç Skoru">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.5} />
            {userArea.power}
          </span>
          <span className="h-3.5 w-px bg-white/15" />
          <span className="flex items-center gap-1 text-orange-300" title="Günlük Seri">
            <Flame className="h-3.5 w-3.5 text-orange-400" strokeWidth={1.5} />
            {state.user.streak}
          </span>
        </div>

        {/* Right: Quick Action Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          {areaId === 'library' && (
            <button
              type="button"
              onClick={() => setExamOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30 cursor-pointer"
            >
              <GraduationCap className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="hidden sm:inline">{t('area.examCorner')}</span>
            </button>
          )}

          {!kids.kidsMode && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (isLiveConnected && duelCandidates.length > 0) {
                    setDuelLobbyOpen(true)
                  } else if (firstNeighbor) {
                    setActiveLiveDuelId(null)
                    setDuelOpponent(firstNeighbor)
                  } else {
                    setDuelLobbyOpen(true)
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/20 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-500/30 cursor-pointer"
              >
                <Swords className="h-3.5 w-3.5 text-amber-300" strokeWidth={1.5} />
                <span className="hidden md:inline">VS Düello</span>
                {isLiveConnected && duelCandidates.length > 0 && (
                  <span className="rounded-full bg-amber-400/25 px-1.5 py-0.2 text-[10px] font-mono text-amber-100">
                    {duelCandidates.length}
                  </span>
                )}
              </button>

              {isLiveConnected && (
                <button
                  type="button"
                  onClick={() => void handleToggleDnd()}
                  title={
                    dndEnabled
                      ? 'Rahatsız Etme açık — düello davetleri kapalı'
                      : 'Rahatsız Etme modunu aç'
                  }
                  aria-pressed={dndEnabled}
                  className={`hud-glass inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
                    dndEnabled
                      ? 'border border-rose-400/50 bg-rose-500/20 text-rose-200'
                      : 'text-slate-300 hover:bg-white/15'
                  }`}
                >
                  <BellOff className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => {
              triggerMentorAction('talk')
              setMentorOpen(true)
            }}
            className="hud-glass inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-white/15 cursor-pointer"
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-300" strokeWidth={1.5} />
            <span className="hidden sm:inline">{t('area.mentor')}</span>
          </button>

          <button
            type="button"
            onClick={() => setShopOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(79,70,229,0.4)] transition-colors hover:bg-indigo-500 cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{t('area.shop')}</span>
          </button>

          <button
            type="button"
            onClick={() => accessibilityActions.setPanelOpen(true)}
            aria-label={t('nav.settings')}
            title={t('nav.settings')}
            className="hud-glass flex h-9 w-9 items-center justify-center rounded-full text-indigo-200 hover:bg-white/15 cursor-pointer"
          >
            <Accessibility className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <Link
            to="/wardrobe"
            aria-label="Dolap"
            className="hud-glass hidden h-9 w-9 items-center justify-center rounded-full text-slate-200 hover:bg-white/15 sm:flex"
          >
            <Shirt className="h-4 w-4" strokeWidth={1.5} />
          </Link>

          <Link
            to="/leaderboard"
            aria-label="Liderlik Tablosu"
            className="hud-glass hidden h-9 w-9 items-center justify-center rounded-full text-slate-200 hover:bg-white/15 sm:flex"
          >
            <Trophy className="h-4 w-4" strokeWidth={1.5} />
          </Link>

          <button
            type="button"
            onClick={() => setTaskPanelOpen((prev) => !prev)}
            aria-label={taskPanelOpen ? 'Görev panelini gizle' : 'Görev panelini aç'}
            className="hud-glass flex h-9 w-9 items-center justify-center rounded-full text-slate-200 hover:bg-white/15 cursor-pointer"
          >
            {taskPanelOpen ? (
              <PanelRightClose className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <PanelRightOpen className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </header>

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
            <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" strokeWidth={1.5} />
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
          <div className="pointer-events-auto hud-glass-strong flex flex-wrap items-center gap-3 rounded-2xl border border-indigo-400/50 px-4 py-2.5 text-xs">
            <img
              src={`/models/thumbs/${tryOnPreview.item.areaId}/${tryOnPreview.item.id}.png`}
              alt={tryOnPreview.item.nameTr}
              className="h-9 w-9 rounded-lg border border-white/10 bg-[#0b101b] object-contain p-1"
            />
            <div>
              <p className="font-semibold text-white">
                Deneme Önizlemesi: <span className="capitalize">{tryOnPreview.item.nameTr}</span>
              </p>
              <p className="text-[11px] text-indigo-200">
                Sadece sende görünür · Slot:{' '}
                <span className="font-[var(--font-mono)]">{tryOnPreview.slotId}</span>
              </p>
              {tryOnError && <p className="text-[11px] text-rose-300">{tryOnError}</p>}
            </div>

            {tryOnCompatibleSlots.length > 1 && (
              <div className="flex items-center gap-1 border-l border-white/10 pl-2">
                {tryOnCompatibleSlots.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setTryOnPreview({ ...tryOnPreview, slotId: slot.id })}
                    className={`rounded-lg px-2 py-1 text-[10px] font-[var(--font-mono)] cursor-pointer ${
                      tryOnPreview.slotId === slot.id
                        ? 'bg-indigo-600 text-white'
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
                className="rounded-full bg-emerald-500 px-3.5 py-1.5 text-[11px] font-bold text-[#06281e] hover:bg-emerald-400 cursor-pointer"
              >
                Satın Al &amp; Yerleştir
              </button>
              <button
                type="button"
                onClick={() => {
                  setTryOnPreview(null)
                  setTryOnError(null)
                }}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Vazgeç</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RIGHT FLOATING TASK PANEL (T-05 + T-31 ErrorBoundary) — hidden while VS Duel is active */}
      {taskPanelOpen && !duelOpponent && !activeLiveDuelId && (
        <div
          className="fixed right-3 top-16 w-[min(23rem,calc(100vw-1.5rem))] sm:right-5 sm:top-20"
          style={{ zIndex: 'var(--z-panel)' }}
        >
          <AreaErrorBoundary label="Görev Paneli">
            <TaskPanel
              areaDef={areaDef}
              userArea={userArea}
              clicked3DItemId={clicked3DItemId}
              preferEasy={preferEasy}
              onHighlightItem={setHighlightedItemId}
              onRewardEarned={handleRewardEarned}
              onCompleteTask={useLiveProgress ? handleCompleteTask : undefined}
              onRecordError={handleRecordError}
              onStatusChange={handleTaskStatusChange}
              onOpenShop={() => setShopOpen(true)}
            />
          </AreaErrorBoundary>
        </div>
      )}

      {/* INCOMING DUEL INBOX BANNER (T-30 — useDuelInbox) */}
      {!kids.kidsMode && !activeLiveDuelId && duelInbox.length > 0 && (
        <div
          className="pointer-events-none fixed inset-x-0 top-16 flex flex-col items-center gap-2 px-3 sm:top-20"
          style={{ zIndex: 'var(--z-modal)' }}
        >
          {duelInbox.slice(0, 2).map((invite) => (
            <div
              key={invite.id}
              className="pointer-events-auto hud-glass-strong flex flex-wrap items-center gap-3 rounded-2xl border border-amber-400/50 px-4 py-2.5 text-xs text-white shadow-2xl"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/20 text-amber-300">
                <DoorOpen className="h-4 w-4" strokeWidth={1.5} />
              </span>
              <div>
                <p className="font-bold text-white">
                  {invite.name} kapını çalıyor!
                </p>
                <p className="text-[11px] text-amber-200/90">
                  {invite.mode === 'chat' ? 'Rol Kartı Pratiği' : '5 Turluk Hızlı VS Düello'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={inboxBusyId === invite.id}
                  onClick={() => void handleAcceptDuelInvite(invite)}
                  className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                >
                  Kabul Et
                </button>
                <button
                  type="button"
                  disabled={inboxBusyId === invite.id}
                  onClick={() => void handleDeclineDuelInvite(invite)}
                  className="rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/15 disabled:opacity-50 cursor-pointer"
                >
                  Reddet
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* VISITING CROSS-AREA DUEL GUESTS PILL (useDuelGuests) */}
      {duelGuests.length > 0 && (
        <div
          className="fixed left-3 top-16 sm:left-5 sm:top-20"
          style={{ zIndex: 'var(--z-hud)' }}
        >
          <div className="hud-glass inline-flex items-center gap-2 rounded-full border border-violet-400/40 px-3 py-1.5 text-[11px] text-violet-100">
            <Swords className="h-3.5 w-3.5 text-violet-300" strokeWidth={1.5} />
            <span>
              Misafir Düellocu: {duelGuests.map((g) => g.displayName).join(', ')}
            </span>
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT SOCIAL PANEL (T-08 + Live RTDB) */}
      <div
        className="fixed bottom-4 left-3 sm:left-5"
        style={{ zIndex: 'var(--z-panel)' }}
      >
        <RoomSocialPanel
          areaId={areaId}
          focusedSeat={focusedSeat}
          mySeat={mySeat}
          players={activePlayers}
          liveRoomId={isLiveConnected ? liveRoom.roomId : undefined}
          inviteRoomCode={inviteRoomCode}
          onChangeInviteCode={setInviteRoomCode}
          liveChat={liveChat}
          liveReactions={liveReactions}
          onSendChat={handleLiveChatSend}
          onSendReaction={handleLiveReactionSend}
          onSelectSeat={(seat) => {
            setCameraMode(seat === mySeat ? '3P' : 'room')
            focusSeat(seat)
          }}
          onCompareNeighbor={(neighbor) => setCompareNeighbor(neighbor)}
          onChallengeNeighbor={
            kids.kidsMode ? undefined : (neighbor) => setDuelOpponent(neighbor)
          }
        />
      </div>

      {/* BOTTOM-CENTER CAMERA MODE & SEAT SWITCHER (T-04) */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 flex justify-center px-4"
        style={{ zIndex: 'var(--z-hud)' }}
      >
        <div className="pointer-events-auto hud-glass flex items-center gap-1.5 rounded-full p-1.5">
          <button
            type="button"
            onClick={() => {
              setCameraMode('room')
              stepSeat(-1)
            }}
            aria-label="Önceki koltuk"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-200 hover:bg-white/12 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>

          {CAMERA_MODES.map(({ id, label, icon: Icon }) => {
            const active = mode === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setCameraMode(id)
                  if (id !== 'room') focusSeat(mySeat)
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span className="hidden sm:inline">{label}</span>
              </button>
            )
          })}

          <button
            type="button"
            onClick={() => {
              setCameraMode('room')
              stepSeat(1)
            }}
            aria-label="Sonraki koltuk"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-200 hover:bg-white/12 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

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
          className="fixed inset-0 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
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
                const coin = Math.max(15, Math.round(scorePct * 0.4))
                const areaToken = Math.max(4, Math.round(scorePct * 0.12))
                const applied = appActions.awardTaskReward(areaId, { coin, areaToken })
                handleRewardEarned(applied)
              }}
            />
          </div>
        </div>
      )}

      {/* DUEL LOBBY MODAL (T-30 — usePlayersInArea across same & all areas) */}
      {!kids.kidsMode && duelLobbyOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          style={{ zIndex: 'var(--z-modal)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Düello Lobisi"
          onClick={() => setDuelLobbyOpen(false)}
        >
          <div
            className="hud-glass-strong w-full max-w-md rounded-3xl border border-amber-400/35 p-5 text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Swords className="h-4 w-4 text-amber-300" strokeWidth={1.5} />
                <h3 className="text-sm font-bold text-white font-[var(--font-heading)]">
                  Düello Lobisi · Müsait Oyuncular
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDuelLobbyOpen(false)}
                aria-label="Lobiyi kapat"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-300 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>

            {duelCandidates.length > 0 ? (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {duelCandidates.map((cand) => (
                  <div
                    key={cand.uid}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">
                        {cand.displayName}{' '}
                        {cand.level ? (
                          <span className="ml-1 rounded bg-indigo-500/25 px-1.5 py-0.5 text-[10px] font-mono text-indigo-200">
                            {cand.level}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {getAreaById(cand.areaId).name}
                        {cand.areaId !== areaId ? ' · Farklı Alan' : ' · Bu Alan'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!cand.invitable}
                      onClick={() => handleChallengeCandidate(cand)}
                      className="rounded-full bg-amber-500/20 border border-amber-400/45 px-3 py-1.5 text-[11px] font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-40 cursor-pointer"
                    >
                      {cand.invitable ? 'Kapıyı Çal' : 'Meşgul'}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3 py-4 text-center text-xs text-slate-300">
                <p>Şu an açık odalarda müsait canlı oyuncu görünmüyor.</p>
                {firstNeighbor && (
                  <button
                    type="button"
                    onClick={() => {
                      setDuelLobbyOpen(false)
                      setActiveLiveDuelId(null)
                      setDuelOpponent(firstNeighbor)
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                  >
                    <Swords className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{firstNeighbor.displayName} ile Pratik Düello Başlat</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VS DUEL PANEL (Sprint 4/5 T-17/T-30 — live multiplayer + demo fallback, hidden in Kids Mode) */}
      {!kids.kidsMode && (duelOpponent || activeLiveDuelId) && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-20 flex justify-center px-3"
          style={{ zIndex: 'var(--z-panel)' }}
        >
          <AreaErrorBoundary label="VS Düello Paneli">
            <DuelPanel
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
              onFinishReward={(coin, areaToken) => {
                if (activeLiveDuelId || (isLiveConnected && duelOpponent?.uid)) {
                  // Live settleDuel already committed rewards in Firestore; only trigger visual coin burst!
                  handleRewardEarned({ coin, areaToken })
                } else {
                  const applied = appActions.awardTaskReward(areaId, { coin, areaToken })
                  handleRewardEarned(applied)
                }
              }}
              onClose={() => {
                setDuelOpponent(null)
                setActiveLiveDuelId(null)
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
