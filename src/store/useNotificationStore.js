import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 알림: 안 읽은 수(배지에 보여 줄 값)와, 데모 둘러보기에서 읽은 예시 알림 id.
// 채우는 일은 src/api/notifications.js가 한다. 데모에서 읽은 것만 브라우저에 저장한다.
export const useNotificationStore = create(
  persist(
    (set, get) => ({
      unread: 0,
      demoReadIds: [],

      setUnread: (unread) => set({ unread }),
      markDemoRead: (ids) => set({ demoReadIds: [...new Set([...get().demoReadIds, ...ids])] }),
    }),
    {
      name: 'vibe-sns:notifications',
      partialize: ({ demoReadIds }) => ({ demoReadIds }),
    },
  ),
)
