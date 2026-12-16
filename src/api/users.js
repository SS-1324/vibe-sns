import users from '../mocks/users.json'
import { useAuthStore } from '../store/useAuthStore.js'
import { respond } from './client.js'

// 서버 회원(id가 "m-"로 시작)은 mock 목록에 없다. 로그인한 내가 서버 회원이면 목록에 함께 넣는다.
const isServerMember = (id) => typeof id === 'string' && id.startsWith('m-')

function withMe(list) {
  const me = useAuthStore.getState().user
  return me && isServerMember(me.id) && !list.some((u) => u.id === me.id) ? [...list, me] : list
}

export const getUsers = () => respond(withMe(users))

export const getUser = (id) => respond(withMe(users).find((u) => u.id === id) ?? null)

// 데모 로그인에 쓰는 계정
export const getDemoUser = () => respond(users.find((u) => u.isDemo))

// 프로필 주소: 나면 내 프로필(/profile), 다른 사람이면 /users/아이디
// 화면에 보이는 @아이디. 내부 아이디(id)는 바뀌지 않고, 표시용 아이디(handle)만 바꿀 수 있다.
export const handleOf = (user) => user?.handle ?? user?.id

export const toProfilePath = (userId, meId) => (userId === meId ? '/profile' : `/users/${userId}`)
