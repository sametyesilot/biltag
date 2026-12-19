import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  Clock,
  DoorOpen,
  Drama,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  X,
} from 'lucide-react'
import type { AreaDef, RoomPlayer, UserArea } from '@/types'
import type { DuelDef, DuelRound, RoleCard } from '@/types/duel'
import {
  DUEL_DAILY_FULL_REWARD_LIMIT,
  DUEL_PAIR_FULL_REWARD_LIMIT,
  calculateDuelReward,
} from '@/game'
import type { DuelRewardResult } from '@/game'
import {
  acceptDoorKnock,
  clearDuelStage,
  setCameraMode,
  setDuelSeats,
  setDuelStage,
  triggerKnock,
} from '@/three'
import { accessibilityActions } from './accessibility'

const duelLoaders = import.meta.glob<{ default: DuelDef }>(
  '../../content/duels/*.json',
)

const DEFAULT_INVITE_LINES = [
  {
    en: 'Knock knock! Care for a quick 5-round English duel?',
    tr: 'Tık tık! Kısa 5 turluk İngilizce düellosuna var mısın?',
  },
  {
    en: 'Hey neighbor! Let us practice English together!',
    tr: 'Selam komşu! Birlikte İngilizce pratik yapalım mı?',
  },
]

const DUEL_COUNTERS_KEY = 'biltag-duel-counters-v1'

interface DailyDuelCounters {
  day: string
  total: number
  pairs: Record<string, number>
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

function readDuelCounters(): DailyDuelCounters {
  const day = todayKey()
  if (typeof window === 'undefined') return { day, total: 0, pairs: {} }
  try {
    const raw = window.localStorage.getItem(DUEL_COUNTERS_KEY)
    if (!raw) return { day, total: 0, pairs: {} }
    const parsed = JSON.parse(raw) as DailyDuelCounters
    if (parsed.day !== day) return { day, total: 0, pairs: {} }
    return { day, total: parsed.total ?? 0, pairs: parsed.pairs ?? {} }
  } catch {
    return { day, total: 0, pairs: {} }
  }
}

function recordDuelSettlement(opponentKey: string): void {
  if (typeof window === 'undefined') return
  const cur = readDuelCounters()
  const next: DailyDuelCounters = {
    day: cur.day,
    total: cur.total + 1,
    pairs: {
      ...cur.pairs,
      [opponentKey]: (cur.pairs[opponentKey] ?? 0) + 1,
    },
  }
  try {
    window.localStorage.setItem(DUEL_COUNTERS_KEY, JSON.stringify(next))
  } catch {
    // ignore quota errors
  }
}

function shuffleDeterministic<T>(items: readonly T[], seed: number): T[] {
  const arr = [...items]
  let s = seed >>> 0
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0
    const j = s % (i + 1)
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

function buildFallbackRounds(areaDef: AreaDef): DuelRound[] {
  const fromScenarios: DuelRound[] = []
  for (const sc of areaDef.scenarios) {
    for (let i = 0; i < sc.tasks.length; i++) {
      const task = sc.tasks[i]
      if (task.type === 'choice' && task.options.length >= 3) {
        const opts = task.options.slice(0, 4).map((text, idx) => ({
          text,
          quality: (idx === task.answer ? 3 : idx === 0 ? 1 : 0) as 0 | 1 | 2 | 3,
          feedback:
            idx === task.answer
              ? task.explanation
              : 'Daha doğal bir ifade seçebilirsin.',
        }))
        fromScenarios.push({
          id: `${sc.id}-${i}`,
          level: sc.level,
          situation: {
            en: `${areaDef.nameEn} · ${sc.title}`,
            tr: `${areaDef.name} · ${sc.title}`,
          },
          npc: task.question,
          options: opts,
          timeLimitSec: 15,
        })
      }
    }
  }

  if (fromScenarios.length >= 5) return fromScenarios.slice(0, 5)

  const extras: DuelRound[] = areaDef.phrases.slice(0, 5).map((phrase, idx) => ({
    id: `phrase-${idx}`,
    level: 'A2',
    situation: {
      en: `${areaDef.nameEn} (${phrase.context})`,
      tr: `${areaDef.name} (${phrase.context})`,
    },
    npc: `How would you naturally say: "${phrase.tr}"?`,
    options: [
      { text: phrase.en, quality: 3, feedback: 'Doğal ve tam yerinde bir kalıp!' },
      {
        text: `Maybe ${phrase.en.toLowerCase()}`,
        quality: 2,
        feedback: 'Anlaşılır ama biraz tereddütlü.',
      },
      {
        text: 'I want this thing please.',
        quality: 1,
        feedback: 'Çok genel — bağlama özel kalıp daha iyi.',
      },
      {
        text: 'No English today.',
        quality: 0,
        feedback: 'Bağlama uygun yanıt vermelisin.',
      },
    ],
    timeLimitSec: 15,
  }))

  return [...fromScenarios, ...extras].slice(0, 5)
}

interface LoadedDuelData {
  inviteLines: { en: string; tr: string }[]
  acceptLines: { en: string; tr: string }[]
  rounds: DuelRound[]
  roleCards: RoleCard[]
  source: 'content' | 'fallback'
}

type DuelMode = 'quick' | 'roleplay'
type DuelPhase = 'invite' | 'knocking' | 'active' | 'roleplay' | 'finished'

export interface DuelPanelProps {
  areaDef: AreaDef
  userArea?: UserArea
  selfPlayer: RoomPlayer
  opponent: RoomPlayer
  mySeat: number
  onFinishReward: (coin: number, areaToken: number) => void
  onClose: () => void
}

export function DuelPanel({
  areaDef,
  userArea,
  selfPlayer,
  opponent,
  mySeat,
  onFinishReward,
  onClose,
}: DuelPanelProps) {
  const [loadedDef, setLoadedDef] = useState<DuelDef | null>(null)
  const [sessionSeed] = useState(() => Date.now() & 0xffff)

  useEffect(() => {
    let active = true
    const key = `../../content/duels/${areaDef.id}.json`
    const loader = duelLoaders[key]
    if (!loader) {
      setLoadedDef(null)
      return
    }
    loader()
      .then((mod) => {
        if (active && mod.default?.areaId === areaDef.id) {
          setLoadedDef(mod.default)
        }
      })
      .catch(() => {
        if (active) setLoadedDef(null)
      })
    return () => {
      active = false
    }
  }, [areaDef.id])

  const duelData: LoadedDuelData = useMemo(() => {
    if (loadedDef && loadedDef.rounds?.length > 0) {
      const picked = shuffleDeterministic(loadedDef.rounds, sessionSeed).slice(0, 5)
      return {
        inviteLines: loadedDef.inviteLines?.length
          ? loadedDef.inviteLines
          : DEFAULT_INVITE_LINES,
        acceptLines: loadedDef.acceptLines ?? [],
        rounds: picked.map((r, idx) => ({
          ...r,
          options: shuffleDeterministic(r.options, sessionSeed + idx * 31),
        })),
        roleCards: loadedDef.roleCards ?? [],
        source: 'content',
      }
    }
    return {
      inviteLines: DEFAULT_INVITE_LINES,
      acceptLines: [],
      rounds: buildFallbackRounds(areaDef).map((r, idx) => ({
        ...r,
        options: shuffleDeterministic(r.options, sessionSeed + idx * 31),
      })),
      roleCards: [],
      source: 'fallback',
    }
  }, [areaDef, loadedDef, sessionSeed])

  const [mode, setMode] = useState<DuelMode>('quick')
  const [phase, setPhase] = useState<DuelPhase>('invite')
  const [selectedInvite, setSelectedInvite] = useState(0)
  const [selectedRoleIdx, setSelectedRoleIdx] = useState(0)
  const [roundIdx, setRoundIdx] = useState(0)
  const [timeLeft, setTimeLeft] = useState(15)
  const [hostScore, setHostScore] = useState(0)
  const [guestScore, setGuestScore] = useState(0)
  const [roundFeedback, setRoundFeedback] = useState<string | null>(null)
  const [roundLocked, setRoundLocked] = useState(false)
  const [settlement, setSettlement] = useState<DuelRewardResult | null>(null)

  const currentRound = duelData.rounds[roundIdx]
  const activeRoleCard = duelData.roleCards[selectedRoleIdx] ?? duelData.roleCards[0]

  // Ensure 3D duel stage cleans up on unmount
  useEffect(() => {
    return () => {
      clearDuelStage()
      setCameraMode('3P')
    }
  }, [])

  function settleAndFinish(finalHost: number, finalGuest: number) {
    const winner: 'host' | 'guest' | 'draw' =
      finalHost > finalGuest ? 'host' : finalGuest > finalHost ? 'guest' : 'draw'
    setDuelStage({
      hostScore: finalHost,
      guestScore: finalGuest,
      winner,
    })

    const counters = readDuelCounters()
    const opponentKey = `${opponent.displayName}-${opponent.seat}`
    const safeArea: UserArea = userArea ?? {
      tokens: 0,
      power: selfPlayer.power,
      placed: selfPlayer.placed,
      owned: [],
      completedScenarios: [],
    }

    const rewardResult = calculateDuelReward({
      outcome: winner === 'host' ? 'win' : winner === 'draw' ? 'draw' : 'loss',
      fullRewardsToday: counters.total,
      pairRewardsToday: counters.pairs[opponentKey] ?? 0,
      areaState: safeArea,
      items: areaDef.items,
    })

    setSettlement(rewardResult)
    setPhase('finished')

    if (rewardResult.awarded) {
      recordDuelSettlement(opponentKey)
      onFinishReward(rewardResult.reward.coin, rewardResult.reward.areaToken)
    }
  }

  function advanceRoundOrFinish(nextHost: number, nextGuest: number) {
    window.setTimeout(() => {
      if (roundIdx + 1 < duelData.rounds.length) {
        const nextIdx = roundIdx + 1
        setRoundIdx(nextIdx)
        setTimeLeft(duelData.rounds[nextIdx]?.timeLimitSec ?? 15)
        setRoundFeedback(null)
        setRoundLocked(false)
      } else {
        settleAndFinish(nextHost, nextGuest)
      }
    }, 1150)
  }

  // Active round timer
  useEffect(() => {
    if (phase !== 'active' || roundLocked) return
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRoundLocked(true)
          const opponentGain = ((roundIdx * 13 + opponent.seat * 7) % 2 + 1) * 10
          const nextGuest = guestScore + opponentGain
          setGuestScore(nextGuest)
          setDuelStage({ hostScore, guestScore: nextGuest })
          setRoundFeedback('Süre doldu! Bir sonraki tura geçelim.')
          advanceRoundOrFinish(hostScore, nextGuest)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [phase, roundLocked, roundIdx, hostScore, guestScore, opponent.seat])

  function handleKnockAndInvite() {
    setPhase('knocking')
    triggerKnock(opponent.seat)
    const line = duelData.inviteLines[selectedInvite]?.en
    if (line) accessibilityActions.speak(line)

    window.setTimeout(() => {
      acceptDoorKnock(opponent.seat)
      setDuelSeats(mySeat, opponent.seat)
      setDuelStage({
        active: true,
        hostSeat: mySeat,
        opponentSeat: opponent.seat,
        hostName: selfPlayer.displayName,
        guestName: opponent.displayName,
        hostScore: 0,
        guestScore: 0,
        hostAvatar: selfPlayer.avatar,
        guestAvatar: opponent.avatar,
        winner: null,
      })
      setCameraMode('duel')
      if (mode === 'roleplay' && duelData.roleCards.length > 0) {
        setPhase('roleplay')
      } else {
        setRoundIdx(0)
        setTimeLeft(duelData.rounds[0]?.timeLimitSec ?? 15)
        setPhase('active')
      }
    }, 1050)
  }

  function handlePickOption(opt: DuelRound['options'][number]) {
    if (roundLocked || phase !== 'active') return
    setRoundLocked(true)
    const speedBonus = timeLeft >= 8 ? 10 : timeLeft >= 4 ? 5 : 0
    const myGain = opt.quality * 10 + (opt.quality >= 2 ? speedBonus : 0)
    const opponentGain = ((roundIdx * 13 + opponent.seat * 7) % 3 + 1) * 10

    const nextHost = hostScore + myGain
    const nextGuest = guestScore + opponentGain
    setHostScore(nextHost)
    setGuestScore(nextGuest)
    setRoundFeedback(`${opt.feedback} (+${myGain} puan)`)

    setDuelStage({
      hostScore: nextHost,
      guestScore: nextGuest,
    })

    advanceRoundOrFinish(nextHost, nextGuest)
  }

  function handleExit() {
    clearDuelStage()
    setCameraMode('3P')
    onClose()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-auto hud-glass-strong w-[min(35rem,calc(100vw-1.5rem))] overflow-hidden rounded-[1.75rem] border border-indigo-400/45 text-slate-100"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Swords className="h-4 w-4" strokeWidth={1.5} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-white font-[var(--font-heading)]">
              VS Düello · {selfPlayer.displayName} vs {opponent.displayName}
            </h2>
            <p className="text-[11px] text-slate-400">
              {phase === 'invite'
                ? 'Kapıyı çal ve İngilizce davet gönder'
                : phase === 'knocking'
                  ? 'Kapı çalınıyor...'
                  : phase === 'roleplay'
                    ? 'Rol Kartı Canlandırma Pratiği'
                    : phase === 'active'
                      ? `Tur ${roundIdx + 1} / ${duelData.rounds.length} · ${currentRound?.level ?? 'A2'}`
                      : 'Düello tamamlandı!'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExit}
          aria-label="Düellodan çık"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-300 hover:bg-white/15 cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* Body */}
      <div className="p-5">
        {phase === 'invite' && (
          <div className="space-y-4">
            {duelData.roleCards.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('quick')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'quick'
                      ? 'border-amber-400/70 bg-amber-500/18 text-amber-100'
                      : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Swords className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Hızlı Düello (5 Tur)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('roleplay')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'roleplay'
                      ? 'border-violet-400/70 bg-violet-500/18 text-violet-100'
                      : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Drama className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Rol Kartı ({duelData.roleCards.length})</span>
                </button>
              </div>
            )}

            <p className="text-xs text-slate-300">
              Komşunun kapısını çalarken söyleyeceğin İngilizce davet cümlesini seç:
            </p>
            <div className="flex flex-col gap-2">
              {duelData.inviteLines.map((line, i) => (
                <button
                  key={line.en}
                  type="button"
                  onClick={() => setSelectedInvite(i)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                    selectedInvite === i
                      ? 'border-indigo-400 bg-indigo-500/20 text-white'
                      : 'border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <p className="font-semibold">{line.en}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{line.tr}</p>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleKnockAndInvite}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 cursor-pointer"
            >
              <DoorOpen className="h-4 w-4" strokeWidth={1.5} />
              <span>
                {mode === 'roleplay'
                  ? 'Kapıyı Çal & Rol Kartını Aç'
                  : 'Kapıyı Çal & Düelloyu Başlat'}
              </span>
            </button>
          </div>
        )}

        {phase === 'knocking' && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <DoorOpen className="h-10 w-10 text-amber-300 animate-pulse" strokeWidth={1.5} />
            <p className="text-sm font-semibold text-white">
              {opponent.displayName} kapıyı açıyor…
            </p>
            <p className="text-xs text-slate-400">
              {duelData.acceptLines[0]?.en ?? 'Kamera 3D VS Düello sahnesine geçiyor!'}
            </p>
          </div>
        )}

        {phase === 'roleplay' && activeRoleCard && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {duelData.roleCards.map((rc, idx) => (
                  <button
                    key={rc.id}
                    type="button"
                    onClick={() => setSelectedRoleIdx(idx)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                      idx === selectedRoleIdx
                        ? 'border-violet-400 bg-violet-500/25 text-white'
                        : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {rc.level} · {rc.durationSec}sn
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  accessibilityActions.speak(activeRoleCard.openingLine, { force: true })
                }
                aria-label="Açılış cümlesini dinle"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/5 text-indigo-300 hover:bg-white/15 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-2.5 text-xs">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                Açılış Repliği
              </p>
              <p className="mt-0.5 font-semibold text-white">“{activeRoleCard.openingLine}”</p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs">
                <p className="font-bold text-emerald-200">
                  Sen: {activeRoleCard.roleA.role}
                </p>
                <p className="mt-1 text-[11px] text-slate-200">{activeRoleCard.roleA.goal}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {activeRoleCard.roleA.targetPhrases.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => accessibilityActions.speak(phrase, { force: true })}
                      className="rounded-full border border-emerald-400/35 bg-slate-950/60 px-2 py-0.5 text-[10px] text-emerald-100 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      🔊 {phrase}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs">
                <p className="font-bold text-amber-200">
                  {opponent.displayName}: {activeRoleCard.roleB.role}
                </p>
                <p className="mt-1 text-[11px] text-slate-200">{activeRoleCard.roleB.goal}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {activeRoleCard.roleB.targetPhrases.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => accessibilityActions.speak(phrase, { force: true })}
                      className="rounded-full border border-amber-400/35 bg-slate-950/60 px-2 py-0.5 text-[10px] text-amber-100 hover:bg-amber-500/20 cursor-pointer"
                    >
                      🔊 {phrase}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setHostScore(100)
                setGuestScore(100)
                settleAndFinish(100, 100)
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.5} />
              <span>Rol Pratiğini Tamamla &amp; Katılım Ödülü Al</span>
            </button>
          </div>
        )}

        {phase === 'active' && currentRound && (
          <div className="space-y-3.5">
            {/* Live Scoreboard + Timer */}
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b101b] px-4 py-2 text-xs font-[var(--font-mono)]">
              <span className="font-bold text-indigo-300">
                {selfPlayer.displayName}: {hostScore}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${
                  timeLeft <= 5 ? 'bg-rose-500/25 text-rose-200' : 'bg-white/10 text-amber-300'
                }`}
              >
                <Clock className="h-3 w-3" strokeWidth={1.5} />
                {timeLeft}s
              </span>
              <span className="font-bold text-emerald-300">
                {opponent.displayName}: {guestScore}
              </span>
            </div>

            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] text-indigo-200">{currentRound.situation.tr}</p>
                <p className="mt-0.5 text-sm font-semibold text-white">{currentRound.npc}</p>
              </div>
              <button
                type="button"
                onClick={() => accessibilityActions.speak(currentRound.npc, { force: true })}
                aria-label="Soruyu dinle"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-indigo-300 hover:bg-white/15 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {currentRound.options.map((opt) => (
                <button
                  key={opt.text}
                  type="button"
                  disabled={roundLocked}
                  onClick={() => handlePickOption(opt)}
                  className="rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2.5 text-left text-xs text-slate-100 transition-colors hover:border-indigo-400/60 hover:bg-indigo-500/18 disabled:opacity-60 cursor-pointer"
                >
                  {opt.text}
                </button>
              ))}
            </div>

            {roundFeedback && (
              <p className="rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-3 py-2 text-xs text-emerald-100">
                {roundFeedback}
              </p>
            )}
          </div>
        )}

        {phase === 'finished' && (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/45 bg-amber-500/18 text-amber-300">
              <Trophy className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white font-[var(--font-heading)]">
                {hostScore > guestScore
                  ? 'Kazandın! Harika performans!'
                  : guestScore > hostScore
                    ? `${opponent.displayName} önde bitirdi — harika pratik!`
                    : 'Berabere! İkiniz de süperdiniz!'}
              </h3>
              <p className="mt-1 text-xs font-[var(--font-mono)] text-slate-300">
                {selfPlayer.displayName} {hostScore} — {guestScore} {opponent.displayName}
              </p>
            </div>
            {settlement?.awarded ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-200 font-[var(--font-mono)]">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
                Ödül: +{settlement.reward.coin} Coin · +{settlement.reward.areaToken}{' '}
                {areaDef.tokenName}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-500/40 bg-slate-800/70 px-3.5 py-1 text-xs text-slate-300">
                {settlement?.limit === 'daily'
                  ? `Günlük tam ödül sınırı (${DUEL_DAILY_FULL_REWARD_LIMIT}) doldu — pratik serbest!`
                  : `Bu rakiple günlük ödül sınırı (${DUEL_PAIR_FULL_REWARD_LIMIT}) doldu — pratik serbest!`}
              </span>
            )}
            <button
              type="button"
              onClick={handleExit}
              className="rounded-full bg-indigo-600 px-6 py-2 text-xs font-bold text-white hover:bg-indigo-500 cursor-pointer"
            >
              Odaya Dön
            </button>
          </div>
        )}
      </div>
    </motion.div>
  )
}
