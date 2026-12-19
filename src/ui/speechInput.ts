interface Recognition {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

function recognitionClass(): (new () => Recognition) | undefined {
  if (typeof window === 'undefined') return undefined
  const win = window as unknown as Record<string, (new () => Recognition) | undefined>
  return win.SpeechRecognition ?? win.webkitSpeechRecognition
}

export const canListen = () => Boolean(recognitionClass())

const ERROR_TR: Record<string, string> = {
  'not-allowed': 'Mikrofon izni kapalı. Adres çubuğundaki ayarlardan mikrofona izin ver.',
  'service-not-allowed': 'Tarayıcı ses tanımaya izin vermiyor.',
  'audio-capture': 'Mikrofon bulunamadı.',
  'no-speech': 'Ses duyamadım. Biraz daha yüksek sesle dene.',
  network: 'Ses tanıma için internet bağlantısı gerekli.',
}

interface Handlers {
  /** The recogniser's guesses, best first. */
  onHeard: (guesses: string[]) => void
  onError: (message: string) => void
  onEnd: () => void
}

/** Listens for one English sentence. After `abort` no handler is called. */
export function listenOnce({ onHeard, onError, onEnd }: Handlers): { stop: () => void; abort: () => void } {
  const Recognition = recognitionClass()
  if (!Recognition) {
    onError('Tarayıcın ses tanımayı desteklemiyor.')
    onEnd()
    return { stop() {}, abort() {} }
  }
  const recognition = new Recognition()
  let active = true
  let answered = false
  recognition.lang = 'en-US'
  recognition.interimResults = false
  recognition.maxAlternatives = 5
  recognition.onresult = (event) => {
    const guesses = Array.from(event.results[0] ?? [], (guess) => guess.transcript).filter((text) => text.trim())
    if (!active || !guesses.length) return
    answered = true
    onHeard(guesses)
  }
  recognition.onerror = ({ error }) => {
    if (!active || error === 'aborted') return
    answered = true
    onError(ERROR_TR[error] ?? 'Ses tanıma çalışmadı. Yeniden dene.')
  }
  recognition.onend = () => {
    if (!active) return
    if (!answered) onError(ERROR_TR['no-speech'])
    active = false
    onEnd()
  }
  try {
    recognition.start()
  } catch {
    active = false
    onError('Ses tanıma çalışmadı. Yeniden dene.')
    onEnd()
  }
  return {
    stop: () => recognition.stop(),
    abort: () => {
      active = false
      recognition.abort()
    },
  }
}
