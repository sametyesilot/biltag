import { useEffect, useRef, useState } from 'react'
import type { ItemDef } from '@/types'
import { useDialogFocus } from './useDialogFocus'

interface Props {
  item: ItemDef
  slotId: string
  slots: { id: string; label: string }[]
  /** Already bought: only the place is saved, nothing is paid. */
  owned: boolean
  tokenName: string
  error: string | null
  /** The learner is about to leave the room with the preview still open. */
  leaving: boolean
  onSlot: (slotId: string) => void
  /** Resolves to false when it could not be saved; `error` then says why. */
  onSave: () => Promise<boolean>
  onDiscard: () => void
  onLeave: () => void
  onStay: () => void
}

const primary =
  'cursor-pointer rounded-xl bg-emerald-400 font-semibold text-[#06281e] transition-colors hover:bg-emerald-300 disabled:cursor-default disabled:opacity-60'
const secondary = 'cursor-pointer rounded-xl bg-white/10 font-semibold text-white transition-colors hover:bg-white/20'

/** "Alanımda Dene": the item stands in the room but is not saved, and this bar says so until it is. */
export function TryOnBar(props: Props) {
  const { item, owned, error, leaving, onSave, onLeave } = props
  const [busy, setBusy] = useState(false)
  const name = item.nameTr.charAt(0).toLocaleUpperCase('tr') + item.nameTr.slice(1)
  const price = [
    `${item.price.coin} coin`,
    ...(item.price.areaToken > 0 ? [`${item.price.areaToken} ${props.tokenName}`] : []),
  ].join(' + ')
  const saveLabel = owned ? 'Buraya yerleştir' : `Satın al ve yerleştir (${price})`

  // Reload and tab close: the browser shows its own question.
  useEffect(() => {
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [])

  async function save(thenLeave: boolean) {
    if (busy) return
    setBusy(true)
    const saved = await onSave()
    setBusy(false)
    if (saved && thenLeave) onLeave()
  }

  return (
    <>
      <div
        className="pointer-events-none fixed inset-x-0 top-[4.75rem] flex justify-center px-3 sm:top-20 lg:right-[24.5rem]"
        style={{ zIndex: 'calc(var(--z-panel) + 1)' }}
      >
        <section
          aria-label="Deneme önizlemesi"
          className="room-surface pointer-events-auto w-full max-w-md rounded-[1.25rem] p-4"
        >
          <div className="flex items-center gap-3">
            <img
              src={`/models/thumbs/${item.areaId}/${item.id}.png`}
              alt=""
              className="h-12 w-12 shrink-0 rounded-xl bg-white/10 object-contain p-1"
            />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold leading-tight tracking-tight">{name}</p>
              <p role="status" className="mt-0.5 text-sm font-semibold text-amber-300">
                Deneme, henüz kaydedilmedi. Yerleştirmezsen odadan çıkınca kaybolur.
              </p>
            </div>
          </div>

          {props.slots.length > 1 && (
            <div role="group" aria-label="Yeri" className="mt-3 flex flex-wrap gap-2">
              {props.slots.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  aria-pressed={props.slotId === slot.id}
                  onClick={() => props.onSlot(slot.id)}
                  className={`min-h-9 cursor-pointer rounded-lg px-3 text-sm ${
                    props.slotId === slot.id ? 'bg-white text-[#1d1730]' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {slot.label}
                </button>
              ))}
            </div>
          )}

          {error && !leaving && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}

          <div className="mt-3 flex gap-2">
            <button type="button" disabled={busy} onClick={() => void save(false)} className={`${primary} min-h-11 flex-1 px-4 text-sm`}>
              {saveLabel}
            </button>
            <button type="button" onClick={props.onDiscard} className={`${secondary} min-h-11 px-4 text-sm`}>
              Kaldır
            </button>
          </div>
        </section>
      </div>

      {leaving && (
        <LeaveDialog
          name={name}
          error={error}
          busy={busy}
          saveLabel={saveLabel}
          onSave={() => void save(true)}
          onLeave={onLeave}
          onStay={props.onStay}
        />
      )}
    </>
  )
}

function LeaveDialog({ name, error, busy, saveLabel, onSave, onLeave, onStay }: {
  name: string
  error: string | null
  busy: boolean
  saveLabel: string
  onSave: () => void
  onLeave: () => void
  onStay: () => void
}) {
  const box = useRef<HTMLElement>(null)
  useDialogFocus(box, onStay)
  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/60 px-4"
      style={{ zIndex: 'var(--z-modal)' }}
      onClick={onStay}
    >
      <section
        ref={box}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="try-on-leave-title"
        aria-describedby="try-on-leave-text"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="room-surface w-full max-w-md rounded-[1.25rem] p-5 outline-none"
      >
        <h2 id="try-on-leave-title" className="text-xl font-semibold tracking-tight">{name} kaydedilmedi</h2>
        <p id="try-on-leave-text" className="mt-1 text-base text-white/75">
          Bu eşyayı sadece denedin. Şimdi çıkarsan odandan kaybolur.
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
        <div className="mt-4 flex flex-col gap-2">
          <button type="button" disabled={busy} onClick={onSave} className={`${primary} min-h-12 px-4`}>{saveLabel}</button>
          <button type="button" onClick={onStay} className={`${secondary} min-h-12 px-4`}>Odada kal</button>
          <button type="button" onClick={onLeave} className="min-h-11 cursor-pointer rounded-xl px-4 text-sm text-white/75 hover:text-white">
            Kaydetmeden çık
          </button>
        </div>
      </section>
    </div>
  )
}
