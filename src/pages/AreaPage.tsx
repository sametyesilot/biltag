import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Camera,
  ChevronLeft,
  ChevronRight,
  Coins,
  Eye,
  Flame,
  PanelRightClose,
  PanelRightOpen,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react'
import type { AreaId, Reward, RoomPlayer } from '@/types'
import { RoomScene, useCameraMode } from '@/three'
import type { CameraMode } from '@/three'
import { getAreaById, isValidAreaId } from '@/ui/contentLoader'
import { useAppStore } from '@/ui/appStore'
import { TaskPanel } from '@/ui/TaskPanel'
import { ShopDrawer } from '@/ui/ShopDrawer'
import { RoomSocialPanel } from '@/ui/RoomSocialPanel'
import { CompareModal } from '@/ui/CompareModal'
import { CoinFlyAnimation } from '@/ui/CoinFlyAnimation'
import type { CoinBurstEvent } from '@/ui/CoinFlyAnimation'

const CAMERA_MODES: { id: CameraMode; label: string; icon: typeof Eye }[] = [
  { id: '1P', label: '1P Masa', icon: Eye },
  { id: '3P', label: '3P Avatar', icon: Camera },
  { id: 'room', label: 'Oda (5)', icon: Users },
]

export function AreaPage() {
  const { areaId: rawAreaId } = useParams()
  const navigate = useNavigate()
  const areaId: AreaId = isValidAreaId(rawAreaId) ? rawAreaId : 'room'
  const areaDef = useMemo(() => getAreaById(areaId), [areaId])

  const state = useAppStore()
  const userArea = state.areas[areaId]
  const room = state.rooms[areaId]

  const { mode, focusedSeat, setCameraMode, focusSeat, stepSeat } = useCameraMode()

  const [taskPanelOpen, setTaskPanelOpen] = useState(true)
  const [shopOpen, setShopOpen] = useState(false)
  const [compareNeighbor, setCompareNeighbor] = useState<RoomPlayer | null>(null)
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null)
  const [clicked3DItemId, setClicked3DItemId] = useState<string | null>(null)
  const [recentlyPlacedItemId, setRecentlyPlacedItemId] = useState<string | null>(null)
  const [coinBurst, setCoinBurst] = useState<CoinBurstEvent | null>(null)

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

  const selfPlayer =
    room.players.find((p) => p.seat === 0) ?? {
      seat: 0 as const,
      displayName: state.user.displayName,
      avatar: state.user.avatar,
      power: userArea.power,
      placed: userArea.placed,
      status: 'idle' as const,
      online: true,
    }

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0b101b] text-slate-50">
      {/* Live 3D Multi-Seat Room Canvas */}
      <div className="absolute inset-0" style={{ zIndex: 'var(--z-canvas)' }}>
        <RoomScene
          areaId={areaId}
          areaDef={areaDef}
          seats={5}
          players={room.players}
          activeSeat={0}
          highlightedItemId={highlightedItemId}
          recentlyPlacedItemId={recentlyPlacedItemId}
          onItemClick={(itemId) => setClicked3DItemId(itemId)}
          className="h-full w-full"
        />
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
            <h1 className="text-xs font-bold text-white sm:text-sm font-[var(--font-heading)] leading-tight">
              {areaDef.name}
            </h1>
            <p className="text-[10px] text-slate-400 font-[var(--font-mono)]">
              {areaDef.timeOfDay} · Koltuk {focusedSeat + 1}/5
            </p>
          </div>
        </div>

        {/* Center: Economy & Power HUD Pills */}
        <div className="pointer-events-auto hud-glass flex items-center gap-3 rounded-full px-4 py-2 text-xs font-bold font-[var(--font-mono)] tabular-nums">
          <span className="flex items-center gap-1.5 text-amber-300" title="Coin">
            <Coins className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.5} />
            {state.user.coin}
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
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShopOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(79,70,229,0.4)] transition-colors hover:bg-indigo-500 cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Mağaza</span>
          </button>

          <Link
            to="/wardrobe"
            aria-label="Dolap"
            className="hud-glass hidden sm:flex h-9 w-9 items-center justify-center rounded-full text-slate-200 hover:bg-white/15"
          >
            <Shirt className="h-4 w-4" strokeWidth={1.5} />
          </Link>

          <Link
            to="/leaderboard"
            aria-label="Liderlik Tablosu"
            className="hud-glass hidden sm:flex h-9 w-9 items-center justify-center rounded-full text-slate-200 hover:bg-white/15"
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

      {/* RIGHT FLOATING TASK PANEL (T-05) */}
      {taskPanelOpen && (
        <div
          className="fixed right-3 top-16 sm:right-5 sm:top-20 w-[min(23rem,calc(100vw-1.5rem))]"
          style={{ zIndex: 'var(--z-panel)' }}
        >
          <TaskPanel
            areaDef={areaDef}
            clicked3DItemId={clicked3DItemId}
            onHighlightItem={setHighlightedItemId}
            onRewardEarned={handleRewardEarned}
            onOpenShop={() => setShopOpen(true)}
          />
        </div>
      )}

      {/* BOTTOM-LEFT SOCIAL PANEL (T-08) */}
      <div
        className="fixed bottom-4 left-3 sm:left-5"
        style={{ zIndex: 'var(--z-panel)' }}
      >
        <RoomSocialPanel
          areaId={areaId}
          focusedSeat={focusedSeat}
          onSelectSeat={(seat) => {
            setCameraMode(seat === 0 ? '3P' : 'room')
            focusSeat(seat)
          }}
          onCompareNeighbor={(neighbor) => setCompareNeighbor(neighbor)}
        />
      </div>

      {/* BOTTOM-CENTER CAMERA MODE & SEAT SWITCHER (T-04) */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 flex justify-center px-4"
        style={{ zIndex: 'var(--z-hud)' }}
      >
        <div className="pointer-events-auto hud-glass flex items-center gap-1.5 rounded-full p-1.5">
          {/* ← Seat */}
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

          {/* 1P / 3P / Oda */}
          {CAMERA_MODES.map(({ id, label, icon: Icon }) => {
            const active = mode === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setCameraMode(id)
                  if (id !== 'room') focusSeat(0)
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

          {/* → Seat */}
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

      {/* SHOP MODAL (T-06) */}
      <ShopDrawer
        open={shopOpen}
        areaDef={areaDef}
        onClose={() => setShopOpen(false)}
        onItemPlaced={handleItemPlaced}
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
    </div>
  )
}
