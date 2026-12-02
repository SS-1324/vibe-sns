import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 로그인 상태. 비밀번호는 저장하지 않는다 (데모 계정 정보만).
export const useAuthStore = create(
  persist(
    (set) => ({
      user: null, // { id, name, avatar }
      seenOnboarding: false,

      login: (user) => set({ user: { id: user.id, name: user.name, avatar: user.avatar } }),
      logout: () => set({ user: null }),
      finishOnboarding: () => set({ seenOnboarding: true }),
    }),
    { name: 'vibe-sns:auth' },
  ),
)
