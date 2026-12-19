export interface BilgeAnswerMatch {
  bestMatchIndex: number
  bestMatch: string
  similarity: number
  matches: Array<{ index: number; text: string; similarity: number }>
}

export interface BilgeHintMatch {
  bestHint: string | null
  similarity: number | null
  matches: Array<{ index: number; text: string; similarity: number }>
}

const env = import.meta.env ?? {}
const SERVICE_URL = env.VITE_BILGE_API_URL?.replace(/\/$/, '')

async function post<T>(path: string, body: unknown): Promise<T> {
  if (!SERVICE_URL) {
    throw new Error('Bilge servisi yapılandırılmamış. VITE_BILGE_API_URL değerini ayarla.')
  }

  const response = await fetch(`${SERVICE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5_000),
  })

  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`Bilge isteği başarısız (${response.status}): ${detail.slice(0, 240)}`)
  }

  return (await response.json()) as T
}

/** Semantic similarity only; the caller must combine this with task-specific rules. */
export function matchAnswerToReferences(
  answer: string,
  expectedAnswers: string[],
): Promise<BilgeAnswerMatch> {
  return post('/v1/answer-match', { answer, expectedAnswers })
}

/** Finds the closest prewritten hint. No hint is returned below the supplied threshold. */
export function retrieveHint(
  question: string,
  hints: string[],
  minimumSimilarity = 0,
): Promise<BilgeHintMatch> {
  return post('/v1/hints', { question, hints, minimumSimilarity })
}
