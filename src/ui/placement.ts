import { LEVELS } from '../game/level.ts'
import { normalizeAnswer } from '../game/tasks.ts'
import type { PlacementQuestion, UserLevel } from '../types/index.ts'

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

/**
 * The highest level with two thirds correct both in that level and in everything up to it, so lucky guesses
 * in the hard questions do not count. A1 when there is none.
 */
export function scorePlacement(questions: readonly PlacementQuestion[], answers: Record<number, PlacementAnswer>): UserLevel {
  let highest: UserLevel = 'A1'
  let allAsked = 0
  let allCorrect = 0
  for (const level of LEVELS) {
    const asked = questions.map((question, i) => ({ question, i })).filter(({ question }) => question.level === level)
    const correct = asked.filter(({ question, i }) => isPlacementCorrect(question, answers[i])).length
    allAsked += asked.length
    allCorrect += correct
    if (asked.length && correct / asked.length >= 2 / 3 && allCorrect / allAsked >= 2 / 3) highest = level
  }
  return highest
}
