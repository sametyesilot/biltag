import { visitArea } from '../visit.ts'
import { outbox } from '../../offline/index.ts'
import { commitResult } from '../stats.ts'
import {
  claimReceivedHint,
  blockPlayer,
  reportMessage,
  sendHint,
  inviteCode,
  updateMyPresence,
} from '../../multiplayer/index.ts'
import {
  createClass,
  joinClass,
  getClassSummary,
  recordMistake,
  shareWeeklyReport,
  getParentReport,
} from '../../teacher/index.ts'
import { savePlacementLevel, commitProgress, syncProgress } from '../../game/progress.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  getAuth,
  connectAuthEmulator,
  signInAnonymously,
  GoogleAuthProvider,
  signInWithCredential,
  signOut,
} from 'firebase/auth'
import {
  Timestamp,
  getFirestore,
  connectFirestoreEmulator,
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import {
  getDatabase,
  connectDatabaseEmulator,
  get,
  ref,
  set,
  update,
  serverTimestamp,
  goOffline,
} from 'firebase/database'
import { ensureProfile, updateLeaderboard } from '../index.ts'
import { claimSeat, joinRoom, leaveRoom, sendChat, sendReaction } from '../../multiplayer/index.ts'

const port = (name: string, fallback: number) => Number(process.env[name]?.split(':').pop() ?? fallback)
// Guest login is closed in the app; tests still need a throwaway account.
const loginAsGuest = async () => ensureProfile((await signInAnonymously(getAuth())).user)
const enabled = process.env.GCLOUD_PROJECT === 'demo-biltag'
test(
  'Firebase ownership, concurrent seats, disconnect, chat and totals',
  { skip: !enabled, timeout: 35000 },
  async (t) => {
    const clients = Array.from({ length: 6 }, (_, i) => {
      const app = initializeApp(
        {
          projectId: 'demo-biltag',
          apiKey: 'demo-key',
          databaseURL: 'https://demo-biltag-default-rtdb.firebaseio.com',
        },
        i ? 'client' + i : '[DEFAULT]',
      )
      const auth = getAuth(app),
        db = getFirestore(app),
        rt = getDatabase(app)
      connectAuthEmulator(auth, `http://127.0.0.1:${port('FIREBASE_AUTH_EMULATOR_HOST', 19099)}`, {
        disableWarnings: true,
      })
      connectFirestoreEmulator(db, '127.0.0.1', port('FIRESTORE_EMULATOR_HOST', 18080))
      connectDatabaseEmulator(rt, '127.0.0.1', port('FIREBASE_DATABASE_EMULATOR_HOST', 19000))
      return { app, auth, db, rt }
    })
    t.after(async () => {
      await Promise.all(clients.map((c) => deleteApp(c.app)))
    })
    const [a, b] = clients
    await assert.rejects(getDoc(doc(a.db, 'users', 'stranger')))
    const user = await loginAsGuest()
    await Promise.all(clients.slice(1).map((c) => signInAnonymously(c.auth)))
    const profile = doc(a.db, 'users', user.uid)
    assert.equal((await getDoc(profile)).get('coin'), 100)
    await updateDoc(profile, { coin: 95 })
    await ensureProfile(user)
    assert.equal((await getDoc(profile)).get('coin'), 95)
    await assert.rejects(setDoc(doc(b.db, 'users', user.uid), { coin: 1 }))
    await updateLeaderboard('room', { power: 5, earned: 10 })
    await updateLeaderboard('room', { power: 5, earned: 10 })
    await updateLeaderboard('cafe', { power: 5, earned: 2 })
    assert.equal((await getDoc(doc(a.db, 'leaderboard/global/entries', user.uid))).get('score'), 22)
    await assert.rejects(updateDoc(doc(b.db, 'leaderboard/global/entries', user.uid), { score: 0 }))
    const player = {
      displayName: 'Test',
      avatar: { hair: 'default', outfitIds: [] },
      placed: {},
      power: 0,
      status: 'idle',
      online: true,
    } as const
    const sessions = await Promise.all(
      clients.slice(0, 5).map((c) => claimSeat(c.rt, 'room', c.auth.currentUser!.uid, player)),
    )
    assert.equal(new Set(sessions.map((s) => s.seat)).size, 5)
    assert.equal(new Set(sessions.map((s) => s.path)).size, 1)
    // One server with five seats: the sixth person has to wait.
    await assert.rejects(claimSeat(clients[5].rt, 'room', clients[5].auth.currentUser!.uid, player))
    const first = sessions[0]
    await assert.rejects(set(ref(b.rt, first.path + '/players/' + user.uid + '/power'), 77))
    goOffline(a.rt)
    const slot = ref(b.rt, first.path + '/seats/' + first.seat)
    for (let i = 0; i < 40 && (await get(slot)).exists(); i++)
      await new Promise((resolve) => setTimeout(resolve, 100))
    assert.equal((await get(slot)).exists(), false)
    const { goOnline } = await import('firebase/database')
    goOnline(a.rt)
    const session = await joinRoom('cafe')
    const peer = b.auth.currentUser!.uid
    const other = await claimSeat(b.rt, 'cafe', peer, player)
    assert.equal(other.roomId, session.roomId)
    assert.notEqual(other.seat, session.seat)
    await sendChat('hello')
    const incoming = (await get(ref(b.rt, other.path + '/chat'))).val()
    // Earlier test files may have left messages in the one public room.
    assert.ok(Object.values<{ text: string }>(incoming).some((m) => m.text === 'hello'))
    const reply = { uid: peer, text: 'hello back', ts: serverTimestamp() }
    await update(ref(b.rt), {
      ['chatLimits/' + peer]: { id: 'reply', area: 'cafe', room: other.roomId, ts: reply.ts },
      [other.path + '/chat/reply']: reply,
    })
    assert.equal((await get(ref(a.rt, session.path + '/chat/reply'))).val().text, 'hello back')
    await other.leave()
    await assert.rejects(sendChat('again'))
    const ts = serverTimestamp()
    await assert.rejects(
      update(ref(a.rt), {
        ['chatLimits/' + user.uid]: { id: 'fast', ts, room: session.roomId, area: 'cafe' },
        [session.path + '/chat/fast']: { uid: user.uid, text: 'second', ts },
      }),
    )
    await sendReaction(user.uid, '👍')
    await assert.rejects(
      set(ref(a.rt, session.path + '/chat/forged'), { uid: user.uid, text: 'test', ts: 1 }),
    )
    const chat = (await get(ref(a.rt, session.path + '/chat'))).val()
    const message = Object.keys(chat).find((id) => chat[id].text === 'hello')!
    await reportMessage(message, 'test')
    await assert.rejects(get(ref(a.rt, session.path + '/reports')))
    const buddy = b.auth.currentUser!.uid
    await blockPlayer(buddy)
    assert.ok((await get(ref(a.rt, 'blocks/' + user.uid + '/' + buddy))).val())
    await assert.rejects(get(ref(b.rt, 'blocks/' + user.uid)))
    await blockPlayer(buddy, false)
    await leaveRoom()
    const codeRoom = inviteCode()
    const priv = await joinRoom('school', codeRoom)
    const learner = await claimSeat(
      b.rt,
      'school',
      buddy,
      { ...player, level: 'A1', status: 'solving', taskId: 'q1' },
      codeRoom,
    )
    assert.equal(learner.roomId, priv.roomId)
    // The room copies the level from the account, so it has to be saved there first.
    await savePlacementLevel('A1')
    await updateMyPresence({ level: 'A1' })
    await assert.rejects(sendHint(buddy, 'try again'))
    await savePlacementLevel('A2')
    await updateMyPresence({ level: 'A2' })
    await sendHint(buddy, 'Think about morning routines.')
    await assert.rejects(sendHint(buddy, 'Repeated'))
    assert.equal((await getDoc(profile)).get('coin'), 127)
    assert.equal((await getDoc(doc(profile, 'badges', 'mentor'))).get('count'), 1)
    const hint = ref(b.rt, priv.path + '/hints/' + buddy + '/q1')
    assert.equal((await get(hint)).val().from, user.uid)
    await learner.leave()
    await leaveRoom()

    // Only the local Auth emulator accepts this synthetic Google identity.
    await signOut(a.auth)
    const credential = GoogleAuthProvider.credential(
      JSON.stringify({
        sub: 'google-demo',
        email: 'ada@example.test',
        name: 'Ada',
        email_verified: true,
      }),
    )
    const google = await signInWithCredential(a.auth, credential)
    assert.equal(google.providerId, 'google.com')
    await ensureProfile(google.user)
    const account = doc(a.db, 'users', google.user.uid)
    assert.equal((await getDoc(account)).get('displayName'), 'Ada')
    assert.equal((await getDoc(account)).get('coin'), 100)
    await updateDoc(account, { coin: 80 })
    await signOut(a.auth)
    const again = await signInWithCredential(a.auth, credential)
    await ensureProfile(again.user)
    assert.equal(again.user.uid, google.user.uid)
    assert.equal((await getDoc(account)).get('coin'), 80)

    const code = await createClass()
    await signOut(a.auth)
    const student = await loginAsGuest()
    await savePlacementLevel('A1')
    const secondCode = inviteCode()
    const classRoom = await joinRoom('room', secondCode)
    await updateMyPresence({ status: 'solving', taskId: 'q2', level: 'A1' })
    await assert.rejects(claimReceivedHint('q2'))
    const tutor = await claimSeat(b.rt, 'room', buddy, { ...player, level: 'B1' }, secondCode)
    assert.equal(tutor.path, classRoom.path)
    await set(ref(b.rt, tutor.path + '/hints/' + student.uid + '/q2'), {
      from: buddy,
      ts: serverTimestamp(),
      text: 'Look for the verb.',
    })
    await claimReceivedHint('q2')
    await claimReceivedHint('q2')
    await tutor.leave()
    await leaveRoom()
    assert.equal((await getDoc(doc(a.db, 'users', student.uid))).get('coin'), 132)
    await savePlacementLevel('A1')
    await joinClass(code)
    await joinClass(code)
    await assert.rejects(getClassSummary(code))
    await recordMistake('Lamp')
    const def = {
      id: 'room',
      items: [{ id: 'succulent', category: 'light', price: { coin: 25, areaToken: 0 }, power: 7 }],
      slots: [{ id: 'desk', accepts: ['light'] }],
      scenarios: [
        {
          id: 'intro',
          tasks: [{ type: 'objectName', answer: ['lamp'], reward: { coin: 5, areaToken: 2 } }],
        },
      ],
    }
    const action = { type: 'solve', scenario: 'intro', index: 0 }
    await commitProgress(student.uid, def, action, 'once')
    await commitProgress(student.uid, def, action, 'once')
    assert.equal((await getDoc(doc(a.db, 'users', student.uid))).get('coin'), 137)
    const stats = doc(a.db, 'users', student.uid, 'stats', 'summary')
    const failure = { at: Date.now(), result: { correct: false, areaId: 'room', taskType: 'listening' } }
    const memory = {
      getItem(key: string) {
        return this[key]
      },
      setItem(key: string, value: string) {
        this[key] = value
      },
      removeItem(key: string) {
        delete this[key]
      },
    }
    outbox(student.uid, memory).add('retry', failure)
    await syncProgress(student.uid, memory)
    assert.equal(memory.getItem('biltag:pending:' + student.uid + ':retry'), undefined)
    await commitResult(student.uid, 'retry', failure)
    const summaryStats = (await getDoc(stats)).data()
    assert.deepEqual(summaryStats?.byType.vocabulary, { ok: 1, total: 2 })
    assert.deepEqual(summaryStats?.byType.listening, { ok: 0, total: 1 })
    assert.equal(summaryStats?.wrongWords[0].count, 1)
    await assert.rejects(getDoc(doc(b.db, 'users', student.uid, 'stats', 'summary')))
    await assert.rejects(updateDoc(stats, { 'byType.vocabulary.ok': 999 }))
    await commitProgress(student.uid, def, { type: 'buy', item: 'succulent' }, 'purchase')
    await commitProgress(student.uid, def, { type: 'place', item: 'succulent', slot: 'desk' }, 'placement')
    assert.equal((await getDoc(doc(a.db, 'leaderboard/global/entries', student.uid))).get('score'), 9)
    assert.equal((await getDoc(doc(a.db, 'users', student.uid))).get('coin'), 112)
    const accountRef = doc(a.db, 'users', student.uid)
    const history = doc(accountRef, 'stats', 'adaptive')
    const saved = (await getDoc(history)).data()
    assert.equal(saved.attempts.length, 3)
    assert.equal(saved.attempts[1].scenarioId, 'intro')
    assert.equal(saved.reviewQueue[0].term, 'lamp')
    assert.equal(saved.reviewQueue[0].step, 1)
    await assert.rejects(getDoc(doc(b.db, 'users', student.uid, 'stats', 'adaptive')))
    const roomRef = doc(accountRef, 'areas', 'room')
    const earlier = Timestamp.fromMillis(Date.now() - 4 * 86400000)
    await updateDoc(roomRef, { lastVisitedAt: earlier })
    await visitArea(student.uid, 'room')
    await visitArea(student.uid, 'room')
    assert.equal((await getDoc(roomRef)).get('dusty'), true)
    await updateDoc(accountRef, { lastActiveAt: earlier })
    await ensureProfile(student)
    await ensureProfile(student)
    assert.ok((await getDoc(accountRef)).get('comebackFrom'))
    await Promise.all(['return-a', 'return-b'].map((id) => commitProgress(student.uid, def, action, id)))
    const returned = await getDoc(accountRef)
    assert.equal(returned.get('coin'), 127)
    assert.equal(returned.get('comebackFrom'), null)
    assert.equal((await getDoc(roomRef)).get('dusty'), false)
    const token = await shareWeeklyReport()
    await assert.rejects(updateDoc(doc(a.db, 'reports', token), { tasks: 100 }))
    await signOut(a.auth)
    const report = await getParentReport(token)
    assert.equal(report?.tasks, 3)
    assert.deepEqual(report?.words, ['lamp'])
    await signInWithCredential(a.auth, credential)
    const summary = await getClassSummary(code)
    assert.equal(summary.students.length, 1)
    assert.equal(summary.students[0].level, 'A1')
    assert.equal(summary.topMistakes[0].word, 'lamp')
    await assert.rejects(getDoc(doc(a.db, 'users', student.uid)))
    await assert.rejects(getDoc(doc(b.db, 'users', student.uid, 'summary', 'current')))
  },
)
