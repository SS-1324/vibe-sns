import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useAuthStore } from './useAuthStore.js'

// 요금제: 'free' | 'premium'. 채우고 바꾸는 일은 src/api/myThemes.js가 한다.
// 브라우저에는 데모 둘러보기의 요금제(demoPlan)만 저장한다. 서버 로그인은 로그인할 때마다 서버에서 받는다.
const valid = (plan) => (plan === 'premium' ? 'premium' : 'free')

export const usePlanStore = create(
  persist(
    (set) => ({
      plan: 'free',
      demoPlan: 'free',

      setPlan: (plan, { demo = false } = {}) =>
        set(demo ? { plan: valid(plan), demoPlan: valid(plan) } : { plan: valid(plan) }),
    }),
    {
      name: 'vibe-sns:plan',
      version: 1,
      partialize: ({ demoPlan }) => ({ demoPlan }),
      // 예전(0)에는 요금제를 바로 저장했다 → 데모 값으로 옮긴다
      migrate: (persisted, version) => (version < 1 ? { demoPlan: valid(persisted?.plan) } : persisted),
      merge: (persisted, current) => {
        const demoPlan = valid(persisted?.demoPlan)
        return { ...current, demoPlan, ...(useAuthStore.getState().mode === 'demo' ? { plan: demoPlan } : {}) }
      },
    },
  ),
)
