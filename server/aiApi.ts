import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Plugin } from 'vite'
import { parseDialogueRequest } from '../src/ai/dialogue.ts'
import { parseMentorInput, parseMessages } from '../src/ai/mentor.ts'
import { askCharacter, findScenario } from './dialogueApi.ts'
import { askMentor } from './mentorApi.ts'
import { DEFAULT_MODEL } from './openrouter.ts'

/** For all AI routes together. Counted in memory: a restart of the server starts over. */
const DAILY_LIMIT = 300

async function readJson(req: IncomingMessage): Promise<unknown> {
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > 30_000) throw new Error('İstek çok uzun')
  }
  return JSON.parse(body)
}

/** Only this page may spend the key: a different site open in the same browser is refused. */
function sameSite(req: IncomingMessage): boolean {
  try {
    return new URL(req.headers.origin ?? '').host === req.headers.host
  } catch {
    return false
  }
}

type Work = (key: string, model: string) => Promise<{ answer: unknown }>

/** Checks the request; null when it is not valid. */
const ROUTES: Record<string, (body: unknown) => Promise<Work | null>> = {
  '/api/mentor': async (body) => {
    const data = body as { learner?: unknown; messages?: unknown } | null
    const learner = parseMentorInput(data?.learner)
    const messages = parseMessages(data?.messages)
    return learner && messages && ((key, model) => askMentor(learner, messages, key, model))
  },
  '/api/dialogue': async (body) => {
    const request = parseDialogueRequest(body)
    const scenario = request && (await findScenario(request))
    return scenario && ((key, model) => askCharacter(scenario, request.turns, key, model))
  },
}

/**
 * The AI routes for `npm run dev` and `npm run preview`. The key stays in this process; it is never sent to the browser.
 * A hosted site needs the same routes behind a real server with a signed-in check.
 */
export function aiApi(): Plugin {
  let day = ''
  let count = 0
  const handler = (path: string, mode: string) => async (req: IncomingMessage, res: ServerResponse) => {
    const reply = (status: number, body: object) => {
      res.statusCode = status
      res.setHeader('content-type', 'application/json; charset=utf-8')
      res.setHeader('cache-control', 'no-store')
      res.end(JSON.stringify(body))
    }
    const env = loadEnv(mode, process.cwd(), 'OPENROUTER_')
    const key = env.OPENROUTER_API_KEY?.trim()
    if (req.method === 'GET') return reply(200, { ready: Boolean(key) })
    if (req.method !== 'POST' || !sameSite(req)) return reply(403, { error: 'forbidden' })
    if (!key) return reply(503, { error: 'no-key' })
    const work = await readJson(req).then(ROUTES[path]).catch(() => null)
    if (!work) return reply(400, { error: 'bad-input' })
    const today = new Date().toISOString().slice(0, 10)
    if (day !== today) [day, count] = [today, 0]
    if (count >= DAILY_LIMIT) return reply(429, { error: 'daily-limit' })
    count += 1
    try {
      const { answer } = await work(key, env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL)
      reply(200, { answer })
    } catch (error) {
      console.error(`[${path}]`, error instanceof Error ? error.message : error)
      reply(502, { error: 'upstream' })
    }
  }
  const install = (server: { middlewares: { use: (path: string, fn: ReturnType<typeof handler>) => unknown }; config: { mode: string } }) => {
    for (const path of Object.keys(ROUTES)) server.middlewares.use(path, handler(path, server.config.mode))
  }
  return { name: 'edulife-ai-api', configureServer: install, configurePreviewServer: install }
}
