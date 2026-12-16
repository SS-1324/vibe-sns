import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 로그인 상태.
// - 서버 로그인(mode 'server'): access token과 내 정보는 메모리에만 둔다. 새로고침하면 refresh token 쿠키로 복원한다.
// - 데모 둘러보기(mode 'demo'): 서버 없이 예시 계정으로 들어간다. 토큰이 없으니 예시 계정 정보만 브라우저에 저장한다.
// 비밀번호와 토큰은 어디에도 저장하지 않는다.
const pick = (u) => ({ id: u.id, handle: u.handle ?? u.id, name: u.name, avatar: u.avatar ?? null, bio: u.bio ?? '' })

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null, // { id, handle, name, avatar, bio } — id는 내부 아이디(고정), handle은 화면용 @아이디
      accessToken: null, // 메모리에만 (저장 안 함)
      mode: null, // 'server' | 'demo' | null
      restored: false, // 앱을 켠 뒤 로그인 복원을 한 번 시도했는지 (저장 안 함)
      seenOnboarding: false,

      setSession: ({ accessToken, member }) =>
        set({ accessToken, user: pick(member), mode: 'server', restored: true }),
      loginDemo: (user) => set({ user: pick(user), accessToken: null, mode: 'demo', restored: true }),
      updateUser: (patch) => set({ user: { ...get().user, ...patch } }),
      changeHandle: (handle) => set({ user: { ...get().user, handle } }),
      clear: () => set({ user: null, accessToken: null, mode: null, restored: true }),
      markRestored: () => set({ restored: true }),
      finishOnboarding: () => set({ seenOnboarding: true }),
    }),
    {
      name: 'vibe-sns:auth',
      // v2: 서버 로그인은 저장하지 않는다. 데모 둘러보기만 예시 계정 정보를 저장한다.
      version: 2,
      partialize: (s) => ({
        seenOnboarding: s.seenOnboarding,
        mode: s.mode === 'demo' ? 'demo' : null,
        user: s.mode === 'demo' ? s.user : null,
      }),
      // 예전 버전에 저장된 로그인 정보는 버리고 다시 로그인하게 한다
      migrate: (state, version) =>
        version < 2 ? { seenOnboarding: Boolean(state?.seenOnboarding), mode: null, user: null } : state,
    },
  ),
)
