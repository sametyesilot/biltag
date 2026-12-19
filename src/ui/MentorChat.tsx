import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, Send } from 'lucide-react'
import { AREA_TR, MAX_QUESTION, mentorInput, parseAnswer, plainAdvice, recentMessages } from '@/ai/mentor'
import type { MentorAnswer, MentorInput, MentorMessage } from '@/ai/mentor'
import type { AreaId, UserStats } from '@/types'
import { FIELD, Panel, PRIMARY, SECONDARY } from './room/kit'

const STARTERS = ['Neye çalışmalıyım?', 'Kafede nasıl sipariş veririm?', 'Bana 3 soruluk mini test yap']

const storageKey = (uid: string) => `edulife:mentor-chat:${uid}`

/** The chat lasts as long as the browser tab. */
function readChat(uid: string): MentorMessage[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(storageKey(uid)) ?? '[]')
    return Array.isArray(saved) ? (saved as MentorMessage[]) : []
  } catch {
    return []
  }
}

async function requestAnswer(learner: MentorInput, messages: MentorMessage[]): Promise<MentorAnswer> {
  const res = await fetch('/api/mentor', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ learner, messages: recentMessages(messages) }),
  })
  const answer = res.ok ? parseAnswer(((await res.json()) as { answer?: unknown }).answer) : null
  if (!answer) throw new Error('answer')
  return answer
}

function RoomLink({ areaId }: { areaId: AreaId }) {
  return (
    <Link to={`/area/${areaId}`} className={`${SECONDARY} mt-2`}>
      {areaId === 'room' ? 'Odana git' : `${AREA_TR[areaId]} odasına git`}
    </Link>
  )
}

/** A button in the corner that opens a chat with the AI mentor. Give it a `key` per account. */
export function MentorChat({ uid, stats, level }: { uid: string; stats: UserStats; level: MentorInput['level'] }) {
  const [open, setOpen] = useState(false)
  // Ends with a question while an answer is on its way or after it failed.
  const [messages, setMessages] = useState(() => readChat(uid))
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const learner = mentorInput(stats, level)
  const failed = !busy && messages.at(-1)?.role === 'user'
  const plain = failed ? plainAdvice(learner) : null

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: 'end' })
  }, [open, messages.length, busy])

  useEffect(() => {
    // The panel takes the focus when it opens. Only a mouse user gets the field at once: on a phone the keyboard would cover the chat.
    if (open && window.matchMedia('(pointer: fine)').matches) field.current?.focus()
  }, [open])

  function keep(next: MentorMessage[]) {
    setMessages(next)
    try {
      sessionStorage.setItem(storageKey(uid), JSON.stringify(next))
    } catch {
      // Storage can be full or blocked; the chat is still on the screen.
    }
  }

  async function send(question: string) {
    const trimmed = question.trim()
    if (busy || !trimmed) return
    // A question that got no answer is replaced, so the chat always alternates.
    const next: MentorMessage[] = [...(failed ? messages.slice(0, -1) : messages), { role: 'user', text: trimmed }]
    keep(next)
    setText('')
    setBusy(true)
    try {
      keep([...next, { role: 'assistant', ...(await requestAnswer(learner, next)) }])
    } catch {
      // `failed` shows the notice.
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="fixed bottom-5 right-5 z-40 inline-flex min-h-14 cursor-pointer items-center gap-2.5 rounded-full bg-[#ffd479] px-6 text-base font-semibold text-[#14102a] shadow-[0_10px_30px_rgb(0_0_0/0.4)] transition-colors hover:bg-[#ffe0a0] md:bottom-8 md:right-8"
      >
        <MessageCircle className="size-5" strokeWidth={2} aria-hidden="true" />
        Mentora sor
      </button>

      {open && (
        <div className="fixed inset-x-3 bottom-3 top-20 z-50 flex flex-col justify-end sm:left-auto sm:w-[25rem] md:bottom-28 md:right-8">
          <Panel
            title="Mentor"
            subtitle="Yapay zekâ yazar, yanılabilir"
            closeLabel="Mentoru kapat"
            onClose={() => setOpen(false)}
            footer={
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void send(text)
                }}
                className="flex gap-2"
              >
                <input
                  ref={field}
                  value={text}
                  maxLength={MAX_QUESTION}
                  onChange={(e) => setText(e.target.value)}
                  aria-label="Mentora sorun"
                  placeholder="İngilizceyle ilgili sor"
                  autoComplete="off"
                  className={FIELD}
                />
                <button type="submit" disabled={busy || !text.trim()} aria-label="Soruyu gönder" className={`${PRIMARY} px-3.5`}>
                  <Send className="size-4" strokeWidth={1.75} />
                </button>
              </form>
            }
          >
            {messages.length === 0 && (
              <>
                <p className="text-base leading-relaxed text-white/85">
                  Kelime, cümle, dil bilgisi ya da neye çalışacağın: istediğini sor. Sonuçlarını görüyorum, adını görmüyorum.
                </p>
                <div className="mt-4 flex flex-col items-start gap-2">
                  {STARTERS.map((starter) => (
                    <button key={starter} type="button" onClick={() => void send(starter)} className={`${SECONDARY} text-left`}>
                      {starter}
                    </button>
                  ))}
                </div>
              </>
            )}
            <ol aria-live="polite" aria-busy={busy} className="space-y-4 text-base leading-relaxed">
              {messages.map((message, i) => (
                <li key={i} className={message.role === 'user' ? 'flex justify-end' : ''}>
                  <span className="sr-only">{message.role === 'user' ? 'Sen: ' : 'Mentor: '}</span>
                  <div className={message.role === 'user' ? 'max-w-[85%] rounded-2xl bg-white/14 px-4 py-2.5' : ''}>
                    <p className="whitespace-pre-line break-words">{message.text}</p>
                    {message.areaId && <RoomLink areaId={message.areaId} />}
                  </div>
                </li>
              ))}
              {busy && <li className="animate-pulse text-white/70 motion-reduce:animate-none">Mentor yazıyor</li>}
              {plain && (
                <li>
                  <p className="text-amber-200">Mentora şu an ulaşılamadı, sorun yanıtlanmadı.</p>
                  <button type="button" onClick={() => void send(messages.at(-1)!.text)} className={`${SECONDARY} mt-2`}>
                    Yeniden dene
                  </button>
                  <p className="mt-4 text-white/85">Bu arada sonuçlarına göre: {plain.text}</p>
                  {plain.areaId && <RoomLink areaId={plain.areaId} />}
                </li>
              )}
            </ol>
            <div ref={end} />
          </Panel>
        </div>
      )}
    </>
  )
}
