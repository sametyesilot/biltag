import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BookOpen, GraduationCap, Lightbulb, Volume2, X } from 'lucide-react'
import type { AreaDef } from '@/types'
import { accessibilityActions } from './accessibility'

interface MentorModalProps {
  open: boolean
  areaDef: AreaDef
  onClose: () => void
}

export function MentorModal({ open, areaDef, onClose }: MentorModalProps) {
  const [tab, setTab] = useState<'phrases' | 'vocab'>('phrases')

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          style={{ zIndex: 'var(--z-modal)' }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Alan Mentoru"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
            className="hud-glass-strong flex max-h-[84dvh] w-full max-w-xl flex-col overflow-hidden rounded-[1.75rem] text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
                  <GraduationCap className="h-5 w-5" strokeWidth={1.5} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-white font-[var(--font-heading)]">
                    Mentor — {areaDef.name}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Takıldığında kalıpları dinle, anlamını gör ve güvenle dene
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Mentoru kapat"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-300 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex items-center gap-2 border-b border-white/8 px-6 py-3">
              <button
                type="button"
                onClick={() => setTab('phrases')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === 'phrases'
                    ? 'bg-indigo-600 text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Günlük Kalıplar ({areaDef.phrases.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('vocab')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === 'vocab'
                    ? 'bg-indigo-600 text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Anahtar Kelimeler ({areaDef.vocabulary.length})</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-2.5">
              {tab === 'phrases'
                ? areaDef.phrases.map((phrase, i) => (
                    <div
                      key={`${phrase.en}-${i}`}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                    >
                      <div className="space-y-1">
                        <span className="inline-block rounded-full border border-indigo-400/30 bg-indigo-500/12 px-2 py-0.5 text-[10px] font-medium text-indigo-200">
                          {phrase.context}
                        </span>
                        <p className="text-sm font-semibold text-white">{phrase.en}</p>
                        <p className="text-xs text-slate-300">{phrase.tr}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => accessibilityActions.speak(phrase.en, { force: true })}
                        aria-label={`${phrase.en} kalıbını sesli dinle`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-indigo-300 hover:bg-white/15 cursor-pointer"
                      >
                        <Volume2 className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))
                : areaDef.vocabulary.map((word, i) => (
                    <div
                      key={`${word.en}-${i}`}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-white">
                          {word.en}{' '}
                          <span className="font-normal text-slate-300">— {word.tr}</span>
                        </p>
                        <p className="text-xs italic text-slate-400">&ldquo;{word.example}&rdquo;</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          accessibilityActions.speak(`${word.en}. ${word.example}`, { force: true })
                        }
                        aria-label={`${word.en} kelimesini dinle`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-indigo-300 hover:bg-white/15 cursor-pointer"
                      >
                        <Volume2 className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
