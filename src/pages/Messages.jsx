import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { LIST_POLL_MS, dmOptions, getConversations } from '../api/messages.js'
import { getUsers } from '../api/users.js'
import TimeAgo from '../components/TimeAgo.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import { useAuthStore } from '../store/useAuthStore.js'

// S20 DM 목록: 대화 상대 · 마지막 메시지 · 안 읽음 수. 최근 대화가 위로.
const Header = styled.header`
  padding: ${({ theme }) => theme.layout.space.md};

  h1 {
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.xl};
  }
`

const Row = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.md};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  &:hover {
    background: ${({ theme }) => theme.colors.surface};
  }
`

const Text = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  div {
    display: flex;
    justify-content: space-between;
    gap: ${({ theme }) => theme.layout.space.sm};
  }

  small {
    flex-shrink: 0;
    color: ${({ theme }) => theme.colors.subText};
    font-size: 0.75rem;
  }

  p {
    margin: 0;
    overflow: hidden;
    color: ${({ $unread, theme }) => ($unread ? theme.colors.text : theme.colors.subText)};
    font-weight: ${({ $unread }) => ($unread ? 700 : 400)};
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`

const Badge = styled.span`
  flex-shrink: 0;
  min-width: 22px;
  padding: 2px 7px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.point};
  color: ${({ theme }) => theme.colors.onPoint};
  font-size: 0.75rem;
  font-weight: 700;
  text-align: center;
`

const Empty = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.lg} ${({ theme }) => theme.layout.space.md};
  color: ${({ theme }) => theme.colors.subText};
  text-align: center;
  line-height: 1.6;

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

// 목록에 보일 마지막 메시지 한 줄
function previewOf(message, meId) {
  if (!message) return ''
  const who = message.sender === meId ? '나: ' : ''
  if (message.kind === 'photo') return `${who}사진을 보냈어요`
  if (message.kind === 'post') return `${who}글을 공유했어요`
  return who + message.content
}

function Messages() {
  const me = useAuthStore((s) => s.user)
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)

  // 대화 목록 (최근 순). 서버 로그인이면 보이는 동안 몇 초마다 다시 불러온다
  useEffect(() => {
    let ignore = false
    const load = () => {
      if (document.hidden) return
      getConversations()
        .then(async (list) => {
          const users = await getUsers(list.map((c) => c.partner))
          if (ignore) return
          setData({ list, users: Object.fromEntries(users.map((u) => [u.id, u])) })
          setFailed(false)
        })
        .catch(() => {
          if (!ignore) setFailed(true)
        })
    }
    load()
    if (!dmOptions().polls) return () => {
      ignore = true
    }
    const timer = setInterval(load, LIST_POLL_MS)
    document.addEventListener('visibilitychange', load)
    return () => {
      ignore = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [])

  const convs = data?.list ?? []

  return (
    <>
      <Header>
        <h1>DM</h1>
      </Header>
      {failed && !data && <Empty role="alert">대화를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</Empty>}
      {data && convs.length === 0 && (
        <Empty>
          아직 대화가 없어요.
          <br />
          <Link to="/search">사람을 찾아 DM을 보내 보세요</Link>
        </Empty>
      )}
      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        {convs.map((c) => {
          const user = data.users[c.partner]
          const last = c.messages.at(-1)
          return (
            <li key={c.partner}>
              <Row
                to={`/messages/${c.partner}`}
                aria-label={`${user?.name ?? c.partner}님과의 대화${c.unread ? `, 안 읽은 메시지 ${c.unread}개` : ''}`}
              >
                <UserAvatar src={user?.avatar} size={48} />
                <Text $unread={c.unread > 0}>
                  <div>
                    <strong>{user?.name ?? c.partner}</strong>
                    <small>
                      <TimeAgo iso={last.time} />
                    </small>
                  </div>
                  <p>{previewOf(last, me.id)}</p>
                </Text>
                {c.unread > 0 && <Badge aria-hidden="true">{c.unread}</Badge>}
              </Row>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export default Messages
