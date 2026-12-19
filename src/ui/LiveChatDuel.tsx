import { useEffect, useRef, useState } from 'react'
import { CHAT_MIN_MS, finishDuel, serverNow } from '@/multiplayer/duel'
import { CHAT_MAX_LEN, CHAT_TURNS, chatScores, sendChatLine, speakerAt, useDuelChat } from '@/multiplayer/duelChat'
import type { DuelSession } from '@/types/duel'

/**
 * Canlı sohbet düellosu: iki kişi sırayla konuşur. Kapıyı çalan (ev sahibi) ilk cümleyi yazar.
 * Her cevap karşı tarafın son cümlesine uygunluk ve İngilizcesine göre puanlanır; gerekçesi altında görünür.
 */
export function LiveChatDuel({
  duel,
  myUid,
  myName,
  oppName,
  situation,
  openingHint,
  targetPhrases,
}: {
  duel: DuelSession
  myUid: string
  myName: string
  oppName: string
  situation?: string
  openingHint?: string
  targetPhrases: readonly string[]
}) {
  const lines = useDuelChat(duel.id)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const n = lines.length
  const done = n >= CHAT_TURNS
  const myTurn = !done && speakerAt(duel, n) === myUid
  const scores = chatScores(duel, lines)
  const isHost = duel.hostUid === myUid

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [n])

  // Son mesaj yazılınca ev sahibi düelloyu bitirir. Kurallar ilk 30 sn içinde bitirmeyi reddeder: hızlı sohbette o ana kadar bekle.
  const startedAt = duel.roundStartedAt ?? 0
  useEffect(() => {
    if (!done || !isHost) return
    let cancelled = false
    let t: number | undefined
    void serverNow().then((now) => {
      if (cancelled) return
      t = window.setTimeout(() => {
        void finishDuel(duel.id).catch(() => {})
      }, Math.max(800, startedAt + CHAT_MIN_MS + 500 - now))
    })
    return () => {
      cancelled = true
      window.clearTimeout(t)
    }
  }, [done, isHost, duel.id, startedAt])

  async function send() {
    if (!myTurn || busy) return
    setBusy(true)
    setError(null)
    try {
      await sendChatLine(duel, lines, text, { situation, targetPhrases })
      setText('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gönderilemedi, tekrar dene.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b101b] px-4 py-2 text-xs">
        <span className="font-bold text-indigo-300">{myName}: {scores[myUid] ?? 0}</span>
        <span className="text-slate-400">{Math.min(n, CHAT_TURNS)} / {CHAT_TURNS} mesaj</span>
        <span className="font-bold text-emerald-300">{oppName}: {scores[duel.hostUid === myUid ? duel.guestUid : duel.hostUid] ?? 0}</span>
      </div>

      <div ref={listRef} className="max-h-72 space-y-2.5 overflow-y-auto rounded-xl border border-white/10 bg-slate-950/50 p-3" aria-live="polite">
        {n === 0 && (
          <p className="text-center text-xs text-slate-400">
            {isHost ? 'Kapıyı sen çaldın: sohbeti sen başlat.' : `${oppName} sohbeti başlatıyor…`}
          </p>
        )}
        {lines.map((l) => {
          const mine = l.uid === myUid
          return (
            <div key={l.n} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${mine ? 'rounded-br-md bg-indigo-600 text-white' : 'rounded-bl-md bg-white text-slate-900'}`}>
                {l.text}
              </div>
              <p className={`mt-1 max-w-[85%] text-[11px] ${mine ? 'text-right' : ''} text-slate-400`}>
                <span className={l.points >= 14 ? 'font-semibold text-emerald-300' : l.points >= 8 ? 'font-semibold text-amber-300' : 'font-semibold text-rose-300'}>+{l.points}</span>
                {' · '}uygunluk {l.relevance}/12 · İngilizce {l.english}/8 · {l.note}
              </p>
            </div>
          )
        })}
      </div>

      {done ? (
        <p className="text-center text-xs text-slate-300">Sohbet tamamlandı, sonuç hesaplanıyor…</p>
      ) : (
        <form
          onSubmit={(e) => { e.preventDefault(); void send() }}
          className="space-y-1.5"
        >
          {myTurn && n === 0 && openingHint && (
            <button type="button" onClick={() => setText(openingHint)} className="text-left text-[11px] text-indigo-300 underline-offset-2 hover:underline">
              Fikir: “{openingHint}”
            </button>
          )}
          <div className="flex gap-2">
            <label htmlFor="duel-chat-input" className="sr-only">Cevabın</label>
            <input
              id="duel-chat-input"
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, CHAT_MAX_LEN))}
              disabled={!myTurn || busy}
              placeholder={myTurn ? (n === 0 ? 'İlk cümleni İngilizce yaz…' : `${oppName}'e İngilizce cevap ver…`) : `${oppName} yazıyor…`}
              className="min-w-0 flex-1 rounded-full border border-white/15 bg-slate-900 px-4 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!myTurn || busy || !text.trim()}
              className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {busy ? 'Puanlanıyor…' : 'Gönder'}
            </button>
          </div>
          <p className="text-[11px] text-slate-500">Karşındakinin son cümlesine uygun ve doğru cevap daha çok puan alır (en fazla 20).</p>
          {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
        </form>
      )}
    </div>
  )
}
