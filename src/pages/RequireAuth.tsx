import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { logout, useAuth } from '@/firebase'
import { PageLoader } from '@/ui/PageLoader'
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

  if (loading) return <PageLoader />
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
