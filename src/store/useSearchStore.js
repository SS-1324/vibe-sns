import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 최근 검색어 (최신이 앞, 최대 8개, 같은 단어는 한 번만)
const MAX_RECENT = 8

export const useSearchStore = create(
  persist(
    (set, get) => ({
      recent: [],
      addRecent: (word) => {
        const w = word.trim()
        if (!w) return
        set({ recent: [w, ...get().recent.filter((r) => r !== w)].slice(0, MAX_RECENT) })
      },
      removeRecent: (word) => set({ recent: get().recent.filter((r) => r !== word) }),
      clearRecent: () => set({ recent: [] }),
    }),
    { name: 'vibe-sns:search' },
  ),
)
