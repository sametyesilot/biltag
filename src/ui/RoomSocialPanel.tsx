import { useMemo, useState } from 'react'
import { Heart, MessageCircle, Scale, Send, Users } from 'lucide-react'
import type { AreaId, ChatMessage, Reaction, RoomPlayer } from '@/types'
import { appActions, useAppStore } from './appStore'

export type RoomMemberView = RoomPlayer & { uid?: string }

interface RoomSocialPanelProps {
  areaId: AreaId
  focusedSeat: number
  mySeat?: number
  players?: RoomMemberView[]
  liveRoomId?: string
  liveChat?: (ChatMessage & { id: string })[]
  liveReactions?: (Reaction & { id: string })[]
  onSendChat?: (text: string) => Promise<{ ok: boolean; error?: string }>
  onSendReaction?: (target: RoomMemberView, emoji: string) => Promise<void> | void
  onSelectSeat: (seat: number) => void
  onCompareNeighbor: (neighbor: RoomPlayer) => void
}

const QUICK_EMOJIS = ['👏', '🔥', '⭐', '💪', '🎉'] as const

export function RoomSocialPanel({
  areaId,
  focusedSeat,
  mySeat = 0,
  players: externalPlayers,
  liveRoomId,
  liveChat,
  liveReactions,
  onSendChat,
  onSendReaction,
  onSelectSeat,
  onCompareNeighbor,
}: RoomSocialPanelProps) {
  const state = useAppStore()
  const localRoom = state.rooms[areaId]
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'chat' | 'room'>('room')
  const [input, setInput] = useState('')
  const [chatError, setChatError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const players: RoomMemberView[] =
    externalPlayers && externalPlayers.length > 0 ? externalPlayers : localRoom.players
  const chatFeed = liveRoomId ? (liveChat ?? []) : localRoom.chat
  const reactionFeed = liveRoomId ? (liveReactions ?? []) : localRoom.reactions

  const nameByUid = useMemo(() => {
    const map = new Map<string, string>()
    for (const p of players) {
      if (p.uid) map.set(p.uid, p.displayName)
    }
    return map
  }, [players])

  const focusedPlayer = players.find((p) => p.seat === focusedSeat) ?? null
  const isNeighbor = Boolean(focusedPlayer && focusedPlayer.seat !== mySeat)
  const likedFocused = localRoom.likedSeats.includes(focusedSeat)
  const lastReaction = reactionFeed[reactionFeed.length - 1]

  const sortedPlayers = [...players].sort((a, b) => b.power - a.power)

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault()
    if (sending) return
    setSending(true)
    try {
      const res = onSendChat
        ? await onSendChat(input)
        : appActions.sendChatMessage(areaId, input)
      if (!res.ok) {
        setChatError(res.error ?? 'Gönderilemedi')
        return
      }
      setChatError(null)
      setInput('')
    } finally {
      setSending(false)
    }
  }

  function handleReaction(target: RoomMemberView, emoji: string) {
    if (onSendReaction) {
      void onSendReaction(target, emoji)
    } else {
      appActions.sendReaction(areaId, target.seat, emoji)
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      {/* Live Reaction Pill */}
      {lastReaction && (
        <div className="hud-glass rounded-full px-3 py-1 text-[11px] text-slate-200">
          <span className="mr-1">{lastReaction.emoji}</span>
          <strong>{nameByUid.get(lastReaction.from) ?? lastReaction.from}</strong> →{' '}
          {nameByUid.get(lastReaction.to) ?? lastReaction.to}
        </div>
      )}

      {/* Focused Neighbor Quick Bar */}
      {isNeighbor && focusedPlayer && (
        <div className="hud-glass-strong flex flex-wrap items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs">
          <div className="mr-1">
            <p className="font-semibold text-white font-[var(--font-heading)]">
              {focusedPlayer.displayName}
            </p>
            <p className="text-[10px] text-emerald-300 font-[var(--font-mono)]">
              Güç: {focusedPlayer.power} ·{' '}
              {focusedPlayer.status === 'solving' ? 'Görev çözüyor' : 'Çevrimiçi'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => appActions.toggleLikeSeat(areaId, focusedPlayer.seat)}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
              likedFocused
                ? 'border-rose-400/50 bg-rose-500/25 text-rose-200'
                : 'border-white/12 bg-white/[0.06] text-slate-200 hover:bg-white/12'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${likedFocused ? 'fill-rose-400 text-rose-400' : ''}`}
              strokeWidth={1.5}
            />
            <span className="font-[var(--font-mono)]">
              {localRoom.likes[focusedPlayer.seat] ?? 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onCompareNeighbor(focusedPlayer)}
            className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500 cursor-pointer"
          >
            <Scale className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Kıyasla</span>
          </button>

          <div className="flex items-center gap-1 border-l border-white/10 pl-2">
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleReaction(focusedPlayer, emoji)}
                aria-label={`${emoji} tepkisi gönder`}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06] text-sm transition-transform hover:scale-110 hover:bg-white/15 cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Chat + 5-Player Mini Ranking Panel */}
      {open ? (
        <div className="hud-glass-strong flex w-80 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl text-slate-100">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setTab('room')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer ${
                  tab === 'room' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-white/8'
                }`}
              >
                <Users className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Oda ({players.length}/5)</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('chat')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer ${
                  tab === 'chat' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-white/8'
                }`}
              >
                <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Sohbet ({chatFeed.length})</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-2 text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Gizle
            </button>
          </div>

          {tab === 'room' ? (
            <div className="flex flex-col gap-1.5 p-3">
              {liveRoomId && (
                <p className="px-1 text-[10px] font-[var(--font-mono)] text-emerald-300">
                  Canlı Sunucu: {liveRoomId}
                </p>
              )}
              {sortedPlayers.map((player, idx) => {
                const isFocused = player.seat === focusedSeat
                const isSelf = player.seat === mySeat
                return (
                  <div
                    key={player.uid ?? player.seat}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors ${
                      isFocused
                        ? 'border-indigo-400/55 bg-indigo-500/18'
                        : 'border-white/8 bg-white/[0.03] hover:bg-white/[0.07]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSeat(player.seat)}
                      className="flex flex-1 items-center gap-2 text-left cursor-pointer"
                    >
                      <span className="font-[var(--font-mono)] text-[11px] text-slate-400">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="font-semibold text-white">
                          {player.displayName}{' '}
                          {isSelf && <span className="text-indigo-300">(Sen)</span>}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Koltuk {player.seat + 1} ·{' '}
                          {player.status === 'solving' ? 'Çözüyor' : 'Hazır'}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="font-[var(--font-mono)] font-bold text-emerald-300">
                        {player.power}
                      </span>
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => onCompareNeighbor(player)}
                          aria-label={`${player.displayName} ile kıyasla`}
                          className="rounded-lg border border-white/12 bg-white/[0.06] p-1 text-indigo-200 hover:bg-indigo-600 hover:text-white cursor-pointer"
                        >
                          <Scale className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="flex max-h-44 flex-col gap-2 overflow-y-auto p-3 text-xs">
                {chatFeed.length === 0 ? (
                  <p className="py-4 text-center text-slate-400">
                    Henüz mesaj yok. İlk merhabayı sen yaz!
                  </p>
                ) : (
                  chatFeed.map((msg, idx) => (
                    <div key={`${msg.ts}-${idx}`} className="rounded-xl bg-white/[0.05] px-3 py-2">
                      <span className="font-semibold text-indigo-300">
                        {nameByUid.get(msg.uid) ?? msg.uid}:{' '}
                      </span>
                      <span className="text-slate-200">{msg.text}</span>
                    </div>
                  ))
                )}
              </div>
              {chatError && <p className="px-3 pb-1 text-[11px] text-rose-300">{chatError}</p>}
              <form
                onSubmit={(e) => void handleSendChat(e)}
                className="flex items-center gap-1.5 border-t border-white/10 p-2.5"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={sending}
                  placeholder="Odaya mesaj yaz..."
                  className="flex-1 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label="Mesaj gönder"
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-40 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </form>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="hud-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-white/12 cursor-pointer"
        >
          <span
            className={`h-2 w-2 rounded-full ${liveRoomId ? 'bg-emerald-400' : 'bg-indigo-400'}`}
          />
          <Users className="h-3.5 w-3.5 text-emerald-300" strokeWidth={1.5} />
          <span>
            Oda ({players.length}/5){liveRoomId ? ' · Canlı' : ''} &amp; Sohbet
          </span>
        </button>
      )}
    </div>
  )
}
