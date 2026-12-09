import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getFollows } from '../api/follows.js'

// 팔로우 관계 = mock 관계(base) + 내가 바꾼 것(added / removed).
// 내가 바꾼 것만 저장한다. mock은 앱을 열 때 api에서 한 번 불러온다.
export const useFollowStore = create(
  persist(
    (set, get) => ({
      base: null, // 불러오기 전에는 null
      added: [], // 내가 새로 팔로우한 사람
      removed: [], // mock에서는 팔로우 중이었지만 내가 취소한 사람

      load: () => {
        if (get().base) return
        getFollows().then((base) => set({ base }))
      },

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

      reset: () => set({ added: [], removed: [] }),
    }),
    {
      name: 'vibe-sns:follows',
      partialize: ({ added, removed }) => ({ added, removed }),
    },
  ),
)

// 내 변경을 반영한 전체 관계 목록
export function selectEdges(state, meId) {
  if (!state.base) return null
  const mine = state.base.filter((e) => e.from === meId).map((e) => e.to)
  const following = [...new Set([...mine, ...state.added])].filter((id) => !state.removed.includes(id))
  return [...state.base.filter((e) => e.from !== meId), ...following.map((to) => ({ from: meId, to }))]
}
