import type { AreaDef, ScenarioDef, TaskDef } from '../types/index.ts'

export const REVIEW_INTERVAL_DAYS = [1, 3, 7] as const
const DAY_MS = 24 * 60 * 60 * 1000
const TASK_TYPE_ORDER: readonly TaskDef['type'][] = [
  'listening',
  'objectName',
  'fillBlank',
  'dialogue',
  'speaking',
  'choice',
]
const LEVEL_ORDER: readonly NonNullable<ScenarioDef['level']>[] = ['A1', 'A2', 'B1', 'B2']

export interface TaskAttempt {
  scenarioId?: string
  taskIndex?: number
  taskType: TaskDef['type']
  correct: boolean
  wrongWords?: readonly string[]
  reviewedWord?: string
  at: number
}

export interface ReviewCard {
  term: string
  step: 0 | 1 | 2
  dueAt: number
}

export interface AdaptiveUser {
  level: ScenarioDef['level'] | null
  attempts?: readonly TaskAttempt[]
  reviewQueue?: readonly ReviewCard[]
}

export function recordTaskAttempt(
  user: AdaptiveUser,
  attempt: TaskAttempt,
): AdaptiveUser {
  let reviewQueue = [...(user.reviewQueue ?? [])]

  if (attempt.reviewedWord) {
    reviewQueue = recordReviewAnswer(
      reviewQueue,
      attempt.reviewedWord,
      attempt.correct,
      attempt.at,
    )
  }

  if (!attempt.correct) {
    for (const word of attempt.wrongWords ?? []) {
      reviewQueue = addMissedWord(reviewQueue, word, attempt.at)
    }
  }

  return {
    ...user,
    attempts: [...(user.attempts ?? []), attempt],
    reviewQueue,
  }
}

export type AdaptiveRecommendation =
  | { kind: 'review'; term: string; dueAt: number }
  | {
      kind: 'scenario'
      scenario: ScenarioDef
      taskIndex: number
      taskType: TaskDef['type']
      focusTaskType: TaskDef['type'] | null
      reason: 'weak-area' | 'level-practice'
    }

function normalizeTerm(term: string): string {
  return term.normalize('NFKC').trim().toLocaleLowerCase('en')
}

export function weakestTaskType(
  attempts: readonly TaskAttempt[],
  availableTypes?: ReadonlySet<TaskDef['type']>,
): TaskDef['type'] | null {
  const stats = new Map<TaskDef['type'], { correct: number; attempts: number }>()

  for (const attempt of attempts) {
    if (availableTypes && !availableTypes.has(attempt.taskType)) continue
    const current = stats.get(attempt.taskType) ?? { correct: 0, attempts: 0 }
    stats.set(attempt.taskType, {
      correct: current.correct + Number(attempt.correct),
      attempts: current.attempts + 1,
    })
  }

  return TASK_TYPE_ORDER
    .filter((type) => stats.has(type))
    .sort((left, right) => {
      const leftStats = stats.get(left)!
      const rightStats = stats.get(right)!
      const accuracyDiff = leftStats.correct / leftStats.attempts
        - rightStats.correct / rightStats.attempts
      return accuracyDiff || rightStats.attempts - leftStats.attempts
    })[0] ?? null
}

export function addMissedWord(
  queue: readonly ReviewCard[],
  term: string,
  now = Date.now(),
): ReviewCard[] {
  const normalized = normalizeTerm(term)
  if (!normalized) return [...queue]

  const cards = queue.filter((card) => normalizeTerm(card.term) !== normalized)
  return [...cards, { term: term.trim(), step: 0, dueAt: now + DAY_MS }]
}

export function recordReviewAnswer(
  queue: readonly ReviewCard[],
  term: string,
  correct: boolean,
  now = Date.now(),
): ReviewCard[] {
  const normalized = normalizeTerm(term)
  const index = queue.findIndex((card) => normalizeTerm(card.term) === normalized)
  if (index < 0 || !normalized) return [...queue]

  const card = queue[index]
  if (!correct) {
    return queue.map((entry, i) => i === index
      ? { ...entry, step: 0, dueAt: now + DAY_MS }
      : entry)
  }

  const nextStep = card.step + 1
  if (nextStep >= REVIEW_INTERVAL_DAYS.length) {
    return queue.filter((_, i) => i !== index)
  }

  return queue.map((entry, i) => i === index
    ? {
        ...entry,
        step: nextStep as ReviewCard['step'],
        dueAt: now + REVIEW_INTERVAL_DAYS[nextStep] * DAY_MS,
      }
    : entry)
}

function levelRank(level: ScenarioDef['level'] | null): number {
  return LEVEL_ORDER.indexOf(level ?? 'A1')
}

function selectScenario(
  user: AdaptiveUser,
  area: AreaDef,
  focusTaskType: TaskDef['type'] | null,
): AdaptiveRecommendation | null {
  if (area.scenarios.length === 0) return null

  const userLevel = levelRank(user.level)
  let eligible = area.scenarios.filter((scenario) => levelRank(scenario.level) <= userLevel)
  if (eligible.length === 0) {
    const closestLevel = Math.min(...area.scenarios.map((scenario) => levelRank(scenario.level)))
    eligible = area.scenarios.filter((scenario) => levelRank(scenario.level) === closestLevel)
  }

  const focused = focusTaskType
    ? eligible.filter((scenario) => scenario.tasks.some((task) => task.type === focusTaskType))
    : []
  const candidates = focused.length > 0 ? focused : eligible
  const attempts = user.attempts ?? []

  const scenario = [...candidates].sort((left, right) => {
    const levelDifference = Math.abs(userLevel - levelRank(left.level))
      - Math.abs(userLevel - levelRank(right.level))
    if (levelDifference) return levelDifference
    const leftCount = attempts.filter((attempt) => attempt.scenarioId === left.id).length
    const rightCount = attempts.filter((attempt) => attempt.scenarioId === right.id).length
    return leftCount - rightCount
  })[0]
  if (!scenario) return null

  const matchingTasks = scenario.tasks
    .map((task, taskIndex) => ({ task, taskIndex }))
    .filter(({ task }) => !focusTaskType || task.type === focusTaskType)
  const taskOptions = matchingTasks.length > 0
    ? matchingTasks
    : scenario.tasks.map((task, taskIndex) => ({ task, taskIndex }))
  const selected = [...taskOptions].sort((left, right) => {
    const count = (scenarioId: string, taskIndex: number) => attempts.filter(
      (attempt) => attempt.scenarioId === scenarioId && attempt.taskIndex === taskIndex,
    ).length
    return count(scenario.id, left.taskIndex) - count(scenario.id, right.taskIndex)
  })[0]
  if (!selected) return null

  return {
    kind: 'scenario',
    scenario,
    taskIndex: selected.taskIndex,
    taskType: selected.task.type,
    focusTaskType,
    reason: focusTaskType && matchingTasks.length > 0 ? 'weak-area' : 'level-practice',
  }
}

/** Recommends a due review card first, otherwise a level-appropriate weak task. */
export function recommendNext(
  user: AdaptiveUser,
  area: AreaDef,
  now = Date.now(),
): AdaptiveRecommendation | null {
  const dueCard = [...(user.reviewQueue ?? [])]
    .filter((card) => card.dueAt <= now)
    .sort((left, right) => left.dueAt - right.dueAt)[0]
  if (dueCard) return { kind: 'review', term: dueCard.term, dueAt: dueCard.dueAt }

  const availableTypes = new Set(area.scenarios.flatMap((scenario) =>
    scenario.tasks.map((task) => task.type)))
  const focusTaskType = weakestTaskType(user.attempts ?? [], availableTypes)
  return selectScenario(user, area, focusTaskType)
}
