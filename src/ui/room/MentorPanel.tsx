import { useState } from 'react'
import type { AreaDef } from '@/types'
import { LevelWords } from '../mentor/LevelWords'
import { Listen, Panel, Segmented } from './kit'

const TABS = [
  { id: 'phrases', label: 'Günlük kalıplar' },
  { id: 'vocab', label: 'Anahtar kelimeler' },
] as const

export function MentorPanel({ areaDef, onClose }: { areaDef: AreaDef; onClose: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('phrases')

  return (
    <Panel
      title="Mentor"
      subtitle={`${areaDef.name} için kalıplar ve kelimeler`}
      closeLabel="Mentoru kapat"
      onClose={onClose}
      toolbar={<Segmented label="Bölüm" options={TABS} value={tab} onChange={setTab} />}
    >
      {tab === 'phrases' ? (
        <ul className="-my-3 divide-y divide-white/10">
          {areaDef.phrases.map((phrase, i) => (
            <li key={`${phrase.en}-${i}`} className="flex items-start gap-2 py-3">
              <div className="min-w-0 flex-1">
                <p lang="en" className="text-base font-semibold leading-snug">{phrase.en}</p>
                <p className="mt-0.5 text-sm text-white/75">{phrase.tr}</p>
                <p className="mt-0.5 text-sm text-white/55 first-letter:uppercase">{phrase.context}</p>
              </div>
              <Listen text={phrase.en} label={`${phrase.en} kalıbını sesli dinle`} />
            </li>
          ))}
        </ul>
      ) : (
        <LevelWords key={areaDef.id} areaDef={areaDef} />
      )}
    </Panel>
  )
}
