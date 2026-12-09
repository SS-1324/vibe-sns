import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 내가 이번에 쓴 글과 내 리포스트. 피드는 이 목록을 mock 게시물 위에 섞어서 보여 준다.
export const usePostStore = create(
  persist(
    (set, get) => ({
      myPosts: [],
      // 내가 리포스트한 글: [{ postId, createdAt }]
      myReposts: [],

      // draft: { authorId, text, photos, video, quoteOf? } — quoteOf가 있으면 인용한 글
      addPost: (draft) => {
        const post = {
          ...draft,
          id: `my-${Date.now()}`,
          likes: 0,
          reposts: 0,
          createdAt: new Date().toISOString(),
        }
        set({ myPosts: [post, ...get().myPosts] })
        return post
      },

      // 리포스트 / 리포스트 취소 (같은 글을 다시 누르면 취소)
      toggleRepost: (postId) => {
        const { myReposts } = get()
        const exists = myReposts.some((r) => r.postId === postId)
        set({
          myReposts: exists
            ? myReposts.filter((r) => r.postId !== postId)
            : [{ postId, createdAt: new Date().toISOString() }, ...myReposts],
        })
      },
    }),
    { name: 'vibe-sns:posts' },
  ),
)
