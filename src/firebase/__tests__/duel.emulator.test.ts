import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { deleteApp, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth'
import { connectDatabaseEmulator, equalTo, get, getDatabase, goOffline, goOnline, orderByChild, query, ref, remove, serverTimestamp, set, update } from 'firebase/database'
import { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc, updateDoc } from 'firebase/firestore'
import { settleDuel } from '../../game/progress.ts'
import {
  advanceRound, blockPlayer, claimSeat, currentSession, duelBlockedReason, finishDuel, joinRoom, leaveRoom, respondInvite, RoomFullError, sendChat, sendInvite, setDnd, submitAnswer, updateMyPresence, watchDuel,
} from '../../multiplayer/index.ts'
import type { AreaDef } from '../../types/index.ts'
import type { DuelDef, DuelSession } from '../../types/duel.ts'
import { ensureProfile } from '../index.ts'

// Run: npx firebase-tools emulators:exec --project demo-biltag --only auth,firestore,database "node --test --test-force-exit <this file>"
// Guest login is closed in the app; tests still need a throwaway account.
const loginAsGuest = async () => ensureProfile((await signInAnonymously(getAuth())).user)
const port = (name: string, fallback: number) => Number(process.env[name]?.split(':').pop() ?? fallback)
const enabled = process.env.GCLOUD_PROJECT === 'demo-biltag'
const read = (path: string) => JSON.parse(readFileSync(new URL('../../../content/' + path, import.meta.url), 'utf8'))
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

test('Duel: invite, rules, forfeit, agreement, limits (6 clients)', { skip: !enabled, timeout: 240_000 }, async (t) => {
  const def: DuelDef = read('duels/cafe.json')
  const area: AreaDef = read('areas/cafe.json')
  const farDef: DuelDef = read('duels/kitchen.json')
  const farArea: AreaDef = read('areas/kitchen.json')
  const clients = Array.from({ length: 6 }, (_, i) => {
    const app = initializeApp(
      { projectId: 'demo-biltag', apiKey: 'demo-key', databaseURL: 'https://demo-biltag-default-rtdb.firebaseio.com' },
      i ? 'duel' + i : '[DEFAULT]',
    )
    const auth = getAuth(app), db = getFirestore(app), rt = getDatabase(app)
    connectAuthEmulator(auth, `http://127.0.0.1:${port('FIREBASE_AUTH_EMULATOR_HOST', 19099)}`, { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', port('FIRESTORE_EMULATOR_HOST', 18080))
    connectDatabaseEmulator(rt, '127.0.0.1', port('FIREBASE_DATABASE_EMULATOR_HOST', 19000))
    return { app, auth, db, rt, get uid() { return auth.currentUser!.uid } }
  })
  t.after(() => Promise.all(clients.map((c) => deleteApp(c.app))))
  const [a, b, c, d, e, f] = clients
  await loginAsGuest()
  await Promise.all(clients.slice(1).map((x) => signInAnonymously(x.auth)))
  const player = { displayName: 'Rakip', avatar: { hair: 'default', outfitIds: [] }, placed: {}, power: 0, status: 'idle', online: true } as const
  const mine = await joinRoom('cafe')
  // One room per area: the sixth player is turned away, and no second room can be made by hand.
  const seats = await Promise.all(clients.slice(1, 5).map((x) => claimSeat(x.rt, 'cafe', x.uid, player)))
  assert.deepEqual([...new Set([mine, ...seats].map((s) => s.roomId))], ['room-1'])
  assert.equal(new Set([mine, ...seats].map((s) => s.seat)).size, 5)
  await assert.rejects(claimSeat(f.rt, 'cafe', f.uid, player), RoomFullError)
  await assert.rejects(update(ref(f.rt, 'rooms/cafe/room-2'), { 'seats/0': f.uid, ['players/' + f.uid]: { ...player, dnd: false, seat: 0 } }))
  seats.push(await claimSeat(f.rt, 'kitchen', f.uid, player))

  // Discovery covers every room and cannot be forged for someone else.
  assert.equal(Object.keys((await get(query(ref(a.rt, 'areaPlayers'), orderByChild('areaId'), equalTo('cafe')))).val()).length, 5)
  assert.equal(Object.keys((await get(ref(a.rt, 'areaPlayers'))).val()).length, 6)
  await assert.rejects(set(ref(b.rt, 'areaPlayers/' + c.uid + '/status'), 'duel'))
  const far = f
  const near = [b, c, d, e]

  const at = (x: typeof a, id: string, path = '') => ref(x.rt, 'duels/' + id + path)
  const load = async (id: string): Promise<DuelSession> => (await get(at(a, id))).val()
  const until = async (id: string, ok: (duel: DuelSession) => boolean, ms = 30_000) => {
    for (let end = Date.now() + ms; Date.now() < end; await sleep(100)) {
      const now = await load(id)
      if (ok(now)) return now
    }
    throw new Error('Timed out: ' + JSON.stringify(await load(id)))
  }
  const choice = (id: string, quality: number) => [...def.rounds, ...farDef.rounds].find((r) => r.id === id)!.options.findIndex((o) => o.quality === quality)
  const reply = (x: typeof a, duel: DuelSession, id: string, quality: number, ms = 500) =>
    set(at(x, id, '/answers/' + x.uid + '/' + duel.roundIds[duel.round]), { choice: choice(duel.roundIds[duel.round], quality), ms })
  const accept = async (x: typeof a, id: string) => {
    await update(at(x, id), { status: 'countdown', roundStartedAt: serverTimestamp() })
    await remove(ref(x.rt, 'duelInbox/' + x.uid + '/' + id))
  }
  const play = async (x: typeof a, id: string, mineQuality: number, theirs: number) => {
    for (let round = 0; round < 5; round++) {
      const duel = await until(id, (s) => s.status === 'active' && s.round === round)
      await reply(x, duel, id, theirs)
      await submitAnswer(id, duel.roundIds[round], choice(duel.roundIds[round], mineQuality), 500)
    }
    return until(id, (s) => s.status === 'finished')
  }
  const account = doc(a.db, 'users', a.uid)
  const coins = async () => (await getDoc(account)).get('coin')

  await t.test('refused invitations use no quota: dnd and blocks', async () => {
    await set(ref(b.rt, 'duelPrefs/' + b.uid + '/dnd'), true)
    await assert.rejects(sendInvite(b.uid, 'quick', def), /davet kabul etmiyor/)
    await remove(ref(b.rt, 'duelPrefs/' + b.uid + '/dnd'))
    await set(ref(b.rt, 'blocks/' + b.uid + '/' + a.uid), true)
    await assert.rejects(sendInvite(b.uid, 'quick', def), /davet kabul etmiyor/)
    await remove(ref(b.rt, 'blocks/' + b.uid + '/' + a.uid))
    await blockPlayer(b.uid)
    await assert.rejects(sendInvite(b.uid, 'quick', def), /Engellediğin/)
    await blockPlayer(b.uid, false)
    await setDnd(true)
    assert.equal((await get(ref(a.rt, 'areaPlayers/' + a.uid + '/dnd'))).val(), true)
    await setDnd(false)
    assert.equal((await get(ref(a.rt, 'duelLimits/' + a.uid))).exists(), false)
  })

  await t.test('likes: one per person, never your own or in another name', async () => {
    await set(ref(a.rt, 'likes/' + b.uid + '/' + a.uid), true)
    await set(ref(c.rt, 'likes/' + b.uid + '/' + c.uid), true)
    assert.equal((await get(ref(d.rt, 'likes/' + b.uid))).size, 2)
    await remove(ref(a.rt, 'likes/' + b.uid + '/' + a.uid))
    assert.equal((await get(ref(d.rt, 'likes/' + b.uid))).size, 1)
    await assert.rejects(set(ref(b.rt, 'likes/' + b.uid + '/' + b.uid), true))
    await assert.rejects(set(ref(b.rt, 'likes/' + a.uid + '/' + c.uid), true))
    await assert.rejects(set(ref(a.rt, 'likes/' + b.uid + '/' + a.uid), 5))
  })

  await t.test('chat carries the real name only', async () => {
    await sendChat('Hello room')
    const rows = Object.values((await get(ref(b.rt, mine.path + '/chat'))).val()) as { name: string; text: string }[]
    assert.deepEqual(rows.map((row) => [row.name, row.text]), [['Misafir', 'Hello room']])
    const ts = serverTimestamp()
    const forged = (name: string) => update(ref(b.rt), {
      ['chatLimits/' + b.uid]: { id: 'x1', ts, room: 'room-1', area: 'cafe' },
      [mine.path + '/chat/x1']: { uid: b.uid, text: 'hi', ts, name },
    })
    await assert.rejects(forged('Misafir'))
    await forged('Rakip')
  })

  await t.test('a lost seat is taken back, as after a reload or closing a second tab', async () => {
    const lost = currentSession()!
    await update(ref(a.rt), { [lost.path + '/seats/' + lost.seat]: null, [lost.path + '/players/' + a.uid]: null, ['areaPlayers/' + a.uid]: null })
    for (let i = 0; i < 50 && !(await get(ref(b.rt, 'areaPlayers/' + a.uid))).exists(); i++) await sleep(100)
    assert.equal((await get(ref(b.rt, 'areaPlayers/' + a.uid + '/areaId'))).val(), 'cafe')
    assert.equal((await get(ref(b.rt, lost.path + '/players/' + a.uid + '/displayName'))).val(), 'Misafir')
  })

  await t.test('full duel with a solving visitor from another area', async () => {
    await update(ref(far.rt), { [seats[4].path + '/players/' + far.uid + '/status']: 'duel', ['areaPlayers/' + far.uid + '/status']: 'duel' })
    await assert.rejects(sendInvite(far.uid, 'quick', farDef), /başka bir düelloda/)
    // The task panel marks everyone as solving as soon as a room opens; that must not refuse a knock.
    await update(ref(far.rt), { [seats[4].path + '/players/' + far.uid + '/status']: 'solving', ['areaPlayers/' + far.uid + '/status']: 'solving' })
    assert.equal(duelBlockedReason({ status: 'solving', online: true }), undefined)
    const id = await sendInvite(far.uid, 'quick', farDef)
    assert.equal((await get(ref(far.rt, 'duelInbox/' + far.uid + '/' + id))).val().from, a.uid)
    await assert.rejects(get(at(near[0], id)))
    await assert.rejects(get(ref(near[0].rt, 'duelInbox/' + far.uid)))
    await assert.rejects(set(at(a, id, '/status'), 'active'))
    await assert.rejects(update(at(a, id), { status: 'countdown', roundStartedAt: serverTimestamp() }))
    const stop = watchDuel(id, () => {}, undefined, farDef)
    await accept(far, id)
    await assert.rejects(update(at(a, id), { status: 'active', roundStartedAt: serverTimestamp() }))
    await assert.rejects(update(at(far, id), { status: 'active', roundStartedAt: serverTimestamp() }))
    const farPath = seats[clients.indexOf(far) - 1].path
    await assert.rejects(set(ref(near[0].rt, farPath + '/duelGuests/' + near[0].uid), { duelId: id, displayName: 'x', avatar: player.avatar }))

    const duel = await until(id, (s) => s.status === 'active')
    assert.equal((await get(ref(a.rt, mine.path + '/players/' + a.uid + '/status'))).val(), 'duel')
    // The task panel closing at this moment must not hide the duel; its report counts afterwards.
    await updateMyPresence({ status: 'idle' })
    assert.equal((await get(ref(a.rt, mine.path + '/players/' + a.uid + '/status'))).val(), 'duel')
    // The challenger appears in the other room without taking one of its seats.
    assert.equal((await get(ref(far.rt, farPath + '/duelGuests/' + a.uid))).val().duelId, id)
    assert.equal(Object.values((await get(ref(far.rt, farPath + '/seats'))).val()).includes(a.uid), false)
    const first = duel.roundIds[0]
    await assert.rejects(set(at(far, id, '/answers/' + a.uid + '/' + first), { choice: 0, ms: 1 }))
    await assert.rejects(set(at(far, id, '/answers/' + far.uid + '/' + duel.roundIds[1]), { choice: 0, ms: 1 }))
    await assert.rejects(set(at(far, id, '/scores/' + far.uid), 35))
    await assert.rejects(update(at(far, id), { round: 1, roundStartedAt: serverTimestamp() }))
    await assert.rejects(update(at(a, id), { round: 1, roundStartedAt: serverTimestamp() }))
    await assert.rejects(update(at(far, id), { status: 'forfeit', winnerUid: far.uid }))
    await assert.rejects(update(at(a, id), { round: 5 }))
    await assert.rejects(remove(at(a, id)))
    const before = await coins()
    const end = await play(far, id, 3, 1)
    assert.equal(end.winnerUid, a.uid)
    assert.ok(end.scores[a.uid] > end.scores[far.uid] && end.scores[a.uid] <= 175)
    await assert.rejects(set(at(a, id, '/scores/' + a.uid), 10))
    await until(id, (s) => !!s.results?.[a.uid])
    await set(at(far, id, '/results/' + far.uid), { host: end.scores[a.uid], guest: end.scores[far.uid] })
    for (let i = 0; i < 30 && (await get(ref(far.rt, farPath + '/duelGuests/' + a.uid))).exists(); i++) await sleep(100)
    assert.equal((await get(ref(far.rt, farPath + '/duelGuests/' + a.uid))).exists(), false)
    stop()

    const results = await Promise.all([1, 2].map(() => settleDuel(id, { area: farArea, duel: farDef })))
    for (const result of results) assert.deepEqual([result.outcome, result.awarded, result.reward], ['win', true, { coin: 25, areaToken: 10 }])
    assert.equal(await coins(), before + 25)
    assert.equal((await getDoc(doc(account, 'areas', 'kitchen'))).get('tokens'), 10)
    const stats = (await getDoc(doc(account, 'duel', 'stats'))).data()!
    assert.deepEqual([stats.rating, stats.wins, stats.dayCount, stats.pairCounts], [1016, 1, 1, { [far.uid]: 1 }])
    assert.equal((await getDoc(doc(account, 'badges', 'duel'))).get('count'), 1)
    assert.deepEqual((await getDoc(doc(b.db, 'leaderboard/duel/entries', a.uid))).data(), { displayName: 'Misafir', rating: 1016, wins: 1 })
    assert.deepEqual((await getDoc(doc(account, 'stats', 'summary'))).get('byType').dialogue, { ok: 5, total: 5 })
  })

  await t.test('disagreement pays nothing', async () => {
    const id = await sendInvite(near[0].uid, 'quick', def)
    const stop = watchDuel(id, () => {}, undefined, def)
    await accept(near[0], id)
    const end = await play(near[0], id, 2, 1)
    await set(at(near[0], id, '/results/' + near[0].uid), { host: 0, guest: 175 })
    stop()
    const before = await coins()
    const result = await settleDuel(id, { area, duel: def })
    assert.equal(result.outcome, 'disputed')
    assert.equal(await coins(), before)
    assert.equal(end.status, 'finished')
  })

  await t.test('a dropped opponent loses after ten seconds, not before', async () => {
    const rival = near[1]
    const id = await sendInvite(rival.uid, 'quick', def)
    const stop = watchDuel(id, () => {}, undefined, def)
    await accept(rival, id)
    const duel = await until(id, (s) => s.status === 'active')
    await submitAnswer(id, duel.roundIds[0], 0, 400)
    await set(at(rival, id, '/gone/' + rival.uid), serverTimestamp())
    await assert.rejects(update(at(a, id), { status: 'forfeit', winnerUid: a.uid }))
    const since = Date.now()
    const end = await until(id, (s) => s.status === 'forfeit')
    assert.ok(Date.now() - since > 9000)
    assert.equal(end.winnerUid, a.uid)
    stop()
    assert.equal((await settleDuel(id, { area, duel: def })).outcome, 'win')
  })

  await t.test('onDisconnect marks the dropped player', async () => {
    const id = await sendInvite(near[2].uid, 'quick', def)
    const stop = watchDuel(id, () => {}, undefined, def)
    await sleep(500)
    await accept(near[2], id)
    await sleep(300)
    goOffline(a.rt)
    let gone = false
    for (let i = 0; i < 50 && !gone; i++, await sleep(100)) gone = (await get(at(near[2], id, '/gone/' + a.uid))).exists()
    assert.ok(gone)
    goOnline(a.rt)
    for (let i = 0; i < 50 && gone; i++, await sleep(100)) gone = (await get(at(near[2], id, '/gone/' + a.uid))).exists()
    assert.equal(gone, false)
    // The connection loss also released the seat; leaving the duel hands over the win.
    await update(at(near[2], id), { status: 'forfeit', winnerUid: a.uid })
    stop()
  })

  await t.test('guest side: accept, decline and expiry', async () => {
    await leaveRoom()
    await joinRoom('cafe')
    await sleep(300)
    const host = near[3]
    const invite = async (slot: number) => {
      const id = 'raw' + slot
      const roundIds = def.rounds.slice(0, 5).map((r) => r.id)
      const base = { areaId: 'cafe', mode: 'quick', expiresAt: Date.now() + 14_000 }
      const room = (await get(ref(host.rt, 'areaPlayers/' + a.uid + '/roomId'))).val()
      await update(ref(host.rt), {
        ['duels/' + id]: { ...base, status: 'invited', hostUid: host.uid, guestUid: a.uid, hostName: 'Rakip', hostAreaId: seats[clients.indexOf(host) - 1].areaId, guestName: 'Misafir',
          hostRoomId: seats[clients.indexOf(host) - 1].roomId, guestRoomId: room, roundIds, roundCount: 5, round: 0,
          scores: { [host.uid]: 0, [a.uid]: 0 }, limitSlot: slot, createdAt: serverTimestamp() },
        ['duelInbox/' + a.uid + '/' + id]: { ...base, from: host.uid, name: 'Rakip' },
        ['duelLimits/' + host.uid + '/' + slot]: { id, ts: serverTimestamp() },
      })
      return id
    }
    await respondInvite(await invite(0), false)
    const status = async (id: string) => (await get(at(a, id, '/status'))).val()
    assert.equal(await status('raw0'), 'declined')
    const id = await invite(1)
    await respondInvite(id, true)
    assert.equal(await status(id), 'countdown')
    assert.equal((await get(ref(a.rt, 'duelInbox/' + a.uid))).exists(), false)
    await assert.rejects(advanceRound(id, def))
    await assert.rejects(finishDuel(id, def))
    await assert.rejects(respondInvite(id, true), /süresi/)
    const late = await invite(2)
    await invite(3)
    await invite(4)
    await assert.rejects(invite(0))
    await assert.rejects(invite(5))
    await sleep(16_500)
    await assert.rejects(respondInvite(late, true), /süresi/)
  })

  await t.test('three rewards per opponent, half after eight a day', async () => {
    // Forfeits by the opponent settle without waiting, so each one is a quick real duel.
    const win = async (host: typeof a, slot: number) => {
      const id = 'limit' + host.uid.slice(0, 4) + slot
      const room = (await get(ref(host.rt, 'areaPlayers/' + a.uid + '/roomId'))).val()
      const at0 = Date.now() + 14_000
      const ids = def.rounds.slice(0, 5).map((r) => r.id)
      await update(ref(host.rt), {
        ['duels/' + id]: { areaId: 'cafe', mode: 'quick', expiresAt: at0, status: 'invited', hostUid: host.uid, guestUid: a.uid, hostName: 'Rakip', hostAreaId: seats[clients.indexOf(host) - 1].areaId,
          guestName: 'Misafir', hostRoomId: seats[clients.indexOf(host) - 1].roomId, guestRoomId: room, roundIds: ids, roundCount: 5, round: 0,
          scores: { [host.uid]: 0, [a.uid]: 0 }, limitSlot: slot, createdAt: serverTimestamp() },
        ['duelLimits/' + host.uid + '/' + slot]: { id, ts: serverTimestamp() },
      })
      await respondInvite(id, true)
      await sleep(3100)
      await update(at(host, id), { status: 'active', roundStartedAt: serverTimestamp() })
      await submitAnswer(id, ids[0], 0, 100)
      await update(at(host, id), { status: 'forfeit', winnerUid: a.uid })
      return settleDuel(id, { area, duel: def })
    }
    const stats = async () => (await getDoc(doc(account, 'duel', 'stats'))).data()!
    const start = (await stats()).dayCount
    for (let slot = 0; slot < 3; slot++) assert.equal((await win(near[0], slot)).awarded, true)
    const coinsBefore = await coins()
    const rating = (await stats()).rating
    const fourth = await win(near[0], 3)
    assert.deepEqual([fourth.awarded, fourth.limit, fourth.ratingChange], [false, 'pair', 0])
    let count = start + 3
    for (const host of [near[2], far]) for (let slot = 0; slot < 3 && count < 8; slot++) {
      const used = (await stats()).pairCounts[host.uid] ?? 0
      if (used >= 3) break
      assert.equal((await win(host, slot)).awarded, true)
      count++
    }
    assert.equal((await stats()).dayCount, 8)
    const paid = await coins()
    assert.ok(paid > coinsBefore && (await stats()).rating > rating)
    const ninth = await win(near[1], 0)
    assert.deepEqual([ninth.awarded, ninth.limit, ninth.reward], [true, 'daily', { coin: 12, areaToken: 5 }])
    assert.equal(await coins(), paid + 12)
  })

  await t.test('a chat duel may end with more than 35 points, up to 100', async () => {
    const host = near[1], id = 'chatcap', slot = 1
    const room = (await get(ref(host.rt, 'areaPlayers/' + a.uid + '/roomId'))).val()
    await update(ref(host.rt), {
      ['duels/' + id]: { areaId: 'cafe', mode: 'chat', expiresAt: Date.now() + 14_000, status: 'invited', hostUid: host.uid, guestUid: a.uid, hostName: 'Rakip',
        hostAreaId: 'cafe', guestName: 'Misafir', hostRoomId: seats[clients.indexOf(host) - 1].roomId, guestRoomId: room, roundIds: [def.roleCards[0].id],
        roundCount: 1, round: 0, scores: { [host.uid]: 0, [a.uid]: 0 }, limitSlot: slot, createdAt: serverTimestamp() },
      ['duelLimits/' + host.uid + '/' + slot]: { id, ts: serverTimestamp() },
    })
    await respondInvite(id, true)
    await sleep(3100)
    await update(at(host, id), { status: 'active', roundStartedAt: serverTimestamp() })
    const finish = (points: number) =>
      update(at(host, id), { status: 'finished', scores: { [host.uid]: 64, [a.uid]: points }, winnerUid: a.uid })
    await assert.rejects(finish(81)) // not within the first 30 seconds
    // The emulator's owner token skips the rules: move the start back instead of waiting.
    const moved = await fetch(`http://127.0.0.1:${port('FIREBASE_DATABASE_EMULATOR_HOST', 19000)}/duels/${id}/roundStartedAt.json?ns=demo-biltag-default-rtdb`,
      { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: String(Date.now() - 31_000) })
    assert.ok(moved.ok)
    await assert.rejects(finish(101))
    await finish(81)
    assert.equal((await load(id)).scores[a.uid], 81)
  })

  await t.test('records cannot be forged', async () => {
    const stats = doc(account, 'duel', 'stats')
    const entry = doc(a.db, 'leaderboard/duel/entries', a.uid)
    await assert.rejects(updateDoc(stats, { rating: 5000 }))
    await assert.rejects(setDoc(entry, { displayName: 'Misafir', rating: 5000, wins: 1 }))
    await assert.rejects(updateDoc(doc(account, 'badges', 'duel'), { count: 100 }))
    await assert.rejects(getDoc(doc(b.db, 'users', a.uid, 'duel', 'stats')))
    await assert.rejects(setDoc(doc(account, 'duelReceipts', 'fake'), {
      outcome: 'win', awarded: true, limit: null, reward: { coin: 25, areaToken: 10 }, rating: 1, ratingChange: 0,
      areaId: 'cafe', opponentUid: 'x', ts: (await import('firebase/firestore')).serverTimestamp(),
    }))
  })
})
