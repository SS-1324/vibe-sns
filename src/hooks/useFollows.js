import { useEffect, useMemo } from 'react'
import { refreshFollows } from '../api/follows.js'
import { useAuthStore } from '../store/useAuthStore.js'
import { useFollowStore } from '../store/useFollowStore.js'

// 팔로우 관계를 화면에서 쓰기 좋게 묶은 훅. ready가 false면 아직 불러오는 중이다.
export function useFollows() {
  const meId = useAuthStore((s) => s.user?.id)
  const edges = useFollowStore((s) => s.edges)

  useEffect(() => {
    if (!edges) refreshFollows()
  }, [edges])

  return useMemo(() => {
    const list = edges ?? []
    return {
      ready: Boolean(edges),
      meId,
      followingOf: (id) => list.filter((e) => e.from === id).map((e) => e.to),
      followersOf: (id) => list.filter((e) => e.to === id).map((e) => e.from),
      isFollowing: (id) => list.some((e) => e.from === meId && e.to === id),
      followsMe: (id) => list.some((e) => e.from === id && e.to === meId),
    }
  }, [edges, meId])
}
