import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { getMutedTypes, getNotifications, markAllRead } from '../api/notifications.js'
import { getUsers, toProfilePath } from '../api/users.js'
import FollowButton from '../components/FollowButton.jsx'
import Icon from '../components/Icon.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import TimeAgo from '../components/TimeAgo.jsx'
import { useAuthStore } from '../store/useAuthStore.js'

// S14 알림: 좋아요·팔로우·테마 판매·심사 알림. 누르면 관련 화면으로 간다.
// 읽음 표시는 화면 상태만 바뀐다(저장하지 않음).
const TARGET_PATHS = {
  post: (id) => `/posts/${id}`,
  theme: (id) => `/themes/${id}`,
  creator: () => '/creator',
  user: (id) => `/users/${id}`,
}

const TYPE_ICONS = {
  like: 'heart',
  repost: 'repost',
  quote: 'share',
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
  position: relative;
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
  /* 맞팔로우 버튼 자리만큼 글자 영역을 비운다 */
  padding-right: ${({ $withButton }) => ($withButton ? '120px' : '')};

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.surface};
  }
`

// 프로필 이미지는 알림 줄(버튼) 밖의 링크로 겹쳐 놓는다: 누르면 그 사람 프로필로 (버튼 안에 링크를 넣지 않기 위해)
const Avatar = styled(Link)`
  position: absolute;
  top: 50%;
  left: ${({ theme }) => theme.layout.space.md};
  z-index: 1;
  display: flex;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  transform: translateY(-50%);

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

// 팔로우 알림의 맞팔로우 버튼: 알림 줄(버튼) 밖에서 오른쪽에 겹쳐 놓는다
const FollowSlot = styled.div`
  position: absolute;
  top: 50%;
  right: 32px;
  z-index: 1;
  transform: translateY(-50%);
`

const MutedNote = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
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
  const me = useAuthStore((s) => s.user)
  // 알림 설정에서 꺼 둔 종류는 api가 빼고 준다
  const [items, setItems] = useState(null)
  const [mutedTypes, setMutedTypes] = useState([])
  const [users, setUsers] = useState({})
  const [readIds, setReadIds] = useState([])
  const [error, setError] = useState('')

  // 열면 모두 읽음으로 바꾼다. 이번에 새로 온 알림은 화면을 떠날 때까지 점으로 표시해 둔다.
  useEffect(() => {
    let ignore = false
    // 알림을 먼저 받아야 그 알림을 만든 사람이 사용자 목록에 들어간다
    Promise.all([getNotifications(), getMutedTypes()])
      .then(async ([list, muted]) => {
        const people = await getUsers()
        if (ignore) return
        setItems(list)
        setMutedTypes(muted)
        setUsers(Object.fromEntries(people.map((u) => [u.id, u])))
        if (list.some((n) => !n.read)) markAllRead().catch(() => {})
      })
      .catch((err) => {
        if (!ignore) {
          setItems([])
          setError(err.message)
        }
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

      {error && <MutedNote role="alert">{error} 잠시 뒤 다시 열어 주세요.</MutedNote>}

      {items && !error && items.length === 0 && <MutedNote>아직 알림이 없어요.</MutedNote>}

      {mutedTypes.length > 0 && (
        <MutedNote>
          꺼 둔 종류의 알림은 보이지 않아요. <Link to="/settings/notifications">알림 설정</Link>
        </MutedNote>
      )}

      <List>
        {items?.map((n) => {
          const actor = users[n.actorId]
          const linked = Boolean(TARGET_PATHS[n.target.type])
          return (
            <Item key={n.id}>
              <Row
                type="button"
                $unread={isUnread(n)}
                $withButton={n.type === 'follow'}
                disabled={!linked}
                onClick={() => open(n)}
                aria-label={`${n.message}${isUnread(n) ? ' (안 읽음)' : ''}`}
              >
                {actor ? (
                  <span aria-hidden="true" />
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
              {actor && n.type === 'follow' && (
                <FollowSlot>
                  <FollowButton userId={actor.id} name={actor.name} small />
                </FollowSlot>
              )}
              {actor && (
                <Avatar to={toProfilePath(actor.id, me.id)} aria-label={`${actor.name}님 프로필`}>
                  <UserAvatar src={actor.avatar} size={44} />
                  <i>
                    <Icon name={TYPE_ICONS[n.type] ?? 'bell'} size={12} />
                  </i>
                </Avatar>
              )}
            </Item>
          )
        })}
      </List>
    </>
  )
}

export default Notifications
