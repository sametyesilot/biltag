import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import {
  MOCK_EXAM_QUESTIONS,
  analyzeExamByTopic,
  formatExamDuration,
} from './examUtils.ts'
import type { ExamQuestion } from './examUtils.ts'
import type { Reward } from '../../types/index.ts'

interface ExamContentFile {
  questions?: ExamQuestion[]
}

const examModules = import.meta.glob<{ default: ExamContentFile }>(
  '../../../content/exam.json',
  { eager: true },
)

function loadExamQuestions(): ExamQuestion[] {
  for (const mod of Object.values(examModules)) {
    if (mod.default?.questions && mod.default.questions.length > 0) {
      return mod.default.questions
    }
  }
  return MOCK_EXAM_QUESTIONS
}

export interface ExamCornerPanelProps {
  /** Resolves to the paid reward, or undefined when today's exam reward was already taken. */
  onComplete?: (scorePct: number) => Promise<Reward | undefined>
  onClose?: () => void
}

export function ExamCornerPanel({ onComplete, onClose }: ExamCornerPanelProps) {
  const questions = useMemo(() => loadExamQuestions(), [])
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<Record<string, number>>({})
  const [elapsedSec, setElapsedSec] = useState(0)
  const [finished, setFinished] = useState(false)
  const [rewardNote, setRewardNote] = useState<string | null>(null)

  useEffect(() => {
    if (finished) return
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [finished])

  const current = questions[index]
  const analysis = useMemo(
    () => analyzeExamByTopic(questions, selected),
    [questions, selected],
  )

  function handleAnswer(optionIdx: number) {
    if (!current || finished) return
    const nextSelected = { ...selected, [current.id]: optionIdx }
    setSelected(nextSelected)

    if (index + 1 < questions.length) {
      setIndex((i) => i + 1)
    } else {
      setFinished(true)
      const res = analyzeExamByTopic(questions, nextSelected)
      setRewardNote('Ödül kaydediliyor…')
      onComplete?.(res.overallPct)
        .then((reward) =>
          setRewardNote(
            reward ? `Ödül: +${reward.coin} Coin` : 'Bugünün sınav ödülünü aldın. Yarın yeniden kazanabilirsin.',
          ),
        )
        .catch((error: Error) => setRewardNote(`Ödül kaydedilemedi: ${error.message}`))
    }
  }

  function handleRestart() {
    setIndex(0)
    setSelected({})
    setElapsedSec(0)
    setFinished(false)
    setRewardNote(null)
  }

  return (
    <div className="hud-glass-strong rounded-2xl p-5 text-slate-50">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <BookOpenCheck className="h-4 w-4 text-sky-400" />
          <div>
            <h3 className="text-sm font-bold text-white">
              Sınav Köşesi (YDS / YKS-Dil)
            </h3>
            <p className="text-xs text-slate-400">
              Ücretsiz deneme · konu bazlı analiz
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-xs tabular-nums text-sky-200">
            <Clock className="h-3.5 w-3.5" />
            {formatExamDuration(elapsedSec)}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
            >
              Kapat
            </button>
          )}
        </div>
      </div>

      {!finished && current ? (
        <motion.div
          key={current.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="rounded-full bg-white/10 border border-white/20 px-2.5 py-0.5 text-xs font-medium text-white/80">
              Konu: {current.topic}
            </span>
            <span className="tabular-nums">
              Soru {index + 1} / {questions.length}
            </span>
          </div>

          <p className="text-sm font-medium leading-relaxed text-white">
            {current.question}
          </p>

          <div className="space-y-2">
            {current.options.map((opt, optIdx) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(optIdx)}
                className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-left text-xs font-medium text-slate-100 transition hover:border-sky-400/60 hover:bg-sky-500/15 cursor-pointer"
              >
                <span className="mr-2 tabular-nums text-sky-300">
                  {String.fromCharCode(65 + optIdx)}.
                </span>
                {opt}
              </button>
            ))}
          </div>
        </motion.div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-emerald-400/35 bg-emerald-500/12 p-3.5">
            <div className="flex items-center gap-2.5">
              <Award className="h-5 w-5 text-emerald-300" />
              <div>
                <p className="text-sm font-bold text-white">
                  Sonuç: {analysis.totalCorrect} / {analysis.totalQuestions} (%{analysis.overallPct})
                </p>
                <p className="text-xs text-emerald-200/80">
                  Süre: {formatExamDuration(elapsedSec)}
                </p>
                {rewardNote && (
                  <p role="status" className="text-xs text-white">
                    {rewardNote}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/15 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Tekrar
            </button>
          </div>

          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <BarChart3 className="h-3.5 w-3.5 text-sky-400" />
              Konu Etiketine Göre Analiz
            </h4>
            <div className="space-y-2">
              {analysis.byTopic.map((row) => (
                <div
                  key={row.topic}
                  className="rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-white">{row.topic}</span>
                    <span className="tabular-nums text-slate-300">
                      {row.correct}/{row.total} (%{row.pct})
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        row.pct >= 70 ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
            {questions.map((q) => {
              const ok = selected[q.id] === q.answer
              return (
                <div
                  key={q.id}
                  className="flex items-start gap-2 rounded-lg border border-white/8 bg-black/25 p-2 text-xs"
                >
                  {ok ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  )}
                  <div>
                    <p className="font-medium text-slate-200">{q.topic}: {q.options[q.answer]}</p>
                    <p className="text-slate-400">{q.explanation}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
