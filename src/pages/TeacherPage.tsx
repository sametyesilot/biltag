import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  Flame,
  GraduationCap,
  KeyRound,
  Plus,
  RefreshCw,
  Share2,
  ShieldAlert,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react'
import type { ScenarioDef } from '@/types'
import { firebaseConfigured, useAuth } from '@/firebase'
import { createClass, getClassSummary, joinClass } from '@/teacher'
import { FloatingNav } from '@/ui/FloatingNav'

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

export interface WordMistake {
  word: string
  meaningTr: string
  areaName: string
  mistakes: number
  accuracyPct: number
}

export interface ParentReportSummary {
  token: string
  studentName: string
  className: string
  level: ScenarioDef['level']
  weekRange: string
  tasksCompleted: number
  streak: number
  power: number
  daysInactive: number
  strongestSkill: string
  focusNote: string
  learnedWords: { en: string; tr: string; area: string }[]
}

export const REPORT_STORAGE_KEY = 'biltag-parent-reports-v1'
const CLASS_CODE_STORAGE_KEY = 'biltag-teacher-class-code-v1'

export const MOCK_STUDENTS: TeacherStudent[] = [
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

export const TOP_10_MISTAKES: WordMistake[] = [
  { word: 'prescription', meaningTr: 'reçete', areaName: 'Eczane', mistakes: 27, accuracyPct: 48 },
  { word: 'split the bill', meaningTr: 'hesabı bölüşmek', areaName: 'Pizzacı', mistakes: 23, accuracyPct: 54 },
  { word: 'measuring cup', meaningTr: 'ölçü kabı', areaName: 'Mutfak', mistakes: 21, accuracyPct: 58 },
  { word: 'schedule', meaningTr: 'ders / sefer programı', areaName: 'Ulaşım', mistakes: 19, accuracyPct: 61 },
  { word: 'borrow vs lend', meaningTr: 'ödünç almak / vermek', areaName: 'Kütüphane', mistakes: 17, accuracyPct: 63 },
  { word: 'simmer', meaningTr: 'kısık ateşte pişirmek', areaName: 'Mutfak', mistakes: 16, accuracyPct: 65 },
  { word: 'available', meaningTr: 'müsait / mevcut', areaName: 'Kafe', mistakes: 14, accuracyPct: 68 },
  { word: 'symptom', meaningTr: 'belirti', areaName: 'Eczane', mistakes: 13, accuracyPct: 70 },
  { word: 'assignment', meaningTr: 'ödev', areaName: 'Okul', mistakes: 11, accuracyPct: 73 },
  { word: 'receipt', meaningTr: 'fiş / makbuz', areaName: 'Market', mistakes: 10, accuracyPct: 76 },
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
  for (const s of MOCK_STUDENTS) {
    map[s.reportToken] = buildReportSummary(s, '9-A İngilizce')
  }
  if (typeof window === 'undefined') return map
  try {
    const raw = window.localStorage.getItem(REPORT_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, ParentReportSummary>
      return { ...map, ...parsed }
    }
  } catch {
    // Ignore storage read errors.
  }
  return map
}

function generateLocalClassCode(): string {
  const chars = 'ABCDEF0123456789'
  let code = ''
  for (let i = 0; i < 10; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

function formatDaysLabel(days: number): string {
  if (days <= 0) return 'Bugün'
  if (days === 1) return 'Dün'
  return `${days} gün önce`
}

export function TeacherPage() {
  const { user: authUser } = useAuth()
  const [className, setClassName] = useState('9-A İngilizce')
  const [classCode, setClassCode] = useState(() => {
    if (typeof window === 'undefined') return 'A1B2C3D4E5'
    return window.localStorage.getItem(CLASS_CODE_STORAGE_KEY) || 'A1B2C3D4E5'
  })
  const [joinCodeInput, setJoinCodeInput] = useState('')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [onlyAtRisk, setOnlyAtRisk] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [loadingLive, setLoadingLive] = useState(false)
  const [usingLive, setUsingLive] = useState(false)
  const [liveStudents, setLiveStudents] = useState<TeacherStudent[] | null>(null)
  const [liveMistakes, setLiveMistakes] = useState<WordMistake[] | null>(null)

  const canUseLiveTeacher = Boolean(firebaseConfigured && authUser)

  async function refreshClassSummary(codeToLoad: string) {
    if (!canUseLiveTeacher || !/^[A-F0-9]{10}$/.test(codeToLoad)) return
    setLoadingLive(true)
    try {
      const res = await getClassSummary(codeToLoad)
      const mappedStudents: TeacherStudent[] = res.students.map((s) => {
        const lastMs = typeof s.lastActiveAt === 'number' ? s.lastActiveAt : 0
        const daysInactive =
          lastMs > 0
            ? Math.max(0, Math.floor((Date.now() - lastMs) / 86_400_000))
            : s.risk
              ? 3
              : 0
        const lvl =
          s.level === 'A1' || s.level === 'A2' || s.level === 'B1' || s.level === 'B2'
            ? s.level
            : 'A1'
        return {
          uid: s.uid,
          displayName: String(s.displayName || 'Öğrenci'),
          level: lvl,
          streak: typeof s.streak === 'number' ? s.streak : 0,
          daysInactive,
          lastSeenLabel: lastMs > 0 ? formatDaysLabel(daysInactive) : 'Bilinmiyor',
          power: typeof s.power === 'number' ? s.power : 0,
          completedTasksThisWeek: 0,
          reportToken: 'demo-zeynep',
          learnedWords: [],
        }
      })

      if (mappedStudents.length > 0) {
        setLiveStudents(mappedStudents)
        setUsingLive(true)
      }
      if (res.topMistakes.length > 0) {
        setLiveMistakes(
          res.topMistakes.map((m) => ({
            word: m.word,
            meaningTr: 'Sınıf hata kaydı',
            areaName: 'Genel',
            mistakes: m.count,
            accuracyPct: Math.max(25, 100 - Math.min(75, m.count * 3)),
          })),
        )
      }
    } catch {
      // Stay gracefully on demo list when classroom has no server record yet.
    } finally {
      setLoadingLive(false)
    }
  }

  useEffect(() => {
    if (canUseLiveTeacher) {
      void refreshClassSummary(classCode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canUseLiveTeacher, classCode])

  const students = liveStudents ?? MOCK_STUDENTS
  const mistakes = liveMistakes ?? TOP_10_MISTAKES

  const atRiskCount = useMemo(
    () => students.filter((s) => s.daysInactive >= 3).length,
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
    () => (onlyAtRisk ? students.filter((s) => s.daysInactive >= 3) : students),
    [students, onlyAtRisk],
  )

  async function handleCreateCode() {
    setStatusMessage(null)
    if (canUseLiveTeacher) {
      try {
        const next = await createClass()
        setClassCode(next)
        window.localStorage.setItem(CLASS_CODE_STORAGE_KEY, next)
        setStatusMessage(`Canlı sınıf kodu oluşturuldu: ${next}`)
        return
      } catch (err) {
        setStatusMessage(
          err instanceof Error ? err.message : 'Canlı sınıf oluşturulamadı.',
        )
      }
    }
    const localCode = generateLocalClassCode()
    setClassCode(localCode)
    try {
      window.localStorage.setItem(CLASS_CODE_STORAGE_KEY, localCode)
    } catch {
      // Ignore storage errors.
    }
    setStatusMessage(`Demo sınıf kodu oluşturuldu: ${localCode}`)
  }

  async function handleJoinClass() {
    const trimmed = joinCodeInput.trim().toUpperCase()
    if (!trimmed) return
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

  function handleShareReport(student: TeacherStudent) {
    const summary = buildReportSummary(student, className)
    try {
      const existing = getStoredParentReports()
      existing[student.reportToken] = summary
      window.localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(existing))
    } catch {
      // Ignore storage errors.
    }
    const url = `${window.location.origin}/rapor/${student.reportToken}`
    handleCopy(student.uid, url)
  }

  return (
    <div className="relative min-h-[100dvh] bg-[#070a12] text-slate-50">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute right-0 top-12 h-[28rem] w-[28rem] rounded-full bg-indigo-600/14 blur-[140px]" />
        <div className="absolute left-0 bottom-0 h-[24rem] w-[24rem] rounded-full bg-rose-600/12 blur-[140px]" />
      </div>

      <FloatingNav />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-28 md:px-8">
        <header className="mb-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-indigo-200">
                <GraduationCap className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Öğretmen Paneli</span>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  usingLive
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {usingLive ? 'Canlı Sınıf Verisi' : 'Demo Modu'}
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl font-[var(--font-heading)]">
              Sınıf Takibi & Risk Analizi
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              Öğrencilerinin ilerlemesini, en çok zorlanılan kelimeleri ve okul terki riski
              taşıyan öğrencileri anlık takip et.
            </p>
          </div>

          <div className="hud-glass flex flex-wrap items-center gap-2.5 rounded-2xl p-3">
            <input
              type="text"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              aria-label="Sınıf adı"
              className="w-32 rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs font-medium text-white outline-none focus:border-indigo-400"
            />
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2">
              <KeyRound className="h-4 w-4 text-emerald-300" />
              <span className="font-mono text-xs font-bold tracking-wider text-emerald-200">
                {classCode}
              </span>
              <button
                type="button"
                onClick={() => handleCopy('code', classCode)}
                className="ml-1 rounded p-1 text-emerald-200 hover:bg-emerald-500/20 cursor-pointer"
                title="Sınıf kodunu kopyala"
              >
                {copiedId === 'code' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={() => void handleCreateCode()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Yeni Sınıf Kodu
            </button>
            {canUseLiveTeacher && (
              <button
                type="button"
                disabled={loadingLive}
                onClick={() => void refreshClassSummary(classCode)}
                title="Sınıf özetini yenile"
                className="rounded-xl border border-white/15 bg-white/8 p-2 text-slate-200 hover:bg-white/15 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingLive ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </header>

        {/* Student Join Class Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <UserPlus className="h-4 w-4 text-sky-400" />
            <span className="text-slate-300">Öğrenci misin? Sınıf koduyla katıl:</span>
            <input
              type="text"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value)}
              placeholder="10 haneli sınıf kodu"
              className="w-44 rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white uppercase outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={() => void handleJoinClass()}
              className="rounded-lg bg-sky-600 px-3 py-1.5 font-semibold text-white hover:bg-sky-500 cursor-pointer"
            >
              Sınıfa Katıl
            </button>
          </div>
          {statusMessage && (
            <span className="font-medium text-emerald-300">{statusMessage}</span>
          )}
        </div>

        {/* Summary KPI Strip */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="hud-glass rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Kayıtlı Öğrenci</span>
              <Users className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white font-[var(--font-mono)]">
              {students.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">{className}</p>
          </div>

          <div className="hud-glass rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Ortalama Güç Skoru</span>
              <Zap className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-300 font-[var(--font-mono)]">
              {avgPower}
            </p>
            <p className="mt-1 text-xs text-slate-400">Haftalık sınıf ortalaması</p>
          </div>

          <div className="rounded-2xl border border-red-500/40 bg-red-500/12 p-4 shadow-lg">
            <div className="flex items-center justify-between text-xs text-red-200">
              <span>Riskli Öğrenci (3+ gün yok)</span>
              <ShieldAlert className="h-4 w-4 text-red-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-red-300 font-[var(--font-mono)]">
              {atRiskCount}
            </p>
            <p className="mt-1 text-xs text-red-200/80">
              Takip ve geri dönüş desteği önerilir
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Student List */}
          <section className="lg:col-span-7 hud-glass rounded-2xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-white font-[var(--font-heading)]">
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
              {visibleStudents.map((student) => {
                const isAtRisk = student.daysInactive >= 3
                return (
                  <motion.div
                    key={student.uid}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                      isAtRisk
                        ? 'border-red-500/55 bg-red-500/14'
                        : 'border-white/10 bg-slate-900/60'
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
                        <span className="rounded-md border border-indigo-400/35 bg-indigo-500/15 px-2 py-0.5 text-[11px] font-bold text-indigo-200 font-mono">
                          {student.level}
                        </span>
                        {isAtRisk && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
                            <AlertTriangle className="h-3 w-3" />
                            Riskli ({student.daysInactive} gün)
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
                          Son giriş: {student.lastSeenLabel}
                        </span>
                        <span className="font-mono text-emerald-300">
                          ⚡ {student.power} Güç
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleShareReport(student)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        {copiedId === student.uid ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Share2 className="h-3.5 w-3.5" />
                        )}
                        {copiedId === student.uid ? 'Link Kopyalandı' : 'Veli Linki'}
                      </button>
                      <Link
                        to={`/rapor/${student.reportToken}`}
                        className="rounded-lg bg-indigo-500/20 border border-indigo-400/35 px-2.5 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/30"
                      >
                        Rapor
                      </Link>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </section>

          {/* Top 10 Mistake Words */}
          <section className="lg:col-span-5 hud-glass rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-amber-400" />
                <h2 className="text-lg font-bold text-white font-[var(--font-heading)]">
                  En Çok Hata Yapılan 10 Kelime
                </h2>
              </div>
              <span className="text-xs text-slate-400 font-mono">Top 10</span>
            </div>

            <div className="space-y-2.5">
              {mistakes.map((item, idx) => (
                <div
                  key={item.word}
                  className="rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 font-mono text-[11px] font-bold text-slate-200">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-white truncate">
                        {item.word}
                      </span>
                      <span className="text-slate-400 truncate">— {item.meaningTr}</span>
                    </div>
                    <span className="shrink-0 font-mono text-rose-300 font-semibold">
                      {item.mistakes} hata
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>{item.areaName}</span>
                    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400"
                        style={{ width: `${100 - item.accuracyPct}%` }}
                      />
                    </div>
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
