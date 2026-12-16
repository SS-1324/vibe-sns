import sites from '../mocks/sites.json'
import { useAuthStore } from '../store/useAuthStore.js'
import { useSiteStore } from '../store/useSiteStore.js'
import { respond } from './client.js'
import { request } from './http.js'
import { isServerMode } from './mode.js'

// 웹사이트 (PRD F3 · F18).
// - 서버 로그인: 서버에 저장. 무료 한도 · 프리미엄 템플릿은 서버가 검사하고, 주소는 서버가 지금 아이디로 만든다.
// - 데모 둘러보기: 이 브라우저에만 저장.
// 화면은 아래 함수만 부르고, 내 사이트는 useSiteStore에서 읽는다.

// 무료 서브도메인 주소 규칙 (PRD: 아이디.vibe-sns.app)
export const SITE_DOMAIN = 'vibe-sns.app'
export const toSiteUrl = (subdomain) => `${subdomain}.${SITE_DOMAIN}`

// 메인 웹(프로필 헤더에 올라갈 사이트): 대표로 지정한 사이트, 없으면 처음 만든 사이트
export const pickMainSite = (list, mainSiteId) => list.find((s) => s.id === mainSiteId) ?? list[0] ?? null

const store = () => useSiteStore.getState()

// 서버의 내 사이트 응답 { sites, mainSiteId } → 저장소 모양 { mySites, mainSiteId }
const fromServer = ({ sites: list, mainSiteId }) => ({ mySites: list, mainSiteId })

// 다른 사람의 사이트 (공개한 것만 보인다). 없는 사람이거나 서버에 닿지 않으면 빈 목록
export async function getSitesByOwner(ownerId) {
  if (!isServerMode()) return respond(sites.filter((s) => s.ownerId === ownerId))
  try {
    return await request(`/sites?${new URLSearchParams({ owner: ownerId })}`)
  } catch {
    return []
  }
}

// 로그인 상태가 바뀌면 그 계정의 사이트로 바꾼다
export async function syncSites() {
  const { mode } = useAuthStore.getState()
  if (mode === 'demo') return store().setSites(store().demo)
  store().setSites({})
  if (mode !== 'server') return
  store().setSyncing(true)
  try {
    store().setSites(fromServer(await request('/members/me/sites')))
  } catch {
    // 서버에 닿지 못하면 빈 목록
  } finally {
    store().setSyncing(false)
  }
}

// 템플릿으로 새 사이트 만들기 → 만든 사이트. 한도 · 프리미엄 템플릿에 걸리면 ApiError
export async function createSite(template) {
  if (isServerMode()) {
    const site = await request('/members/me/sites', { method: 'POST', body: { templateId: template.id } })
    store().setSites({ ...store(), mySites: [...store().mySites, site] })
    return site
  }
  // 데모: 주소는 첫 사이트가 아이디, 두 번째부터 아이디-번호
  const me = useAuthStore.getState().user
  const handle = me.handle ?? me.id
  const count = store().mySites.length
  const site = {
    id: `site-${Date.now()}`,
    ownerId: me.id,
    templateId: template.id,
    title: `${me.name}의 ${template.name}`,
    description: '',
    coverImage: template.thumbnail,
    subdomain: count === 0 ? handle : `${handle}-${count + 1}`,
    published: false,
  }
  store().setSites({ ...store(), mySites: [...store().mySites, site] }, { demo: true })
  return site
}

// ── 편집 (자동 저장) ──
// 글자를 칠 때마다 화면에는 바로 반영하고, 서버에는 잠깐 멈췄을 때(0.6초) 한 번에 보낸다.
const SAVE_DELAY_MS = 600
const pending = new Map() // 사이트 id → { changes, timer }

export function editSite(id, changes) {
  if (!isServerMode()) return store().patchSite(id, changes, { demo: true })
  store().patchSite(id, changes)
  const entry = pending.get(id) ?? { changes: {} }
  clearTimeout(entry.timer)
  entry.changes = { ...entry.changes, ...changes }
  entry.timer = setTimeout(() => saveNow(id).catch(() => {}), SAVE_DELAY_MS)
  pending.set(id, entry)
}

// 기다리는 편집 내용을 바로 보낸다
async function saveNow(id) {
  const entry = pending.get(id)
  if (!entry) return
  clearTimeout(entry.timer)
  pending.delete(id)
  try {
    const saved = await request(`/members/me/sites/${encodeURIComponent(id)}`, { method: 'PATCH', body: entry.changes })
    store().setSaveError('')
    // 그 사이에 또 고쳤으면 화면 값을 덮어쓰지 않는다
    if (!pending.has(id)) store().patchSite(id, { updatedAt: saved.updatedAt })
  } catch (error) {
    store().setSaveError(error.fieldErrors ? Object.values(error.fieldErrors)[0] : error.message)
    throw error
  }
}

// 공개하기: 기다리는 편집 내용을 먼저 저장한 뒤 공개한다
export async function publishSite(id) {
  if (!isServerMode()) return store().patchSite(id, { published: true }, { demo: true })
  await saveNow(id)
  const site = await request(`/members/me/sites/${encodeURIComponent(id)}/publish`, { method: 'POST' })
  store().patchSite(id, site)
}

// 대표 사이트 정하기
export async function setMainSite(id) {
  if (!isServerMode()) return store().setSites({ ...store(), mainSiteId: id }, { demo: true })
  store().setSites(fromServer(await request('/members/me/main-site', { method: 'PUT', body: { siteId: id } })))
}

// 아이디를 바꾼 뒤: 서버는 주소를 새 아이디로 만들어 주니 다시 받고, 데모는 여기서 바꾼다 (옛아이디-2 → 새아이디-2)
export async function afterHandleChange(from, to) {
  if (isServerMode()) return syncSites()
  const renamed = store().mySites.map((s) =>
    s.subdomain === from || s.subdomain.startsWith(`${from}-`) ? { ...s, subdomain: to + s.subdomain.slice(from.length) } : s,
  )
  store().setSites({ ...store(), mySites: renamed }, { demo: true })
}

// 로그인 · 로그아웃 · 계정이 바뀌면 다시 받는다 (받는 동안은 화면이 기다린다)
useAuthStore.subscribe((state, prev) => {
  if (state.mode === prev.mode && state.user?.id === prev.user?.id) return
  pending.clear()
  if (state.mode === 'server') store().setSyncing(true)
  syncSites()
})
