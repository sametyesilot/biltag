import { useEffect, useMemo, useState } from 'react'
import { Check, X } from 'lucide-react'
import { CHOICE, CHOICE_IDLE, PRIMARY, Panel, Progress, SECONDARY } from '../room/kit.tsx'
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
  onClose: () => void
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

  const footer = finished && (
    <div className="flex gap-2">
      <button type="button" onClick={handleRestart} className={`${SECONDARY} flex-1`}>
        Yeniden çöz
      </button>
      <button type="button" onClick={onClose} className={`${PRIMARY} flex-1`}>
        Odaya dön
      </button>
    </div>
  )

  return (
    <Panel
      title="Sınav Köşesi"
      subtitle={`YDS ve YKS-Dil denemesi, ${formatExamDuration(elapsedSec)}`}
      onClose={onClose}
      footer={footer || undefined}
    >
      {!finished && current ? (
        <div key={current.id}>
          <div className="flex items-center gap-3 text-sm tabular-nums text-white/65">
            <Progress done={index} total={questions.length} label={`Soru ${index + 1} / ${questions.length}`} />
            {index + 1} / {questions.length}
          </div>
          <p className="mt-4 text-sm text-white/65">{current.topic}</p>
          <p lang="en" className="mt-1 text-lg font-medium leading-snug">{current.question}</p>
          <div className="mt-4 space-y-2">
            {current.options.map((opt, optIdx) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(optIdx)}
                className={`${CHOICE} ${CHOICE_IDLE} flex gap-3`}
              >
                <span className="text-white/60">{String.fromCharCode(65 + optIdx)}</span>
                {opt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <p className="text-2xl font-semibold tabular-nums">
            {analysis.totalCorrect} / {analysis.totalQuestions} doğru
          </p>
          <p className="mt-1 text-sm text-white/75">Yüzde {analysis.overallPct}, süre {formatExamDuration(elapsedSec)}</p>
          {rewardNote && <p role="status" className="mt-2 text-sm font-medium text-gold">{rewardNote}</p>}

          <h3 className="mt-6 font-semibold">Konulara göre</h3>
          <ul className="mt-2 space-y-3 text-sm">
            {analysis.byTopic.map((row) => (
              <li key={row.topic}>
                <div className="flex justify-between">
                  <span>{row.topic}</span>
                  <span className="tabular-nums text-white/75">{row.correct} / {row.total}</span>
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/15">
                  <div className={`h-full rounded-full ${row.pct >= 70 ? 'bg-good' : 'bg-gold'}`} style={{ width: `${row.pct}%` }} />
                </div>
              </li>
            ))}
          </ul>

          <h3 className="mt-6 font-semibold">Cevaplar</h3>
          <ul className="mt-1 divide-y divide-white/10 text-sm">
            {questions.map((q) => {
              const ok = selected[q.id] === q.answer
              return (
                <li key={q.id} className="flex gap-2.5 py-3">
                  {ok ? (
                    <Check aria-label="Doğru" className="mt-0.5 size-4 shrink-0 text-good" strokeWidth={2} />
                  ) : (
                    <X aria-label="Yanlış" className="mt-0.5 size-4 shrink-0 text-bad" strokeWidth={2} />
                  )}
                  <div>
                    <p className="font-medium">{q.options[q.answer]}</p>
                    <p className="mt-0.5 text-white/65">{q.explanation}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Panel>
  )
}
