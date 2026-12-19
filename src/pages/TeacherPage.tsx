import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  Check,
  Copy,
  Flame,
  KeyRound,
  Plus,
  RefreshCw,
  UserPlus,
} from 'lucide-react'
import type { ScenarioDef } from '@/types'
import { firebaseConfigured, useAuth } from '@/firebase'
import { createClass, getClassSummary, joinClass } from '@/teacher'
import { DayBackdrop } from '@/ui/DayBackdrop'
import { FloatingNav } from '@/ui/FloatingNav'
import { Stat } from '@/ui/PageHeader'

export interface TeacherStudent {
  uid: string
  displayName: string
  level: ScenarioDef['level']
  streak: number
  daysInactive: number
  lastSeenLabel: string
  power: number
  completedTasksThisWeek: number
  reportToken: string
  learnedWords: { en: string; tr: string; area: string }[]
}

interface WordMistake {
  word: string
  mistakes: number
}

export interface ParentReportSummary {
  token: string
  studentName: string
  className: string
  level: ScenarioDef['level'] | null
  weekRange: string
  tasksCompleted: number
  streak: number
  power: number | null
  daysInactive: number
  strongestSkill: string | null
  focusNote: string
  learnedWords: { en: string; tr: string; area: string }[]
}

const CLASS_CODE_STORAGE_KEY = 'biltag-teacher-class-code-v1'

/** Only for the sample parent report linked from the themes page. */
const SAMPLE_STUDENTS: TeacherStudent[] = [
  {
    uid: 'stu-1',
    displayName: 'Zeynep Kaya',
    level: 'B1',
    streak: 9,
    daysInactive: 0,
    lastSeenLabel: 'Bugün',
    power: 340,
    completedTasksThisWeek: 18,
    reportToken: 'demo-zeynep',
    learnedWords: [
      { en: 'checkered tablecloth', tr: 'kareli masa örtüsü', area: 'Pizzacı' },
      { en: 'receipt', tr: 'fiş / makbuz', area: 'Market' },
      { en: 'prescription', tr: 'reçete', area: 'Eczane' },
      { en: 'library card', tr: 'kütüphane kartı', area: 'Kütüphane' },
    ],
  },
  {
    uid: 'stu-2',
    displayName: 'Ali Demir',
    level: 'A2',
    streak: 0,
    daysInactive: 5,
    lastSeenLabel: '5 gün önce',
    power: 125,
    completedTasksThisWeek: 3,
    reportToken: 'demo-ali',
    learnedWords: [
      { en: 'bus stop', tr: 'otobüs durağı', area: 'Ulaşım' },
      { en: 'desk lamp', tr: 'masa lambası', area: 'Oda / Setup' },
      { en: 'menu', tr: 'menü', area: 'Pizzacı' },
    ],
  },
  {
    uid: 'stu-3',
    displayName: 'Elif Şahin',
    level: 'A2',
    streak: 4,
    daysInactive: 1,
    lastSeenLabel: 'Dün',
    power: 215,
    completedTasksThisWeek: 12,
    reportToken: 'demo-elif',
    learnedWords: [
      { en: 'espresso', tr: 'espresso', area: 'Kafe' },
      { en: 'notebook', tr: 'defter', area: 'Okul' },
      { en: 'measuring cup', tr: 'ölçü kabı', area: 'Mutfak' },
    ],
  },
  {
    uid: 'stu-4',
    displayName: 'Mert Yıldız',
    level: 'A1',
    streak: 0,
    daysInactive: 4,
    lastSeenLabel: '4 gün önce',
    power: 80,
    completedTasksThisWeek: 2,
    reportToken: 'demo-mert',
    learnedWords: [
      { en: 'chair', tr: 'sandalye', area: 'Oda / Setup' },
      { en: 'water', tr: 'su', area: 'Market' },
    ],
  },
  {
    uid: 'stu-5',
    displayName: 'Defne Arslan',
    level: 'B2',
    streak: 14,
    daysInactive: 0,
    lastSeenLabel: 'Bugün',
    power: 460,
    completedTasksThisWeek: 24,
    reportToken: 'demo-defne',
    learnedWords: [
      { en: 'allergic', tr: 'alerjik', area: 'Eczane' },
      { en: 'split the bill', tr: 'hesabı bölüşmek', area: 'Pizzacı' },
      { en: 'borrow', tr: 'ödünç almak', area: 'Kütüphane' },
      { en: 'stretch', tr: 'esneme hareketi', area: 'Spor Salonu' },
    ],
  },
  {
    uid: 'stu-6',
    displayName: 'Emre Çelik',
    level: 'A1',
    streak: 0,
    daysInactive: 7,
    lastSeenLabel: '7 gün önce',
    power: 65,
    completedTasksThisWeek: 1,
    reportToken: 'demo-emre',
    learnedWords: [
      { en: 'bread', tr: 'ekmek', area: 'Market' },
      { en: 'laptop', tr: 'dizüstü bilgisayar', area: 'Oda / Setup' },
    ],
  },
]

export function buildReportSummary(
  student: TeacherStudent,
  className: string,
): ParentReportSummary {
  const isAtRisk = student.daysInactive >= 3
  return {
    token: student.reportToken,
    studentName: student.displayName,
    className,
    level: student.level,
    weekRange: '13 – 19 Aralık 2026',
    tasksCompleted: student.completedTasksThisWeek,
    streak: student.streak,
    power: student.power,
    daysInactive: student.daysInactive,
    strongestSkill:
      student.level === 'B2' || student.level === 'B1'
        ? 'Gerçek Hayat Diyaloğu'
        : 'Görsel Kelime Tanıma',
    focusNote: isAtRisk
      ? `${student.daysInactive} gündür pratik yapılmadı. Günde 5 dakikalık kısa Oda veya Pizzacı senaryosuyla seri yeniden başlatılabilir.`
      : 'Düzenli pratik harika gidiyor! Bu hafta Eczane ve Kütüphane senaryolarıyla yeni kelimeler pekiştirilebilir.',
    learnedWords: student.learnedWords,
  }
}

export function getStoredParentReports(): Record<string, ParentReportSummary> {
  const map: Record<string, ParentReportSummary> = {}
  for (const s of SAMPLE_STUDENTS) {
    map[s.reportToken] = buildReportSummary(s, '9-A İngilizce')
  }
  return map
}

interface LiveStudent {
  uid: string
  displayName: string
  level: string | null
  streak: number
  power: number
  daysInactive: number | null
}

export function TeacherPage() {
  const { user: authUser } = useAuth()
  const [className, setClassName] = useState('9-A İngilizce')
  const [classCode, setClassCode] = useState<string | null>(null)
  const [joinCodeInput, setJoinCodeInput] = useState('')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [onlyAtRisk, setOnlyAtRisk] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [loadingLive, setLoadingLive] = useState(false)
  const [students, setStudents] = useState<LiveStudent[]>([])
  const [mistakes, setMistakes] = useState<WordMistake[]>([])
  // Kept per account: another teacher on this computer must not see this class.
  const storageKey = authUser ? `${CLASS_CODE_STORAGE_KEY}:${authUser.uid}` : null

  const canUseLiveTeacher = Boolean(firebaseConfigured && authUser)

  async function refreshClassSummary(codeToLoad: string) {
    if (!canUseLiveTeacher || !/^[A-F0-9]{10}$/.test(codeToLoad)) return
    setLoadingLive(true)
    try {
      const res = await getClassSummary(codeToLoad)
      setStudents(
        res.students.map((s) => ({
          uid: s.uid,
          displayName: String(s.displayName || 'Öğrenci'),
          level: typeof s.level === 'string' ? s.level : null,
          streak: typeof s.streak === 'number' ? s.streak : 0,
          power: typeof s.power === 'number' ? s.power : 0,
          daysInactive:
            s.lastActiveAt > 0 ? Math.max(0, Math.floor((Date.now() - s.lastActiveAt) / 86_400_000)) : null,
        })),
      )
      setMistakes(res.topMistakes.map((m) => ({ word: m.word, mistakes: m.count })))
    } catch (err) {
      setStatusMessage(`Sınıf yüklenemedi: ${err instanceof Error ? err.message : 'bilinmeyen hata'}`)
    } finally {
      setLoadingLive(false)
    }
  }

  useEffect(() => {
    if (storageKey) setClassCode(window.localStorage.getItem(storageKey))
  }, [storageKey])

  useEffect(() => {
    if (canUseLiveTeacher && classCode) void refreshClassSummary(classCode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canUseLiveTeacher, classCode])

  const isRisky = (s: LiveStudent) => s.daysInactive === null || s.daysInactive >= 3

  const atRiskCount = useMemo(
    () => students.filter(isRisky).length,
    [students],
  )
  const avgPower = useMemo(
    () =>
      students.length > 0
        ? Math.round(students.reduce((sum, s) => sum + s.power, 0) / students.length)
        : 0,
    [students],
  )
  const visibleStudents = useMemo(
    () => (onlyAtRisk ? students.filter(isRisky) : students),
    [students, onlyAtRisk],
  )

  async function handleCreateCode() {
    setStatusMessage(null)
    try {
      const next = await createClass()
      setStudents([])
      setMistakes([])
      setClassCode(next)
      if (storageKey) window.localStorage.setItem(storageKey, next)
      setStatusMessage(`Sınıf kodu hazır: ${next}. Öğrencilerin bu kodla katılır.`)
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Sınıf oluşturulamadı.')
    }
  }

  async function handleJoinClass() {
    const trimmed = joinCodeInput.trim().toUpperCase()
    if (!trimmed) return setStatusMessage('Önce öğretmeninin verdiği 10 haneli kodu yaz.')
    setStatusMessage(null)
    if (!canUseLiveTeacher) {
      setStatusMessage('Sınıfa katılmak için önce giriş yapmalısın.')
      return
    }
    try {
      const joined = await joinClass(trimmed)
      setStatusMessage(`${joined} sınıfına katıldın!`)
      setJoinCodeInput('')
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Sınıfa katılınamadı.',
      )
    }
  }

  function handleCopy(id: string, text: string) {
    try {
      void navigator.clipboard?.writeText(text)
    } catch {
      // Ignore clipboard failures.
    }
    setCopiedId(id)
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur))
    }, 1800)
  }

  return (
    <div className="relative min-h-[100dvh] bg-day text-slate-50">

      <DayBackdrop area="school" />
      <FloatingNav />

      <main className="relative z-10 mx-auto max-w-[1200px] px-5 pb-28 pt-28 md:px-10 md:pt-36">
        <header className="mb-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <h1 className="display text-[clamp(2.4rem,5.4vw,4.5rem)]">Sınıfın</h1>
            <p className="mt-4 max-w-[46ch] text-base text-white/70 sm:text-lg">
              Kim ilerliyor, hangi kelimeler zorluyor, kim derslerden uzaklaşıyor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              aria-label="Sınıf adı"
              className="w-32 rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs font-medium text-white outline-none focus:border-white/20"
            />
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2">
              <KeyRound className="h-4 w-4 text-emerald-300" />
              <span className="tabular-nums text-xs font-bold tracking-wider text-emerald-200">
                {classCode ?? 'Sınıf kodun yok'}
              </span>
              {classCode && (
                <button
                  type="button"
                  onClick={() => handleCopy('code', classCode)}
                  className="ml-1 cursor-pointer rounded p-1 text-emerald-200 hover:bg-emerald-500/20"
                  aria-label={copiedId === 'code' ? 'Sınıf kodu kopyalandı' : 'Sınıf kodunu kopyala'}
                  title="Sınıf kodunu kopyala"
                >
                  {copiedId === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleCreateCode()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#14102a] transition hover:bg-white/85 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Yeni Sınıf Kodu
            </button>
            {canUseLiveTeacher && classCode && (
              <button
                type="button"
                disabled={loadingLive}
                onClick={() => void refreshClassSummary(classCode)}
                aria-label="Sınıf özetini yenile"
                title="Sınıf özetini yenile"
                className="rounded-xl border border-white/15 bg-white/8 p-2 text-slate-200 hover:bg-white/15 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingLive ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </header>

        {/* Student Join Class Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <UserPlus className="h-4 w-4 text-sky-400" />
            <span className="text-slate-300">Öğrenci misin? Sınıf koduyla katıl:</span>
            <input
              type="text"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value)}
              placeholder="10 haneli sınıf kodu"
              className="w-44 rounded-lg border border-white/15 bg-black/25 px-2.5 py-1.5 tabular-nums text-xs text-white uppercase outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={() => void handleJoinClass()}
              className="rounded-lg bg-white/10 px-3 py-1.5 font-semibold text-white hover:bg-white/20 cursor-pointer"
            >
              Sınıfa Katıl
            </button>
          </div>
          {statusMessage && (
            <span className="font-medium text-emerald-300">{statusMessage}</span>
          )}
        </div>

        {/* Summary KPI Strip */}
        <section className="mb-14 flex flex-wrap gap-x-14 gap-y-6">
          <Stat value={students.length} label={`${className}, kayıtlı öğrenci`} />
          <Stat value={avgPower} label="Ortalama güç skoru" />
          <Stat
            value={<span className="text-red-300">{atRiskCount}</span>}
            label="Riskli öğrenci (3 gündür girmeyen)"
          />
        </section>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Student List */}
          <section className="lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold tracking-tight text-white">
                Öğrenci Listesi
              </h2>
              <button
                type="button"
                onClick={() => setOnlyAtRisk((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  onlyAtRisk
                    ? 'border-red-400 bg-red-500/20 text-red-200'
                    : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
                Sadece Riskli ({atRiskCount})
              </button>
            </div>

            <div className="space-y-2.5">
              {visibleStudents.length === 0 && (
                <p className="text-white/70">
                  {!classCode
                    ? 'Önce sınıf kodu oluştur, sonra kodu öğrencilerinle paylaş.'
                    : onlyAtRisk && students.length > 0
                      ? 'Riskli öğrenci yok.'
                      : 'Bu sınıfa henüz kimse katılmadı. Kodu öğrencilerinle paylaş.'}
                </p>
              )}
              {visibleStudents.map((student) => {
                const isAtRisk = isRisky(student)
                return (
                  <motion.div
                    key={student.uid}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                      isAtRisk
                        ? 'border-red-500/55 bg-red-500/14'
                        : 'border-white/10 bg-black/25'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-semibold ${
                            isAtRisk ? 'text-red-100' : 'text-white'
                          }`}
                        >
                          {student.displayName}
                        </span>
                        <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-xs font-bold text-white/80 tabular-nums">
                          {student.level ?? 'Seviye yok'}
                        </span>
                        {isAtRisk && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                            <AlertTriangle className="h-3 w-3" />
                            {student.daysInactive === null ? 'Hiç görev çözmedi' : `${student.daysInactive} gündür yok`}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                        <span className="inline-flex items-center gap-1 text-orange-300">
                          <Flame className="h-3.5 w-3.5" />
                          {student.streak} gün seri
                        </span>
                        <span
                          className={
                            isAtRisk ? 'font-semibold text-red-300' : 'text-slate-400'
                          }
                        >
                          Son çalışma:{' '}
                          {student.daysInactive === null
                            ? 'henüz yok'
                            : student.daysInactive === 0
                              ? 'bugün'
                              : `${student.daysInactive} gün önce`}
                        </span>
                        <span className="tabular-nums text-emerald-300">
                          {student.power} Güç
                        </span>
                      </div>
                    </div>

                  </motion.div>
                )
              })}
            </div>
          </section>

          {/* Top 10 Mistake Words */}
          <section className="lg:col-span-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-semibold tracking-tight text-white">
                  En Çok Hata Yapılan 10 Kelime
                </h2>
              </div>
              
            </div>

            <div className="space-y-2.5">
              {mistakes.length === 0 && (
                <p className="text-white/70">Öğrencilerin yanlış yaptıkça zorlandıkları kelimeler burada listelenir.</p>
              )}
              {mistakes.map((item, idx) => (
                <div
                  key={item.word}
                  className="rounded-xl border border-white/10 bg-black/25 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 tabular-nums text-xs font-bold text-slate-200">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-white truncate">
                        {item.word}
                      </span>
                    </div>
                    <span className="shrink-0 tabular-nums text-rose-300 font-semibold">
                      {item.mistakes} hata
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
