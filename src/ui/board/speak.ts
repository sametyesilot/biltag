import { setSpeaking, setVoiceSource } from './voiceLevel'

/** Avatarın sesi: önce ElevenLabs (sunucudaki /api/tts), olmazsa tarayıcının kendi İngilizce sesi. */
let current: HTMLAudioElement | null = null

let ctx: AudioContext | null = null

export function stopSpeaking() {
  setSpeaking(false)
  current?.pause()
  current = null
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
}

function browserVoice(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === 'undefined') return resolve()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-US'
    u.rate = 0.95
    const t0 = performance.now()
    setVoiceSource(() => 0.35 + 0.35 * Math.abs(Math.sin((performance.now() - t0) / 90)) * Math.abs(Math.sin((performance.now() - t0) / 230)))
    setSpeaking(true)
    const done = () => {
      setSpeaking(false)
      resolve()
    }
    u.onend = done
    u.onerror = done
    speechSynthesis.speak(u)
  })
}

/** Cümleyi seslendirir; ses bitince çözülür. */
export async function speak(text: string): Promise<void> {
  stopSpeaking()
  try {
    const r = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
    })
    if (!r.ok) throw new Error(String(r.status))
    const url = URL.createObjectURL(await r.blob())
    const audio = new Audio(url)
    current = audio
    try {
      ctx ??= new AudioContext()
      const src = ctx.createMediaElementSource(audio)
      const an = ctx.createAnalyser()
      an.fftSize = 512
      src.connect(an)
      an.connect(ctx.destination)
      const buf = new Uint8Array(an.fftSize)
      setVoiceSource(() => {
        an.getByteTimeDomainData(buf)
        let sum = 0
        for (const b of buf) sum += ((b - 128) / 128) ** 2
        return Math.sqrt(sum / buf.length) * 4.5
      })
    } catch {
      setVoiceSource(() => 0.5)
    }
    setSpeaking(true)
    await new Promise<void>((resolve) => {
      audio.onended = () => resolve()
      audio.onerror = () => resolve()
      audio.play().catch(() => resolve())
    })
    setSpeaking(false)
    URL.revokeObjectURL(url)
  } catch {
    await browserVoice(text)
  }
}
