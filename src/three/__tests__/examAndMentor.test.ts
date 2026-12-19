import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  analyzeExamByTopic,
  formatExamDuration,
} from '../../ui/exam/examUtils.ts'
import { buildMentorTip } from '../../ui/mentor/mentorUtils.ts'

describe('examUtils & mentorUtils (T-11)', () => {
  it('computes per-topic accuracy breakdown and formats timer mm:ss', () => {
    const questions = [
      { id: 'q1', topic: 'Tense', question: 'Q1', options: ['a', 'b'], answer: 0, explanation: 'e1' },
      { id: 'q2', topic: 'Tense', question: 'Q2', options: ['a', 'b'], answer: 1, explanation: 'e2' },
      { id: 'q3', topic: 'Vocabulary', question: 'Q3', options: ['a', 'b'], answer: 0, explanation: 'e3' },
    ]
    const analysis = analyzeExamByTopic(questions, { q1: 0, q2: 0, q3: 0 })
    assert.equal(analysis.totalCorrect, 2)
    assert.equal(analysis.totalQuestions, 3)

    const tense = analysis.byTopic.find((t) => t.topic === 'Tense')
    assert.equal(tense?.correct, 1)
    assert.equal(tense?.total, 2)
    assert.equal(tense?.pct, 50)

    const vocab = analysis.byTopic.find((t) => t.topic === 'Vocabulary')
    assert.equal(vocab?.pct, 100)

    assert.equal(formatExamDuration(65), '01:05')
  })

  it('builds a contextual mentor tip from area phrases and vocabulary', () => {
    const tip = buildMentorTip({
      areaName: 'Kütüphane',
      phrases: [{ en: 'Could I borrow this book?', tr: 'Bu kitabı ödünç alabilir miyim?', context: 'Ödünç alma' }],
      vocabulary: [{ en: 'due date', tr: 'iade tarihi', example: 'When is the due date?' }],
      taskPrompt: 'Ask the librarian to borrow a book.',
    })
    assert.equal(tip.phrase?.en, 'Could I borrow this book?')
    assert.equal(tip.vocab?.en, 'due date')
    assert.ok(tip.hintTr.includes('Kütüphane'))
  })
})
