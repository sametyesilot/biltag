import { applyBonuses } from './economy.ts'
import type { ItemDef, Reward, ScenarioDef, TaskDef, UserArea } from '../types/index.ts'

export function normalizeAnswer(value: string) {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘`']/gu, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\bim\b/g, 'i am')
    .trim()
    .replace(/\s+/g, ' ')
}

export function checkAnswer(task: TaskDef, answer: number | string) {
  if (task.type === 'dialogue' || task.type === 'speaking') return false
  if (task.type === 'choice' || task.type === 'listening') return task.answer === answer
  if (typeof answer !== 'string') return false
  const normalized = normalizeAnswer(answer)
  return !!normalized && task.answer.some((candidate) => normalizeAnswer(candidate) === normalized)
}

export function createDialogueRunner(task: Extract<TaskDef, { type: 'dialogue' }>) {
  let step = 0
  return {
    get step() {
      return step
    },
    get npcLine() {
      return task.script[step]?.npc ?? ''
    },
    get choices() {
      return task.script[step]?.choices ?? []
    },
    choose(index: number) {
      const choice = task.script[step]?.choices[index]
      if (choice?.correct) step++
      return {
        correct: choice?.correct ?? false,
        feedback: choice?.feedback ?? '',
        done: step === task.script.length,
      }
    },
  }
}

export function nextTask(scenario: ScenarioDef, completed: number | readonly number[]) {
  if (typeof completed === 'number') return scenario.tasks[completed] ?? null
  return scenario.tasks.find((_, index) => !completed.includes(index)) ?? null
}

export function taskReward(reward: Reward, area: UserArea, items: readonly ItemDef[]): Reward {
  return applyBonuses(reward, area, items)
}
