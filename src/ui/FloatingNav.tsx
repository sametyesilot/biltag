import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Coins, Compass, Flame, LogOut, Shirt, Trophy } from 'lucide-react'
import { logout, useAuth } from '@/firebase'
import { useAppStore } from './appStore'

const NAV_ITEMS = [
  { to: '/map', label: 'Günün Rotası', icon: Compass },
  { to: '/wardrobe', label: 'Dolap', icon: Shirt },
  { to: '/leaderboard', label: 'Sıralama', icon: Trophy },
] as const

export function FloatingNav() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAppStore()
  const { user: firebaseUser } = useAuth()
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
        className="fixed inset-x-0 top-0 flex justify-center px-4 pt-5 pointer-events-none"
        style={{ zIndex: 'var(--z-header)' }}
      >
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/12 bg-[rgba(11,16,27,0.78)] px-3 py-2 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.1)]">
          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-full pl-2 pr-3 py-1 transition-opacity duration-200 hover:opacity-90"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500/25 border border-indigo-400/40 text-xs font-bold tracking-tight text-indigo-200 font-[var(--font-heading)]">
              BT
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-50 font-[var(--font-heading)]">
              BilTAG
            </span>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Ana gezinme">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to
              return (
                <Link
                  key={to}
                  to={to}
                  className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 ${
                    active ? 'text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-full bg-white/12 border border-white/15"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span className="relative z-10">{label}</span>
                </Link>
              )
            })}
          </nav>

          {/* Economy & Level Pill */}
          <div className="hidden sm:flex items-center gap-2 border-l border-white/10 pl-3 pr-1">
            {user.level && (
              <span className="rounded-full bg-indigo-500/20 border border-indigo-400/35 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200 font-[var(--font-mono)]">
                {user.level}
              </span>
            )}
            <span className="flex items-center gap-1 text-xs font-semibold text-amber-300 font-[var(--font-mono)] tabular-nums">
              <Coins className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.5} aria-hidden="true" />
              {user.coin}
            </span>
            <span className="flex items-center gap-1 text-xs font-semibold text-orange-300 font-[var(--font-mono)] tabular-nums">
              <Flame className="h-3.5 w-3.5 text-orange-400" strokeWidth={1.5} aria-hidden="true" />
              {user.streak}
            </span>
            {firebaseUser && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                aria-label="Çıkış yap"
                title="Çıkış yap"
                className="ml-1 flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/12 hover:text-white cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Mobile Fluid Hamburger Morph */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={menuOpen}
            className="relative flex md:hidden h-9 w-9 items-center justify-center rounded-full bg-white/8 border border-white/10 cursor-pointer"
          >
            <span
              className={`absolute h-[1.5px] w-4 rounded-full bg-slate-100 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                menuOpen ? 'rotate-45 translate-y-0' : '-translate-y-1.5'
              }`}
            />
            <span
              className={`absolute h-[1.5px] w-4 rounded-full bg-slate-100 transition-opacity duration-200 ${
                menuOpen ? 'opacity-0' : 'opacity-100'
              }`}
            />
            <span
              className={`absolute h-[1.5px] w-4 rounded-full bg-slate-100 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                menuOpen ? '-rotate-45 translate-y-0' : 'translate-y-1.5'
              }`}
            />
          </button>
        </div>
      </header>

      {/* Mobile Fullscreen Fluid Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 flex flex-col items-center justify-center gap-6 bg-black/85 backdrop-blur-3xl md:hidden"
            style={{ zIndex: 'var(--z-modal)' }}
            onClick={() => setMenuOpen(false)}
          >
            {NAV_ITEMS.map(({ to, label, icon: Icon }, i) => (
              <motion.div
                key={to}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ delay: 0.06 * i, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              >
                <Link
                  to={to}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 text-2xl font-semibold text-slate-100 font-[var(--font-heading)]"
                >
                  <Icon className="h-6 w-6 text-indigo-400" strokeWidth={1.5} aria-hidden="true" />
                  {label}
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
