import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/useAuthStore.js'

// 로그인 안 한 상태로 앱 화면에 들어오면: 처음이면 온보딩, 본 적 있으면 로그인으로 보낸다.
function RequireAuth() {
  const user = useAuthStore((s) => s.user)
  const seenOnboarding = useAuthStore((s) => s.seenOnboarding)

  if (!user) return <Navigate to={seenOnboarding ? '/login' : '/welcome'} replace />
  return <Outlet />
}

export default RequireAuth
