import notifications from '../mocks/notifications.json'
import { useAuthStore } from '../store/useAuthStore.js'
import { useNotificationStore } from '../store/useNotificationStore.js'
import { useSettingsStore } from '../store/useSettingsStore.js'
import { respond } from './client.js'
import { request } from './http.js'
import { isServerMode } from './mode.js'
import { getUsers } from './users.js'

// 알림 (PRD F7 · F16): [{ id, type, actorId, message, target: { type, id }, createdAt, read }]
// - 서버 로그인: 서버에 저장. 좋아요 · 리포스트 · 인용 · 팔로우를 다른 사람이 하면 생긴다.
// - 데모 둘러보기: mock 예시 알림. 읽은 것만 이 브라우저에 저장한다.
// 알림 설정에서 꺼 둔 종류는 목록과 안 읽은 수에서 뺀다 (서버는 서버가 뺀다).

const MESSAGES = {
  like: (name) => `${name}님이 회원님의 글을 좋아해요.`,
  repost: (name) => `${name}님이 회원님의 글을 리포스트했어요.`,
  quote: (name) => `${name}님이 회원님의 글을 인용했어요.`,
  follow: (name) => `${name}님이 회원님을 팔로우하기 시작했어요.`,
}

function demoList() {
  const { mutedTypes } = useSettingsStore.getState()
  const { demoReadIds } = useNotificationStore.getState()
  return [...notifications]
    .filter((n) => !mutedTypes.includes(n.type))
    .map((n) => ({ ...n, read: n.read || demoReadIds.includes(n.id) }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function getNotifications() {
  if (!isServerMode()) return respond(demoList())
  const list = await request('/notifications')
  const users = await getUsers(list.map((n) => n.actorId))
  const nameOf = (id) => users.find((u) => u.id === id)?.name ?? '누군가'
  return list.map((n) => ({ ...n, message: (MESSAGES[n.type] ?? MESSAGES.like)(nameOf(n.actorId)) }))
}

// 안 읽은 수 → 배지(store)에도 넣어 둔다. 서버에 닿지 못하면 그대로 둔다.
export async function refreshUnread() {
  const store = useNotificationStore.getState()
  try {
    const count = isServerMode()
      ? (await request('/notifications/unread-count')).count
      : demoList().filter((n) => !n.read).length
    store.setUnread(count)
    return count
  } catch {
    return store.unread
  }
}

// 알림 화면을 열면 모두 읽음으로 (서버는 다른 브라우저에서도 읽음)
export async function markAllRead() {
  if (isServerMode()) {
    const { count } = await request('/notifications/read-all', { method: 'POST' })
    useNotificationStore.getState().setUnread(count)
    return
  }
  useNotificationStore.getState().markDemoRead(notifications.map((n) => n.id))
  useNotificationStore.getState().setUnread(0)
}

// ── 알림 설정: 꺼 둔 종류 ──

export async function getMutedTypes() {
  if (!isServerMode()) return respond(useSettingsStore.getState().mutedTypes)
  return (await request('/notifications/settings')).muted
}

export async function setMutedTypes(muted) {
  if (!isServerMode()) {
    useSettingsStore.setState({ mutedTypes: muted })
  } else {
    muted = (await request('/notifications/settings', { method: 'PUT', body: { muted } })).muted
  }
  refreshUnread()
  return muted
}

// 로그인 · 로그아웃하면 배지를 비운다 (다음 확인 때 다시 센다)
useAuthStore.subscribe((state, prev) => {
  if (state.mode !== prev.mode || state.user?.id !== prev.user?.id) useNotificationStore.getState().setUnread(0)
})
