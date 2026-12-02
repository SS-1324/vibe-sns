import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 내가 웹페이지 빌더로 만든 사이트.
// (PRD 3절 목록에는 없지만, "두 번째 사이트 → 프리미엄 안내" 완료 기준을 확인하려면 저장이 필요하다)
export const useSiteStore = create(
  persist(
    (set, get) => ({
      mySites: [],

      // site: { ownerId, templateId, title, description, coverImage, subdomain }
      addSite: (site) => {
        const created = { ...site, id: `site-${Date.now()}`, published: false }
        set({ mySites: [...get().mySites, created] })
        return created
      },
      updateSite: (id, changes) =>
        set({ mySites: get().mySites.map((s) => (s.id === id ? { ...s, ...changes } : s)) }),
      publishSite: (id) =>
        set({ mySites: get().mySites.map((s) => (s.id === id ? { ...s, published: true } : s)) }),
    }),
    { name: 'vibe-sns:sites' },
  ),
)
