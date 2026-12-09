import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 로그인 상태. 비밀번호는 저장하지 않는다 (데모 계정 정보만).
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null, // { id, handle, name, avatar } — id는 내부 아이디(고정), handle은 화면용 @아이디
      seenOnboarding: false,

      login: (user) =>
        set({ user: { id: user.id, handle: user.handle ?? user.id, name: user.name, avatar: user.avatar } }),
      changeHandle: (handle) => set({ user: { ...get().user, handle } }),
      logout: () => set({ user: null }),
      finishOnboarding: () => set({ seenOnboarding: true }),
    }),
    {
      name: 'vibe-sns:auth',
      // v1: 프로필 이미지를 설정하지 않은 사용자는 avatar가 null이 됐다.
      // 예전에 저장된 로그인 정보(옛 글자 아바타 경로)는 버리고 다시 로그인하게 한다.
      version: 1,
      migrate: (state, version) => (version < 1 ? { ...state, user: null } : state),
    },
  ),
)
