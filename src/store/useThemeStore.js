import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaultTheme } from '../themes/defaultTheme.js'
import { sanitizeDesign } from '../themes/sanitizeDesign.js'
import { useAuthStore } from './useAuthStore.js'

// 지금 화면에 입힌 테마 · 받은 테마(보관함), 그리고 잠깐 입혀 보는 미리보기.
// 채우고 바꾸는 일은 src/api/myThemes.js가 한다 (서버 로그인이면 서버에서, 데모면 이 브라우저에서).
// 브라우저에는 데모 둘러보기의 값(demo)만 저장한다. 서버 로그인의 테마는 로그인할 때마다 서버에서 받는다.
// 디자인 값은 언제나 sanitizeDesign을 거친 값만 담는다.

export const EMPTY_THEMES = {
  appliedId: defaultTheme.id,
  appliedName: defaultTheme.name,
  appliedDesign: null, // null = 기본 테마
  ownedIds: [],
}

const clean = (state) => ({
  appliedId: state?.appliedId ?? defaultTheme.id,
  appliedName: state?.appliedName ?? defaultTheme.name,
  appliedDesign: state?.appliedDesign ? sanitizeDesign(state.appliedDesign) : null,
  ownedIds: Array.isArray(state?.ownedIds) ? state.ownedIds : [],
})

export const useThemeStore = create(
  persist(
    (set) => ({
      ...EMPTY_THEMES,
      demo: EMPTY_THEMES, // 데모 둘러보기에서 받은 · 적용한 테마 (저장)
      syncing: false, // 서버에서 내 테마를 받는 중
      previewId: null, // 미리보기 중인 테마 (저장하지 않음)
      previewDesign: null,

      // 지금 화면 값 바꾸기. demo: true면 데모 저장 값도 같이 바꾼다
      setThemes: (state, { demo = false } = {}) => {
        const next = clean(state)
        set(demo ? { ...next, demo: next } : next)
      },
      setSyncing: (syncing) => set({ syncing }),

      startPreview: (theme) => set({ previewId: theme.id, previewDesign: sanitizeDesign(theme.design) }),
      endPreview: () => set({ previewId: null, previewDesign: null }),
    }),
    {
      name: 'vibe-sns:theme',
      version: 1,
      partialize: ({ demo }) => ({ demo }),
      // 예전(0)에는 적용 · 받은 테마를 바로 저장했다 → 데모 값으로 옮긴다
      migrate: (persisted, version) => (version < 1 ? { demo: clean(persisted) } : persisted),
      // 새로고침 직후 데모 둘러보기 중이면, 저장해 둔 데모 테마를 바로 입힌다 (깜빡임 없이)
      merge: (persisted, current) => {
        const demo = clean(persisted?.demo)
        return { ...current, demo, ...(useAuthStore.getState().mode === 'demo' ? demo : {}) }
      },
    },
  ),
)
