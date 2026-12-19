import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Accessibility, LogOut } from 'lucide-react'
import { logout, useAdaptiveUser, useAuth } from '@/firebase'
import { useOnlineStatus } from '@/offline'
import { useAppStore } from './appStore'
import { accessibilityActions, useAccessibility } from './accessibility'
import { useI18n } from './i18n'
import { skyForTime } from './daySky'
import { MistakesPanel } from './MistakesPanel'
import { SettingsPanel } from './SettingsPanel'
import { SubtitleBar } from './SubtitleBar'

const NAV_ITEMS = [
  { to: '/map', key: 'nav.map' as const },
  { to: '/wardrobe', key: 'nav.wardrobe' as const },
  { to: '/leaderboard', key: 'nav.leaderboard' as const },
  { to: '/profil', key: 'nav.profile' as const },
] as const

export function FloatingNav() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAppStore()
  const { user: firebaseUser } = useAuth()
  const adaptive = useAdaptiveUser()
  const isOnline = useOnlineStatus()
  const { reducedMotion } = useAccessibility()
  const { lang, t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mistakesOpen, setMistakesOpen] = useState(false)
  const reviewCount = adaptive.reviewQueue?.length ?? 0

  useEffect(() => {
    const [sky, glow] = skyForTime(new Date().toTimeString().slice(0, 5))
    document.documentElement.style.setProperty('--sky', sky!)
    document.documentElement.style.setProperty('--glow', glow!)
  }, [])

  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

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
        className="pointer-events-none fixed inset-x-0 top-0 pb-6"
        style={{ zIndex: 'var(--z-header)' }}
      >
        {/* Sayfanın başında ana sayfadaki gibi şeffaf; kayınca altından geçen yazı okunmasın diye koyulaşır. */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-b from-[#06060d] from-60% to-transparent transition-opacity duration-300 ${
            scrolled ? 'opacity-100' : 'opacity-40'
          }`}
        />
        <div className="pointer-events-auto relative mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-5 md:px-10">
          <Link to="/" className="text-lg font-semibold tracking-tight text-white">
            EduLife
          </Link>

          <nav className="ms-6 hidden items-center gap-1 lg:flex" aria-label="Ana gezinme">
            {NAV_ITEMS.map(({ to, key }) => {
              const active = location.pathname === to
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-full px-3.5 py-2 text-sm transition-colors ${
                    active ? 'font-semibold text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {t(key)}
                </Link>
              )
            })}
            <button
              type="button"
              onClick={() => setMistakesOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-sm text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              <span>Yanlışlarım</span>
              {reviewCount > 0 && (
                <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-amber-200">
                  {reviewCount}
                </span>
              )}
            </button>
          </nav>

          <div className="ms-auto flex items-center gap-3 text-sm sm:gap-5">
            {!isOnline && (
              <span role="status" className="text-amber-200">
                Çevrimdışı
              </span>
            )}
            {user.level && <span className="hidden font-semibold text-white sm:inline">{user.level}</span>}
            <span className="hidden tabular-nums text-white/60 sm:inline">
              <span className="font-semibold text-white">{user.coin}</span> coin
            </span>
            <span className="hidden tabular-nums text-white/60 md:inline">
              <span className="font-semibold text-white">{user.streak}</span> {t('leaderboard.streak').toLocaleLowerCase(lang)}
            </span>
            <button
              type="button"
              onClick={() => accessibilityActions.setPanelOpen(true)}
              aria-label={t('nav.settings')}
              title={t('nav.settings')}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Accessibility className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              {lang.toUpperCase()}
            </button>
            {firebaseUser && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                aria-label="Çıkış yap"
                title="Çıkış yap"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Mobile / Tablet Hamburger Morph */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={menuOpen}
            className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full hover:bg-white/10 lg:hidden"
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
            className="fixed inset-x-0 bottom-0 top-16 flex flex-col justify-center gap-6 bg-[#06060d] px-6 lg:hidden"
            style={{ zIndex: 'var(--z-modal)' }}
            onClick={() => setMenuOpen(false)}
          >
            {NAV_ITEMS.map(({ to, key }, i) => (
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
                  className="display text-4xl text-white"
                >
                  {t(key)}
                </Link>
              </motion.div>
            ))}
            <motion.div
              initial={{ opacity: 0, y: reducedMotion ? 0 : 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{
                delay: reducedMotion ? 0 : 0.05 * NAV_ITEMS.length,
                duration: reducedMotion ? 0 : 0.3,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  setMistakesOpen(true)
                }}
                className="display inline-flex cursor-pointer items-center gap-3 text-4xl text-white"
              >
                <span>Yanlışlarım</span>
                {reviewCount > 0 && (
                  <span className="rounded-full bg-amber-400/20 px-3 py-1 text-base font-semibold tabular-nums text-amber-200">
                    {reviewCount}
                  </span>
                )}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <MistakesPanel open={mistakesOpen} onClose={() => setMistakesOpen(false)} />
      <SettingsPanel />
      <SubtitleBar />
    </>
  )
}
