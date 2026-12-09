import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 사용자 설정 (PRD F9). 테마와 따로 저장되므로 테마를 바꿔도 유지된다.

// 글자 크기: 브라우저 기본 글자 크기에 곱하는 배율
export const FONT_SCALES = [
  { id: 'sm', label: '작게', scale: 0.875 },
  { id: 'md', label: '보통', scale: 1 },
  { id: 'lg', label: '크게', scale: 1.125 },
  { id: 'xl', label: '아주 크게', scale: 1.25 },
]

// 알림 종류 (notifications.json의 type과 같다)
export const NOTIFICATION_TYPES = [
  { id: 'like', label: '좋아요', desc: '내 글에 누가 좋아요를 눌렀을 때' },
  { id: 'follow', label: '새 팔로워', desc: '누가 나를 팔로우했을 때' },
  { id: 'theme_sale', label: '테마 판매', desc: '내 테마가 팔렸을 때' },
  { id: 'theme_review', label: '테마 심사', desc: '올린 테마의 심사 결과' },
]

export const useSettingsStore = create(
  persist(
    (set, get) => ({
      fontSize: 'md',
      reduceMotion: false,
      mutedTypes: [], // 꺼 둔 알림 종류

      setFontSize: (fontSize) => set({ fontSize }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      toggleType: (type) =>
        set({
          mutedTypes: get().mutedTypes.includes(type)
            ? get().mutedTypes.filter((t) => t !== type)
            : [...get().mutedTypes, type],
        }),
    }),
    { name: 'vibe-sns:settings' },
  ),
)

export const scaleOf = (id) => FONT_SCALES.find((f) => f.id === id)?.scale ?? 1
