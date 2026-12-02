import sites from '../mocks/sites.json'
import { respond, respondOne } from './client.js'

// 무료 서브도메인 주소 규칙 (PRD: 아이디.vibe-sns.app)
export const SITE_DOMAIN = 'vibe-sns.app'
export const toSiteUrl = (subdomain) => `${subdomain}.${SITE_DOMAIN}`

export const getSitesByOwner = (ownerId) =>
  respond(sites.filter((s) => s.ownerId === ownerId))

export const getSite = (id) => respondOne(sites, id)
