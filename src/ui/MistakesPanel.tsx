import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  Volume2,
  X,
  XCircle,
} from 'lucide-react'
import { recordTaskResult, useAdaptiveUser, useAuth, useUserStats } from '@/firebase'
import type { ReviewCard } from '@/game/adaptive'
import { getAllAreas } from './contentLoader'
import { withLevelWords } from './randomScenarioLoader'
import { accessibilityActions, useAccessibility } from './accessibility'
import { chip, cta } from './PageHeader'
import {
  applyLocalReviewAnswer,
  buildMistakeEntries,
  buildReviewPracticeTask,
  checkReviewTypingAnswer,
  formatReviewSchedule,
  type MistakeEntry,
  type ReviewPracticeTask,
} from './mistakesModel'

interface MistakesPanelProps {
  open: boolean
  onClose: () => void
}

type FilterTab = 'all' | 'due' | 'scheduled'

const EASE_OUT = [0.16, 1, 0.3, 1] as const

export function MistakesPanel({ open, onClose }: MistakesPanelProps) {
  const navigate = useNavigate()
  const { user: firebaseUser } = useAuth()
  const adaptive = useAdaptiveUser()
  const stats = useUserStats()
  const { reducedMotion } = useAccessibility()
  const [areas, setAreas] = useState(getAllAreas)

  // Most practised words are in the level lists; without them a word has no Turkish here.
  useEffect(() => {
    if (!open) return
    let alive = true
    void withLevelWords(getAllAreas()).then((full) => alive && setAreas(full))
    return () => {
      alive = false
    }
  }, [open])

  const [filter, setFilter] = useState<FilterTab>('all')
  const [localQueueOverride, setLocalQueueOverride] = useState<ReviewCard[] | null>(null)
  const [activeEntry, setActiveEntry] = useState<MistakeEntry | null>(null)
  const [practiceTask, setPracticeTask] = useState<ReviewPracticeTask | null>(null)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [typingInput, setTypingInput] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  // Reset local optimistic override when remote reviewQueue changes
  useEffect(() => {
    setLocalQueueOverride(null)
  }, [adaptive.reviewQueue])

  // Esc key closes panel
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const effectiveQueue = localQueueOverride ?? adaptive.reviewQueue ?? []
  const now = Date.now()
  const entries = useMemo(
    () => buildMistakeEntries(effectiveQueue, stats.wrongWords, areas, now),
    [effectiveQueue, stats.wrongWords, areas, now],
  )

  const dueEntries = useMemo(() => entries.filter((e) => e.status === 'due'), [entries])
  const scheduledEntries = useMemo(
    () => entries.filter((e) => e.status === 'scheduled'),
    [entries],
  )

  const visibleEntries = useMemo(() => {
    if (filter === 'due') return dueEntries
    if (filter === 'scheduled') return scheduledEntries
    return entries
  }, [entries, dueEntries, scheduledEntries, filter])

  function startPractice(entry: MistakeEntry) {
    setActiveEntry(entry)
    setPracticeTask(buildReviewPracticeTask(entry, areas))
    setSelectedOption(null)
    setTypingInput('')
    setFeedback(null)
  }

  async function submitPracticeResult(correct: boolean) {
    if (!activeEntry || saving) return
    const outcome = applyLocalReviewAnswer(effectiveQueue, activeEntry.term, correct, Date.now())
    setLocalQueueOverride(outcome.nextQueue)

    if (correct) {
      setFeedback({
        ok: true,
        text: outcome.mastered
          ? `"${activeEntry.term}" tamamen öğrenildi ve tekrar kuyruğundan çıktı!`
          : `Doğru! "${activeEntry.term}" sonraki tekrara (${outcome.nextStep === 1 ? '3 gün' : '7 gün'}) ertelendi.`,
      })
    } else {
      setFeedback({
        ok: false,
        text: activeEntry.tr
          ? `Doğru karşılık: "${activeEntry.term}" = ${activeEntry.tr}. Yarın tekrar karşına çıkacak.`
          : `Doğru yazım: "${activeEntry.term}". Yarın tekrar karşına çıkacak.`,
      })
    }

    if (firebaseUser) {
      setSaving(true)
      try {
        await recordTaskResult({
          areaId: activeEntry.areaId ?? 'room',
          taskType: 'vocabulary',
          correct,
          word: activeEntry.term,
        })
      } catch {
        // Offline outbox or transient error handled gracefully; local queue already updated
      } finally {
        setSaving(false)
      }
    }
  }

  function handleOptionClick(idx: number) {
    if (!practiceTask || feedback) return
    setSelectedOption(idx)
    void submitPracticeResult(idx === practiceTask.correctIndex)
  }

  function handleTypingSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!practiceTask || !activeEntry || feedback || !typingInput.trim()) return
    const ok = checkReviewTypingAnswer(activeEntry.term, typingInput)
    void submitPracticeResult(ok)
  }

  function handleNextDue() {
    const next = dueEntries.find((e) => e.key !== activeEntry?.key)
    if (next) {
      startPractice(next)
    } else {
      setActiveEntry(null)
      setPracticeTask(null)
      setFeedback(null)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 flex justify-end"
          style={{ zIndex: 'var(--z-modal)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Yanlışlarım ve Tekrar Kuyruğu"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70"
          />

          <motion.aside
            initial={{ x: reducedMotion ? 0 : 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: reducedMotion ? 0 : 40, opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.28, ease: EASE_OUT }}
            className="relative flex h-full w-full max-w-xl flex-col border-s border-white/12 bg-[#0b0b14] text-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-white">Yanlışlarım</h2>
                <p className="mt-1 text-sm text-white/65">
                  Yanlış yaptığın kelimeleri 1-3-7 gün aralıklı tekrarla pekiştir.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Yanlışlarım panelini kapat"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {/* Stats & Quick Start */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-2xl font-semibold tabular-nums text-amber-300">
                    {dueEntries.length}
                  </p>
                  <p className="text-xs text-white/60">Tekrarı gelen</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold tabular-nums text-white">
                    {entries.length}
                  </p>
                  <p className="text-xs text-white/60">Toplam kayıt</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold tabular-nums text-emerald-300">
                    {scheduledEntries.length}
                  </p>
                  <p className="text-xs text-white/60">Planlı</p>
                </div>
              </div>

              {dueEntries.length > 0 && !activeEntry && (
                <button
                  type="button"
                  onClick={() => startPractice(dueEntries[0])}
                  className={cta}
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2} />
                  <span>Tekrara Başla</span>
                </button>
              )}
            </div>

            {/* Active Practice Box */}
            {activeEntry && practiceTask && (
              <div className="border-b border-white/12 bg-white/[0.04] px-6 py-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-amber-300">
                      Tekrar Görevi · Aşama {activeEntry.step + 1}/3
                    </span>
                    {activeEntry.areaName && (
                      <span className="text-xs text-white/55">· {activeEntry.areaName}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => accessibilityActions.speak(activeEntry.term, { force: true })}
                      aria-label={`${activeEntry.term} kelimesini dinle`}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                    >
                      <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveEntry(null)
                        setPracticeTask(null)
                        setFeedback(null)
                      }}
                      className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/75 hover:bg-white/20 hover:text-white cursor-pointer"
                    >
                      Listeye dön
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-lg font-semibold text-white">{practiceTask.prompt}</p>
                {practiceTask.example && (
                  <p lang="en" className="mt-1 text-xs italic text-white/60">
                    “{practiceTask.example}”
                  </p>
                )}

                {practiceTask.mode === 'choice' && practiceTask.options ? (
                  <div className="mt-4 grid gap-2">
                    {practiceTask.options.map((opt, idx) => {
                      const chosen = selectedOption === idx
                      const isRight = idx === practiceTask.correctIndex
                      let cls = 'bg-white/10 text-white hover:bg-white hover:text-[#14102a]'
                      if (feedback && isRight) {
                        cls = 'bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/60'
                      } else if (feedback && chosen && !isRight) {
                        cls = 'bg-rose-500/25 text-rose-100 ring-1 ring-rose-400/60'
                      }
                      return (
                        <button
                          key={`${idx}-${opt}`}
                          type="button"
                          disabled={Boolean(feedback)}
                          onClick={() => handleOptionClick(idx)}
                          className={`min-h-11 cursor-pointer rounded-xl px-4 py-2.5 text-start text-sm font-medium transition-colors disabled:cursor-default ${cls}`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <form onSubmit={handleTypingSubmit} className="mt-4 flex gap-2">
                    <input
                      type="text"
                      lang="en"
                      value={typingInput}
                      onChange={(e) => setTypingInput(e.target.value)}
                      disabled={Boolean(feedback)}
                      placeholder="İngilizce kelimeyi yaz..."
                      className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={Boolean(feedback) || !typingInput.trim()}
                      className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#14102a] hover:bg-white/85 disabled:opacity-40 cursor-pointer"
                    >
                      Kontrol Et
                    </button>
                  </form>
                )}

                {feedback && (
                  <div className="mt-4 space-y-3">
                    <div
                      role="status"
                      className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs ${
                        feedback.ok
                          ? 'bg-emerald-500/15 text-emerald-100'
                          : 'bg-rose-500/15 text-rose-100'
                      }`}
                    >
                      {feedback.ok ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" strokeWidth={1.75} />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-300" strokeWidth={1.75} />
                      )}
                      <span>{feedback.text}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {dueEntries.some((e) => e.key !== activeEntry.key) && (
                        <button
                          type="button"
                          onClick={handleNextDue}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#14102a] hover:bg-white/85"
                        >
                          <span>Sıradaki Tekrar</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                      )}
                      {activeEntry.areaId && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose()
                            navigate(`/area/${activeEntry.areaId}`)
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/20"
                        >
                          <span>{activeEntry.areaName} Odasına Git</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Filters */}
            <div className="flex flex-wrap gap-2 border-b border-white/10 px-6 py-3">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={chip(filter === 'all')}
              >
                Tümü ({entries.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('due')}
                className={chip(filter === 'due')}
              >
                Tekrarı Gelenler ({dueEntries.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('scheduled')}
                className={chip(filter === 'scheduled')}
              >
                Planlananlar ({scheduledEntries.length})
              </button>
            </div>

            {/* Word List */}
            <div className="flex-1 overflow-y-auto px-6 py-2">
              {visibleEntries.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <BookOpen className="h-8 w-8 text-white/35" strokeWidth={1.5} />
                  <p className="mt-3 text-base font-medium text-white">
                    {entries.length === 0
                      ? 'Henüz yanlış yapılan kelime yok.'
                      : 'Bu filtrede kelime bulunmuyor.'}
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-white/55">
                    Odalarda görev çözerken zorlandığın kelimeler otomatik olarak buraya eklenir.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-white/10">
                  {visibleEntries.map((entry) => {
                    const scheduleLabel = formatReviewSchedule(entry, now)
                    const isDue = entry.status === 'due'
                    return (
                      <li
                        key={entry.key}
                        className="flex items-center justify-between gap-3 py-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span lang="en" className="truncate text-base font-semibold text-white">
                              {entry.term}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                accessibilityActions.speak(entry.term, { force: true })
                              }
                              aria-label={`${entry.term} telaffuzunu dinle`}
                              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
                            >
                              <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          </div>
                          {entry.tr && (
                            <p className="truncate text-sm text-white/70">{entry.tr}</p>
                          )}
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/55">
                            <span
                              className={
                                isDue
                                  ? 'font-semibold text-amber-300'
                                  : entry.status === 'mastered'
                                    ? 'text-emerald-300'
                                    : 'text-white/60'
                              }
                            >
                              {scheduleLabel}
                            </span>
                            <span>·</span>
                            <span>Aşama {entry.step + 1}/3</span>
                            <span>·</span>
                            <span className="tabular-nums">{entry.missCount} hata</span>
                            {entry.areaName && (
                              <>
                                <span>·</span>
                                <span>{entry.areaName}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startPractice(entry)}
                            className={`min-h-9 cursor-pointer rounded-full px-3.5 text-xs font-semibold transition-colors ${
                              isDue
                                ? 'bg-white text-[#14102a] hover:bg-white/85'
                                : 'bg-white/10 text-white hover:bg-white/20'
                            }`}
                          >
                            Tekrar Et
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
