import { useEffect, useRef, useState } from 'react'
import { Flag, Send, X } from 'lucide-react'
import type { ChatMessage } from '@/types'
import { FIELD, ICON, PRIMARY } from './kit'
import { firstName, seatColor } from './seat'
import type { RoomMember } from './seat'

interface Props {
  messages: (ChatMessage & { id?: string; name?: string })[]
  players: RoomMember[]
  myUid?: string
  onSend: (text: string) => Promise<{ ok: boolean; error?: string }>
  onReport?: (messageId: string) => void
  onClose: () => void
}

export function RoomChat({ messages, players, myUid, onSend, onReport, onClose }: Props) {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [messages.length])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (sending || !text.trim()) return
    setSending(true)
    const result = await onSend(text.trim())
    setSending(false)
    setError(result.ok ? null : (result.error ?? 'Mesaj gönderilemedi.'))
    if (result.ok) setText('')
  }

  return (
    <section aria-label="Sohbet" className="room-surface flex max-h-full min-h-0 flex-col overflow-hidden rounded-2xl">
      <div className="flex min-h-14 items-center justify-between border-b border-white/10 pl-4 pr-1.5">
        <h2 className="text-lg font-semibold">Sohbet</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Sohbeti kapat"
          className={ICON}
        >
          <X className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>
      <ol ref={list} aria-live="polite" className="min-h-16 flex-1 space-y-2.5 overflow-y-auto px-4 py-3 text-sm leading-relaxed">
        {messages.length === 0 && <li className="text-white/70">Henüz mesaj yok. İlk merhabayı sen yaz.</li>}
        {messages.map((message, i) => {
          const author = players.find((p) => p.uid === message.uid)
          const mine = message.uid === myUid
          return (
            <li key={message.id ?? `${message.ts}-${i}`} className="group flex items-start gap-2">
              <p className="min-w-0 flex-1 break-words">
                <span className="mr-1.5 font-semibold" style={{ color: seatColor(author?.seat) }}>
                  {mine ? 'Sen' : firstName(author?.displayName ?? message.name ?? 'Oyuncu')}
                </span>
                {message.text}
              </p>
              {!mine && message.id && onReport && (
                <button
                  type="button"
                  onClick={() => onReport(message.id!)}
                  aria-label="Mesajı şikâyet et"
                  title="Şikâyet et"
                  className="shrink-0 cursor-pointer rounded-md p-1 text-white/45 hover:bg-white/10 hover:text-white"
                >
                  <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </li>
          )
        })}
      </ol>
      {error && (
        <p role="alert" className="px-4 pb-2 text-sm text-bad">
          {error}
        </p>
      )}
      <form onSubmit={(e) => void submit(e)} className="flex gap-2 border-t border-white/10 p-3">
        <input
          value={text}
          maxLength={200}
          onChange={(e) => setText(e.target.value)}
          aria-label="Mesaj"
          placeholder="Odaya yaz"
          className={FIELD}
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Mesajı gönder"
          className={`${PRIMARY} px-3.5`}
        >
          <Send className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </form>
    </section>
  )
}
