import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Plugin } from 'vite'
import { AREA_TR, MIN_ATTEMPTS, SKILL_TR, SKILLS, parseAnswer, parseMentorInput, parseMessages } from '../src/ai/mentor.ts'
import type { MentorAnswer, MentorInput, MentorMessage } from '../src/ai/mentor.ts'

/** $0.10 / $0.50 per million tokens on OpenRouter, about $0.0002 per answer (2026-12-19). Override with OPENROUTER_MODEL. */
export const DEFAULT_MODEL = 'openai/gpt-6-luna'
const DAILY_LIMIT = 300
const TIMEOUT_MS = 25_000

const SYSTEM = `Sen EduLife uygulamasında Türk öğrencilere İngilizce çalıştıran mentorsun ve öğrenciyle sohbet ediyorsun.
Konu: İngilizce (kelime, dil bilgisi, çeviri, cümle düzeltme, konuşma kalıpları, kısa alıştırma), öğrencinin sonuçları ve uygulamada ne çalışacağı. Başka bir şey sorulursa tek cümleyle bunun senin konun olmadığını söyle ve İngilizceye dön.
Kurallar:
- Türkçe yaz, "sen" diye hitap et. Öğrenci İngilizce yazarsa seviyesine uygun basit İngilizceyle yanıtla. Sıcak ama abartısız ol; emoji kullanma.
- Önce soruyu yanıtla. Kısa yaz: çoğu yanıt 2-5 cümle, en fazla 120 kelime. Düz metin yaz; yıldız, başlık gibi biçim işaretleri kullanma. Sıralama gerekiyorsa her maddeyi yeni satıra yaz.
- İngilizce örnekler doğru, doğal ve öğrencinin seviyesine uygun olsun; yanına Türkçesini yaz.
- Öğrencinin sonuçlarından yalnızca soru onlarla ilgiliyse söz et. Verilen sayılara dayan, bilgi uydurma. ${MIN_ATTEMPTS}'ten az denemesi olan beceri hakkında kesin konuşma.
- Uygulamayla ilgili öneride yalnızca şunlar var, başka özellik uydurma: dinleme sorusunda sesi normal ya da yavaş dinlemek; soruda takılınca adım adım ipucu açmak; odalarda hikâye ve rastgele görev çözmek; eşyanın İngilizce adını yazmak; diyalogda hazır cevaplardan birini seçmek; kendi odasındaki laptopta İngilizce video izlemek; odadaki mentorun seviyeye göre kelime listesini okuyup dinlemek.
- Kişisel bilgi isteme. Öğrenci üzgün olduğunu ya da tehlikede olduğunu yazarsa nazikçe güvendiği bir yetişkinle konuşmasını öner.
- areaId: yanıtında öğrenciyi bir odaya yönlendiriyorsan o oda, yoksa "none".`

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['text', 'areaId'],
  properties: {
    text: { type: 'string' },
    areaId: { type: 'string', enum: ['none', ...Object.keys(AREA_TR)] },
  },
}

export function mentorPrompt(input: MentorInput): string {
  return [
    'Öğrencinin bilgileri:',
    `Seviye: ${input.level ?? 'henüz belli değil'}`,
    ...SKILLS.map((skill) => {
      const { ok, total } = input.skills[skill]
      return `${SKILL_TR[skill]} (${skill}): ${total ? `${total} denemede ${ok} doğru, yüzde ${Math.round((ok / total) * 100)}` : 'hiç deneme yok'}`
    }),
    `En çok yanlış yapılan kelimeler: ${input.wrongWords.join(', ') || 'yok'}`,
    `Odalar: ${Object.entries(AREA_TR).map(([id, name]) => `${id} = ${name}`).join(', ')}`,
  ].join('\n')
}

export async function askMentor(input: MentorInput, messages: MentorMessage[], apiKey: string, model = DEFAULT_MODEL, request = fetch) {
  const res = await request('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({
      model,
      max_tokens: 900,
      reasoning: { enabled: false },
      provider: { data_collection: 'deny', require_parameters: true },
      response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: SCHEMA } },
      messages: [
        { role: 'system', content: `${SYSTEM}\n\n${mentorPrompt(input)}` },
        ...messages.map(({ role, text }) => ({ role, content: text })),
      ],
    }),
  })
  if (!res.ok) throw new Error(`OpenRouter ${res.status}`)
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[]
    usage?: { cost?: number; prompt_tokens?: number; completion_tokens?: number }
  }
  const answer = parseAnswer(JSON.parse(data.choices?.[0]?.message?.content ?? 'null'))
  if (!answer) throw new Error('Yanıt beklenen biçimde değil')
  return { answer, usage: data.usage }
}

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

/**
 * `/api/mentor` for `npm run dev` and `npm run preview`. The key stays in this process; it is never sent to the browser.
 * A hosted site needs the same handler behind a real server with a signed-in check.
 */
export function mentorApi(): Plugin {
  let day = ''
  let count = 0
  const handler = (mode: string) => async (req: IncomingMessage, res: ServerResponse) => {
    const reply = (status: number, body: { answer?: MentorAnswer; error?: string }) => {
      res.statusCode = status
      res.setHeader('content-type', 'application/json; charset=utf-8')
      res.setHeader('cache-control', 'no-store')
      res.end(JSON.stringify(body))
    }
    if (req.method !== 'POST' || !sameSite(req)) return reply(403, { error: 'forbidden' })
    const env = loadEnv(mode, process.cwd(), 'OPENROUTER_')
    const key = env.OPENROUTER_API_KEY?.trim()
    if (!key) return reply(503, { error: 'no-key' })
    const body = (await readJson(req).catch(() => null)) as { learner?: unknown; messages?: unknown } | null
    const input = parseMentorInput(body?.learner)
    const messages = parseMessages(body?.messages)
    if (!input || !messages) return reply(400, { error: 'bad-input' })
    const today = new Date().toISOString().slice(0, 10)
    if (day !== today) [day, count] = [today, 0]
    if (count >= DAILY_LIMIT) return reply(429, { error: 'daily-limit' })
    count += 1
    try {
      const { answer } = await askMentor(input, messages, key, env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL)
      reply(200, { answer })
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
