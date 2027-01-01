import sites from '../mocks/sites.json'
import starters from '../mocks/siteStarters.json'
import { useAuthStore } from '../store/useAuthStore.js'
import { useSiteStore } from '../store/useSiteStore.js'
import { respond } from './client.js'
import { messageOf, request } from './http.js'
import { isServerMode } from './mode.js'

export { pagePath, toSiteUrl } from './pages.js'

// 웹사이트 (PRD F3 · F18 · F21).
// - 서버 로그인: 서버에 저장. 무료 한도 · 프리미엄 템플릿은 서버가 검사하고, 주소는 서버가 지금 아이디로 만든다.
// - 데모 둘러보기: 이 브라우저에만 저장.
// 화면은 아래 함수만 부르고, 내 사이트는 useSiteStore에서 읽는다.
// 내 사이트에 담긴 것은 "작성 중인 내용"이다. 방문자에게는 공개하기를 누른 순간의 내용이 보인다 (changed: 그 뒤에 고쳤는지).

// 공개 주소를 실제로 열 수 있는지 · 내 사진을 올릴 수 있는지 (데모는 이 브라우저에만 있어서 둘 다 안 된다)
export const canOpenPage = (site) => isServerMode() && site.published
export const canUploadSitePhotos = () => isServerMode()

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
  store().setLoadFailed(false)
  try {
    store().setSites(fromServer(await request('/members/me/sites')))
  } catch {
    store().setLoadFailed(true) // 빈 목록과 구분해 "다시 시도"를 보여 준다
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
    blocks: starters[template.id] ?? [],
    themeId: null,
    themeName: null,
    design: null,
    subdomain: count === 0 ? handle : `${handle}-${count + 1}`,
    published: false,
    changed: false,
  }
  store().setSites({ ...store(), mySites: [...store().mySites, site] }, { demo: true })
  return site
}

// ── 편집 (자동 저장) ──
// 글자를 칠 때마다 화면에는 바로 반영하고, 서버에는 잠깐 멈췄을 때(0.6초) 한 번에 보낸다.
const SAVE_DELAY_MS = 600
const pending = new Map() // 사이트 id → { changes, timer }

// 공개한 사이트의 제목은 비울 수 없다. 화면에는 비운 그대로 보여 주고 저장만 하지 않는다 (다시 적으면 저장).
export const isTitleMissing = (site) => Boolean(site?.published) && !site.title.trim()

// local: 서버에 보내지 않고 화면에만 먼저 반영할 칸
export function editSite(id, changes, local = {}) {
  const site = store().mySites.find((s) => s.id === id)
  const titleMissing = isTitleMissing({ ...site, ...changes })
  const shown = { ...changes, ...local, changed: Boolean(site?.published) }
  if (!isServerMode()) return store().patchSite(id, shown, { demo: !titleMissing })
  store().patchSite(id, shown)
  const entry = pending.get(id) ?? { changes: {} }
  clearTimeout(entry.timer)
  entry.changes = { ...entry.changes, ...changes }
  if (titleMissing) delete entry.changes.title
  entry.timer = setTimeout(() => saveNow(id).catch(() => {}), SAVE_DELAY_MS)
  pending.set(id, entry)
}

// 블록 고치기. update: 지금 블록 목록을 받아 새 목록을 돌려주는 함수
export const editBlocks = (id, update) =>
  editSite(id, { blocks: update(store().mySites.find((s) => s.id === id)?.blocks ?? []) })

// 페이지에 입힐 테마. theme: { id, name, design } 또는 null(템플릿 기본색)
export const setSiteTheme = (id, theme) =>
  editSite(
    id,
    { themeId: theme?.id ?? 'default' },
    { themeId: theme?.id ?? null, themeName: theme?.name ?? null, design: theme?.design ?? null },
  )

// 사진 한 장 올리기 → 주소. 쓰고 있는 사진을 서버가 알도록, 기다리는 편집 내용을 먼저 저장한다
export async function uploadSitePhoto(id, file) {
  await saveNow(id)
  const body = new FormData()
  body.append('image', file)
  const { url } = await request(`/members/me/sites/${encodeURIComponent(id)}/images`, { method: 'POST', body, timeoutMs: 60000 })
  return url
}

// 기다리는 편집 내용을 바로 보낸다
async function saveNow(id, { keepalive = false } = {}) {
  const entry = pending.get(id)
  if (!entry) return
  clearTimeout(entry.timer)
  pending.delete(id)
  if (Object.keys(entry.changes).length === 0) return
  try {
    const saved = await request(`/members/me/sites/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: entry.changes,
      keepalive,
    })
    store().setSaveError('')
    // 그 사이에 또 고쳤으면 화면 값을 덮어쓰지 않는다
    if (!pending.has(id)) store().patchSite(id, { updatedAt: saved.updatedAt, changed: saved.changed })
  } catch (error) {
    store().setSaveError(messageOf(error))
    // 저장하지 못한 내용은 버리지 않는다. 다음에 고치거나 공개하거나 화면을 떠날 때 함께 보낸다
    const newer = pending.get(id)
    if (newer) newer.changes = { ...entry.changes, ...newer.changes }
    else pending.set(id, { changes: entry.changes })
    throw error
  }
}

// 기다리는 편집을 모두 바로 보낸다 (화면을 떠날 때 · 로그아웃할 때). 실패는 saveError로만 남긴다.
export const flushSiteEdits = (options) =>
  Promise.allSettled([...pending.keys()].map((id) => saveNow(id, options)))

// 새로고침 · 탭 닫기: 0.6초를 기다리지 않고 보낸다 (keepalive: 화면이 사라져도 요청은 끝까지 간다)
window.addEventListener('pagehide', () => flushSiteEdits({ keepalive: true }))

// 공개하기 · 변경 내용 공개: 기다리는 편집 내용을 먼저 저장한 뒤 공개한다
export async function publishSite(id) {
  if (!isServerMode()) return store().patchSite(id, { published: true, changed: false }, { demo: true })
  await saveNow(id)
  applyServer(id, await request(`/members/me/sites/${encodeURIComponent(id)}/publish`, { method: 'POST' }))
}

// 공개 취소: 작성 중인 내용은 남고, 주소만 닫힌다
export async function unpublishSite(id) {
  if (!isServerMode()) return store().patchSite(id, { published: false, changed: false }, { demo: true })
  await saveNow(id)
  applyServer(id, await request(`/members/me/sites/${encodeURIComponent(id)}/publish`, { method: 'DELETE' }))
}

// 기다리는 사이 또 고쳤으면, 고친 내용은 두고 공개 상태만 맞춘다
const applyServer = (id, site) =>
  store().patchSite(id, pending.has(id) ? { published: site.published, changed: site.published } : site)

// 사이트 지우기 (되돌릴 수 없음)
export async function deleteSite(id) {
  if (!isServerMode()) {
    const { mySites, mainSiteId } = store()
    return store().setSites(
      { mySites: mySites.filter((s) => s.id !== id), mainSiteId: mainSiteId === id ? null : mainSiteId },
      { demo: true },
    )
  }
  const left = await request(`/members/me/sites/${encodeURIComponent(id)}`, { method: 'DELETE' })
  clearTimeout(pending.get(id)?.timer)
  pending.delete(id)
  store().setSites(fromServer(left))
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
  pending.forEach((entry) => clearTimeout(entry.timer))
  pending.clear()
  store().setSaveError('')
  if (state.mode === 'server') store().setSyncing(true)
  syncSites()
})
