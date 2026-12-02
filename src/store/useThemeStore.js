import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaultTheme } from '../themes/defaultTheme.js'

// 적용 중인 테마와 받은 테마(보관함).
// 적용한 테마의 디자인 값을 같이 저장해서, 새로고침 직후에도 데이터를 다시 불러오지 않고 바로 입힌다.
export const useThemeStore = create(
  persist(
    (set, get) => ({
      appliedId: defaultTheme.id,
      appliedName: defaultTheme.name,
      appliedDesign: null, // null = 기본 테마
      ownedIds: [],

      // 받기(무료) / 구매(가짜) → 보관함에 넣는다
      acquire: (themeId) => {
        if (get().ownedIds.includes(themeId)) return
        set({ ownedIds: [...get().ownedIds, themeId] })
      },
      isOwned: (themeId) => get().ownedIds.includes(themeId),

      // theme: themes.json의 항목 { id, name, design }
      apply: (theme) =>
        set({ appliedId: theme.id, appliedName: theme.name, appliedDesign: theme.design }),

      resetToDefault: () =>
        set({ appliedId: defaultTheme.id, appliedName: defaultTheme.name, appliedDesign: null }),
    }),
    { name: 'vibe-sns:theme' },
  ),
)
