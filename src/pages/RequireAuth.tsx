import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { logout, useAuth } from '@/firebase'

/** Uygulama sayfaları sadece Google hesabıyla giriş yapmış kullanıcıya açılır. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  const anonymous = Boolean(user?.isAnonymous)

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
  return <>{children}</>
}
