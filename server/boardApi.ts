import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Plugin } from 'vite'
import { boardPrompt, boardSystem, parseBoardTurn, type BoardTurn } from '../src/ai/board.ts'
import type { UserLevel } from '../src/types/index.ts'
import { DEFAULT_MODEL } from './mentorApi.ts'

/** Akıllı tahtadaki Mia'nın cevabı: OpenRouter'daki ucuz model. Anahtar sunucuda kalır. Override: BOARD_MODEL. */
const LEVELS = new Set<UserLevel>(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])
const DAILY_LIMIT = 800

export function boardApi(): Plugin {
  let count = 0
  let day = ''
  const handler = (mode: string) => async (req: IncomingMessage, res: ServerResponse) => {
    const env = loadEnv(mode, process.cwd(), '')
    const key = env.OPENROUTER_API_KEY?.trim()
    const send = (status: number, body: unknown) => {
      res.statusCode = status
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify(body))
    }
    if (req.method !== 'POST') return send(405, { error: 'method' })
    if (!key) return send(503, { error: 'no-key' })
    const today = new Date().toISOString().slice(0, 10)
    if (today !== day) {
      day = today
      count = 0
    }
    if (count >= DAILY_LIMIT) return send(429, { error: 'daily-limit' })
    let raw = ''
    for await (const chunk of req) raw += chunk
    let level: UserLevel = 'A1'
    let history: BoardTurn[] = []
    try {
      const body = JSON.parse(raw) as { level?: string; history?: unknown }
      if (LEVELS.has(body.level as UserLevel)) level = body.level as UserLevel
      if (Array.isArray(body.history)) {
        history = body.history
          .filter((t): t is BoardTurn => !!t && typeof t.en === 'string' && (t.role === 'user' || t.role === 'avatar'))
          .slice(-12)
      }
    } catch {
      return send(400, { error: 'bad-json' })
    }
    count += 1
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: env.BOARD_MODEL?.trim() || env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL,
        messages: [
          { role: 'system', content: boardSystem(level, history) },
          { role: 'user', content: boardPrompt(history) },
        ],
        response_format: { type: 'json_object' },
        max_tokens: 600,
        // Açık kalırsa düşünme sınırı doldurup cevabı boş bırakabiliyor.
        reasoning: { enabled: false },
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(25_000),
    }).catch(() => null)
    if (!r?.ok) return send(502, { error: 'model-failed' })
    try {
      const data = (await r.json()) as { choices?: { message?: { content?: string } }[] }
      send(200, parseBoardTurn(data.choices?.[0]?.message?.content ?? ''))
    } catch {
      send(502, { error: 'bad-answer' })
    }
  }
  return {
    name: 'edulife-board-api',
    configureServer: (server) => void server.middlewares.use('/api/board', handler(server.config.mode)),
    configurePreviewServer: (server) => void server.middlewares.use('/api/board', handler(server.config.mode)),
  }
}
