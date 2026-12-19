import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Accessibility,
  Award,
  Coins,
  Compass,
  Flame,
  Layers,
  LogOut,
  Shirt,
  Trophy,
  WifiOff,
} from 'lucide-react'
import { logout, useAuth } from '@/firebase'
import { useOnlineStatus } from '@/offline'
import { useAppStore } from './appStore'
import { accessibilityActions, useAccessibility } from './accessibility'
import { useI18n } from './i18n'
import { SettingsPanel } from './SettingsPanel'
import { SubtitleBar } from './SubtitleBar'

const NAV_ITEMS = [
  { to: '/map', key: 'nav.map' as const, icon: Compass },
  { to: '/wardrobe', key: 'nav.wardrobe' as const, icon: Shirt },
  { to: '/leaderboard', key: 'nav.leaderboard' as const, icon: Trophy },
  { to: '/profil', key: 'nav.profile' as const, icon: Award },
  { to: '/temalar', key: 'nav.themes' as const, icon: Layers },
] as const

export function FloatingNav() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAppStore()
  const { user: firebaseUser } = useAuth()
  const isOnline = useOnlineStatus()
  const { reducedMotion } = useAccessibility()
  const { lang, t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)

  async function handleLogout() {
    try {
      await logout()
    } finally {
      navigate('/')
    }
  }

  return (
    <>
      <header
        className="pointer-events-none fixed inset-x-0 top-0 flex justify-center px-3 pt-4 sm:px-4 sm:pt-5"
        style={{ zIndex: 'var(--z-header)' }}
      >
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 rounded-full border border-white/12 bg-[rgba(11,16,27,0.82)] px-2.5 py-2 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.1)]">
          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-2 rounded-full pl-1.5 pr-2.5 py-1 transition-opacity duration-200 hover:opacity-90"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-indigo-400/40 bg-indigo-500/25 text-xs font-bold tracking-tight text-indigo-200 font-[var(--font-heading)]">
              BT
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-50 font-[var(--font-heading)]">
              EduLife
            </span>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Ana gezinme">
            {NAV_ITEMS.map(({ to, key, icon: Icon }) => {
              const active = location.pathname === to
              return (
                <Link
                  key={to}
                  to={to}
                  className={`relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-200 ${
                    active ? 'text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{
                        duration: reducedMotion ? 0 : 0.3,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="absolute inset-0 rounded-full border border-white/15 bg-white/12"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span className="relative z-10">{t(key)}</span>
                </Link>
              )
            })}
          </nav>

          {/* Economy & Controls */}
          <div className="flex items-center gap-2 border-l border-white/10 pl-2.5 pr-1">
            {!isOnline && (
              <span
                role="status"
                className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200"
              >
                <WifiOff className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                <span>Çevrimdışı</span>
              </span>
            )}
            {user.level && (
              <span className="hidden sm:inline-block rounded-full border border-indigo-400/35 bg-indigo-500/20 px-2 py-0.5 text-[11px] font-semibold text-indigo-200 font-[var(--font-mono)]">
                {user.level}
              </span>
            )}
            <span className="hidden sm:flex items-center gap-1 text-xs font-semibold text-amber-300 font-[var(--font-mono)] tabular-nums">
              <Coins className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.5} aria-hidden="true" />
              {user.coin}
            </span>
            <span className="hidden md:flex items-center gap-1 text-xs font-semibold text-orange-300 font-[var(--font-mono)] tabular-nums">
              <Flame className="h-3.5 w-3.5 text-orange-400" strokeWidth={1.5} aria-hidden="true" />
              {user.streak}
            </span>

            {/* Accessibility & Language Settings Button (T-11 / T-12) */}
            <button
              type="button"
              onClick={() => accessibilityActions.setPanelOpen(true)}
              aria-label={t('nav.settings')}
              title={t('nav.settings')}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 text-[11px] font-semibold text-slate-200 hover:bg-white/14 cursor-pointer"
            >
              <Accessibility className="h-3.5 w-3.5 text-indigo-300" strokeWidth={1.5} aria-hidden="true" />
              <span className="font-[var(--font-mono)] uppercase">{lang}</span>
            </button>

            {firebaseUser && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                aria-label="Çıkış yap"
                title="Çıkış yap"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/12 hover:text-white cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Mobile / Tablet Hamburger Morph */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={menuOpen}
            className="relative flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/8 lg:hidden cursor-pointer"
          >
            <span
              className={`absolute h-[1.5px] w-4 rounded-full bg-slate-100 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                menuOpen ? 'translate-y-0 rotate-45' : '-translate-y-1.5'
              }`}
            />
            <span
              className={`absolute h-[1.5px] w-4 rounded-full bg-slate-100 transition-opacity duration-200 ${
                menuOpen ? 'opacity-0' : 'opacity-100'
              }`}
            />
            <span
              className={`absolute h-[1.5px] w-4 rounded-full bg-slate-100 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                menuOpen ? 'translate-y-0 -rotate-45' : 'translate-y-1.5'
              }`}
            />
          </button>
        </div>
      </header>

      {/* Mobile Fullscreen Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.22 }}
            className="fixed inset-0 flex flex-col items-center justify-center gap-5 bg-black/88 backdrop-blur-3xl lg:hidden"
            style={{ zIndex: 'var(--z-modal)' }}
            onClick={() => setMenuOpen(false)}
          >
            {NAV_ITEMS.map(({ to, key, icon: Icon }, i) => (
              <motion.div
                key={to}
                initial={{ opacity: 0, y: reducedMotion ? 0 : 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{
                  delay: reducedMotion ? 0 : 0.05 * i,
                  duration: reducedMotion ? 0 : 0.3,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <Link
                  to={to}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 text-2xl font-semibold text-slate-100 font-[var(--font-heading)]"
                >
                  <Icon className="h-6 w-6 text-indigo-400" strokeWidth={1.5} aria-hidden="true" />
                  {t(key)}
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <SettingsPanel />
      <SubtitleBar />
    </>
  )
}
