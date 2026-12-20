// ElevenLabs ile eksik sesleri üretir: npm run voice -- [--dry] [--limit=<karakter>]
// Yalnızca eksikler istenir; yarıda kesilirse yeniden çalıştırmak kaldığı yerden sürdürür.
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { collectTexts } from './collect.mjs'
import { spokenForm } from './spoken.mjs'

const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_flash_v2_5'
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'XrExE9yKIg1WjnnlVkGX' // Matilda (Amerikan, kadın)
const FORMAT = 'mp3_22050_32'
/** Mia'nın kayıtları canlı cümleleriyle (server/ttsApi.ts) art arda çalınır; kalite aynı olmalı. */
const MIA_FORMAT = 'mp3_44100_64'
const CREDITS_PER_CHAR = 0.5
const PARALLEL = 3

const args = process.argv.slice(2)
const limit = Number(args.find((a) => a.startsWith('--limit='))?.split('=')[1] ?? Infinity)
const outDir = fileURLToPath(new URL('../../public/audio/voice/', import.meta.url))
const listFile = fileURLToPath(new URL('../../src/ui/voiceClips.json', import.meta.url))
const fileOf = (key) => `${outDir}${key}.mp3`

const all = collectTexts()
const missing = all.filter((t) => !existsSync(fileOf(t.key)))
const queue = []
let chars = 0
for (const entry of missing) {
  const spoken = spokenForm(entry.text)
  if (chars + spoken.length > limit) break
  chars += spoken.length
  queue.push({ ...entry, spoken })
}

console.log(`Toplam ${all.length} metin, eksik ${missing.length}, bu turda ${queue.length}`)
console.log(`${chars} karakter, yaklaşık ${Math.ceil(chars * CREDITS_PER_CHAR)} kredi (${MODEL})`)
if (args.includes('--dry')) process.exit(0)

const apiKey = process.env.ELEVENLABS_API_KEY?.trim()
if (!apiKey) {
  console.error('.env içinde ELEVENLABS_API_KEY yok.')
  process.exit(1)
}
mkdirSync(outDir, { recursive: true })

let stopReason = null
let done = 0

async function synthesize({ key, text, spoken, group }) {
  for (let attempt = 0; attempt < 5 && !stopReason; attempt += 1) {
    let res
    let body
    try {
      res = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=${group === 'mia' ? MIA_FORMAT : FORMAT}`,
        {
          method: 'POST',
          headers: { 'xi-api-key': apiKey, 'content-type': 'application/json' },
          body: JSON.stringify({ text: spoken, model_id: MODEL, language_code: 'en' }),
          signal: AbortSignal.timeout(60_000),
        },
      )
      body = Buffer.from(await res.arrayBuffer())
    } catch (error) {
      console.error(`Bağlantı hatası, yeniden denenecek: ${error.message}`)
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt))
      continue
    }
    if (res.ok) {
      if (!res.headers.get('content-type')?.startsWith('audio/') || body.length < 500) {
        stopReason = `Ses yerine beklenmeyen yanıt geldi ("${text}")`
        return
      }
      writeFileSync(`${fileOf(key)}.tmp`, body)
      renameSync(`${fileOf(key)}.tmp`, fileOf(key))
      done += 1
      if (done % 100 === 0) console.log(`${done}/${queue.length}`)
      return
    }
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt))
      continue
    }
    stopReason = `HTTP ${res.status}: ${body.toString('utf8').slice(0, 300)}`
    return
  }
  stopReason ??= `"${text}" 5 denemede üretilemedi`
}

const pending = [...queue]
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    while (pending.length > 0 && !stopReason) await synthesize(pending.shift())
  }),
)

// Metni artık içerikte olmayan kayıtlar silinir; liste diskteki dosyalardan yazılır.
const wanted = new Set(all.map((t) => t.key))
for (const name of readdirSync(outDir)) {
  if (!name.endsWith('.mp3') || !wanted.has(name.slice(0, -4))) rmSync(outDir + name)
}
const ready = all.map((t) => t.key).filter((key) => existsSync(fileOf(key))).sort()
writeFileSync(listFile, `${JSON.stringify(ready, null, 0)}\n`)
console.log(`${done} yeni ses; hazır ${ready.length}/${all.length}`)
if (stopReason) {
  console.error(`Durdu: ${stopReason}`)
  process.exit(1)
}
