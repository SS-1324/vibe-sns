import conversations from '../mocks/conversations.json'
import { useAuthStore } from '../store/useAuthStore.js'
import { mergeConversation, useMessageStore } from '../store/useMessageStore.js'
import { respond } from './client.js'
import { request } from './http.js'
import { isServerMode } from './mode.js'

// DM (PRD F7 · F19).
// - 서버 로그인: 서버에 저장. 내 대화만 보이고, 안 읽은 수는 서버가 센다. 화면이 몇 초마다 새 메시지를 확인한다.
// - 데모 둘러보기: mock 대화 + 이 브라우저에서 보낸 메시지.
// message: { id, sender, kind: 'text' | 'photo' | 'post', content, time }
//  - photo의 content는 /mock/ 예시 이미지 경로, post의 content는 글 id

export const CHAT_POLL_MS = 3000 // 대화방: 새 메시지 확인 간격
export const LIST_POLL_MS = 10000 // 대화 목록: 다시 불러오는 간격

// 화면이 새 메시지를 확인해야 하는지 (데모는 상대가 답하지 않으니 확인할 것이 없다)
export const dmOptions = () => ({ polls: isServerMode() })

const path = (partnerId) => `/dm/${encodeURIComponent(partnerId)}`

// 대화 목록 (최근 순). 각 대화: { partner, unread, messages: [마지막 메시지] }
export async function getConversations() {
  if (isServerMode()) {
    const list = await request('/dm')
    return list.map((c) => ({ partner: c.partner, unread: c.unread, messages: c.last ? [c.last] : [] }))
  }
  const { sent, read } = useMessageStore.getState()
  const base = await respond(conversations)
  // mock 대화 + 내가 새로 시작한 대화(보낸 메시지만 있는 상대)
  const started = Object.keys(sent)
    .filter((id) => !base.some((c) => c.partner === id))
    .map((partner) => ({ partner, unread: 0, messages: [] }))
  return [...base, ...started]
    .map((c) => mergeConversation(c, sent, read))
    .filter((c) => c.messages.length > 0)
    .sort((a, b) => Date.parse(b.messages.at(-1).time) - Date.parse(a.messages.at(-1).time))
}

// 대화방: 최근 메시지 (오래된 순) → { messages, hasMore }
export async function getChat(partnerId) {
  if (isServerMode()) return request(`${path(partnerId)}/messages`)
  const { sent, read } = useMessageStore.getState()
  const conv = (await respond(conversations.find((c) => c.partner === partnerId))) ?? {
    partner: partnerId,
    unread: 0,
    messages: [],
  }
  return { messages: mergeConversation(conv, sent, read).messages, hasMore: false }
}

// 이전 메시지 보기 (서버만) → { messages, hasMore }
export const getOlderMessages = (partnerId, beforeId) =>
  request(`${path(partnerId)}/messages?${new URLSearchParams({ before: beforeId })}`)

// 새 메시지 확인 (서버만) → 그 뒤의 메시지들
export async function getNewMessages(partnerId, afterId) {
  if (!isServerMode()) return []
  if (!afterId) return (await request(`${path(partnerId)}/messages`)).messages
  // 한 번에 50개씩 오므로, 더 있으면 이어서 받는다
  const all = []
  let page
  do {
    const after = all.at(-1)?.id ?? afterId
    page = await request(`${path(partnerId)}/messages?${new URLSearchParams({ after })}`)
    all.push(...page.messages)
  } while (page.hasMore)
  return all
}

// 보내기 → 보낸 메시지. 실패하면 ApiError
export async function sendMessage(partnerId, kind, content) {
  if (isServerMode()) return request(`${path(partnerId)}/messages`, { method: 'POST', body: { kind, content } })
  const me = useAuthStore.getState().user
  return useMessageStore.getState().send(partnerId, me.id, kind, content)
}

// 대화방을 열면 상대 메시지를 읽음으로
export async function markChatRead(partnerId) {
  if (isServerMode()) return request(`${path(partnerId)}/read`, { method: 'POST' })
  useMessageStore.getState().markRead(partnerId)
}
