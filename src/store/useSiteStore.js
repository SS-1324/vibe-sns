import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useAuthStore } from './useAuthStore.js'

// 내가 웹페이지 빌더로 만든 사이트와 대표 사이트.
// 채우고 바꾸는 일은 src/api/sites.js가 한다 (서버 로그인이면 서버에서, 데모면 이 브라우저에서).
// 브라우저에는 데모 둘러보기의 사이트(demo)만 저장한다. 서버 로그인의 사이트는 로그인할 때마다 서버에서 받는다.

const EMPTY = { mySites: [], mainSiteId: null }

const clean = (state) => ({
  mySites: Array.isArray(state?.mySites) ? state.mySites : [],
  mainSiteId: state?.mainSiteId ?? null,
})

export const useSiteStore = create(
  persist(
    (set, get) => ({
      ...EMPTY,
      demo: EMPTY, // 데모 둘러보기의 사이트 (저장)
      syncing: false, // 서버에서 내 사이트를 받는 중
      loadFailed: false, // 내 사이트를 서버에서 받지 못했는지
      saveError: '', // 자동 저장이 실패했을 때 안내

      // 목록 · 대표 사이트를 통째로 바꾼다. demo: true면 데모 저장 값도 같이
      setSites: (state, { demo = false } = {}) => {
        const next = clean(state)
        set(demo ? { ...next, demo: next } : next)
      },
      // 사이트 하나의 칸을 바꾼다 (편집 중 바로 화면에 보이게)
      patchSite: (id, changes, { demo = false } = {}) => {
        const mySites = get().mySites.map((s) => (s.id === id ? { ...s, ...changes } : s))
        set(demo ? { mySites, demo: { ...get().demo, mySites } } : { mySites })
      },
      setSyncing: (syncing) => set({ syncing }),
      setLoadFailed: (loadFailed) => set({ loadFailed }),
      setSaveError: (saveError) => set({ saveError }),
    }),
    {
      name: 'vibe-sns:sites',
      version: 1,
      partialize: ({ demo }) => ({ demo }),
      // 예전(0)에는 사이트를 바로 저장했다 → 데모 값으로 옮긴다
      migrate: (persisted, version) => (version < 1 ? { demo: clean(persisted) } : persisted),
      merge: (persisted, current) => {
        const demo = clean(persisted?.demo)
        return { ...current, demo, ...(useAuthStore.getState().mode === 'demo' ? demo : {}) }
      },
    },
  ),
)
