import type { AreaId, ScenarioDef, TaskDef } from '../types/index.ts'

/** Free conversation with a scenario character. Shared by the task panel and server/dialogueApi.ts; holds no secrets. */
export type DialogueTask = Extract<TaskDef, { type: 'dialogue' }>

export interface DialogueTurn {
  role: 'user' | 'npc'
  text: string
  /** A more natural way to say the learner's line, and why (Turkish). */
  better?: string
  whyTr?: string
  accepted?: boolean
}

export interface DialogueReply {
  accepted: boolean
  reply: string
  better: string
  whyTr: string
  /** Indexes of the success criteria reached so far. */
  met: number[]
}

/** The server looks the scenario up itself, so a request can never bring its own instructions. */
export interface DialogueRequest {
  areaId: AreaId
  scenarioId: string
  turns: DialogueTurn[]
}

export const MAX_LINE = 240
/** Learner lines in one conversation; afterwards the ready-made answers finish the task. */
export const MAX_LEARNER_LINES = 12
const MAX_TURNS = MAX_LEARNER_LINES * 2

export function openingTurns(task: DialogueTask): DialogueTurn[] {
  const first = task.script[0]?.npc || task.prompt
  return first ? [{ role: 'npc', text: first }] : []
}

export const dialogueOf = (scenario: ScenarioDef | undefined) =>
  scenario?.tasks.find((task): task is DialogueTask => task.type === 'dialogue')

/** Contact details never leave the device. Names may: introducing yourself is part of some stories. */
export const hasContactDetails = (text: string) =>
  /[\w.%+-]+@[\w-]+\.[a-z]{2,}|https?:\/\/|www\.|\+?\d[\d\s().-]{7,}\d/i.test(text)

export function parseDialogueRequest(value: unknown): DialogueRequest | null {
  const data = value as Partial<DialogueRequest> | null
  if (!data || typeof data.areaId !== 'string' || !/^[a-z]{2,20}$/.test(data.areaId)) return null
  if (typeof data.scenarioId !== 'string' || !Array.isArray(data.turns)) return null
  if (data.turns.length < 2 || data.turns.length > MAX_TURNS || data.turns.length % 2) return null
  const turns: DialogueTurn[] = []
  for (const [i, turn] of data.turns.entries()) {
    const role = i % 2 ? 'user' : 'npc'
    const text = typeof turn?.text === 'string' ? turn.text.trim() : ''
    if (turn?.role !== role || !text || text.length > (role === 'user' ? MAX_LINE : 600)) return null
    turns.push({ role, text })
  }
  return { areaId: data.areaId, scenarioId: data.scenarioId, turns }
}

export function parseDialogueReply(value: unknown, criteria: number): DialogueReply | null {
  const data = value as Partial<DialogueReply> | null
  if (!data || typeof data.accepted !== 'boolean' || !Array.isArray(data.met)) return null
  const reply = typeof data.reply === 'string' ? data.reply.trim() : ''
  if (!reply || reply.length > 600) return null
  const line = (text: unknown) => (typeof text === 'string' ? text.trim().slice(0, 300) : '')
  const met = [...new Set(data.met)].filter((i) => Number.isInteger(i) && i >= 0 && i < criteria).sort((a, b) => a - b)
  return { accepted: data.accepted, reply, better: line(data.better), whyTr: line(data.whyTr), met }
}

let ready: boolean | undefined
let asking: Promise<boolean> | undefined

/** Whether a server with a key answers here. Asked once per page; without one the ready-made answers are used. */
export const dialogueReady = () => ready
export function checkDialogue(): Promise<boolean> {
  asking ??= fetch('/api/dialogue')
    .then(async (res) => res.ok && ((await res.json()) as { ready?: unknown }).ready === true)
    .catch(() => false)
    .then((answer) => (ready = answer))
  return asking
}

export async function sendDialogue(request: DialogueRequest, criteria: number): Promise<DialogueReply> {
  const turns = request.turns.map(({ role, text }) => ({ role, text }))
  const res = await fetch('/api/dialogue', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...request, turns }),
    signal: AbortSignal.timeout(20_000),
  })
  const answer = res.ok ? parseDialogueReply(((await res.json()) as { answer?: unknown }).answer, criteria) : null
  if (!answer) throw new Error(`dialogue ${res.status}`)
  return answer
}
