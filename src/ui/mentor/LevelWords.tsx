import { useEffect, useState } from 'react'
import { LEVELS } from '@/game/level'
import type { AreaDef, UserLevel } from '@/types'
import { useAppStore } from '../appStore'
import { Listen, Segmented } from '../room/kit'

type WordLevel = UserLevel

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
    <div className="space-y-1">
      <Segmented
        label="Kelime seviyesi"
        options={([...LEVELS, 'area'] as const).map((id) => ({ id, label: id === 'area' ? 'Oda' : id }))}
        value={tab}
        onChange={setPicked}
      />
      {tab === userLevel && <p className="text-sm text-white/65">Senin seviyen</p>}

      {tab === 'area' ? (
        areaDef.vocabulary.map((word, i) => <WordCard key={`${word.en}-${i}`} {...word} />)
      ) : !current ? (
        <p role="status" className="py-6 text-center text-sm text-white/75">
          Kelimeler yükleniyor…
        </p>
      ) : !current.words ? (
        <p role="alert" className="py-6 text-center text-sm text-white/75">
          Bu seviyenin kelimeleri yüklenemedi. “Oda” kelimeleriyle devam edebilirsin.
        </p>
      ) : (
        <>
          {levelWords.map((word) => (
            <WordCard key={word.en} {...word} />
          ))}
          <p className="pt-2 text-xs leading-relaxed text-white/60">
            Seviyeler: The CEFR-J Wordlist Version 1.5, Yukio Tono, Tokyo University of Foreign
            Studies; C1-C2:{' '}
            <a
              className={LINK}
              href="https://github.com/openlanguageprofiles/olp-en-cefrj"
              target="_blank"
              rel="noreferrer"
            >
              Octanove Vocabulary Profile
            </a>{' '}
            (CC BY-SA 4.0). Örnek cümleler:{' '}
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
    <div className="flex items-start gap-2 border-b border-white/10 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-base leading-snug">
          <span lang="en" className="font-semibold">{en}</span> <span className="text-white/75">{tr}</span>
        </p>
        <p lang="en" className="mt-1 text-sm">{example}</p>
        {exampleTr && <p className="text-sm text-white/65">{exampleTr}</p>}
        {tatoeba && (
          <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-white/60">
            <a className={LINK} href={`https://tatoeba.org/sentences/show/${tatoeba.en}`} target="_blank" rel="noreferrer">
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
      <Listen text={[en, example]} label={`${en} kelimesini dinle`} />
    </div>
  )
}
