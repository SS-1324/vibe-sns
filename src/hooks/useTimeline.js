import { useCallback, useEffect, useState } from 'react'
import { buildFeed } from '../api/feed.js'
import { loadTimeline } from '../api/posts.js'
import { getUsers } from '../api/users.js'

// 피드 · 프로필 공통: 글 + 리포스트를 불러와 한 줄로 섞고, 다음 쪽을 이어 불러온다.
// author가 있으면 그 사람의 글 · 리포스트만. 저장 방식(서버 · 데모)은 api가 정한다.
// 돌려주는 값: { key, items, users, nextCursor, serverError, loadMore, loadingMore }
export function useTimeline({ author } = {}) {
  const key = author ?? 'all'
  const [state, setState] = useState({ key: null, posts: [], reposts: [], pool: [], users: {}, nextCursor: null, serverError: '' })
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    let ignore = false
    // 글을 먼저 받아야 글쓴이가 사용자 목록에 들어간다
    loadTimeline({ author }).then(async (timeline) => {
      const list = await getUsers()
      if (!ignore) setState({ key, ...timeline, users: Object.fromEntries(list.map((u) => [u.id, u])) })
    })
    return () => {
      ignore = true
    }
  }, [author, key])

  const loadMore = useCallback(async () => {
    setLoadingMore(true)
    const next = await loadTimeline({ author, cursor: state.nextCursor })
    const list = await getUsers()
    setState((prev) => ({
      ...prev,
      posts: [...prev.posts, ...next.posts],
      reposts: [...prev.reposts, ...next.reposts],
      pool: [...prev.pool, ...next.pool],
      // 실패하면 커서를 그대로 둬서 다시 누를 수 있게 한다
      nextCursor: next.serverError ? prev.nextCursor : next.nextCursor,
      serverError: next.serverError,
      users: Object.fromEntries(list.map((u) => [u.id, u])),
    }))
    setLoadingMore(false)
  }, [author, state.nextCursor])

  const loaded = state.key === key
  return {
    loaded,
    items: loaded ? buildFeed(state.posts, state.reposts, state.pool) : [],
    posts: loaded ? state.posts : [],
    users: state.users,
    nextCursor: loaded ? state.nextCursor : null,
    serverError: loaded ? state.serverError : '',
    loadMore,
    loadingMore,
  }
}
