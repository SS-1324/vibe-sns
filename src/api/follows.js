import follows from '../mocks/follows.json'
import { respond } from './client.js'

// 팔로우 관계 (PRD F10): [{ from: 팔로우하는 사람, to: 팔로우받는 사람 }]
export const getFollows = () => respond(follows)
