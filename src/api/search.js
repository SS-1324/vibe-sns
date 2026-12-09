import posts from '../mocks/posts.json'
import themes from '../mocks/themes.json'
import users from '../mocks/users.json'
import { respond } from './client.js'

// 검색 (PRD F8): 사람 · 글 · 테마. 대소문자를 가리지 않고 "포함"하는지로 찾는다.
// 나중에 백엔드 검색 API로 바꿀 때 이 함수 안쪽만 fetch로 바꾼다.
const has = (value, q) => (value ?? '').toLowerCase().includes(q)

export function searchAll(query) {
  const q = query.trim().toLowerCase()
  if (!q) return respond({ users: [], posts: [], themes: [] })
  return respond({
    users: users.filter((u) => has(u.name, q) || has(u.handle ?? u.id, q) || has(u.bio, q)),
    posts: posts
      .filter((p) => has(p.text, q))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    // 마켓에 보이는(심사 통과) 테마만
    themes: themes
      .filter((t) => t.status === 'approved')
      .filter((t) => has(t.name, q) || has(t.description, q)),
  })
}

// 입력 전 추천: 판매량 많은 테마
export const getPopularThemes = (count = 4) =>
  respond(
    themes
      .filter((t) => t.status === 'approved')
      .sort((a, b) => b.sales - a.sales)
      .slice(0, count),
  )
