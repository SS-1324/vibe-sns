import posts from '../mocks/posts.json'
import reposts from '../mocks/reposts.json'
import { useAuthStore } from '../store/useAuthStore.js'
import { usePostStore } from '../store/usePostStore.js'
import { useRemovedPosts } from '../store/useRemovedPosts.js'
import { respond } from './client.js'
import { orNull, request } from './http.js'
import { getFollows } from './follows.js'
import { isServerMode } from './mode.js'
import { rememberMembers } from './users.js'

// 글 · 피드 · 좋아요 · 리포스트.
// - 서버 로그인: 모든 글(예시 글 포함)이 서버에 있다. 예시 글 id는 데모와 같은 "post-1", 새 글은 "p-12".
// - 데모 둘러보기: mock 예시 글 + 이 브라우저에서 쓴 글 · 리포스트(usePostStore)
// 화면은 어느 쪽인지 모르고 아래 함수만 부른다.

// 글쓰기 제한 (PRD: 글 최대 200자, 사진 최대 10장, 영상 최대 1개(데모만))
export const POST_LIMITS = { maxText: 200, maxPhotos: 10, maxVideos: 1, maxPhotoBytes: 10 * 1024 * 1024 }

const newestFirst = (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
const me = () => useAuthStore.getState().user

// ── 데모 둘러보기 ──
function demoPosts() {
  const { myPosts, removedIds } = usePostStore.getState()
  return [...myPosts, ...posts].filter((p) => !removedIds.includes(p.id))
}

function demoReposts() {
  const { myReposts } = usePostStore.getState()
  return [...myReposts.map((r) => ({ ...r, userId: me()?.id })), ...reposts]
}

// ── 최근에 본 좋아요 · 리포스트 수 ──
// 기억해 둔 목록을 되살릴 때, 그 뒤에 누르거나 새로 받은 값으로 맞춘다 (메모리에만).
const latestCounts = new Map()
const remember = (id, values) => latestCounts.set(id, { ...latestCounts.get(id), ...values })
const rememberCounts = (list) =>
  list.forEach(({ id, likes, likedByMe, reposts: count, repostedByMe }) =>
    remember(id, { likes, likedByMe, reposts: count, repostedByMe }),
  )

export function withLatestCounts(timeline) {
  const fresh = (list) => list.map((p) => ({ ...p, ...latestCounts.get(p.id) }))
  return { ...timeline, posts: fresh(timeline.posts), pool: fresh(timeline.pool) }
}

// 계정이 바뀌면 "내가 눌렀는지"가 달라진다
useAuthStore.subscribe((state, prev) => {
  if (state.user?.id !== prev.user?.id) latestCounts.clear()
})

// ── 서버 ──
// 서버 피드 한 쪽 → 화면 모양
// posts: 이 쪽에서 "글을 쓴" 항목의 글, reposts: [{ userId, postId, createdAt }], pool: 이 쪽이 가리키는 모든 글
async function getServerPage({ cursor, author, following } = {}) {
  const query = new URLSearchParams({ size: '20' })
  if (cursor) query.set('cursor', cursor)
  if (author) query.set('author', author)
  if (following) query.set('following', 'true')
  const data = await request(`/posts/feed?${query}`)
  rememberMembers([...data.posts.map((p) => p.author), ...data.members])
  rememberCounts(data.posts)
  const byId = new Map(data.posts.map((p) => [p.id, p]))
  return {
    posts: data.items.filter((i) => i.kind === 'POST').map((i) => byId.get(i.postId)).filter(Boolean),
    reposts: data.items
      .filter((i) => i.kind === 'REPOST')
      .map((i) => ({ userId: i.actorId, postId: i.postId, createdAt: i.at })),
    pool: data.posts,
    nextCursor: data.nextCursor ?? null,
    postCount: data.postCount ?? null,
  }
}

/**
 * 피드 · 프로필에 보여 줄 글과 리포스트 → { posts, reposts, pool, nextCursor, postCount, serverError }
 * - postCount: author가 쓴 전체 글 수 (서버의 첫 쪽에만, 없으면 null)
 * - cursor: 다음 쪽 (서버만. 데모는 한 번에 전부)
 * - author: 그 사람의 글 · 리포스트만
 * - following: 나 + 내가 팔로우한 사람이 쓰거나 리포스트한 것만 (홈 "팔로잉" 탭)
 * 서버에 닿지 못하면 빈 목록과 안내 문구(serverError)를 돌려준다 (화면은 멈추지 않는다).
 */
export async function loadTimeline({ cursor, author, following = false } = {}) {
  if (!isServerMode()) {
    const list = demoPosts()
    const meId = me()?.id
    const shown = following
      ? new Set([meId, ...(await getFollows()).filter((e) => e.from === meId).map((e) => e.to)])
      : null
    const ok = (actor) => (!author || actor === author) && (!shown || shown.has(actor))
    return respond({
      posts: list.filter((p) => ok(p.authorId)),
      reposts: demoReposts().filter((r) => ok(r.userId)),
      pool: list,
      nextCursor: null,
      serverError: '',
    })
  }
  try {
    return { ...(await getServerPage({ cursor, author, following })), serverError: '' }
  } catch (error) {
    return { posts: [], reposts: [], pool: [], nextCursor: null, serverError: error.message }
  }
}

// 글 목록 (서버는 최근 한 쪽). 공유 카드 · 검색처럼 "글을 id로 찾을" 때 쓴다.
export async function getPosts() {
  const { pool } = await loadTimeline()
  return [...new Map(pool.map((p) => [p.id, p])).values()].sort(newestFirst)
}

// 없는(지워진) 글이면 null. 서버에 닿지 못하면 ApiError
export async function getPost(id) {
  if (!isServerMode()) return respond(demoPosts().find((p) => p.id === id) ?? null)
  const post = await orNull(request(`/posts/${encodeURIComponent(id)}`))
  if (post) {
    rememberMembers([post.author])
    rememberCounts([post])
  }
  return post
}

// 글 검색: 글자에 검색어가 들어 있는 글, 최근 것부터 (서버는 최근 50개까지). 실패하면 ApiError
export async function searchPosts(query) {
  const q = query.trim().toLowerCase()
  if (!q) return []
  if (!isServerMode()) return respond(demoPosts().filter((p) => p.text.toLowerCase().includes(q)).sort(newestFirst))
  const list = await request(`/posts/search?${new URLSearchParams({ q: query.trim() })}`)
  rememberMembers(list.map((p) => p.author))
  return list
}

// ── 글쓰기 ──

// 글쓰기 화면에서 쓸 수 있는 첨부: 서버는 실제 사진 파일, 데모는 예시 사진 · 영상
export const composeOptions = () => (isServerMode() ? { realPhotos: true, video: false } : { realPhotos: false, video: true })

// { text, quoteOf, files(서버), photos · video(데모) } → 새 글
export async function createPost({ text, quoteOf, files = [], photos = [], video = null }) {
  if (!isServerMode()) {
    return usePostStore.getState().addPost({ authorId: me().id, text, photos, video, ...(quoteOf ? { quoteOf } : {}) })
  }
  const body = new FormData()
  if (text) body.append('text', text)
  if (quoteOf) body.append('quoteOf', quoteOf)
  files.forEach((file) => body.append('images', file))
  return request('/posts', { method: 'POST', body, timeoutMs: 60000 })
}

// 내 글 지우기. 서버 글은 사진까지 완전히 지워진다 (되돌릴 수 없음). 실패하면 ApiError
export async function deletePost(post) {
  // 다른 탭에서 이미 지웠으면(404) 지워진 것으로 본다
  if (isServerMode()) await orNull(request(`/posts/${encodeURIComponent(post.id)}`, { method: 'DELETE' }))
  else usePostStore.getState().removePost(post.id)
  useRemovedPosts.getState().add(post.id)
}

// ── 좋아요 · 리포스트: { count, active } ──
// 서버는 한 사람이 한 번만 센다. 데모의 좋아요는 화면 상태만(저장 안 함), 리포스트는 브라우저에 저장.

export const likeState = (post) => ({ active: Boolean(post.likedByMe), count: post.likes ?? 0 })

export async function setLike(post, on) {
  if (!isServerMode()) return { active: on, count: (post.likes ?? 0) + (on ? 1 : 0) }
  const result = await request(`/posts/${encodeURIComponent(post.id)}/like`, { method: on ? 'PUT' : 'DELETE' })
  remember(post.id, { likes: result.count, likedByMe: result.active })
  return result
}

export function repostState(post) {
  if (isServerMode()) return { active: Boolean(post.repostedByMe), count: post.reposts ?? 0 }
  const active = usePostStore.getState().myReposts.some((r) => r.postId === post.id)
  return { active, count: (post.reposts ?? 0) + (active ? 1 : 0) }
}

export async function setRepost(post, on) {
  if (!isServerMode()) {
    if (repostState(post).active !== on) usePostStore.getState().toggleRepost(post.id)
    return repostState(post)
  }
  const result = await request(`/posts/${encodeURIComponent(post.id)}/repost`, { method: on ? 'PUT' : 'DELETE' })
  remember(post.id, { reposts: result.count, repostedByMe: result.active })
  return result
}
