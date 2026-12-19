import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AREA_TR, MIN_ATTEMPTS, SKILL_TR, attemptsOf, mentorInput, parseAdvice, plainAdvice } from '@/ai/mentor'
import type { MentorAdvice as Advice, MentorInput } from '@/ai/mentor'
import type { UserStats } from '@/types'
import { chip, cta } from './PageHeader'

interface Saved {
  basis: string
  advice: Advice
}

const storageKey = (uid: string) => `edulife:mentor:${uid}`

function readSaved(uid: string): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(uid)) ?? 'null') as Saved | null
    const advice = parseAdvice(saved?.advice)
    return saved && advice ? { basis: saved.basis, advice } : null
  } catch {
    return null
  }
}

async function requestAdvice(input: MentorInput): Promise<Advice> {
  const res = await fetch('/api/mentor', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  })
  const advice = res.ok ? parseAdvice(((await res.json()) as { advice?: unknown }).advice) : null
  if (!advice) throw new Error('advice')
  return advice
}

/** Advice from the learner's real results. Give it a `key` per account. */
export function MentorAdvice({ uid, stats, level }: { uid: string; stats: UserStats; level: MentorInput['level'] }) {
  const input = mentorInput(stats, level)
  const basis = JSON.stringify(input)
  const attempts = attemptsOf(input)
  const [saved, setSaved] = useState(() => readSaved(uid))
  const [fallback, setFallback] = useState<Advice | null>(null)
  const [busy, setBusy] = useState(false)

  async function ask() {
    setBusy(true)
    setFallback(null)
    try {
      const next = { basis, advice: await requestAdvice(input) }
      setSaved(next)
      try {
        localStorage.setItem(storageKey(uid), JSON.stringify(next))
      } catch {
        // Storage can be full or blocked; the advice is still on the screen.
      }
    } catch {
      setFallback(plainAdvice(input))
    } finally {
      setBusy(false)
    }
  }

  const advice = fallback ?? saved?.advice
  const outdated = !fallback && saved !== null && saved.basis !== basis

  return (
    <section aria-labelledby="mentor-title" aria-busy={busy} className="mb-16 max-w-[62ch]">
      <h2 id="mentor-title" className="text-3xl font-semibold tracking-tight">
        Mentorunun tavsiyesi
      </h2>

      {attempts < MIN_ATTEMPTS ? (
        <>
          <p className="mt-4 text-lg leading-relaxed text-white/80">
            Sana özel tavsiye için en az {MIN_ATTEMPTS} soru çözmen gerekiyor. Şu an {attempts} tane var.
          </p>
          <Link to="/map" className={`${cta} mt-5`}>
            Bir oda seç
          </Link>
        </>
      ) : (
        <>
          {advice ? (
            <div aria-live="polite" className={busy ? 'opacity-50' : ''}>
              {fallback && (
                <p className="mt-3 text-sm text-amber-200">
                  Yapay zekâya şu an ulaşılamadı. Bu tavsiye sonuçlarından hazır kurallarla çıkarıldı.
                </p>
              )}
              <p className="mt-4 text-xl leading-relaxed">{advice.summary}</p>
              <p className="mt-6 text-sm font-semibold text-[#ffd479]">Bugün çalış: {SKILL_TR[advice.focus]}</p>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-base leading-relaxed text-white/85 marker:text-white/50">
                {advice.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ol>
              <p className="mt-5 text-base text-white/75">{advice.areaReason}</p>
            </div>
          ) : (
            <p className="mt-4 text-lg leading-relaxed text-white/80">
              Çözdüğün {attempts} soruya bakıp neyi, nerede çalışman gerektiğini söyler. Adın ve e-postan gönderilmez.
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {advice && (
              <Link to={`/area/${advice.areaId}`} className={cta}>
                {advice.areaId === 'room' ? 'Odana git' : `${AREA_TR[advice.areaId]} odasına git`}
              </Link>
            )}
            {(!saved || outdated || fallback) && (
              <button type="button" disabled={busy} onClick={() => void ask()} className={advice ? chip(false) : cta}>
                {busy ? 'Sonuçlarına bakıyor' : fallback ? 'Yeniden dene' : advice ? 'Yeni sonuçlarıma göre yenile' : 'Tavsiye al'}
              </button>
            )}
          </div>
          {advice && !fallback && <p className="mt-4 text-sm text-white/60">Yapay zekâ yazdı, yanılabilir.</p>}
        </>
      )}
    </section>
  )
}
