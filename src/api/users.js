import users from '../mocks/users.json'
import { respond, respondOne } from './client.js'

export const getUsers = () => respond(users)

export const getUser = (id) => respondOne(users, id)

// 데모 로그인에 쓰는 계정
export const getDemoUser = () => respond(users.find((u) => u.isDemo))
