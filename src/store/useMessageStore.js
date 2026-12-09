import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// DM에서 "내가 바꾼 것"만 저장한다: 보낸 메시지, 읽음 처리한 대화.
// 받은 메시지(mock)는 api/messages.js에서 불러와 합친다.
export const useMessageStore = create(
  persist(
    (set, get) => ({
      sent: {}, // { [상대 id]: [message] }
      read: [], // 열어 본 대화 상대 id (mock의 안 읽음 수를 0으로 본다)

      send: (partnerId, senderId, kind, content) => {
        const message = {
          id: `m-${Date.now()}`,
          sender: senderId,
          kind,
          content,
          time: new Date().toISOString(),
        }
        set({ sent: { ...get().sent, [partnerId]: [...(get().sent[partnerId] ?? []), message] } })
        return message
      },

      markRead: (partnerId) => {
        if (!get().read.includes(partnerId)) set({ read: [...get().read, partnerId] })
      },
    }),
    { name: 'vibe-sns:messages' },
  ),
)

// mock 대화 + 보낸 메시지를 시간순으로 합친다
export function mergeConversation(conv, sent, read) {
  const messages = [...conv.messages, ...(sent[conv.partner] ?? [])].sort(
    (a, b) => Date.parse(a.time) - Date.parse(b.time),
  )
  return { ...conv, messages, unread: read.includes(conv.partner) ? 0 : conv.unread }
}
