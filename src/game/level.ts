import type { ScenarioDef, UserLevel } from '../types/index.ts'

export const LEVELS: readonly UserLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
export const levelRank = (level: UserLevel | null | undefined) => LEVELS.indexOf(level ?? 'A1')

/** Stories, word lists and duels go up to B2; C1 and C2 learners get the hardest of them. */
export const contentLevel = (level: UserLevel | null | undefined): ScenarioDef['level'] =>
  level === 'C1' || level === 'C2' ? 'B2' : (level ?? 'A1')
