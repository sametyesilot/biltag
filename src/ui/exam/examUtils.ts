export interface ExamQuestion {
  id: string
  topic: string
  level?: 'A1' | 'A2' | 'B1' | 'B2'
  question: string
  options: string[]
  answer: number
  explanation: string
}

export interface TopicAnalysisRow {
  topic: string
  correct: number
  total: number
  pct: number
}

export interface ExamAnalysis {
  totalCorrect: number
  totalQuestions: number
  overallPct: number
  byTopic: TopicAnalysisRow[]
}

export const MOCK_EXAM_QUESTIONS: ExamQuestion[] = [
  {
    id: 'ex-1',
    topic: 'Tense',
    level: 'B1',
    question: 'By the time the librarian arrived, we ___ all the reference books.',
    options: ['already found', 'had already found', 'have already been finding', 'will already find'],
    answer: 1,
    explanation: 'Geçmişteki bir olaydan daha önce tamamlanmış eylem için Past Perfect (had + V3) kullanılır.',
  },
  {
    id: 'ex-2',
    topic: 'Vocabulary',
    level: 'B1',
    question: 'Could you tell me if this rare edition is ___ for borrowing?',
    options: ['available', 'avoidable', 'ambitious', 'accurate'],
    answer: 0,
    explanation: '"available" ödünç alınabilir / müsait anlamında kullanılır.',
  },
  {
    id: 'ex-3',
    topic: 'Preposition',
    level: 'A2',
    question: 'The quiet study corner is ___ the second floor, next to the science shelf.',
    options: ['in', 'on', 'at', 'by'],
    answer: 1,
    explanation: 'Kat numaralarından bahsederken "on the second floor" kalıbı kullanılır.',
  },
  {
    id: 'ex-4',
    topic: 'Phrasal Verb',
    level: 'B2',
    question: 'Please ___ the form before Friday to renew your library membership.',
    options: ['fill in', 'put off', 'turn down', 'break into'],
    answer: 0,
    explanation: '"fill in" bir formu doldurmak anlamındaki phrasal verb\'dür.',
  },
  {
    id: 'ex-5',
    topic: 'Reading',
    level: 'B1',
    question: '"Silent zone: Keep devices muted." What does this sign ask visitors to do?',
    options: [
      'Leave the building immediately',
      'Turn off sound on phones and laptops',
      'Speak loudly at the desk',
      'Return books before noon',
    ],
    answer: 1,
    explanation: '"Keep devices muted" cihazların sesini kapalı tutmayı ifade eder.',
  },
]

export function formatExamDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function analyzeExamByTopic(
  questions: ExamQuestion[],
  selectedAnswers: Record<string, number>,
): ExamAnalysis {
  const topicTotals = new Map<string, { correct: number; total: number }>()
  let totalCorrect = 0

  for (const q of questions) {
    const entry = topicTotals.get(q.topic) ?? { correct: 0, total: 0 }
    entry.total += 1
    if (selectedAnswers[q.id] === q.answer) {
      entry.correct += 1
      totalCorrect += 1
    }
    topicTotals.set(q.topic, entry)
  }

  const byTopic: TopicAnalysisRow[] = [...topicTotals.entries()].map(
    ([topic, stats]) => ({
      topic,
      correct: stats.correct,
      total: stats.total,
      pct: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    }),
  )

  return {
    totalCorrect,
    totalQuestions: questions.length,
    overallPct:
      questions.length > 0
        ? Math.round((totalCorrect / questions.length) * 100)
        : 0,
    byTopic,
  }
}
