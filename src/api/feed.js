// 피드 목록 만들기: 글과 리포스트를 한 줄로 섞어서 최신순으로 정렬한다.
// posts   : 보여 줄 글 (내 글 + mock 글)
// reposts : [{ userId, postId, createdAt }] — 리포스트한 글은 리포스트한 시각 기준으로 올라온다
// pool    : 리포스트 대상 글을 찾을 전체 글 목록 (기본은 posts)
// 돌려주는 항목: { key, post, repostedBy(userId | null) }
export function buildFeed(posts, reposts, pool = posts) {
  const byId = new Map(pool.map((p) => [p.id, p]))

  const items = [
    ...posts.map((post) => ({ key: post.id, post, repostedBy: null, at: post.createdAt })),
    ...reposts
      .filter((r) => byId.has(r.postId)) // 원래 글을 찾을 수 없으면 건너뛴다
      .map((r) => ({
        key: `repost-${r.userId}-${r.postId}`,
        post: byId.get(r.postId),
        repostedBy: r.userId,
        at: r.createdAt,
      })),
  ]

  // 시간대 표기가 섞여 있어도(+09:00 / Z) 정확히 비교하도록 숫자 시각으로 정렬
  return items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}
