import posts from '../mocks/posts.json'
import reposts from '../mocks/reposts.json'
import { useAuthStore } from '../store/useAuthStore.js'
import { respond } from './client.js'
import { request } from './http.js'
import { rememberMembers } from './users.js'

// 글쓰기 제한 (PRD: 글 최대 200자, 사진 최대 10장(4차에서 16 → 10), 영상 최대 1개(데모만))
export const POST_LIMITS = { maxText: 200, maxPhotos: 10, maxVideos: 1, maxPhotoBytes: 10 * 1024 * 1024 }

// 서버 글은 id가 "p-"로 시작한다. 예시(mock) 글은 "post-1" 모양.
export const isServerPost = (id) => typeof id === 'string' && id.startsWith('p-')
const isServerMode = () => useAuthStore.getState().mode === 'server'

const newestFirst = (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)

// 서버 피드 한 쪽 → 화면 모양
// posts: 이 쪽에서 "글을 쓴" 항목의 글, reposts: [{ userId, postId, createdAt }], pool: 이 쪽이 가리키는 모든 글
async function getServerPage({ cursor, author } = {}) {
  const query = new URLSearchParams({ size: '20' })
  if (cursor) query.set('cursor', cursor)
  if (author) query.set('author', author)
  const data = await request(`/posts/feed?${query}`)
  rememberMembers([...data.posts.map((p) => p.author), ...data.members])
  const byId = new Map(data.posts.map((p) => [p.id, p]))
  return {
    posts: data.items.filter((i) => i.kind === 'POST').map((i) => byId.get(i.postId)).filter(Boolean),
    reposts: data.items
      .filter((i) => i.kind === 'REPOST')
      .map((i) => ({ userId: i.actorId, postId: i.postId, createdAt: i.at })),
    pool: data.posts,
    nextCursor: data.nextCursor ?? null,
  }
}

/**
 * 피드 · 프로필에 보여 줄 글과 리포스트.
 * - 처음(cursor 없음): 예시 글 + (서버 로그인이면) 서버 첫 쪽
 * - 이어 불러오기(cursor): 서버 다음 쪽만
 * - author: 그 사람의 글 · 리포스트만
 * 서버에 닿지 못하면 예시 글만 돌려주고 serverError에 안내 문구를 담는다 (화면은 멈추지 않는다).
 */
export async function loadTimeline({ cursor, author } = {}) {
  const mockPosts = cursor ? [] : posts.filter((p) => !author || p.authorId === author)
  const mockReposts = cursor ? [] : reposts.filter((r) => !author || r.userId === author)
  const result = { posts: [...mockPosts], reposts: [...mockReposts], pool: [...posts], nextCursor: null, serverError: '' }

  if (isServerMode() && (!author || author.startsWith('m-'))) {
    try {
      const page = await getServerPage({ cursor, author })
      result.posts.push(...page.posts)
      result.reposts.push(...page.reposts)
      result.pool.push(...page.pool)
      result.nextCursor = page.nextCursor
    } catch (error) {
      result.serverError = error.message
    }
  }
  return respond(result)
}

// 글 목록(예시 + 서버 첫 쪽). 공유 카드 · 검색처럼 "글을 id로 찾을" 때 쓴다.
export const getPosts = async () => {
  const { pool } = await loadTimeline()
  return [...new Map(pool.map((p) => [p.id, p])).values()].sort(newestFirst)
}

export async function getPost(id) {
  if (!isServerPost(id)) return respond(posts.find((p) => p.id === id) ?? null)
  try {
    const post = await request(`/posts/${encodeURIComponent(id)}`)
    rememberMembers([post.author])
    return post
  } catch {
    return null
  }
}

export const getPostsByUser = (userId) =>
  respond(posts.filter((p) => p.authorId === userId).sort(newestFirst))

// 다른 사람들의 리포스트 기록 (예시) (누가 · 어떤 글을 · 언제)
export const getReposts = () => respond(reposts)

// ── 서버에 쓰기 (서버 로그인일 때) ──

// { text, quoteOf, files } → 새 글. 사진은 서버가 검사하고 부가 정보를 지워 저장한다.
export function createPost({ text, quoteOf, files }) {
  const body = new FormData()
  if (text) body.append('text', text)
  if (quoteOf) body.append('quoteOf', quoteOf)
  files.forEach((file) => body.append('images', file))
  return request('/posts', { method: 'POST', body, timeoutMs: 60000 })
}

// 좋아요 · 리포스트: 결과 { count, active }. 같은 사람이 두 번 눌러도 한 번만 센다.
export const setLike = (id, on) => request(`/posts/${encodeURIComponent(id)}/like`, { method: on ? 'PUT' : 'DELETE' })

export const setRepost = (id, on) =>
  request(`/posts/${encodeURIComponent(id)}/repost`, { method: on ? 'PUT' : 'DELETE' })
