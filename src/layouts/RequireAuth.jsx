import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { restoreSession } from '../api/auth.js'
import '../api/myThemes.js' // 로그인 상태가 바뀌면 내 테마 · 요금제를 다시 받는다
import '../api/sites.js' // 로그인 상태가 바뀌면 내 사이트를 다시 받는다
import { useSiteStore } from '../store/useSiteStore.js'
import { useThemeStore } from '../store/useThemeStore.js'
import { useAuthStore } from '../store/useAuthStore.js'

// 앱 화면 입구. 앱을 켠 뒤 처음 한 번은 refresh token 쿠키로 로그인을 복원해 본다.
// 로그인이 없으면: 처음이면 온보딩, 본 적 있으면 로그인으로 보낸다.
function RequireAuth() {
  const user = useAuthStore((s) => s.user)
  const restored = useAuthStore((s) => s.restored)
  const seenOnboarding = useAuthStore((s) => s.seenOnboarding)
  // 내 테마 · 사이트를 받는 동안은 기다린다 (기본 테마나 빈 목록이 잠깐 보였다가 바뀌지 않게)
  const themesSyncing = useThemeStore((s) => s.syncing)
  const sitesSyncing = useSiteStore((s) => s.syncing)
  const syncing = themesSyncing || sitesSyncing

  useEffect(() => {
    if (!restored) restoreSession()
  }, [restored])

  if ((!user && !restored) || (user && syncing)) {
    return (
      <p role="status" style={{ padding: 24, textAlign: 'center' }}>
        로그인 정보를 확인하는 중…
      </p>
    )
  }
  if (!user) return <Navigate to={seenOnboarding ? '/login' : '/welcome'} replace />
  return <Outlet />
}

export default RequireAuth
