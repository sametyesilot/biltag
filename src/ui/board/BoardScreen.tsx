import { useCallback, useEffect, useRef, useState } from 'react'
import { Languages, Mic, MicOff, Send, Subtitles, X } from 'lucide-react'
import { boardReply, type BoardTurn } from '@/ai/board'
import type { UserLevel } from '@/types'
import { canListen, listenOnce } from '../speechInput'
import { speak, stopSpeaking } from './speak'

type Phase = 'starting' | 'speaking' | 'listening' | 'thinking' | 'idle' | 'error'

const PHASE_TR: Record<Phase, string> = {
  starting: 'Hazırlanıyor',
  speaking: 'Konuşuyor',
  listening: 'Seni dinliyor',
  thinking: 'Düşünüyor',
  idle: 'Sıra sende',
  error: 'Bağlantı yok',
}

interface Props {
  level: UserLevel
  onClose: () => void
}

/** Akıllı tahtadaki sesli sohbet: avatar konuşur, öğrenci mikrofonla cevap verir. */
export function BoardScreen({ level, onClose }: Props) {
  const [turns, setTurns] = useState<BoardTurn[]>([])
  const [phase, setPhase] = useState<Phase>('starting')
  const [error, setError] = useState<string | null>(null)
  const [live, setLive] = useState(canListen())
  const [showText, setShowText] = useState(true)
  const [trOn, setTrOn] = useState(false)
  const [typed, setTyped] = useState('')
  const listener = useRef<{ abort: () => void } | null>(null)
  const alive = useRef(true)
  const liveRef = useRef(live)
  liveRef.current = live

  const listen = useCallback(() => {
    listener.current?.abort()
    setPhase('listening')
    listener.current = listenOnce({
      onHeard: (guesses) => void answer(guesses[0]),
      onError: (msg) => {
        if (!alive.current) return
        setError(msg)
        setPhase('idle')
      },
      onEnd: () => {
        listener.current = null
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const say = useCallback(
    async (turn: BoardTurn) => {
      setPhase('speaking')
      await speak(turn.en)
      if (!alive.current) return
      if (liveRef.current && canListen()) listen()
      else setPhase('idle')
    },
    [listen],
  )

  const reply = useCallback(
    async (history: BoardTurn[]) => {
      setPhase('thinking')
      setError(null)
      try {
        const turn = await boardReply(level, history)
        if (!alive.current) return
        setTurns([...history, turn])
        await say(turn)
      } catch {
        if (!alive.current) return
        setError('Avatara şu an ulaşılamıyor. Biraz sonra tekrar dene.')
        setPhase('error')
      }
    },
    [level, say],
  )

  const answer = useCallback(
    async (text: string) => {
      const clean = text.trim()
      if (!clean) return
      const next = [...turnsRef.current, { role: 'user' as const, en: clean }]
      setTurns(next)
      await reply(next)
    },
    [reply],
  )
  const turnsRef = useRef(turns)
  turnsRef.current = turns

  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const replyRef = useRef(reply)
  replyRef.current = reply

  useEffect(() => {
    alive.current = true
    const t = setTimeout(() => void replyRef.current([]), 450)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    window.addEventListener('keydown', esc)
    return () => {
      alive.current = false
      clearTimeout(t)
      window.removeEventListener('keydown', esc)
      listener.current?.abort()
      stopSpeaking()
    }
  }, [])

  const toggleLive = () => {
    const on = !live
    setLive(on)
    if (!on) {
      listener.current?.abort()
      if (phase === 'listening') setPhase('idle')
    } else if (phase === 'idle') listen()
  }

  const lastAvatar = [...turns].reverse().find((t) => t.role === 'avatar')
  const lastUser = turns.at(-1)?.role === 'user' ? turns.at(-1) : undefined
  const busy = phase === 'thinking' || phase === 'speaking' || phase === 'starting'

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 flex flex-col items-center gap-2 px-3 pb-3 text-white" style={{ zIndex: 'var(--z-modal, 60)' }}>
      {/* altyazı */}
      <div className="flex w-full max-w-3xl flex-col items-center gap-1.5 text-center" aria-live="polite">
        {lastUser && <p className="rounded-lg bg-black/45 px-3 py-1 text-[15px] text-white/80">Sen: {lastUser.en}</p>}
        {showText && lastAvatar && (
          <p className="rounded-xl bg-black/70 px-5 py-2 text-[20px] font-medium leading-snug shadow-lg backdrop-blur-sm">{lastAvatar.en}</p>
        )}
        {showText && trOn && lastAvatar?.tr && (
          <p className="rounded-lg bg-black/55 px-4 py-1.5 text-[17px] italic text-[#bfe9de]">{lastAvatar.tr}</p>
        )}
        {phase === 'thinking' && <p className="rounded-lg bg-black/45 px-3 py-1 text-[15px] text-white/75">Mia düşünüyor…</p>}
        {error && <p className="rounded-lg bg-black/60 px-3 py-1 text-[15px] text-[#ffaba3]">{error}</p>}
      </div>

      {/* kontroller */}
      <div className="pointer-events-auto flex w-full max-w-4xl flex-wrap items-center gap-1.5 rounded-3xl bg-black/60 p-1.5 md:flex-nowrap md:rounded-full shadow-lg backdrop-blur">
        <span className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] ${phase === 'listening' ? 'bg-[#2fa37a]' : 'bg-white/10'}`}>Mia · {level} · {PHASE_TR[phase]}</span>
        {canListen() && (
          <>
            <button
              type="button"
              onClick={() => (phase === 'listening' ? listener.current?.abort() : listen())}
              disabled={busy}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-[14px] font-semibold disabled:opacity-40 ${
                phase === 'listening' ? 'bg-[#e5484d]' : 'bg-white text-[#16223a]'
              }`}
            >
              {phase === 'listening' ? <MicOff className="size-4" /> : <Mic className="size-4" />}
              {phase === 'listening' ? 'Durdur' : 'Konuş'}
            </button>
            <button
              type="button"
              onClick={toggleLive}
              aria-pressed={live}
              title="Açıkken Mia konuşmayı bitirince seni kendiliğinden dinler"
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] ${live ? 'bg-[#2fa37a]' : 'bg-white/10'}`}
            >
              Canlı {live ? 'açık' : 'kapalı'}
            </button>
          </>
        )}
        <button type="button" onClick={() => setTrOn((v) => !v)} aria-pressed={trOn} className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] ${trOn ? 'bg-white/25' : 'bg-white/10'}`}>
          <Languages className="size-4" /> Türkçe
        </button>
        <button type="button" onClick={() => setShowText((v) => !v)} aria-pressed={showText} className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] ${showText ? 'bg-white/25' : 'bg-white/10'}`}>
          <Subtitles className="size-4" /> Yazı
        </button>
        <form
          className="flex min-w-48 flex-1 gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            const text = typed
            setTyped('')
            void answer(text)
          }}
        >
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="İstersen İngilizce yaz"
            aria-label="Cevabını yaz"
            className="h-9 min-w-0 flex-1 rounded-full border border-white/15 bg-white/10 px-3 text-[14px] placeholder:text-white/50"
          />
          <button type="submit" disabled={!typed.trim() || phase === 'thinking'} aria-label="Gönder" className="rounded-full bg-white/15 px-3 disabled:opacity-40">
            <Send className="size-4" />
          </button>
        </form>
        <button type="button" onClick={onClose} aria-label="Tahtadan ayrıl" title="Tahtadan ayrıl (Esc)" className="shrink-0 rounded-full p-2 hover:bg-white/15">
          <X className="size-5" />
        </button>
      </div>
    </div>
  )
}
