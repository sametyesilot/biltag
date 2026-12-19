import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CheckCircle2,
  Clock,
  GraduationCap,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react'
import { accessibilityActions } from './accessibility'
import { appActions } from './appStore'

interface ExamQuestion {
  id: string
  topic: string
  question: string
  options: string[]
  answer: number
  explanation?: string
}

interface ExamBundle {
  title?: string
  durationSeconds?: number
  questions: ExamQuestion[]
}

const examModules = import.meta.glob<{ default: ExamBundle }>(
  '../../content/exam.json',
  { eager: true },
)

const FALLBACK_EXAM: ExamBundle = {
  title: 'YDS / YKS-Dil Ücretsiz Mini Deneme',
  durationSeconds: 180,
  questions: [
    {
      id: 'ex-1',
      topic: 'Kelime (Vocabulary)',
      question:
        'Public libraries play a ___ role in giving every student equal access to books.',
      options: ['vital', 'narrow', 'fragile', 'absent'],
      answer: 0,
      explanation: "'vital role' = hayati rol.",
    },
    {
      id: 'ex-2',
      topic: 'Dilbilgisi (Grammar)',
      question: 'By the time the semester ended, she ___ twelve English novels.',
      options: ['reads', 'had read', 'has reading', 'will read'],
      answer: 1,
      explanation: "'By the time + past' yapısıyla Past Perfect ('had read') kullanılır.",
    },
    {
      id: 'ex-3',
      topic: 'Bağlaçlar (Conjunctions)',
      question: '___ the exam was challenging, most students stayed calm and finished on time.',
      options: ['Because', 'Despite', 'Although', 'Unless'],
      answer: 2,
      explanation: "Tam cümle önünde zıtlık için 'Although' kullanılır.",
    },
    {
      id: 'ex-4',
      topic: 'Okuma-Anlama (Reading)',
      question:
        '"Practicing five minutes every day builds stronger habits than cramming once a month." What is the main idea?',
      options: [
        'Monthly cramming is best for exams.',
        'Consistent short daily practice beats rare long sessions.',
        'Students should only read once a week.',
        'Habits cannot be built with English practice.',
      ],
      answer: 1,
      explanation: 'Düzenli kısa günlük pratik, ayda bir yoğun çalışmadan daha etkilidir.',
    },
    {
      id: 'ex-5',
      topic: 'Deyim / Phrasal Verb',
      question: 'If you do not know a word, you can ___ it ___ in the library dictionary.',
      options: ['look / up', 'give / over', 'turn / off', 'break / into'],
      answer: 0,
      explanation: "'look up' = sözlükte aramak.",
    },
    {
      id: 'ex-6',
      topic: 'Kelime (Vocabulary)',
      question: 'The mentor offered ___ feedback that immediately helped the student improve.',
      options: ['constructive', 'silent', 'empty', 'distant'],
      answer: 0,
      explanation: "'constructive feedback' = yapıcı geri bildirim.",
    },
  ],
}

interface ExamCornerModalProps {
  open: boolean
  extraSeconds?: number
  onClose: () => void
  onRewardEarned?: (coin: number, areaToken: number) => void
}

export function ExamCornerModal({
  open,
  extraSeconds = 0,
  onClose,
  onRewardEarned,
}: ExamCornerModalProps) {
  const examData = useMemo<ExamBundle>(() => {
    const first = Object.values(examModules)[0]?.default
    if (first?.questions && first.questions.length > 0) return first
    return FALLBACK_EXAM
  }, [])

  const totalDuration = (examData.durationSeconds ?? 180) + extraSeconds
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [secondsLeft, setSecondsLeft] = useState(totalDuration)
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    if (!open || finished) return
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setFinished(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [open, finished])

  function handleReset() {
    setIdx(0)
    setAnswers({})
    setSecondsLeft(totalDuration)
    setFinished(false)
  }

  function handleFinish(finalAnswers: Record<number, number>) {
    setFinished(true)
    const correctCount = examData.questions.filter(
      (q, i) => finalAnswers[i] === q.answer,
    ).length
    const coinReward = Math.max(10, correctCount * 8)
    const tokenReward = Math.max(1, Math.ceil(correctCount / 2))
    const applied = appActions.awardTaskReward('library', {
      coin: coinReward,
      areaToken: tokenReward,
    })
    onRewardEarned?.(applied.coin, applied.areaToken)
  }

  function handleChoose(optIdx: number) {
    const next = { ...answers, [idx]: optIdx }
    setAnswers(next)
    if (idx + 1 < examData.questions.length) {
      setIdx((p) => p + 1)
    } else {
      handleFinish(next)
    }
  }

  const topicBreakdown = useMemo(() => {
    const map = new Map<string, { correct: number; total: number }>()
    examData.questions.forEach((q, i) => {
      const entry = map.get(q.topic) ?? { correct: 0, total: 0 }
      entry.total += 1
      if (answers[i] === q.answer) entry.correct += 1
      map.set(q.topic, entry)
    })
    return Array.from(map.entries())
  }, [answers, examData.questions])

  const totalCorrect = examData.questions.filter((q, i) => answers[i] === q.answer).length
  const currentQ = examData.questions[idx]
  const mins = Math.floor(secondsLeft / 60)
  const secs = secondsLeft % 60

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          style={{ zIndex: 'var(--z-modal)' }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Kütüphane Sınav Köşesi"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
            className="hud-glass-strong flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[1.75rem] text-slate-100"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
                  <GraduationCap className="h-5 w-5" strokeWidth={1.5} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-white font-[var(--font-heading)]">
                    Sınav Köşesi — {examData.title ?? 'Ücretsiz Deneme'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Alt Tema 2.02 · Ücretsiz YDS / YKS-Dil Pratiği
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold font-[var(--font-mono)] tabular-nums ${
                    secondsLeft <= 30
                      ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                      : 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Sınav köşesini kapat"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-300 hover:bg-white/15 cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {!finished && currentQ ? (
                <div className="space-y-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full border border-sky-400/35 bg-sky-500/12 px-3 py-0.5 font-medium text-sky-200">
                      {currentQ.topic}
                    </span>
                    <span className="font-[var(--font-mono)] text-slate-400">
                      Soru {idx + 1} / {examData.questions.length}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <p className="text-base font-semibold leading-relaxed text-white">
                      {currentQ.question}
                    </p>
                    <button
                      type="button"
                      onClick={() => accessibilityActions.speak(currentQ.question, { force: true })}
                      aria-label="Soruyu sesli oku"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-indigo-300 hover:bg-white/15 cursor-pointer"
                    >
                      <Volume2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {currentQ.options.map((opt, optIdx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleChoose(optIdx)}
                        className="flex items-center justify-between rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 text-left text-sm text-slate-100 transition-colors hover:border-indigo-400/60 hover:bg-indigo-500/15 cursor-pointer"
                      >
                        <span>{opt}</span>
                        <span className="font-[var(--font-mono)] text-xs text-slate-400">
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/12 p-4">
                    <CheckCircle2 className="h-8 w-8 text-emerald-300 shrink-0" strokeWidth={1.5} />
                    <div>
                      <h3 className="text-base font-bold text-white font-[var(--font-heading)]">
                        Deneme Tamamlandı: {totalCorrect} / {examData.questions.length} Doğru
                      </h3>
                      <p className="text-xs text-emerald-100/90">
                        Kütüphane puanın hesabına eklendi. Aşağıda konu bazlı analizini görebilirsin.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Konu Analizi
                    </h4>
                    {topicBreakdown.map(([topic, stat]) => {
                      const pct = Math.round((stat.correct / stat.total) * 100)
                      return (
                        <div
                          key={topic}
                          className="rounded-xl border border-white/10 bg-[#0b101b] p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-100">{topic}</span>
                            <span className="font-[var(--font-mono)] font-bold text-emerald-300">
                              {stat.correct}/{stat.total} (%{pct})
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 origin-left"
                              style={{ transform: `scaleX(${Math.max(0.05, pct / 100)})` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-medium text-white hover:bg-white/15 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Tekrar Çöz</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-full bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                    >
                      Kütüphaneye Dön
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
