import { useEffect } from 'react'
import { refreshUnread } from '../api/notifications.js'
import { useAuthStore } from '../store/useAuthStore.js'
import { useNotificationStore } from '../store/useNotificationStore.js'

// 안 읽은 알림 수. 화면을 열 때 · 30초마다 · 탭으로 돌아올 때 확인하고, 다른 탭을 보고 있으면 확인하지 않는다.
export const UNREAD_POLL_MS = 30_000

export function useUnreadNotifications() {
  const userId = useAuthStore((s) => s.user?.id)
  const unread = useNotificationStore((s) => s.unread)

  useEffect(() => {
    if (!userId) return undefined
    const check = () => {
      if (document.visibilityState === 'visible') refreshUnread()
    }
    check()
    const timer = setInterval(check, UNREAD_POLL_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [userId])

  return unread
}
