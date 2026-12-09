import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { getNotifications } from '../api/notifications.js'
import { getUsers } from '../api/users.js'
import Icon from '../components/Icon.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import TimeAgo from '../components/TimeAgo.jsx'

// S14 알림: 좋아요·팔로우·테마 판매·심사 알림. 누르면 관련 화면으로 간다.
// 읽음 표시는 화면 상태만 바뀐다(저장하지 않음).
const TARGET_PATHS = {
  post: (id) => `/posts/${id}`,
  theme: (id) => `/themes/${id}`,
  creator: () => '/creator',
}

const TYPE_ICONS = {
  like: 'heart',
  follow: 'profile',
  theme_sale: 'theme',
  theme_review: 'shield',
}

const Head = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.layout.space.md};

  h1 {
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.xl};
  }

  button {
    border: 0;
    background: transparent;
    color: ${({ theme }) => theme.colors.point};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    font-weight: 700;
  }

  button:disabled {
    color: ${({ theme }) => theme.colors.subText};
  }
`

const List = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`

const Item = styled.li`
  border-top: 1px solid ${({ theme }) => theme.colors.border};
`

const Row = styled.button`
  display: grid;
  grid-template-columns: 44px 1fr auto;
  gap: ${({ theme }) => theme.layout.space.md};
  align-items: center;
  width: 100%;
  padding: ${({ theme }) => theme.layout.space.md};
  border: 0;
  background: ${({ $unread, theme }) => ($unread ? theme.colors.surface : 'transparent')};
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
  text-align: left;
  cursor: ${({ disabled }) => (disabled ? 'default' : 'pointer')};

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.surface};
  }
`

const Avatar = styled.span`
  position: relative;
  width: 44px;
  height: 44px;

  img {
    width: 44px;
    height: 44px;
    border-radius: 50%;
  }

  i {
    position: absolute;
    right: -4px;
    bottom: -4px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border: 2px solid ${({ theme }) => theme.colors.background};
    border-radius: 50%;
    background: ${({ theme }) => theme.colors.point};
    color: ${({ theme }) => theme.colors.onPoint};
  }
`

const Official = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.point};
  color: ${({ theme }) => theme.colors.onPoint};
`

const Text = styled.span`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  small {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }
`

const Dot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $on, theme }) => ($on ? theme.colors.point : 'transparent')};
`

const Skeleton = styled.div`
  height: 64px;
  margin: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
`

function Notifications() {
  const navigate = useNavigate()
  const [items, setItems] = useState(null)
  const [users, setUsers] = useState({})
  const [readIds, setReadIds] = useState([])

  useEffect(() => {
    let ignore = false
    Promise.all([getNotifications(), getUsers()]).then(([list, people]) => {
      if (ignore) return
      setItems(list)
      setUsers(Object.fromEntries(people.map((u) => [u.id, u])))
    })
    return () => {
      ignore = true
    }
  }, [])

  const isUnread = (n) => !n.read && !readIds.includes(n.id)
  const unreadCount = items ? items.filter(isUnread).length : 0

  const open = (n) => {
    setReadIds((ids) => [...ids, n.id])
    const toPath = TARGET_PATHS[n.target.type]
    if (toPath) navigate(toPath(n.target.id))
  }

  return (
    <>
      <Head>
        <h1>알림</h1>
        <button type="button" disabled={unreadCount === 0} onClick={() => setReadIds(items.map((n) => n.id))}>
          {unreadCount > 0 ? `모두 읽음 (${unreadCount})` : '모두 읽음'}
        </button>
      </Head>

      {!items && [0, 1, 2].map((i) => <Skeleton key={i} />)}

      <List>
        {items?.map((n) => {
          const actor = users[n.actorId]
          const linked = Boolean(TARGET_PATHS[n.target.type])
          return (
            <Item key={n.id}>
              <Row
                type="button"
                $unread={isUnread(n)}
                disabled={!linked}
                onClick={() => open(n)}
                aria-label={`${n.message}${isUnread(n) ? ' (안 읽음)' : ''}`}
              >
                {actor ? (
                  <Avatar>
                    <UserAvatar src={actor.avatar} size={44} />
                    <i>
                      <Icon name={TYPE_ICONS[n.type] ?? 'bell'} size={12} />
                    </i>
                  </Avatar>
                ) : (
                  <Official>
                    <Icon name={TYPE_ICONS[n.type] ?? 'bell'} size={22} />
                  </Official>
                )}
                <Text>
                  <span>{n.message}</span>
                  <small>
                    <TimeAgo iso={n.createdAt} />
                  </small>
                </Text>
                <Dot $on={isUnread(n)} aria-hidden="true" />
              </Row>
            </Item>
          )
        })}
      </List>
    </>
  )
}

export default Notifications
