import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import styled, { css } from 'styled-components'
import {
  CHAT_POLL_MS,
  dmOptions,
  getChat,
  getNewMessages,
  getOlderMessages,
  markChatRead,
  sendMessage,
} from '../api/messages.js'
import { messageOf } from '../api/http.js'
import { getPost } from '../api/posts.js'
import { getUser, getUsers } from '../api/users.js'
import BackBar from '../components/BackBar.jsx'
import Icon from '../components/Icon.jsx'
import SharedPostCard from '../components/SharedPostCard.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import { useAuthStore } from '../store/useAuthStore.js'

// S21 대화방: 말풍선(내 것은 오른쪽), 글 보내기, 가짜 사진 보내기.
// 사진은 실제 파일을 올리지 않고 예시 이미지를 보낸다 (글쓰기와 같은 방식).
const SAMPLE_PHOTOS = Array.from({ length: 12 }, (_, i) => `/mock/photos/p${i + 1}.svg`)
const MAX_LENGTH = 500

// 상대 이름 줄은 스크롤해도 위에 붙어 있게 (상단 바 56px 아래)
const Sticky = styled.div`
  position: sticky;
  top: 56px;
  z-index: 5;
  background: ${({ theme }) => theme.colors.background};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`

const Title = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  font-weight: 700;
`

const List = styled.ol`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.xs};
  /* 대화가 짧아도 입력창이 화면 맨 아래에 오도록: 화면 높이 - (상단 바 + 이름 줄 + 입력창 + 하단 탭 자리) */
  min-height: calc(100dvh - 226px);

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    min-height: calc(100dvh - 162px);
  }
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md};
  list-style: none;
`

const More = styled.li`
  text-align: center;

  button {
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.layout.radius.full};
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
    padding: ${({ theme }) => theme.layout.space.xs} ${({ theme }) => theme.layout.space.md};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    cursor: pointer;
  }
`

const SendError = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.xs} ${({ theme }) => theme.layout.space.md};
  color: #d64545;
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

const Day = styled.li`
  align-self: center;
  margin: ${({ theme }) => theme.layout.space.sm} 0;
  color: ${({ theme }) => theme.colors.subText};
  font-size: 0.75rem;
`

const Line = styled.li`
  display: flex;
  align-items: flex-end;
  gap: 6px;
  flex-direction: ${({ $mine }) => ($mine ? 'row-reverse' : 'row')};

  time {
    flex-shrink: 0;
    color: ${({ theme }) => theme.colors.subText};
    font-size: 0.6875rem;
  }
`

const Bubble = styled.div`
  max-width: 72%;
  padding: 9px 13px;
  border-radius: 18px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;

  ${({ $mine, theme }) =>
    $mine
      ? css`
          border-bottom-right-radius: 4px;
          background: ${theme.colors.point};
          color: ${theme.colors.onPoint};
        `
      : css`
          border-bottom-left-radius: 4px;
          background: ${theme.colors.surface};
          color: ${theme.colors.text};
        `}
`

const Photo = styled.img`
  width: 200px;
  max-width: 72%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 18px;
`

const Composer = styled.form`
  position: sticky;
  bottom: calc(64px + env(safe-area-inset-bottom));
  z-index: 5;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.background};

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    bottom: 0;
  }

  input {
    flex: 1;
    min-width: 0;
    min-height: 42px;
    padding: 0 ${({ theme }) => theme.layout.space.md};
    border: 0;
    border-radius: ${({ theme }) => theme.layout.radius.full};
    outline: none;
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
    font: inherit;
  }
`

// 맨 아래로 이동할 때의 도착점. 떠 있는 입력창(60px)과 하단 탭(64px)에 마지막 메시지가 가려지지 않을 만큼 띄운다
const End = styled.li`
  scroll-margin-bottom: calc(124px + env(safe-area-inset-bottom));

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    scroll-margin-bottom: 60px;
  }
`

const IconBtn = styled.button`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: 50%;
  background: ${({ $primary, theme }) => ($primary ? theme.colors.point : 'transparent')};
  color: ${({ $primary, theme }) => ($primary ? theme.colors.onPoint : theme.colors.subText)};

  &:disabled {
    opacity: 0.4;
  }
`

const clock = new Intl.DateTimeFormat('ko-KR', {
  hour: 'numeric',
  minute: '2-digit',
})
const dayFmt = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
  weekday: 'short',
})

// 새로 받은 메시지를 붙인다 (같은 메시지가 두 번 들어오지 않게)
const appendNew = (list, incoming) => {
  const seen = new Set(list.map((m) => m.id))
  const fresh = incoming.filter((m) => !seen.has(m.id))
  return fresh.length ? [...list, ...fresh] : list
}

// 서버 메시지 번호(d-12) 순. 내가 보내는 사이에 온 상대 메시지가 내 메시지 뒤에 붙지 않게 한다
const numberOf = (m) => Number(m.id.slice(2))
const inOrder = (list) => [...list].sort((a, b) => numberOf(a) - numberOf(b))

function Chat() {
  const { userId } = useParams()
  const me = useAuthStore((s) => s.user)
  const [result, setResult] = useState({ key: null })
  const [messages, setMessages] = useState([])
  const [hasMore, setHasMore] = useState(false)
  const [posts, setPosts] = useState({})
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const endRef = useRef(null)
  // 서버에서 확인을 마친 마지막 메시지. 내가 보낸 메시지로는 옮기지 않는다 (그 앞에 온 상대 메시지를 건너뛰지 않게)
  const fetchedUpTo = useRef(null)
  const { polls } = dmOptions()

  // 대화방을 열면: 상대 · 사람 목록 · 최근 메시지를 불러오고 읽음 처리
  useEffect(() => {
    let ignore = false
    Promise.all([getUser(userId), getUsers(), getChat(userId)])
      .then(([partner, users, chat]) => {
        if (ignore) return
        setResult({ key: userId, partner, users: Object.fromEntries(users.map((u) => [u.id, u])) })
        setMessages(chat.messages)
        fetchedUpTo.current = chat.messages.at(-1)?.id ?? null
        setHasMore(chat.hasMore)
        markChatRead(userId).catch(() => {})
      })
      .catch(() => {
        if (!ignore) setResult({ key: userId, partner: null, users: {}, failed: true })
      })
    return () => {
      ignore = true
    }
  }, [userId])

  const ready = result.key === userId
  const partner = ready ? result.partner : null

  // 서버 로그인: 대화방이 보이는 동안 몇 초마다 새 메시지를 확인한다 (다른 탭을 보면 멈춘다)
  useEffect(() => {
    if (!ready || !partner || !polls) return
    let stopped = false
    const check = async () => {
      if (document.hidden) return
      try {
        const incoming = await getNewMessages(userId, fetchedUpTo.current)
        if (stopped || incoming.length === 0) return
        fetchedUpTo.current = incoming.at(-1).id
        setMessages((list) => inOrder(appendNew(list, incoming)))
        if (incoming.some((m) => m.sender !== me.id)) markChatRead(userId).catch(() => {})
      } catch {
        // 잠깐 서버에 닿지 않으면 다음 확인 때 다시
      }
    }
    const timer = setInterval(check, CHAT_POLL_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      stopped = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [ready, partner, polls, userId, me.id])

  // 공유된 글 카드: 아직 모르는 글만 불러온다
  const postIds = messages.filter((m) => m.kind === 'post' && m.content).map((m) => m.content)
  const missing = postIds.filter((id) => !(id in posts)).join(',')
  useEffect(() => {
    if (!missing) return
    let ignore = false
    const ids = missing.split(',')
    Promise.all(ids.map((id) => getPost(id).catch(() => false))).then((found) => {
      if (!ignore) setPosts((map) => ({ ...map, ...Object.fromEntries(ids.map((id, i) => [id, found[i]])) }))
    })
    return () => {
      ignore = true
    }
  }, [missing])

  // 새 메시지가 생기면 맨 아래로. 마지막이 글 카드면 글이 펼쳐진 뒤에 한 번 더.
  // (개수가 아니라 마지막 메시지를 봐서 "이전 메시지 보기"를 눌렀을 때는 움직이지 않는다)
  const last = messages.at(-1)
  const lastReady = last?.kind !== 'post' || !last.content || last.content in posts
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [last?.id, lastReady])

  if (ready && !partner) {
    return (
      <>
        <BackBar title="DM" fallback="/messages" />
        <p style={{ padding: 16 }}>
          {result.failed ? '대화를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.' : '대화 상대를 찾을 수 없어요.'}
        </p>
      </>
    )
  }

  const deliver = async (kind, content) => {
    if (sending) return false
    setSending(true)
    setError('')
    try {
      const message = await sendMessage(userId, kind, content)
      setMessages((list) => appendNew(list, [message]))
      return true
    } catch (err) {
      setError(messageOf(err))
      return false
    } finally {
      setSending(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    const value = text.trim()
    if (!value) return
    if (await deliver('text', value)) setText('')
  }

  const sendPhoto = () => deliver('photo', SAMPLE_PHOTOS[messages.length % SAMPLE_PHOTOS.length])

  const loadOlder = async () => {
    if (loadingOlder) return
    setLoadingOlder(true)
    setError('')
    try {
      const older = await getOlderMessages(userId, messages[0].id)
      setMessages((list) => [...older.messages, ...list])
      setHasMore(older.hasMore)
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setLoadingOlder(false)
    }
  }

  const authorOf = (post) => (post.authorId === me.id ? me : (post.author ?? result.users[post.authorId]))

  const dayOf = (m) => (m ? dayFmt.format(new Date(m.time)) : null)
  return (
    <>
      <Sticky>
        <BackBar
          title={
            partner && (
              <Title to={`/users/${userId}`}>
                <UserAvatar src={partner.avatar} size={28} />
                {partner.name}
              </Title>
            )
          }
          fallback="/messages"
        />
      </Sticky>
      <h1
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clip: 'rect(0 0 0 0)',
        }}
      >
        {partner?.name}님과의 대화
      </h1>

      <List aria-label="메시지">
        {hasMore && (
          <More>
            <button type="button" onClick={loadOlder} disabled={loadingOlder}>
              {loadingOlder ? '불러오는 중…' : '이전 메시지 보기'}
            </button>
          </More>
        )}
        {ready && messages.length === 0 && <Day>{partner.name}님에게 첫 메시지를 보내 보세요.</Day>}
        {messages.map((m, i) => {
          const mine = m.sender === me.id
          const day = dayOf(m)
          const showDay = day !== dayOf(messages[i - 1]) // 날짜가 바뀌는 곳에 구분선
          const post = m.kind === 'post' && m.content ? posts[m.content] : null // null이면 지워진 글
          return [
            showDay && <Day key={`d-${m.id}`}>{day}</Day>,
            <Line key={m.id} $mine={mine}>
              {m.kind === 'text' && <Bubble $mine={mine}>{m.content}</Bubble>}
              {m.kind === 'photo' && <Photo src={m.content} alt="보낸 사진" />}
              {m.kind === 'post' && <SharedPostCard post={post} author={post && authorOf(post)} />}
              <time dateTime={m.time}>{clock.format(new Date(m.time))}</time>
            </Line>,
          ]
        })}
        <End ref={endRef} aria-hidden="true" />
      </List>

      {error && <SendError role="alert">{error}</SendError>}
      <Composer onSubmit={submit}>
        <IconBtn type="button" aria-label="사진 보내기 (예시 이미지)" onClick={sendPhoto} disabled={!ready || sending}>
          <Icon name="image" size={22} />
        </IconBtn>
        <input
          aria-label="메시지 입력"
          placeholder="메시지 보내기"
          value={text}
          maxLength={MAX_LENGTH}
          onChange={(e) => setText(e.target.value)}
        />
        <IconBtn type="submit" $primary aria-label="보내기" disabled={!ready || sending || !text.trim()}>
          <Icon name="dm" size={20} />
        </IconBtn>
      </Composer>
    </>
  )
}

export default Chat
