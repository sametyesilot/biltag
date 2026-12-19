import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { deleteApp, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInAnonymously, signOut } from 'firebase/auth'
import { connectDatabaseEmulator, getDatabase } from 'firebase/database'
import { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc, updateDoc } from 'firebase/firestore'
import { commitProgress, savePlacementLevel } from '../../game/progress.ts'
import type { AreaDef, UserProfile } from '../../types/index.ts'
import { ensureProfile, watchProfile } from '../client.ts'
import { commitCost, commitResult } from '../stats.ts'
import { visitArea } from '../visit.ts'

// Run: npx firebase-tools emulators:exec --project demo-biltag --only auth,firestore,database "node --test --test-force-exit <this file>"
// (the Auth SDK keeps a token refresh timer after deleteApp, so the process would not end by itself)
const enabled = process.env.GCLOUD_PROJECT === 'demo-biltag'
const port = (name: string, fallback: number) => Number(process.env[name]?.split(':').pop() ?? fallback)

test('Shop purchase passes the Firestore rules', { skip: !enabled, timeout: 60_000 }, async (t) => {
  const def: AreaDef = JSON.parse(readFileSync(new URL('../../../content/areas/cafe.json', import.meta.url), 'utf8'))
  const [first, second] = def.items.filter((item) => item.price.areaToken === 0 && !item.unlock)
  const slot = def.slots.find((s) => s.accepts.includes(first.category))!.id
  const app = initializeApp({
    projectId: 'demo-biltag',
    apiKey: 'demo-key',
    databaseURL: 'https://demo-biltag-default-rtdb.firebaseio.com',
  })
  t.after(() => deleteApp(app))
  const auth = getAuth(app)
  const db = getFirestore(app)
  const store = port('FIRESTORE_EMULATOR_HOST', 18080)
  connectAuthEmulator(auth, `http://127.0.0.1:${port('FIREBASE_AUTH_EMULATOR_HOST', 19099)}`, { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', store)
  // services() opens the realtime database too; keep it off its real host.
  connectDatabaseEmulator(getDatabase(app), '127.0.0.1', port('FIREBASE_DATABASE_EMULATOR_HOST', 19000))

  const login = async () => {
    if (auth.currentUser) await signOut(auth)
    return ensureProfile((await signInAnonymously(auth)).user)
  }
  // Clients cannot delete these documents, so the wipe uses the emulator's admin access.
  const wipe = async (path: string) => {
    const url = `http://127.0.0.1:${store}/v1/projects/demo-biltag/databases/(default)/documents/${path}`
    assert.ok((await fetch(url, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } })).ok)
  }
  let next = 0
  const run = (uid: string, action: Parameters<typeof commitProgress>[2]) =>
    commitProgress(uid, def, action, `${Date.now()}-${next++}`)

  await t.test('visit, buy twice, place, task and level on a new account', async () => {
    const { uid } = await login()
    const user = doc(db, 'users', uid)
    await visitArea(uid, def.id)
    await run(uid, { type: 'buy', item: first.id })
    await run(uid, { type: 'buy', item: second.id })
    assert.equal((await getDoc(user)).get('coin'), 100 - first.price.coin - second.price.coin)
    assert.deepEqual((await getDoc(doc(user, 'areas', def.id))).get('owned'), [first.id, second.id])
    await run(uid, { type: 'place', item: first.id, slot })
    await run(uid, { type: 'solve', scenario: def.scenarios[0].id, index: 0 })
    await savePlacementLevel('A1')
    assert.equal((await getDoc(doc(user, 'summary', 'current'))).get('power'), first.power)
  })

  await t.test('buying works without any earlier area, board or summary document', async () => {
    const { uid } = await login()
    await run(uid, { type: 'buy', item: first.id })
    assert.equal((await getDoc(doc(db, 'leaderboard/global/entries', uid))).get('score'), 0)
  })

  await t.test('a profile deleted during the session is recreated and can buy', async () => {
    const user = await login()
    const { uid } = user
    await visitArea(uid, def.id)
    await wipe('users/' + uid)
    let stop = () => {}
    const profile = await new Promise<UserProfile>((resolve, reject) => {
      stop = watchProfile(user, (value) => value && resolve(value), reject)
    })
    stop()
    assert.equal(profile.coin, 100)
    await run(uid, { type: 'buy', item: first.id })
    assert.equal((await getDoc(doc(db, 'users', uid))).get('coin'), 100 - first.price.coin)
  })

  await t.test('moving an item, daily exam and practice rewards, streak and resume', async () => {
    const { uid } = await login()
    const user = doc(db, 'users', uid)
    const fits = def.items.find(
      (i) => !i.unlock && i.price.areaToken === 0 && def.slots.filter((s) => s.accepts.includes(i.category)).length > 1,
    )
    if (fits) {
      const [from, to] = def.slots.filter((s) => s.accepts.includes(fits.category))
      await run(uid, { type: 'buy', item: fits.id })
      await run(uid, { type: 'place', item: fits.id, slot: from.id })
      await run(uid, { type: 'place', item: fits.id, slot: to.id })
      assert.deepEqual((await getDoc(doc(user, 'areas', def.id))).get('placed'), { [to.id]: fits.id })
    }
    const scenario = def.scenarios[0].id
    await run(uid, { type: 'solve', scenario, index: 0 })
    assert.equal((await getDoc(user)).get('streak'), 1)
    await run(uid, { type: 'solve', scenario, index: 1 })
    assert.equal((await getDoc(user)).get('streak'), 1)
    await assert.rejects(run(uid, { type: 'solve', scenario, index: 0 }))

    const before = (await getDoc(user)).get('coin')
    await run(uid, { type: 'drill', task: 'choice' })
    assert.equal((await getDoc(user)).get('coin'), before + 12)

    const paid = async (id: string, action: Parameters<typeof commitProgress>[2]) =>
      (await commitProgress(uid, def, action, id))?.reward
    assert.ok((await paid('exam', { type: 'exam', score: 100 }))!.coin > 0)
    assert.equal(await paid('exam', { type: 'exam', score: 100 }), undefined)
    for (let i = 0; i < 3; i++) assert.ok(await paid('practice', { type: 'practice', outcome: 'win' }))
    assert.equal(await paid('practice', { type: 'practice', outcome: 'win' }), undefined)
  })

  await t.test('every shop item of this area can be priced by the rules', async () => {
    const { uid } = await login()
    const area = doc(db, 'users', uid, 'areas', def.id)
    for (const item of def.items.filter((i) => i.price.coin > 100))
      await assert.rejects(run(uid, { type: 'buy', item: item.id }), /Coin|kilitli/)
    await run(uid, { type: 'buy', item: first.id })
    await assert.rejects(updateDoc(area, { owned: [first.id, def.items.at(-1)!.id] }), /PERMISSION_DENIED/)
    await assert.rejects(updateDoc(area, { tokens: 30 }), /PERMISSION_DENIED/)
  })

  await t.test('coins, streak and clothes cannot be forged', async () => {
    const { uid } = await login()
    const user = doc(db, 'users', uid)
    const day = new Date().toISOString().slice(0, 10)
    for (const forged of [
      { coin: 5000 },
      { coin: 150 },
      { coin: 1600, earnDay: day, earnToday: 1500 },
      { coin: 150, earnDay: day, earnToday: 10 },
      { streak: 50, streakDay: day },
      { streak: 1 },
      { wardrobe: ['not-a-real-thing'] },
      { earnToday: 0, earnDay: '2020-01-01' },
    ])
      await assert.rejects(updateDoc(user, forged), /PERMISSION_DENIED/, JSON.stringify(forged))
  })

  await t.test('a wrong answer costs coins once, and never below zero', async () => {
    const { uid } = await login()
    const coin = async () => (await getDoc(doc(db, 'users', uid))).get('coin')
    const wrong = { result: { areaId: def.id, taskType: 'choice' as const, correct: false, penalty: 2 }, at: Date.now() }
    await commitResult(uid, 'wrong-1', wrong)
    await commitResult(uid, 'wrong-1', wrong)
    assert.equal(await coin(), 98)
    await commitResult(uid, 'free', { ...wrong, result: { ...wrong.result, penalty: undefined } })
    assert.equal(await coin(), 98)
    await updateDoc(doc(db, 'users', uid), { coin: 1 })
    await commitResult(uid, 'wrong-2', wrong)
    await commitResult(uid, 'wrong-3', wrong)
    assert.equal(await coin(), 0)
  })

  await t.test('a hint costs one coin once, is not counted as an answer, and is free at zero', async () => {
    const { uid } = await login()
    const coin = async () => (await getDoc(doc(db, 'users', uid))).get('coin')
    const hint = { cost: 1, areaId: def.id, at: Date.now() }
    await commitCost(uid, 'hint-1', hint)
    await commitCost(uid, 'hint-1', hint)
    assert.equal(await coin(), 99)
    assert.equal((await getDoc(doc(db, 'users', uid, 'stats', 'summary'))).exists(), false)
    await updateDoc(doc(db, 'users', uid), { coin: 0 })
    await commitCost(uid, 'hint-2', hint)
    assert.equal(await coin(), 0)
  })

  await t.test('validation stays strict', async () => {
    const { uid } = await login()
    const user = doc(db, 'users', uid)
    await assert.rejects(updateDoc(user, { coin: -1 }), /PERMISSION_DENIED/)
    await assert.rejects(updateDoc(user, { vip: true }), /PERMISSION_DENIED/)
    await assert.rejects(setDoc(doc(db, 'users', 'someone-else', 'areas', def.id), { tokens: 1 }), /PERMISSION_DENIED/)
    await run(uid, { type: 'buy', item: first.id })
    await assert.rejects(run(uid, { type: 'buy', item: first.id }), /Zaten alındı/)
  })
})
