import users from '../mocks/users.json'
import { respond, respondOne } from './client.js'

export const getUsers = () => respond(users)

export const getUser = (id) => respondOne(users, id)

// 데모 로그인에 쓰는 계정
export const getDemoUser = () => respond(users.find((u) => u.isDemo))

// 프로필 주소: 나면 내 프로필(/profile), 다른 사람이면 /users/아이디
// 화면에 보이는 @아이디. 내부 아이디(id)는 바뀌지 않고, 표시용 아이디(handle)만 바꿀 수 있다.
export const handleOf = (user) => user?.handle ?? user?.id

export const toProfilePath = (userId, meId) => (userId === meId ? '/profile' : `/users/${userId}`)
