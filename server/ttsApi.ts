import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Plugin } from 'vite'

/** ElevenLabs ile İngilizce cümleyi sese çevirir. Anahtar sunucuda kalır; tarayıcıya hiç gitmez. */
const VOICE = 'XrExE9yKIg1WjnnlVkGX' // Matilda, scripts/voice/generate.mjs ile aynı
const MODEL = 'eleven_flash_v2_5'
const MAX_CHARS = 400
const DAILY_LIMIT = 500
/** Aynı cümle ikinci kez kredi harcamasın. Git'e girmez. */
const CACHE = 'node_modules/.cache/edulife-tts'

export function ttsApi(): Plugin {
  let count = 0
  let day = ''
  const handler = (mode: string) => async (req: IncomingMessage, res: ServerResponse) => {
    const env = loadEnv(mode, process.cwd(), '')
    const key = env.ELEVENLABS_API_KEY?.trim()
    const fail = (status: number, error: string) => {
      res.statusCode = status
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify({ error }))
    }
    if (req.method !== 'POST') return fail(405, 'method')
    if (!key) return fail(503, 'no-key')
    const today = new Date().toISOString().slice(0, 10)
    if (today !== day) {
      day = today
      count = 0
    }
    let body = ''
    for await (const chunk of req) body += chunk
    let text = ''
    try {
      text = String((JSON.parse(body) as { text?: unknown }).text ?? '').trim().slice(0, MAX_CHARS)
    } catch {
      return fail(400, 'bad-json')
    }
    if (!text) return fail(400, 'empty')
    const voice = env.ELEVENLABS_VOICE_ID?.trim() || VOICE
    const file = `${CACHE}/${createHash('sha256').update(`${voice} ${MODEL} ${text}`).digest('hex').slice(0, 32)}.mp3`
    const play = (audio: Buffer) => {
      res.setHeader('content-type', 'audio/mpeg')
      res.end(audio)
    }
    const saved = await readFile(file).catch(() => null)
    if (saved) return play(saved)
    if (count >= DAILY_LIMIT) return fail(429, 'daily-limit')
    count += 1
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: MODEL }),
      signal: AbortSignal.timeout(20_000),
    }).catch(() => null)
    if (!r?.ok) return fail(502, 'tts-failed')
    const audio = Buffer.from(await r.arrayBuffer())
    await mkdir(CACHE, { recursive: true }).then(() => writeFile(file, audio)).catch(() => {})
    play(audio)
  }
  return {
    name: 'edulife-tts-api',
    configureServer: (server) => void server.middlewares.use('/api/tts', handler(server.config.mode)),
    configurePreviewServer: (server) => void server.middlewares.use('/api/tts', handler(server.config.mode)),
  }
}
