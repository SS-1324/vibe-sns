import { useEffect, useMemo } from 'react'
import { useAuthStore } from '../store/useAuthStore.js'
import { selectEdges, useFollowStore } from '../store/useFollowStore.js'

// 팔로우 관계를 화면에서 쓰기 좋게 묶은 훅.
// edges가 null이면 아직 불러오는 중이다.
export function useFollows() {
  const meId = useAuthStore((s) => s.user?.id)
  const base = useFollowStore((s) => s.base)
  const added = useFollowStore((s) => s.added)
  const removed = useFollowStore((s) => s.removed)
  const load = useFollowStore((s) => s.load)

  useEffect(() => {
    load()
  }, [load])

  return useMemo(() => {
    const edges = selectEdges({ base, added, removed }, meId)
    const list = edges ?? []
    return {
      ready: Boolean(edges),
      meId,
      followingOf: (id) => list.filter((e) => e.from === id).map((e) => e.to),
      followersOf: (id) => list.filter((e) => e.to === id).map((e) => e.from),
      isFollowing: (id) => list.some((e) => e.from === meId && e.to === id),
      followsMe: (id) => list.some((e) => e.from === id && e.to === meId),
    }
  }, [base, added, removed, meId])
}
