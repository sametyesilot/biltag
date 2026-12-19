import { recordTaskResult } from '../firebase/stats.ts'
import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore'
import { services } from '../firebase/client.ts'
import type { AreaId, UserProfile } from '../types/index.ts'

const day = 86_400_000
export const atRisk = (lastActive: number, now = Date.now()) => now - lastActive >= 3 * day
function account() {
  const { auth, db } = services()
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Giriş gerekli.')
  return { db, uid, user: doc(db, 'users', uid) }
}
function classCode(raw: string) {
  const code = raw.trim().toUpperCase()
  if (!/^[A-F0-9]{10}$/.test(code)) throw new Error('Geçersiz sınıf kodu.')
  return code
}

export async function createClass() {
  const { db, uid } = account()
  const code = crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()
  const batch = writeBatch(db)
  batch.set(doc(db, 'classes', code), { teacherUid: uid, studentUids: [] })
  batch.set(doc(db, 'classCodes', code), { teacherUid: uid })
  await batch.commit()
  return code
}
export async function joinClass(raw: string) {
  const code = classCode(raw)
  const { db, uid, user } = account()
  const invite = await getDoc(doc(db, 'classCodes', code))
  const teacher = invite.data()?.teacherUid
  if (!teacher || teacher === uid) throw new Error('Bu sınıfa katılamazsın.')
  const profile = (await getDoc(user)).data() as UserProfile
  const batch = writeBatch(db)
  batch.update(doc(db, 'classes', code), { studentUids: arrayUnion(uid) })
  batch.set(doc(user, 'teachers', teacher), { code })
  batch.set(
    doc(user, 'summary', 'current'),
    {
      displayName: profile.displayName,
      level: profile.level,
      streak: profile.streak,
      lastActiveAt: profile.lastActiveAt,
    },
    { merge: true },
  )
  await batch.commit()
  return code
}

export async function recordMistake(word: string, areaId: AreaId = 'room') {
  if (!word.trim() || word.trim().length > 80) throw new Error('Geçersiz kelime.')
  return recordTaskResult({ areaId, taskType: 'vocabulary', correct: false, word })
}

export async function getClassSummary(raw: string) {
  const code = classCode(raw)
  const { db } = account()
  const classroom = await getDoc(doc(db, 'classes', code))
  const ids: string[] = classroom.get('studentUids')
  const counts = new Map<string, number>()
  const students = await Promise.all(
    ids.map(async (uid) => {
      const row = (await getDoc(doc(db, 'users', uid, 'summary', 'current'))).data() ?? {}
      for (const [word, count] of Object.entries(row.mistakes ?? {})) {
        if (typeof count === 'number') counts.set(word, (counts.get(word) ?? 0) + count)
      }
      const lastActiveAt = row.lastActiveAt?.toMillis() ?? 0
      return {
        uid,
        displayName: row.displayName,
        level: row.level,
        streak: row.streak,
        power: row.power ?? 0,
        lastActiveAt,
        risk: atRisk(lastActiveAt),
      }
    }),
  )
  const topMistakes = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word, count]) => ({ word, count }))
  return { students, topMistakes }
}

export function weeklySummary(events: { word?: string }[], streak: number) {
  return {
    tasks: events.length,
    words: [...new Set(events.flatMap((e) => (e.word ? [e.word] : [])))],
    streak,
  }
}
export async function shareWeeklyReport() {
  const { db, user } = account()
  const since = Timestamp.fromMillis(Date.now() - 7 * day)
  const events = await getDocs(query(collection(user, 'events'), where('ts', '>=', since)))
  const solved = events.docs.map((s) => s.data()).filter((e) => e.kind === 'solve')
  const profile = await getDoc(user)
  const token = crypto.randomUUID().replaceAll('-', '')
  await setDoc(doc(db, 'reports', token), {
    ...weeklySummary(solved, profile.get('streak')),
    level: profile.get('level') ?? null,
    createdAt: serverTimestamp(),
  })
  return token
}
export async function getParentReport(token: string) {
  if (!/^[a-f0-9]{32}$/.test(token)) throw new Error('Geçersiz rapor bağlantısı.')
  return (await getDoc(doc(services().db, 'reports', token))).data()
}
