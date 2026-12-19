import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { Swords } from 'lucide-react'
import type { DuelInvite } from '@/types/duel'
import { currentSession, inviteSecondsLeft, respondInvite, serverNow, useDuelInbox, useStayOnline } from '@/multiplayer'
import { useKidsMode } from '@/three/kidsMode'
import { triggerKnock } from '@/three/door/doorUtils'
import { getAreaById } from './contentLoader'

/**
 * Keeps the player online on every signed-in page and shows incoming duel invitations above everything else.
 * Mounted once, in RequireAuth.
 */
export function DuelInvites() {
  useStayOnline()
  const inbox = useDuelInbox()
  const { kidsMode } = useKidsMode()
  const [failed, setFailed] = useState<string | null>(null)
  const [handled, setHandled] = useState<string | null>(null)
  const navigate = useNavigate()
  const { pathname, search } = useLocation()

  useEffect(() => {
    if (!failed) return
    const timer = window.setTimeout(() => setFailed(null), 4000)
    return () => window.clearTimeout(timer)
  }, [failed])

  const invite = kidsMode ? undefined : inbox.find((row) => row.id !== handled)

  async function answer(row: DuelInvite, accept: boolean) {
    setHandled(row.id)
    try {
      await respondInvite(row.id, accept)
    } catch {
      if (accept) setFailed('Davet artık geçerli değil.')
      return
    }
    if (!accept) return
    const path = '/area/' + row.areaId
    // Already there: keep the rest of the address, such as a private room code.
    const params = new URLSearchParams(pathname === path ? search : '')
    params.set('duel', row.id)
    navigate(path + '?' + params)
  }

  if (!invite && !failed) return null
  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 top-[max(1.5rem,env(safe-area-inset-top))] flex justify-center px-4"
      style={{ zIndex: 2147483000 }}
    >
      {invite ? (
        <InviteCard key={invite.id} invite={invite} onAnswer={(accept) => void answer(invite, accept)} />
      ) : (
        <p role="status" className="room-surface rounded-[1.25rem] px-5 py-3 text-sm">
          {failed}
        </p>
      )}
    </div>,
    document.body,
  )
}

function InviteCard({ invite, onAnswer }: { invite: DuelInvite; onAnswer: (accept: boolean) => void }) {
  const [left, setLeft] = useState<number | null>(null)

  useEffect(() => {
    let timer: number | undefined
    let active = true
    void serverNow().then((now) => {
      if (!active) return
      const offset = now - Date.now()
      const tick = () => setLeft(inviteSecondsLeft(invite.expiresAt, Date.now() + offset))
      tick()
      timer = window.setInterval(tick, 250)
    })
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [invite.expiresAt])

  // Knock until answered: our own door shakes in the room, and the tab title tells it in the background.
  useEffect(() => {
    const title = document.title
    const knock = () => triggerKnock(currentSession()?.seat ?? 0)
    knock()
    document.title = `${invite.name} düelloya çağırıyor`
    const timer = window.setInterval(knock, 4000)
    return () => {
      window.clearInterval(timer)
      document.title = title
    }
  }, [invite.name])

  const button = 'h-12 flex-1 cursor-pointer rounded-xl text-base font-semibold transition-colors'
  return (
    <section
      role="alertdialog"
      aria-labelledby="duel-invite-title"
      aria-describedby="duel-invite-text"
      className="room-surface pointer-events-auto w-full max-w-md rounded-[1.25rem] p-5"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10">
          <Swords className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="duel-invite-title" className="text-lg font-semibold break-words">
            {invite.name} seni düelloya çağırıyor
          </h2>
          <p id="duel-invite-text" className="mt-1 text-sm text-white/75">
            {invite.mode === 'chat' ? 'Sohbet düellosu' : '5 turluk hızlı düello'}, {getAreaById(invite.areaId).name}
          </p>
        </div>
        {left !== null && (
          <span className="shrink-0 text-sm tabular-nums text-white/75" aria-label={`${left} saniye kaldı`}>
            {left} sn
          </span>
        )}
      </div>
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={() => onAnswer(true)} className={`${button} bg-white text-[#1d1730] hover:bg-white/85`}>
          Kabul et
        </button>
        <button type="button" onClick={() => onAnswer(false)} className={`${button} bg-white/10 text-white hover:bg-white/20`}>
          Reddet
        </button>
      </div>
    </section>
  )
}
