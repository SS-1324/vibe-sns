import follows from '../mocks/follows.json'
import { useAuthStore } from '../store/useAuthStore.js'
import { useFollowStore } from '../store/useFollowStore.js'
import { respond } from './client.js'
import { request } from './http.js'
import { isServerMode } from './mode.js'

// 팔로우 관계 (PRD F10 · F15): [{ from: 팔로우하는 사람, to: 팔로우받는 사람 }]
// - 서버 로그인: 서버에 저장 (다른 브라우저에서도 같다)
// - 데모 둘러보기: mock 관계 + 이 브라우저에서 바꾼 것(useFollowStore의 added · removed)

function demoEdges() {
  const meId = useAuthStore.getState().user?.id
  const { added, removed } = useFollowStore.getState()
  const mine = follows.filter((e) => e.from === meId).map((e) => e.to)
  const following = [...new Set([...mine, ...added])].filter((id) => !removed.includes(id))
  return [...follows.filter((e) => e.from !== meId), ...following.map((to) => ({ from: meId, to }))]
}

export const getFollows = () => (isServerMode() ? request('/follows') : respond(demoEdges()))

// 화면이 쓰는 목록(store)을 새로 받아 둔다. 서버에 닿지 못하면 빈 목록.
export async function refreshFollows() {
  let edges
  try {
    edges = await getFollows()
  } catch {
    edges = []
  }
  useFollowStore.getState().setEdges(edges)
  return edges
}

// 팔로우 · 취소. 실패하면 ApiError
export async function setFollow(userId, on) {
  if (isServerMode()) {
    await request(`/follows/${encodeURIComponent(userId)}`, { method: on ? 'PUT' : 'DELETE' })
  } else {
    useFollowStore.getState()[on ? 'follow' : 'unfollow'](userId)
  }
  return refreshFollows()
}

// 로그인 · 로그아웃 · 계정이 바뀌면 받아 둔 목록을 버린다 (다음에 화면이 다시 받는다)
useAuthStore.subscribe((state, prev) => {
  if (state.mode !== prev.mode || state.user?.id !== prev.user?.id) useFollowStore.getState().setEdges(null)
})
