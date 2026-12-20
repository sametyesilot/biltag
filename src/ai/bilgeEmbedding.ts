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

/** Hugging Face Space (Gradio) adresi mi? Öyleyse Gradio API'siyle çağrılır. */
const IS_GRADIO = (SERVICE_URL ?? '').endsWith('.hf.space')

async function idToken(): Promise<string> {
  const header = await authHeader()
  return header.Authorization?.slice(7) ?? ''
}

/** Gradio API: önce çağrı açılır (event_id), sonra sonuç olay akışından okunur. */
async function gradio<T>(api: string, data: unknown[]): Promise<T> {
  const signal = AbortSignal.timeout(60_000) // ücretsiz Space uykudan uyanırken uzun sürebilir
  const start = await fetch(`${SERVICE_URL}/gradio_api/call/${api}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data }),
    signal,
  })
  if (!start.ok) throw new Error(`Bilge isteği başarısız (${start.status})`)
  const { event_id } = (await start.json()) as { event_id: string }
  const stream = await (await fetch(`${SERVICE_URL}/gradio_api/call/${api}/${event_id}`, { signal })).text()
  const event = /event: (\w+)\s*\ndata: (.*)\s*$/.exec(stream.trim())
  if (!event || event[1] !== 'complete') throw new Error('Bilge hata verdi: ' + (event?.[2] ?? stream).slice(0, 200))
  return (JSON.parse(event[2]!) as [T])[0]
}

/** Sunucu yalnızca giriş yapmış oyuncuları kabul eder: Firebase kimlik anahtarı gönderilir. */
async function authHeader(): Promise<Record<string, string>> {
  try {
    const { services } = await import('../firebase/client.ts')
    const token = await services().auth.currentUser?.getIdToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
  } catch {
    return {}
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  if (!SERVICE_URL) {
    throw new Error('Bilge servisi yapılandırılmamış. VITE_BILGE_API_URL değerini ayarla.')
  }

  const response = await fetch(`${SERVICE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
    body: JSON.stringify(body),
    // Ücretsiz Hugging Face Space uykudan uyanırken ilk istek uzun sürebilir.
    signal: AbortSignal.timeout(15_000),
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
  if (IS_GRADIO) {
    return idToken().then((t) => gradio('answer_match', [t, answer, JSON.stringify(expectedAnswers)]))
  }
  return post('/v1/answer-match', { answer, expectedAnswers })
}

/** Finds the closest prewritten hint. No hint is returned below the supplied threshold. */
export function retrieveHint(
  question: string,
  hints: string[],
  minimumSimilarity = 0,
): Promise<BilgeHintMatch> {
  if (IS_GRADIO) {
    return idToken().then((t) => gradio('hints', [t, question, JSON.stringify(hints), minimumSimilarity]))
  }
  return post('/v1/hints', { question, hints, minimumSimilarity })
}
