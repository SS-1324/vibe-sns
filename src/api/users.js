import users from '../mocks/users.json'
import { useAuthStore } from '../store/useAuthStore.js'
import { respond } from './client.js'
import { orNull, request } from './http.js'
import { getMember } from './members.js'
import { isServerMode } from './mode.js'

// 사용자 목록 · 한 사람.
// - 서버 로그인: 서버의 회원(예시 회원 포함). 목록은 잠깐(30초) 기억해 둔다.
// - 데모 둘러보기: mock 예시 사용자
// 서버 회원 id는 "m-12" 또는 예시 이름표("haneul") — 예시 회원은 데모와 같은 id를 쓴다.

// 서버에서 받은 회원(글쓴이 · 리포스트한 사람 등)을 기억해 둔다. 새로고침하면 비워진다.
const serverMembers = new Map()
let listLoadedAt = 0
const LIST_TTL = 30_000

export function rememberMembers(list) {
  list.forEach((m) => m?.id && serverMembers.set(m.id, m))
}

export function forgetMembers() {
  serverMembers.clear()
  listLoadedAt = 0
}

// 나는 항상 최신 정보(이름 · 사진을 방금 바꿨을 수 있음)로
function withMe(list) {
  const me = useAuthStore.getState().user
  if (!me) return list
  return [...list.filter((u) => u.id !== me.id), { ...(list.find((u) => u.id === me.id) ?? {}), ...me }]
}

async function loadServerMembers() {
  if (Date.now() - listLoadedAt > LIST_TTL) {
    try {
      rememberMembers(await request('/members'))
      listLoadedAt = Date.now()
    } catch {
      // 서버에 닿지 못하면 지금까지 기억한 회원만 쓴다
    }
  }
}

// ids: 꼭 있어야 하는 사람 (대화 상대 · 알림을 만든 사람 등). 서버 목록은 200명까지라 빠졌으면 한 명씩 더 받는다
export async function getUsers(ids = []) {
  if (!isServerMode()) return respond(withMe(users))
  await loadServerMembers()
  await Promise.all([...new Set(ids)].filter((id) => !serverMembers.has(id)).map(getUser))
  return withMe([...serverMembers.values()])
}

const matches = (query) => {
  const q = query.trim().toLowerCase()
  const has = (value) => (value ?? '').toLowerCase().includes(q)
  return (u) => has(u.name) || has(u.handle ?? u.id) || has(u.bio)
}

// 사람 찾기: 이름 · @아이디 · 소개 (서버는 최대 50명). 실패하면 ApiError
export async function searchUsers(query) {
  const q = query.trim().toLowerCase()
  if (!q) return []
  if (!isServerMode()) return respond(withMe(users).filter(matches(q)))
  const found = await request(`/members?${new URLSearchParams({ q })}`)
  rememberMembers(found)
  const me = useAuthStore.getState().user
  return found.map((u) => (u.id === me?.id ? { ...u, ...me } : u))
}

// 사람 찾기 (공유할 때): 서버에 닿지 못하면 지금까지 받은 회원 중에서 찾는다
export const findUsers = (query) =>
  searchUsers(query).catch(() => withMe([...serverMembers.values()]).filter(matches(query)))

// 없거나 서버가 꺼져 있으면 null ("없음" 처리)
export const getUser = (id) => loadUser(id).catch(() => null)

// 없으면 null, 서버에 닿지 못하면 ApiError ("없음"과 "불러오지 못함"을 구분해야 하는 화면용)
export async function loadUser(id) {
  const me = useAuthStore.getState().user
  if (!isServerMode()) return respond(withMe(users).find((u) => u.id === id) ?? null)
  if (me?.id === id) return withMe([])[0]
  if (serverMembers.has(id)) return serverMembers.get(id)
  const member = await orNull(getMember(id))
  if (member) rememberMembers([member])
  return member
}

// 데모 로그인에 쓰는 계정
export const getDemoUser = () => respond(users.find((u) => u.isDemo))

// 화면에 보이는 @아이디. 내부 아이디(id)는 바뀌지 않고, 표시용 아이디(handle)만 바꿀 수 있다.
export const handleOf = (user) => user?.handle ?? user?.id

// 프로필 주소: 나면 내 프로필(/profile), 다른 사람이면 /users/아이디
export const toProfilePath = (userId, meId) => (userId === meId ? '/profile' : `/users/${userId}`)
