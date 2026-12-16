import { searchPosts } from './posts.js'
import { getMarketThemes } from './themes.js'
import { getUsers } from './users.js'

// 검색 (PRD F8): 사람 · 글 · 테마. 대소문자를 가리지 않고 "포함"하는지로 찾는다.
// 5차에서도 검색 자체는 화면에서 거른다 (서버 검색은 추후). 대상 목록은 서버 · 데모에 맞게 api에서 받는다.
const has = (value, q) => (value ?? '').toLowerCase().includes(q)

export async function searchAll(query) {
  const q = query.trim().toLowerCase()
  if (!q) return { users: [], posts: [], themes: [] }
  const [users, posts, themes] = await Promise.all([getUsers(), searchPosts(query), getMarketThemes()])
  return {
    users: users.filter((u) => has(u.name, q) || has(u.handle ?? u.id, q) || has(u.bio, q)),
    posts,
    themes: themes.filter((t) => has(t.name, q) || has(t.description, q)),
  }
}

// 입력 전 추천: 판매량 많은 테마
export async function getPopularThemes(count = 4) {
  const themes = await getMarketThemes({ sort: 'popular' })
  return themes.slice(0, count)
}
