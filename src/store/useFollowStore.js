import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 팔로우 관계 목록(edges)을 화면에서 쓰려고 받아 두는 곳. 채우고 바꾸는 일은 src/api/follows.js가 한다.
// 데모 둘러보기에서 바꾼 것(added · removed)만 브라우저에 저장한다. 서버 관계는 저장하지 않는다.
export const useFollowStore = create(
  persist(
    (set, get) => ({
      edges: null, // 받기 전에는 null
      added: [], // 데모: 내가 새로 팔로우한 사람
      removed: [], // 데모: mock에서는 팔로우 중이었지만 내가 취소한 사람

      setEdges: (edges) => set({ edges }),

      follow: (userId) =>
        set({
          added: [...get().added.filter((id) => id !== userId), userId],
          removed: get().removed.filter((id) => id !== userId),
        }),

      unfollow: (userId) =>
        set({
          added: get().added.filter((id) => id !== userId),
          removed: [...get().removed.filter((id) => id !== userId), userId],
        }),

      reset: () => set({ edges: null, added: [], removed: [] }),
    }),
    {
      name: 'vibe-sns:follows',
      partialize: ({ added, removed }) => ({ added, removed }),
    },
  ),
)
