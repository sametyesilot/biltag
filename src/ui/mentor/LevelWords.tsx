import { useEffect, useState } from 'react'
import { Volume2 } from 'lucide-react'
import type { AreaDef } from '@/types'
import { accessibilityActions } from '../accessibility'
import { useAppStore } from '../appStore'

const LEVELS = ['A1', 'A2', 'B1', 'B2'] as const
type WordLevel = (typeof LEVELS)[number]

/** content/vocabulary/<areaId>.json → words[] (kaynaklar: content/vocabulary/README.md) */
interface LevelWord {
  en: string
  level: WordLevel
  tr: string
  example: string
  exampleTr: string
  tatoeba: { en: number; enBy: string; tr: number; trBy: string }
  voa?: { line: string; lesson: string; url: string }
}

const loaders = import.meta.glob<{ default: { areaId: string; words: LevelWord[] } }>(
  '../../../content/vocabulary/*.json',
)

const LINK = 'underline decoration-white/25 underline-offset-2 hover:text-white'

export function LevelWords({ areaDef }: { areaDef: AreaDef }) {
  const userLevel = useAppStore().user.level
  const [picked, setPicked] = useState<WordLevel | 'area' | null>(null)
  const [loaded, setLoaded] = useState<{ areaId: string; words: LevelWord[] | null } | null>(null)
  const tab = picked ?? userLevel ?? 'A1'

  useEffect(() => {
    let active = true
    const finish = (words: LevelWord[] | null) => {
      if (active) setLoaded({ areaId: areaDef.id, words })
    }
    const loader = loaders[`../../../content/vocabulary/${areaDef.id}.json`]
    if (!loader) finish(null)
    else loader().then((mod) => finish(mod.default.words), () => finish(null))
    return () => {
      active = false
    }
  }, [areaDef.id])

  const current = loaded?.areaId === areaDef.id ? loaded : null
  const levelWords = current?.words?.filter((word) => word.level === tab) ?? []

  return (
    <div className="space-y-2.5">
      <div role="group" aria-label="Kelime seviyesi" className="flex flex-wrap gap-2">
        {([...LEVELS, 'area'] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setPicked(id)}
            className={`min-h-9 rounded-full px-3.5 text-xs font-semibold cursor-pointer ${
              tab === id
                ? 'bg-indigo-600 text-white'
                : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {id === 'area' ? 'Odanın kelimeleri' : id}
            {id === userLevel && ' · senin seviyen'}
          </button>
        ))}
      </div>

      {tab === 'area' ? (
        areaDef.vocabulary.map((word, i) => <WordCard key={`${word.en}-${i}`} {...word} />)
      ) : !current ? (
        <p role="status" className="py-6 text-center text-sm text-slate-300">
          Kelimeler yükleniyor…
        </p>
      ) : !current.words ? (
        <p role="alert" className="py-6 text-center text-sm text-slate-300">
          Bu seviyenin kelimeleri yüklenemedi. “Odanın kelimeleri” ile devam edebilirsin.
        </p>
      ) : (
        <>
          {levelWords.map((word) => (
            <WordCard key={word.en} {...word} />
          ))}
          <p className="pt-2 text-xs leading-relaxed text-slate-400">
            Seviyeler: The CEFR-J Wordlist Version 1.5, Yukio Tono, Tokyo University of Foreign
            Studies. Örnek cümleler:{' '}
            <a className={LINK} href="https://tatoeba.org" target="_blank" rel="noreferrer">
              Tatoeba
            </a>{' '}
            (
            <a
              className={LINK}
              href="https://creativecommons.org/licenses/by/2.0/fr/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY 2.0 FR
            </a>
            ). Dersler:{' '}
            <a
              className={LINK}
              href="https://learningenglish.voanews.com"
              target="_blank"
              rel="noreferrer"
            >
              VOA Learning English
            </a>
            .
          </p>
        </>
      )}
    </div>
  )
}

function WordCard({
  en,
  tr,
  example,
  exampleTr,
  tatoeba,
  voa,
}: Pick<LevelWord, 'en' | 'tr' | 'example'> & Partial<LevelWord>) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-bold text-white">
          <span lang="en">{en}</span> <span className="font-normal text-slate-300">— {tr}</span>
        </p>
        <p lang="en" className="text-xs italic text-slate-300">
          &ldquo;{example}&rdquo;
        </p>
        {exampleTr && <p className="text-xs text-slate-400">{exampleTr}</p>}
        {tatoeba && (
          <p className="flex flex-wrap gap-x-3 text-xs text-slate-400">
            <a
              className={LINK}
              href={`https://tatoeba.org/sentences/show/${tatoeba.en}`}
              target="_blank"
              rel="noreferrer"
            >
              Tatoeba: {[...new Set([tatoeba.enBy, tatoeba.trBy])].join(', ')}
            </a>
            {voa && (
              <a
                className={LINK}
                href={voa.url}
                title={voa.line}
                target="_blank"
                rel="noreferrer"
                aria-label={`${en} kelimesinin geçtiği VOA dersi: ${voa.lesson}`}
              >
                VOA dersinde dinle
              </a>
            )}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => accessibilityActions.speak(`${en}. ${example}`, { force: true })}
        aria-label={`${en} kelimesini dinle`}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-indigo-300 hover:bg-white/15 cursor-pointer"
      >
        <Volume2 className="h-4 w-4" strokeWidth={1.5} />
      </button>
    </div>
  )
}
