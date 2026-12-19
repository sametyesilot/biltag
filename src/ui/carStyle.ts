import { useSyncExternalStore } from 'react'
import { doc, increment, updateDoc } from 'firebase/firestore'
import { appActions, getAppState } from './appStore.ts'
import { services } from '../firebase/client.ts'

/** Araba görünümü: boya ve jant. Satın alınanlar ve seçili olanlar tarayıcıda saklanır. */
export interface CarOption {
  id: string
  name: string
  color: string
  price: number
}

export const PAINTS: CarOption[] = [
  { id: 'white', name: 'İnci beyazı', color: '#e9ecef', price: 0 },
  { id: 'red', name: 'Anadolu kırmızısı', color: '#b3141c', price: 60 },
  { id: 'blue', name: 'Gece mavisi', color: '#1f3f8f', price: 60 },
  { id: 'black', name: 'Obsidyen siyah', color: '#16181c', price: 80 },
  { id: 'green', name: 'Zeytin yeşili', color: '#4f6b3a', price: 90 },
  { id: 'gold', name: 'Kum altını', color: '#c9a14a', price: 150 },
]

export const RIMS: CarOption[] = [
  { id: 'silver', name: 'Gümüş jant', color: '#c9ccd1', price: 0 },
  { id: 'black', name: 'Mat siyah jant', color: '#1d1f23', price: 70 },
  { id: 'bronze', name: 'Bronz jant', color: '#9a6a35', price: 110 },
  { id: 'gold', name: 'Altın jant', color: '#d8b04c', price: 180 },
]

interface CarStyle {
  paint: string
  rim: string
  owned: string[]
}

const KEY = 'edulife:carStyle'
const DEFAULT: CarStyle = { paint: 'white', rim: 'silver', owned: ['paint:white', 'rim:silver'] }

function load(): CarStyle {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...DEFAULT, ...JSON.parse(raw) } : DEFAULT
  } catch {
    return DEFAULT
  }
}

let state = load()
const listeners = new Set<() => void>()
function set(next: CarStyle) {
  state = next
  localStorage.setItem(KEY, JSON.stringify(next))
  listeners.forEach((l) => l())
}

export function useCarStyle(): CarStyle {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state,
  )
}

/** Boya/jant seç; sahip değilse coin yeterliyse satın alır. Sonuç: 'ok' ya da hata metni. */
export function chooseCarOption(kind: 'paint' | 'rim', opt: CarOption, balance?: number): string {
  const key = `${kind}:${opt.id}`
  if (!state.owned.includes(key)) {
    if ((balance ?? getAppState().user.coin) < opt.price) return 'Yetersiz Coin'
    appActions.loseCoins(opt.price)
    // Girişli hesapta coin Firestore'dan düşer (kurallar harcamaya izin verir).
    try {
      const { auth, db } = services()
      const uid = auth.currentUser?.uid
      if (uid && opt.price > 0) void updateDoc(doc(db, 'users', uid), { coin: increment(-opt.price) })
    } catch { /* Firebase yoksa yerel düşüm yeter */ }
    set({ ...state, owned: [...state.owned, key] })
  }
  set({ ...state, [kind]: opt.id })
  return 'ok'
}

/** Araba glb'sindeki malzeme adlarına göre renk eşlemesi. */
export function carTints(s: CarStyle): Record<string, string> {
  const paint = PAINTS.find((p) => p.id === s.paint) ?? PAINTS[0]
  const rim = RIMS.find((r) => r.id === s.rim) ?? RIMS[0]
  return { paint_white: paint.color, rim: rim.color }
}
