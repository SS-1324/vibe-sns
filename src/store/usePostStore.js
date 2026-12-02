import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 내가 이번에 쓴 글. 피드는 이 목록을 mock 게시물 위에 붙여서 보여 준다.
export const usePostStore = create(
  persist(
    (set, get) => ({
      myPosts: [],

      // draft: { authorId, text, photos, video }
      addPost: (draft) => {
        const post = {
          ...draft,
          id: `my-${Date.now()}`,
          likes: 0,
          createdAt: new Date().toISOString(),
        }
        set({ myPosts: [post, ...get().myPosts] })
        return post
      },
    }),
    { name: 'vibe-sns:posts' },
  ),
)
