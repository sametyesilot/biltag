import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ScenarioDef, TaskDef } from '../types/index.ts'
import { createDialogueRunner } from '../game/tasks.ts'
import {
  gradeDialogue,
  mayContainPersonalData,
  npcReply,
  type DialogueGrade,
  type DialogueTurn,
} from './index.ts'

type DialogueTask = Extract<TaskDef, { type: 'dialogue' }>
export type FreeDialogueMode = 'ai' | 'scripted'

export interface FreeDialogueState {
  mode: FreeDialogueMode
  pending: boolean
  history: readonly DialogueTurn[]
  npcLine: string
  choices: DialogueTask['script'][number]['choices']
  grade: DialogueGrade | null
  error: string | null
  submit: (text: string) => Promise<boolean>
  chooseFallback: (index: number) => ReturnType<ReturnType<typeof createDialogueRunner>['choose']>
}

const env = import.meta.env ?? {}
const AI_ENABLED = env.VITE_AI_ENABLED === 'true'
const ANSWER_TIMEOUT_MS = 15_000

function initialHistory(task: DialogueTask): DialogueTurn[] {
  const firstLine = task.script[0]?.npc || task.prompt
  return firstLine ? [{ role: 'npc', text: firstLine }] : []
}

/** Uses Gemini only when enabled, online, and the learner text passes the local PII guard. */
export function useFreeDialogue(task: DialogueTask, scenario: ScenarioDef): FreeDialogueState {
  const runner = useMemo(() => createDialogueRunner(task), [task])
  const [history, setHistory] = useState<DialogueTurn[]>(() => initialHistory(task))
  const historyRef = useRef(history)
  const requestIdRef = useRef(0)
  const [mode, setMode] = useState<FreeDialogueMode>(() =>
    AI_ENABLED && (typeof navigator === 'undefined' || navigator.onLine) ? 'ai' : 'scripted')
  const [pending, setPending] = useState(false)
  const [grade, setGrade] = useState<DialogueGrade | null>(null)
  const [error, setError] = useState<string | null>(null)

  const setTurns = useCallback((turns: DialogueTurn[]) => {
    historyRef.current = turns
    setHistory(turns)
  }, [])

  useEffect(() => {
    setTurns(initialHistory(task))
    setMode(AI_ENABLED && navigator.onLine ? 'ai' : 'scripted')
    setPending(false)
    setGrade(null)
    setError(null)
  }, [scenario, setTurns, task])

  useEffect(() => {
    const goOffline = () => {
      requestIdRef.current += 1
      setMode('scripted')
      setPending(false)
      setError('Çevrimdışısın; hazır diyalog seçeneklerine geçildi.')
    }
    window.addEventListener('offline', goOffline)
    return () => window.removeEventListener('offline', goOffline)
  }, [])

  const submit = useCallback(async (rawText: string): Promise<boolean> => {
    const text = rawText.trim().slice(0, 500)
    if (!text || mode !== 'ai' || pending || !AI_ENABLED) return false
    if (!navigator.onLine || mayContainPersonalData([{ speaker: 'self', text }])) {
      setMode('scripted')
      setError('Bu yanıt güvenli biçimde yapay zekâya gönderilemiyor; hazır diyalog seçeneklerine geçildi.')
      return false
    }

    setPending(true)
    setError(null)
    const requestId = ++requestIdRef.current
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const operation = (async () => {
        const before = historyRef.current
        const reply = await npcReply(scenario, before, text)
        const turns = [...before, { role: 'user' as const, text }, { role: 'npc' as const, text: reply }]
        const result = await gradeDialogue(scenario, turns)
        return { turns, result }
      })()
      const response = await Promise.race([
        operation,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('AI dialogue timeout')), ANSWER_TIMEOUT_MS)
        }),
      ])
      if (requestId !== requestIdRef.current || !navigator.onLine) return false
      setTurns([...response.turns])
      setGrade(response.result)
      return true
    } catch {
      setMode('scripted')
      setError('Yapay zekâ şu an kullanılamıyor; hazır diyalog seçeneklerine geçildi.')
      return false
    } finally {
      if (timer !== undefined) clearTimeout(timer)
      setPending(false)
    }
  }, [mode, pending, scenario, setTurns])

  const chooseFallback = useCallback((index: number) => {
    requestIdRef.current += 1
    setPending(false)
    setMode('scripted')
    const selected = runner.choices[index]
    const result = runner.choose(index)
    const turns = [...historyRef.current]
    if (selected) turns.push({ role: 'user', text: selected.text })
    if (result.correct && runner.npcLine) turns.push({ role: 'npc', text: runner.npcLine })
    setTurns(turns)
    return result
  }, [runner, setTurns])

  return {
    mode,
    pending,
    history,
    npcLine: runner.npcLine,
    choices: runner.choices,
    grade,
    error,
    submit,
    chooseFallback,
  }
}
