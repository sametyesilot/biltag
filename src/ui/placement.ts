import { normalizeAnswer } from '../game/tasks.ts'
import type { PlacementQuestion } from '../types/index.ts'

type Level = PlacementQuestion['level']
export const LEVELS: readonly Level[] = ['A1', 'A2', 'B1', 'B2']

/** An option index, or the typed word. */
export type PlacementAnswer = number | string

export const isBlank = (question: PlacementQuestion) => 'answers' in question

export function isPlacementCorrect(question: PlacementQuestion, answer: PlacementAnswer | undefined): boolean {
  if (!('answers' in question)) return answer === question.answer
  const typed = typeof answer === 'string' ? normalizeAnswer(answer) : ''
  return Boolean(typed) && question.answers.some((word) => normalizeAnswer(word) === typed)
}

/** The short test: the first question of every level. */
export const shortTest = (all: readonly PlacementQuestion[]) =>
  LEVELS.flatMap((level) => all.find((question) => question.level === level) ?? [])

/** The highest level with at least two thirds correct; A1 when there is none. */
export function scorePlacement(questions: readonly PlacementQuestion[], answers: Record<number, PlacementAnswer>): Level {
  let highest: Level = 'A1'
  for (const level of LEVELS) {
    const asked = questions.map((question, i) => ({ question, i })).filter(({ question }) => question.level === level)
    const correct = asked.filter(({ question, i }) => isPlacementCorrect(question, answers[i])).length
    if (asked.length && correct / asked.length >= 2 / 3) highest = level
  }
  return highest
}
