import { create } from 'zustand'

// 방금 지운 글의 id. 이미 불러온 목록(피드 · 프로필 · 검색 · 인용 카드)에서 바로 빼는 데만 쓴다.
// 저장하지 않는다: 새로고침하면 서버가 지운 글을 빼고 준다 (데모는 usePostStore가 기억한다).
export const useRemovedPosts = create((set, get) => ({
  ids: [],
  add: (id) => set({ ids: [...get().ids, id] }),
}))
