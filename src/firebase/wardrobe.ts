import { doc, runTransaction } from 'firebase/firestore'
import type { Avatar, UserProfile, WardrobeItem } from '../types/index.ts'
import { services } from './client.ts'

/** Puts the item on; anything else worn in the same slot comes off. */
export function wear(avatar: Avatar, item: WardrobeItem, catalog: readonly WardrobeItem[]): Avatar {
  if (item.slot === 'hair') return { ...avatar, hair: item.id }
  const slotOf = new Map(catalog.map((entry) => [entry.id, entry.slot]))
  return { ...avatar, outfitIds: [...avatar.outfitIds.filter((id) => slotOf.get(id) !== item.slot), item.id] }
}

/** Buys the item when needed and wears it. The balance is read inside the transaction. */
export async function wearWardrobeItem(item: WardrobeItem, current: Avatar, catalog: readonly WardrobeItem[]) {
  const { auth, db } = services()
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Giriş gerekli.')
  const ref = doc(db, 'users', uid)
  await runTransaction(db, async (tx) => {
    const profile = (await tx.get(ref)).data() as UserProfile | undefined
    if (!profile) throw new Error('Profil bulunamadı.')
    const wardrobe = profile.wardrobe ?? []
    const avatar = wear(current, item, catalog)
    if (item.default || wardrobe.includes(item.id)) return void tx.update(ref, { avatar })
    if (profile.coin < item.price.coin) throw new Error('Yetersiz Coin')
    tx.update(ref, { avatar, coin: profile.coin - item.price.coin, wardrobe: [...wardrobe, item.id] })
  })
}
