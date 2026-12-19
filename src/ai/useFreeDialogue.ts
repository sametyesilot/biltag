import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ScenarioDef } from '../types/index.ts'
import { createDialogueRunner } from '../game/tasks.ts'
import { MAX_LEARNER_LINES, checkDialogue, dialogueReady, hasContactDetails, openingTurns, sendDialogue } from './dialogue.ts'
import type { DialogueTask, DialogueTurn } from './dialogue.ts'

export type FreeDialogueMode = 'ai' | 'scripted'

export interface FreeDialogueState {
  mode: FreeDialogueMode
  /** The learner can switch to writing: an AI server answers here. */
  canWrite: boolean
  pending: boolean
  history: readonly DialogueTurn[]
  choices: DialogueTask['script'][number]['choices']
  /** One entry per success criterion. */
  met: readonly boolean[]
  done: boolean
  error: string | null
  setMode: (mode: FreeDialogueMode) => void
  /** Resolves to false when the line was not sent and should stay in the field. */
  submit: (text: string) => Promise<boolean>
  chooseFallback: (index: number) => ReturnType<ReturnType<typeof createDialogueRunner>['choose']>
}

/** The learner talks with the character (server/dialogueApi.ts) or, without it, picks ready-made answers. */
export function useFreeDialogue(task: DialogueTask, scenario: ScenarioDef): FreeDialogueState {
  const runner = useMemo(() => createDialogueRunner(task), [task])
  const criteria = task.successCriteria.length
  const [canWrite, setCanWrite] = useState(dialogueReady() ?? false)
  const [mode, setMode] = useState<FreeDialogueMode>(canWrite ? 'ai' : 'scripted')
  // The two ways keep their own conversation; switching never mixes them.
  const [talk, setTalk] = useState<DialogueTurn[]>(() => openingTurns(task))
  const [script, setScript] = useState<DialogueTurn[]>(() => openingTurns(task))
  const [met, setMet] = useState<boolean[]>(() => task.successCriteria.map(() => false))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const request = useRef(0)

  useEffect(() => {
    let alive = true
    request.current += 1
    setTalk(openingTurns(task))
    setScript(openingTurns(task))
    setMet(task.successCriteria.map(() => false))
    setPending(false)
    setError(null)
    void checkDialogue().then((ready) => {
      if (!alive) return
      setCanWrite(ready)
      setMode(ready && navigator.onLine ? 'ai' : 'scripted')
    })
    return () => {
      alive = false
      request.current += 1
    }
  }, [task])

  const submit = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (!text || pending) return false
      if (hasContactDetails(text)) {
        setError('Telefon, e-posta ya da bağlantı yazma. Cümleni onlarsız kur.')
        return false
      }
      const id = (request.current += 1)
      const turns: DialogueTurn[] = [...talk, { role: 'user', text }]
      setTalk(turns)
      setPending(true)
      setError(null)
      try {
        const answer = await sendDialogue({ areaId: scenario.areaId, scenarioId: scenario.id, turns }, criteria)
        if (id !== request.current) return true
        const { reply, better, whyTr, accepted } = answer
        setTalk([...talk, { role: 'user', text, better, whyTr, accepted }, { role: 'npc', text: reply }])
        setMet((before) => before.map((reached, i) => reached || answer.met.includes(i)))
        if (turns.length >= MAX_LEARNER_LINES * 2) {
          setMode('scripted')
          setError('Konuşma uzadı. Görevi hazır cevaplarla bitirebilirsin.')
        }
        return true
      } catch {
        if (id !== request.current) return true
        setTalk(talk)
        setMode('scripted')
        setError('Karaktere şu an ulaşılamadı. Hazır cevaplarla devam et ya da biraz sonra yeniden yaz.')
        return false
      } finally {
        if (id === request.current) setPending(false)
      }
    },
    [criteria, pending, scenario.areaId, scenario.id, talk],
  )

  const chooseFallback = useCallback(
    (index: number) => {
      const selected = runner.choices[index]
      const result = runner.choose(index)
      setScript((turns) => [
        ...turns,
        ...(selected ? [{ role: 'user' as const, text: selected.text }] : []),
        ...(result.correct && runner.npcLine ? [{ role: 'npc' as const, text: runner.npcLine }] : []),
      ])
      return result
    },
    [runner],
  )

  return {
    mode,
    canWrite: canWrite && talk.length < MAX_LEARNER_LINES * 2,
    pending,
    history: mode === 'ai' ? talk : script,
    choices: runner.choices,
    met,
    done: met.length > 0 && met.every(Boolean),
    error,
    setMode: (next) => {
      setError(null)
      setMode(next)
    },
    submit,
    chooseFallback,
  }
}
