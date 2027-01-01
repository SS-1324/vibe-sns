import { searchPosts } from './posts.js'
import { getMarketThemes } from './themes.js'
import { searchUsers } from './users.js'

// 검색 (PRD F8): 사람 · 글 · 테마. 대소문자를 가리지 않고 "포함"하는지로 찾는다.
// 사람 · 글은 서버(데모는 mock)에서 찾고, 테마는 수가 적어 화면에서 거른다.
const has = (value, q) => (value ?? '').toLowerCase().includes(q)

// 하나라도 불러오지 못하면 ApiError ("결과 없음"으로 보이지 않게)
export async function searchAll(query) {
  const q = query.trim().toLowerCase()
  if (!q) return { users: [], posts: [], themes: [] }
  const [users, posts, themes] = await Promise.all([searchUsers(query), searchPosts(query), getMarketThemes()])
  return {
    users,
    posts,
    themes: themes.filter((t) => has(t.name, q) || has(t.description, q)),
  }
}

// 입력 전 추천: 판매량 많은 테마
export async function getPopularThemes(count = 4) {
  const themes = await getMarketThemes({ sort: 'popular' })
  return themes.slice(0, count)
}
