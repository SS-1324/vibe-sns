import users from '../mocks/users.json'
import { useAuthStore } from '../store/useAuthStore.js'
import { respond } from './client.js'
import { getMember } from './members.js'

// 서버 회원(id가 "m-"로 시작)은 mock 목록에 없다. 로그인한 내가 서버 회원이면 목록에 함께 넣는다.
const isServerMember = (id) => typeof id === 'string' && id.startsWith('m-')

// 서버에서 받은 다른 회원(글쓴이 · 리포스트한 사람)을 기억해 둔다. 새로고침하면 비워진다.
const serverMembers = new Map()

export function rememberMembers(list) {
  list.forEach((m) => m?.id && serverMembers.set(m.id, m))
}

function withMe(list) {
  const me = useAuthStore.getState().user
  const known = [...serverMembers.values()].filter((m) => m.id !== me?.id)
  const mine = me && isServerMember(me.id) ? [me] : []
  return [...list, ...known, ...mine]
}

export const getUsers = () => respond(withMe(users))

// 서버 회원이면 서버에서 공개 프로필을 받는다. 없거나 서버가 꺼져 있으면 null ("없음" 처리)
export async function getUser(id) {
  const found = withMe(users).find((u) => u.id === id)
  if (found || !isServerMember(id)) return respond(found ?? null)
  try {
    const member = await getMember(id)
    rememberMembers([member])
    return member
  } catch {
    return null
  }
}

// 데모 로그인에 쓰는 계정
export const getDemoUser = () => respond(users.find((u) => u.isDemo))

// 프로필 주소: 나면 내 프로필(/profile), 다른 사람이면 /users/아이디
// 화면에 보이는 @아이디. 내부 아이디(id)는 바뀌지 않고, 표시용 아이디(handle)만 바꿀 수 있다.
export const handleOf = (user) => user?.handle ?? user?.id

export const toProfilePath = (userId, meId) => (userId === meId ? '/profile' : `/users/${userId}`)
