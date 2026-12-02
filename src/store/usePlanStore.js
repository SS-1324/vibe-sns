import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 요금제. 결제(가짜)가 끝나면 premium으로 바뀐다.
export const usePlanStore = create(
  persist(
    (set) => ({
      plan: 'free', // 'free' | 'premium'

      upgrade: () => set({ plan: 'premium' }),
      resetPlan: () => set({ plan: 'free' }),
    }),
    { name: 'vibe-sns:plan' },
  ),
)
