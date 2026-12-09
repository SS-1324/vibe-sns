import sites from '../mocks/sites.json'
import { respond, respondOne } from './client.js'

// 무료 서브도메인 주소 규칙 (PRD: 아이디.vibe-sns.app)
export const SITE_DOMAIN = 'vibe-sns.app'
export const toSiteUrl = (subdomain) => `${subdomain}.${SITE_DOMAIN}`

// 메인 웹(프로필 헤더에 올라갈 사이트): 대표로 지정한 사이트, 없으면 처음 만든 사이트
export const pickMainSite = (sites, mainSiteId) =>
  sites.find((s) => s.id === mainSiteId) ?? sites[0] ?? null

export const getSitesByOwner = (ownerId) =>
  respond(sites.filter((s) => s.ownerId === ownerId))

export const getSite = (id) => respondOne(sites, id)
