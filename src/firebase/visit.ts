import { doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { isAreaDusty } from '../game/streak.ts'
import { services } from './client.ts'
import type { AreaId, UserArea } from '../types/index.ts'

export async function visitArea(uid: string, areaId: AreaId) {
  const { auth, db } = services()
  if (auth.currentUser?.uid !== uid) throw new Error('Oturum değişti.')
  const ref = doc(db, 'users', uid, 'areas', areaId)
  await runTransaction(db, async (tx) => {
    const previous = (await tx.get(ref)).data() as UserArea | undefined
    const dusty = previous?.dusty || (!!previous?.lastVisitedAt && isAreaDusty(previous.lastVisitedAt))
    const fields = { dusty, lastVisitedAt: serverTimestamp() }
    if (previous) tx.update(ref, fields)
    else tx.set(ref, { ...fields, tokens: 0, power: 0, owned: [], placed: {}, completedScenarios: [] })
  })
}
