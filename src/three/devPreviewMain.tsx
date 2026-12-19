import '../index.css'
import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { AreaId, RoomPlayer } from '@/types'
import {
  AreaScene,
  AvatarPreview,
  RoomScene,
  focusSeat,
  setCameraMode,
  useCameraMode,
} from './index.ts'

const INITIAL_PLAYERS: RoomPlayer[] = [
  {
    seat: 0,
    displayName: 'Samet',
    avatar: {
      hair: 'hair-curly',
      outfitIds: ['top-hoodie', 'bottom-jeans', 'shoes-sneakers', 'acc-headphones'],
    },
    power: 45,
    placed: {
      'desk-center': 'monitor-27',
      'desk-front': 'mouse-keyboard',
      'desk-left': 'desk-lamp',
      chair: 'gaming-chair',
      'wall-back': 'poster',
      'floor-left': 'monstera',
    },
    status: 'solving',
    online: true,
  },
  {
    seat: 2,
    displayName: 'Yunus',
    avatar: {
      hair: 'hair-short',
      outfitIds: ['top-leather-jacket', 'bottom-cargo', 'shoes-gold-sneakers', 'acc-crown'],
    },
    power: 80,
    placed: {
      'desk-center': 'laptop',
      'desk-right': 'succulent',
    },
    status: 'idle',
    online: true,
  },
]

function DevPreview() {
  const [view, setView] = useState<'room-multi' | 'area-pizzeria' | 'area-library' | 'avatar'>('room-multi')
  const [players, setPlayers] = useState<RoomPlayer[]>(INITIAL_PLAYERS)
  const [clicked, setClicked] = useState<string>('none')
  const [duelOn, setDuelOn] = useState(false)
  const [hovered, setHovered] = useState<string>('none')
  const { mode, focusedSeat } = useCameraMode()

  const addPlantToSeat0 = () => {
    setPlayers((prev) =>
      prev.map((p) =>
        p.seat === 0
          ? { ...p, placed: { ...p.placed, 'desk-right': 'succulent' } }
          : p,
      ),
    )
  }

  return (
    <div className="relative h-screen w-screen bg-slate-950 text-white">
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 rounded-xl bg-slate-900/90 p-2.5 text-xs ring-1 ring-white/15">
        <button id="duel-toggle" onClick={() => setDuelOn((v) => !v)} className="rounded bg-amber-500 px-3 py-1 text-sm text-black">
          Düello {duelOn ? 'bitir' : 'başlat'} (koltuk 2 → 0)
        </button>
        <button
          data-testid="view-room-multi"
          onClick={() => setView('room-multi')}
          className="rounded bg-indigo-600 px-2.5 py-1 font-medium"
        >
          Room (5 seats)
        </button>
        <button
          data-testid="view-pizzeria"
          onClick={() => setView('area-pizzeria')}
          className="rounded bg-slate-700 px-2.5 py-1 font-medium"
        >
          Pizzeria
        </button>
        <button
          data-testid="view-library"
          onClick={() => setView('area-library')}
          className="rounded bg-slate-700 px-2.5 py-1 font-medium"
        >
          Library
        </button>
        <button
          data-testid="view-avatar"
          onClick={() => setView('avatar')}
          className="rounded bg-slate-700 px-2.5 py-1 font-medium"
        >
          Avatar
        </button>

        <span className="mx-1 text-slate-500">|</span>

        {(['1P', '3P', 'room'] as const).map((m) => (
          <button
            key={m}
            data-testid={`cam-${m}`}
            onClick={() => setCameraMode(m)}
            className={`rounded px-2 py-1 font-medium ${mode === m ? 'bg-emerald-600' : 'bg-slate-800'}`}
          >
            {m}
          </button>
        ))}

        <span className="mx-1 text-slate-500">|</span>

        {[0, 1, 2, 3, 4].map((i) => (
          <button
            key={i}
            data-testid={`seat-${i}`}
            onClick={() => {
              setCameraMode('room')
              focusSeat(i)
            }}
            className={`rounded px-2 py-1 ${focusedSeat === i ? 'bg-amber-600' : 'bg-slate-800'}`}
          >
            S{i}
          </button>
        ))}

        <button
          data-testid="place-item"
          onClick={addPlantToSeat0}
          className="rounded bg-pink-600 px-2.5 py-1 font-medium"
        >
          +Place Item
        </button>

        <span data-testid="status-bar" className="ml-2 text-slate-300">
          mode={mode} seat={focusedSeat} clicked={clicked} hovered={hovered}
        </span>
      </div>

      {view === 'room-multi' && (
        <RoomScene
          areaId="room"
          players={players}
          activeSeat={0}
          duel={duelOn ? { active: true, hostSeat: 0, opponentSeat: 2, hostName: 'Samet', guestName: 'Yunus', hostScore: 0, guestScore: 0, winner: null } : undefined}
          onItemClick={(id) => setClicked(id)}
          onItemHover={(id) => setHovered(id ?? 'none')}
        />
      )}

      {view === 'area-pizzeria' && (
        <AreaScene
          areaId={'pizzeria' as AreaId}
          placed={{
            'table-cloth': 'checkered-cloth',
            'table-center': 'margherita-pizza',
            'seat-front': 'pizzeria-chair',
            ceiling: 'pendant-lamp',
          }}
          onItemClick={(id) => setClicked(id)}
          onItemHover={(id) => setHovered(id ?? 'none')}
        />
      )}

      {view === 'area-library' && (
        <AreaScene
          areaId={'library' as AreaId}
          placed={{
            'table-left': 'reading-lamp',
            'table-center': 'open-book',
            'floor-right': 'globe',
          }}
          onItemClick={(id) => setClicked(id)}
          onItemHover={(id) => setHovered(id ?? 'none')}
        />
      )}

      {view === 'avatar' && (
        <AvatarPreview
          className="h-full w-full"
          avatar={{
            hair: 'hair-curly',
            outfitIds: ['top-leather-jacket', 'bottom-cargo', 'shoes-gold-sneakers', 'acc-headphones', 'acc-crown'],
          }}
          status="solving"
        />
      )}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DevPreview />
  </StrictMode>,
)
