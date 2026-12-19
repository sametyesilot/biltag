import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Plugin } from 'vite'
import { AREA_TR, MIN_ATTEMPTS, SKILL_TR, SKILLS, attemptsOf, parseAdvice, parseMentorInput } from '../src/ai/mentor.ts'
import type { MentorAdvice, MentorInput } from '../src/ai/mentor.ts'

/** $0.10 / $0.50 per million tokens on OpenRouter, about $0.00015 per advice (2026-12-19). Override with OPENROUTER_MODEL. */
export const DEFAULT_MODEL = 'openai/gpt-6-luna'
const DAILY_LIMIT = 300
const TIMEOUT_MS = 25_000

const SYSTEM = `Sen EduLife uygulamasında Türk öğrencilere İngilizce çalıştıran bir mentorsun.
Öğrencinin görev sonuçlarını okuyup kısa, somut, kişisel bir tavsiye yazarsın.
Kurallar:
- Türkçe yaz, "sen" diye hitap et. Sıcak ama abartısız ol; emoji ve ünlem kullanma.
- Yalnızca verilen sayılara dayan. Verilmeyen bir bilgiyi uydurma.
- 5'ten az denemesi olan beceri hakkında kesin konuşma, daha çok deneme gerektiğini söyle.
- summary: en fazla 2 cümle. Önce iyi giden şey, sonra en çok çalışılması gereken beceri.
- focus: çalışılması gereken beceri.
- tips: 2 ya da 3 madde, her biri tek cümle ve uygulamada bugün yapılabilir bir iş. Yalnızca şunlar var, başka özellik uydurma:
  dinleme sorusunda sesi normal ya da yavaş dinlemek; soruda takılınca adım adım ipucu açmak; odalarda hikâye ve rastgele görev çözmek; eşyanın İngilizce adını yazmak; diyalogda hazır cevaplardan birini seçmek; odandaki laptopta İngilizce video izlemek; odadaki mentorun seviyene göre kelime listesini okuyup dinlemek (listeye kelime eklenemez, not alınamaz).
- Yanlış yapılan kelimeler verildiyse birini Türkçe anlamı parantez içinde olacak şekilde kullan.
- İngilizce örnekler doğru ve öğrencinin seviyesine uygun olsun.
- areaId: gidilecek oda; yanlış yapılan kelimelerin geçtiği ya da beceriye en uygun oda. areaReason: neden orası, tek cümle.`

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'focus', 'tips', 'areaId', 'areaReason'],
  properties: {
    summary: { type: 'string' },
    focus: { type: 'string', enum: SKILLS },
    tips: { type: 'array', items: { type: 'string' } },
    areaId: { type: 'string', enum: Object.keys(AREA_TR) },
    areaReason: { type: 'string' },
  },
}

export function mentorPrompt(input: MentorInput): string {
  return [
    `Seviye: ${input.level ?? 'henüz belli değil'}`,
    ...SKILLS.map((skill) => {
      const { ok, total } = input.skills[skill]
      return `${SKILL_TR[skill]} (${skill}): ${total ? `${total} denemede ${ok} doğru, yüzde ${Math.round((ok / total) * 100)}` : 'hiç deneme yok'}`
    }),
    `En çok yanlış yapılan kelimeler: ${input.wrongWords.join(', ') || 'yok'}`,
    `Odalar: ${Object.entries(AREA_TR).map(([id, name]) => `${id} = ${name}`).join(', ')}`,
  ].join('\n')
}

export async function askMentor(input: MentorInput, apiKey: string, model = DEFAULT_MODEL, request = fetch) {
  const res = await request('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({
      model,
      max_tokens: 700,
      reasoning: { enabled: false },
      provider: { data_collection: 'deny', require_parameters: true },
      response_format: { type: 'json_schema', json_schema: { name: 'advice', strict: true, schema: SCHEMA } },
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: mentorPrompt(input) },
      ],
    }),
  })
  if (!res.ok) throw new Error(`OpenRouter ${res.status}`)
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[]
    usage?: { cost?: number; prompt_tokens?: number; completion_tokens?: number }
  }
  const advice = parseAdvice(JSON.parse(data.choices?.[0]?.message?.content ?? 'null'))
  if (!advice) throw new Error('Yanıt beklenen biçimde değil')
  return { advice, usage: data.usage }
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > 4000) throw new Error('İstek çok uzun')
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

/**
 * `/api/mentor` for `npm run dev` and `npm run preview`. The key stays in this process; it is never sent to the browser.
 * A hosted site needs the same handler behind a real server with a signed-in check.
 */
export function mentorApi(): Plugin {
  let day = ''
  let count = 0
  const handler = (mode: string) => async (req: IncomingMessage, res: ServerResponse) => {
    const reply = (status: number, body: { advice?: MentorAdvice; error?: string }) => {
      res.statusCode = status
      res.setHeader('content-type', 'application/json; charset=utf-8')
      res.setHeader('cache-control', 'no-store')
      res.end(JSON.stringify(body))
    }
    if (req.method !== 'POST' || !sameSite(req)) return reply(403, { error: 'forbidden' })
    const env = loadEnv(mode, process.cwd(), 'OPENROUTER_')
    const key = env.OPENROUTER_API_KEY?.trim()
    if (!key) return reply(503, { error: 'no-key' })
    const input = parseMentorInput(await readJson(req).catch(() => null))
    if (!input || attemptsOf(input) < MIN_ATTEMPTS) return reply(400, { error: 'bad-input' })
    const today = new Date().toISOString().slice(0, 10)
    if (day !== today) [day, count] = [today, 0]
    if (count >= DAILY_LIMIT) return reply(429, { error: 'daily-limit' })
    count += 1
    try {
      const { advice } = await askMentor(input, key, env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL)
      reply(200, { advice })
    } catch (error) {
      console.error('[mentor]', error instanceof Error ? error.message : error)
      reply(502, { error: 'upstream' })
    }
  }
  return {
    name: 'edulife-mentor-api',
    configureServer: (server) => void server.middlewares.use('/api/mentor', handler(server.config.mode)),
    configurePreviewServer: (server) => void server.middlewares.use('/api/mentor', handler(server.config.mode)),
  }
}
