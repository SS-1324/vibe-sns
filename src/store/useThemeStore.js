import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaultTheme } from '../themes/defaultTheme.js'
import { sanitizeDesign } from '../themes/sanitizeDesign.js'

// 적용 중인 테마와 받은 테마(보관함), 그리고 잠깐 입혀 보는 미리보기.
// 적용한 테마의 디자인 값을 같이 저장해서, 새로고침 직후에도 데이터를 다시 불러오지 않고 바로 입힌다.
// 저장할 때도 sanitizeDesign을 거친 값만 저장한다.
export const useThemeStore = create(
  persist(
    (set, get) => ({
      appliedId: defaultTheme.id,
      appliedName: defaultTheme.name,
      appliedDesign: null, // null = 기본 테마
      ownedIds: [],
      previewId: null, // 미리보기 중인 테마 (저장하지 않음)
      previewDesign: null,

      // 받기(무료) / 구매(가짜) → 보관함에 넣는다
      acquire: (themeId) => {
        if (get().ownedIds.includes(themeId)) return
        set({ ownedIds: [...get().ownedIds, themeId] })
      },

      // theme: themes.json의 항목 { id, name, design }
      apply: (theme) =>
        set({
          appliedId: theme.id,
          appliedName: theme.name,
          appliedDesign: sanitizeDesign(theme.design),
          previewId: null,
          previewDesign: null,
        }),

      resetToDefault: () =>
        set({ appliedId: defaultTheme.id, appliedName: defaultTheme.name, appliedDesign: null }),

      startPreview: (theme) =>
        set({ previewId: theme.id, previewDesign: sanitizeDesign(theme.design) }),
      endPreview: () => set({ previewId: null, previewDesign: null }),
    }),
    {
      name: 'vibe-sns:theme',
      // 미리보기는 새로고침하면 사라져야 하므로 저장 대상에서 뺀다
      partialize: ({ appliedId, appliedName, appliedDesign, ownedIds }) => ({
        appliedId,
        appliedName,
        appliedDesign,
        ownedIds,
      }),
    },
  ),
)
