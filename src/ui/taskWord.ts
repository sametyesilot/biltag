import type { AreaDef, TaskDef } from '../types/index.ts'

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** The word or phrase a wrong answer puts on the "Yanlışlarım" list; undefined when the task is not about one. */
export function missedWord(task: TaskDef, area: Pick<AreaDef, 'phrases' | 'vocabulary'>): string | undefined {
  if (task.type === 'objectName' || task.type === 'fillBlank') return task.answer[0]
  if (task.type !== 'choice' && task.type !== 'listening') return undefined
  if (task.word) return task.word
  const text = task.type === 'listening' ? task.audioText : task.options[task.answer]
  return [...area.phrases, ...area.vocabulary].find(({ en }) => same(en, text))?.en
}
