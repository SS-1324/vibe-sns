import themes from '../mocks/themes.json'
import { respond, respondOne } from './client.js'
import { request } from './http.js'
import { isServerMode } from './mode.js'

// 테마 목록 (마켓 · 상세 · 판매자 · 보관함). 서버 로그인이면 서버, 아니면 mock.
// 디자인 값은 서버도 안전 검사를 하고, 화면에 입힐 때 sanitizeDesign을 한 번 더 거친다.

// 마켓 카테고리 (PRD S6)
export const THEME_CATEGORIES = [
  { id: 'all', label: '전체' },
  { id: 'official', label: '공식' },
  { id: 'creator', label: '크리에이터' },
  { id: 'free', label: '무료' },
  { id: 'paid', label: '유료' },
]

const inCategory = {
  all: () => true,
  official: (t) => t.official,
  creator: (t) => !t.official,
  free: (t) => t.price === 0,
  paid: (t) => t.price > 0,
}

const sorters = {
  popular: (a, b) => b.sales - a.sales,
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
}

// 마켓에는 심사를 통과한 테마만 보인다.
export function getMarketThemes({ category = 'all', sort = 'popular' } = {}) {
  if (isServerMode()) return request(`/themes?${new URLSearchParams({ category, sort })}`)
  return respond(
    themes
      .filter((t) => t.status === 'approved')
      .filter(inCategory[category])
      .sort(sorters[sort]),
  )
}

// 없으면 null
export async function getTheme(id) {
  if (!isServerMode()) return respondOne(themes, id)
  try {
    return await request(`/themes/${encodeURIComponent(id)}`)
  } catch {
    return null
  }
}

// 판매자 대시보드: 그 사람이 올린 테마 (심사 대기 · 반려는 자기 것만)
export function getThemesByCreator(creatorId) {
  if (isServerMode()) return request(`/themes?${new URLSearchParams({ creator: creatorId })}`)
  return respond(themes.filter((t) => t.creatorId === creatorId))
}

// 보관함: 받은 테마 id 목록 → 테마 목록 (받은 순서 유지)
export async function getThemesByIds(ids) {
  const list = isServerMode() ? await getMarketThemes() : await respond(themes)
  return ids.map((id) => list.find((t) => t.id === id)).filter(Boolean)
}
