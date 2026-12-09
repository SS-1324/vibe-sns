import conversations from '../mocks/conversations.json'
import { respond } from './client.js'

// DM (PRD F7). mock은 데모 사용자의 1:1 대화들이다.
// message: { id, sender, kind: 'text' | 'photo' | 'post', content, time }
//  - photo의 content는 /mock/ 이미지 경로, post의 content는 글 id
export const getConversations = () => respond(conversations)

export const getConversation = (partnerId) =>
  respond(conversations.find((c) => c.partner === partnerId) ?? { partner: partnerId, unread: 0, messages: [] })
