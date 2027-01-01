import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { buildFeed } from '../api/feed.js'
import { loadTimeline, withLatestCounts } from '../api/posts.js'
import { getUsers } from '../api/users.js'
import { useAuthStore } from '../store/useAuthStore.js'
import { useRemovedPosts } from '../store/useRemovedPosts.js'

// ── 보던 자리 기억 ──
// 글 상세를 보고 "뒤로" 왔을 때, 불러왔던 글과 보던 위치를 그대로 되살린다.
// 방문 기록 한 칸(location.key)마다 하나씩, 메모리에만 둔다 (새로고침하면 새로 불러온다).
const MAX_SNAPSHOTS = 20
const snapshots = new Map() // slot → { state, anchor: { item, top } | null }

function saveSnapshot(slot, state) {
  if (!state.key || state.serverError) return
  // 화면 맨 위에 걸린 글을 기준으로 잡는다 (위쪽 머리 부분의 높이가 달라져도 맞도록)
  const first =
    window.scrollY > 0 && [...document.querySelectorAll('[data-item]')].find((el) => el.getBoundingClientRect().bottom > 80)
  snapshots.delete(slot)
  snapshots.set(slot, {
    state,
    anchor: first ? { item: first.dataset.item, top: first.getBoundingClientRect().top } : null,
  })
  if (snapshots.size > MAX_SNAPSHOTS) snapshots.delete(snapshots.keys().next().value)
}

// 그 글이 화면에 그려질 때까지(최대 2초쯤) 기다렸다가 같은 높이로 맞춘다. 멈추는 함수를 돌려준다.
function scrollToAnchor({ item, top }) {
  let frame
  let tries = 0
  let settled = 0
  const place = () => {
    const el = document.querySelector(`[data-item="${CSS.escape(item)}"]`)
    if (el) {
      window.scrollBy(0, el.getBoundingClientRect().top - top)
      settled += 1 // 브라우저가 스스로 옮기는 것보다 나중에 맞추도록 몇 번 더 본다
    }
    tries += 1
    if (settled < 4 && tries < 120) frame = requestAnimationFrame(place)
  }
  frame = requestAnimationFrame(place)
  return () => cancelAnimationFrame(frame)
}

const EMPTY = { key: null, posts: [], reposts: [], pool: [], users: {}, nextCursor: null, postCount: null, serverError: '' }

// 피드 · 프로필 공통: 글 + 리포스트를 불러와 한 줄로 섞고, 다음 쪽을 이어 불러온다.
// author가 있으면 그 사람의 글 · 리포스트만, following이면 나 + 내가 팔로우한 사람 것만.
// 저장 방식(서버 · 데모)은 api가 정한다.
// 돌려주는 값: { loaded, items, postCount, users, nextCursor, serverError, loadMore, loadingMore }
export function useTimeline({ author, following = false } = {}) {
  const key = `${author ?? 'all'}|${following}`
  const meId = useAuthStore((s) => s.user?.id)
  const removed = useRemovedPosts((s) => s.ids)
  const slot = `${meId}|${useLocation().key}|${key}`
  const cameBack = useNavigationType() === 'POP'
  const [saved] = useState(() => (cameBack ? snapshots.get(slot) : undefined))
  const [state, setState] = useState(() => (saved ? withLatestCounts(saved.state) : EMPTY))
  const [loadingMore, setLoadingMore] = useState(false)

  const latest = useRef(state)
  useEffect(() => {
    latest.current = state
  }, [state])
  useLayoutEffect(() => () => saveSnapshot(slot, latest.current), [slot])
  useLayoutEffect(() => (saved?.anchor ? scrollToAnchor(saved.anchor) : undefined), [saved])

  const loaded = state.key === key
  useEffect(() => {
    if (loaded) return // 되살린 목록
    let ignore = false
    // 글을 먼저 받아야 글쓴이가 사용자 목록에 들어간다
    loadTimeline({ author, following }).then(async (timeline) => {
      const list = await getUsers()
      if (!ignore) setState({ key, ...timeline, users: Object.fromEntries(list.map((u) => [u.id, u])) })
    })
    return () => {
      ignore = true
    }
  }, [author, following, key, loaded])

  const loadMore = useCallback(async () => {
    setLoadingMore(true)
    const next = await loadTimeline({ author, following, cursor: state.nextCursor })
    const list = await getUsers()
    // 기다리는 사이 탭 · 사람이 바뀌었으면 늦게 온 결과는 버린다 (목록이 섞이지 않게)
    setState((prev) => {
      if (prev.key !== key || prev.nextCursor !== state.nextCursor) return prev
      return {
        ...prev,
        posts: [...prev.posts, ...next.posts],
        reposts: [...prev.reposts, ...next.reposts],
        pool: [...prev.pool, ...next.pool],
        // 실패하면 커서를 그대로 둬서 다시 누를 수 있게 한다
        nextCursor: next.serverError ? prev.nextCursor : next.nextCursor,
        serverError: next.serverError,
        users: Object.fromEntries(list.map((u) => [u.id, u])),
      }
    })
    setLoadingMore(false)
  }, [author, following, key, state.nextCursor])

  const gone = new Set(removed)
  return {
    loaded,
    items: loaded ? buildFeed(state.posts, state.reposts, state.pool).filter(({ post }) => !gone.has(post.id)) : [],
    // 그 사람이 쓴 전체 글 수. 이 목록을 받은 뒤에 지운 글은 뺀다
    postCount: loaded ? (state.postCount ?? state.posts.length) - state.posts.filter((p) => gone.has(p.id)).length : 0,
    users: state.users,
    nextCursor: loaded ? state.nextCursor : null,
    serverError: loaded ? state.serverError : '',
    loadMore,
    loadingMore,
  }
}
