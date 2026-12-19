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

  const tone = (points: number) => (points >= 14 ? 'text-emerald-200' : points >= 8 ? 'text-amber-200' : 'text-rose-200')
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-2.5 font-semibold tabular-nums">
        <span>{myName} {scores[myUid] ?? 0}</span>
        <span className="font-normal text-white/75">{Math.min(n, CHAT_TURNS)} / {CHAT_TURNS} mesaj</span>
        <span>{scores[isHost ? duel.guestUid : duel.hostUid] ?? 0} {oppName}</span>
      </div>

      <div ref={listRef} className="max-h-60 space-y-2.5 overflow-y-auto rounded-xl bg-black/20 p-3" aria-live="polite">
        {n === 0 && (
          <p className="text-center text-white/75">
            {isHost ? 'Sen çağırdın, ilk cümleyi sen yaz.' : `${oppName} sohbeti başlatıyor…`}
          </p>
        )}
        {lines.map((l) => {
          const mine = l.uid === myUid
          return (
            <div key={l.n} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
              <p className={`max-w-[85%] rounded-xl px-4 py-2 ${mine ? 'bg-white text-[#1d1730]' : 'bg-white/15'}`}>{l.text}</p>
              <p className={`mt-1 max-w-[85%] text-white/70 ${mine ? 'text-right' : ''}`}>
                <span className={`font-semibold ${tone(l.points)}`}>+{l.points}</span> (uygunluk {l.relevance}/12, İngilizce {l.english}/8) {l.note}
              </p>
            </div>
          )
        })}
      </div>

      {done ? (
        <p role="status" className="text-center text-white/75">Sohbet tamamlandı, sonuç hesaplanıyor…</p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void send() }} className="space-y-2">
          {myTurn && n === 0 && openingHint && (
            <button type="button" onClick={() => setText(openingHint)} className="cursor-pointer text-left text-white/75 underline underline-offset-2 hover:text-white">
              Öneri: “{openingHint}”
            </button>
          )}
          <div className="flex gap-2">
            <label htmlFor="duel-chat-input" className="sr-only">Cevabın</label>
            <input
              id="duel-chat-input"
              value={text}
              autoComplete="off"
              onChange={(e) => setText(e.target.value.slice(0, CHAT_MAX_LEN))}
              disabled={!myTurn || busy}
              placeholder={myTurn ? (n === 0 ? 'İlk cümleni İngilizce yaz…' : 'İngilizce cevap ver…') : `${oppName} yazıyor…`}
              className="h-11 min-w-0 flex-1 rounded-xl bg-white/10 px-4 text-white placeholder:text-white/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!myTurn || busy || !text.trim()}
              className="h-11 cursor-pointer rounded-xl bg-white px-5 font-semibold text-[#1d1730] hover:bg-white/85 disabled:opacity-50"
            >
              {busy ? 'Puanlanıyor…' : 'Gönder'}
            </button>
          </div>
          {error && <p role="alert" className="text-rose-200">{error}</p>}
        </form>
      )}
    </div>
  )
}
