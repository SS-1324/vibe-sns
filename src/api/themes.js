import themes from '../mocks/themes.json'
import { respond, respondOne } from './client.js'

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
export const getMarketThemes = ({ category = 'all', sort = 'popular' } = {}) =>
  respond(
    themes
      .filter((t) => t.status === 'approved')
      .filter(inCategory[category])
      .sort(sorters[sort]),
  )

export const getTheme = (id) => respondOne(themes, id)

// 판매자 대시보드: 내가 올린 테마 (심사 대기·반려 포함)
export const getThemesByCreator = (creatorId) =>
  respond(themes.filter((t) => t.creatorId === creatorId))

// 보관함: 받은 테마 id 목록 → 테마 목록 (받은 순서 유지)
export const getThemesByIds = (ids) =>
  respond(ids.map((id) => themes.find((t) => t.id === id)).filter(Boolean))
