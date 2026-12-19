import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { logout, useAuth } from '@/firebase'
import { DuelInvites } from '@/ui/DuelInvites'
import { useLiveAccount } from '@/ui/useLiveAccount'

/** Uygulama sayfaları sadece Google hesabıyla giriş yapmış kullanıcıya açılır. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  const anonymous = Boolean(user?.isAnonymous)

  useLiveAccount(anonymous ? null : user)

  useEffect(() => {
    // Eski misafir oturumlarını kapat.
    if (anonymous) void logout()
  }, [anonymous])

  if (loading) {
    return (
      <div className="grid h-[100dvh] place-items-center bg-[#07080c] text-sm text-white/60" role="status">
        Oturum kontrol ediliyor…
      </div>
    )
  }
  if (!user || anonymous) {
    return <Navigate to="/" replace state={{ from: location.pathname, needLogin: true }} />
  }
  return (
    <>
      {children}
      <DuelInvites />
    </>
  )
}
