import { speechParts } from '@/ai/boardLines'
import { voiceKey } from '../voiceKey'
import { hasVoice } from '../voicePlayer'
import { setSpeaking, setVoiceSource } from './voiceLevel'

/** Avatarın sesi: önce hazır Matilda kaydı, yoksa canlı ElevenLabs (sunucudaki /api/tts), o da olmazsa tarayıcı sesi. */
let current: HTMLAudioElement | null = null

let ctx: AudioContext | null = null

let run = 0

export function stopSpeaking() {
  run += 1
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

async function liveClip(text: string): Promise<string> {
  const r = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!r.ok) throw new Error(String(r.status))
  return URL.createObjectURL(await r.blob())
}

/** Bir sesi çalar; ağız hareketi sesin şiddetini izler. Çalınamazsa hata verir. */
async function play(url: string): Promise<void> {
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
  await new Promise<void>((resolve, reject) => {
    audio.onended = () => resolve()
    audio.onerror = () => reject(new Error('audio'))
    audio.play().catch(reject)
  })
  setSpeaking(false)
}

/** Cümleyi seslendirir; ses bitince çözülür. Araya yeni cümle girerse eskisi çözülmez. */
export async function speak(text: string): Promise<void> {
  stopSpeaking()
  const id = run
  const parts = speechParts(text, hasVoice)
  // Bütün parçalar birlikte istenir; canlı cümle beklenirken araya sessizlik girmez.
  const clips = parts.map((part) => (part.recorded ? Promise.resolve(`/audio/voice/${voiceKey(part.text)}.mp3`) : liveClip(part.text)))
  const ready = await Promise.allSettled(clips)
  for (const [i, clip] of ready.entries()) {
    if (id !== run) break
    try {
      if (clip.status === 'rejected') throw clip.reason
      await play(clip.value)
    } catch {
      if (id === run) await browserVoice(parts[i]!.text)
    }
  }
  for (const clip of ready) if (clip.status === 'fulfilled' && clip.value.startsWith('blob:')) URL.revokeObjectURL(clip.value)
  if (id !== run) await new Promise(() => {})
}
